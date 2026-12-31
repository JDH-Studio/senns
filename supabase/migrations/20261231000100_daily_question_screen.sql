-- A daily question notification opens the question itself, where it can be answered and looked at again.
begin;

create table private.daily_question_answers (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  question_version_id uuid not null references public.question_versions(id) on delete cascade,
  option_id uuid,
  text_answer text,
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
revoke all on private.daily_question_answers from public, anon, authenticated;

-- One sent question as the student sees it. The answer is only included once they have answered,
-- and never while the same question is in a quiz or battle they are still playing.
create function private.daily_question_item(p_user uuid, p_question uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'question_version_id', v.id, 'course_code', c.code, 'prompt', v.prompt,
    'answer_format', v.answer_format, 'sent_at', h.first_sent_at, 'locked', busy.locked,
    'options', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'body', o.body) order by md5(o.id::text || p_user::text))
      from public.question_options o where o.question_version_id = v.id), '[]'::jsonb),
    'answer', case when a.user_id is null or busy.locked then null else private.practice_correction(v.id) || jsonb_build_object(
      'option_id', a.option_id, 'text_answer', a.text_answer, 'is_correct', a.is_correct,
      'correct_option_id', k.correct_option_id,
      'correct_text_answer', k.gap_answers->0->'accepted_answers'->>0,
      'explanation', k.explanation,
      'steps', coalesce((select to_jsonb(o.steps) from public.question_options o where o.id = k.correct_option_id), '[]'::jsonb)) end)
  from private.daily_question_history h
  join public.questions q on q.id = h.question_id
  join public.courses c on c.id = q.course_id
  left join private.daily_question_answers a on a.user_id = h.user_id and a.question_id = h.question_id
  join lateral (
    select x.* from public.question_versions x
    where x.question_id = q.id and (x.id = a.question_version_id or (a.user_id is null and x.status = 'published'))
    order by x.version desc limit 1
  ) v on true
  join private.question_answer_keys k on k.question_version_id = v.id
  cross join lateral (select
    exists (
      select 1 from public.assessment_attempts t
      join public.attempt_questions aq on aq.attempt_id = t.id
      join public.question_versions other on other.id = aq.question_version_id
      where t.user_id = p_user and t.status = 'active' and other.question_id = q.id
        and (t.expires_at is null or t.expires_at > now()))
    or exists (
      select 1 from public.battle_participants bp
      join public.battles b on b.id = bp.battle_id and b.state in ('waiting', 'ready', 'countdown', 'active')
      join public.battle_questions bq on bq.battle_id = b.id
      join public.question_versions other on other.id = bq.question_version_id
      where bp.user_id = p_user and other.question_id = q.id) as locked) busy
  where h.user_id = p_user and h.question_id = p_question;
$$;
revoke all on function private.daily_question_item(uuid, uuid) from public, anon, authenticated;

-- With no argument: the last 30 questions sent to me. With one: that question.
create function public.get_daily_questions_v1(p_question_version_id uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_user(); v_items jsonb;
begin
  select coalesce(jsonb_agg(item order by sent_at desc, question_id), '[]'::jsonb) into v_items
  from (
    select h.question_id, h.first_sent_at as sent_at, private.daily_question_item(v_uid, h.question_id) as item
    from private.daily_question_history h
    where h.user_id = v_uid and (p_question_version_id is null or h.question_id =
      (select question_id from public.question_versions where id = p_question_version_id))
    order by h.first_sent_at desc, h.question_id limit 30
  ) rows where item is not null;
  return private.envelope(jsonb_build_object('items', v_items));
end $$;

create function public.answer_daily_question_v1(p_question_version_id uuid, p_option_id uuid default null, p_text_answer text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_version public.question_versions;
  v_key private.question_answer_keys;
  v_item jsonb;
  v_text text := nullif(btrim(p_text_answer), '');
  v_correct boolean;
begin
  perform private.assert_client_supported();
  select * into v_version from public.question_versions where id = p_question_version_id;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  perform pg_advisory_xact_lock(hashtextextended('daily-answer:' || v_uid || ':' || v_version.question_id, 0));
  v_item := private.daily_question_item(v_uid, v_version.question_id);
  if v_item is null or (v_item->>'locked')::boolean then perform private.raise_error('NOT_FOUND'); end if;

  -- The first answer stands. Sending again only returns it.
  if not exists (select 1 from private.daily_question_answers where user_id = v_uid and question_id = v_version.question_id) then
    if v_item->>'question_version_id' <> p_question_version_id::text then perform private.raise_error('NOT_FOUND'); end if;
    select * into v_key from private.question_answer_keys where question_version_id = p_question_version_id;
    if v_version.answer_format = 'fill_in_gap' then
      if v_text is null or char_length(v_text) > 240 or p_option_id is not null then
        perform private.raise_error('VALIDATION_FAILED', null, jsonb_build_object('text_answer', 'required'));
      end if;
      v_correct := private.gap_answer_matches(v_text, v_key.gap_answers);
    else
      if p_text_answer is not null or not exists (select 1 from public.question_options o
          where o.id = p_option_id and o.question_version_id = p_question_version_id) then
        perform private.raise_error('VALIDATION_FAILED', null, jsonb_build_object('option_id', 'option_not_in_question'));
      end if;
      v_correct := p_option_id = v_key.correct_option_id;
    end if;
    insert into private.daily_question_answers (user_id, question_id, question_version_id, option_id, text_answer, is_correct)
    values (v_uid, v_version.question_id, p_question_version_id, p_option_id, v_text, v_correct);
  end if;
  return private.envelope(jsonb_build_object('items', jsonb_build_array(private.daily_question_item(v_uid, v_version.question_id))));
end $$;
revoke all on function public.get_daily_questions_v1(uuid), public.answer_daily_question_v1(uuid, uuid, text) from public, anon;
grant execute on function public.get_daily_questions_v1(uuid), public.answer_daily_question_v1(uuid, uuid, text) to authenticated;

-- Point each daily question notification at its question instead of the Study page.
create function private.daily_question_target() returns trigger
language plpgsql set search_path = '' as $$
declare v_id text := coalesce(new.context->'question_ids'->>0, new.context->>'question_version_id');
begin
  if new.kind = 'daily_questions' and v_id ~ '^[0-9a-f-]{36}$' then new.safe_target := '/study/daily/' || v_id; end if;
  return new;
end $$;
revoke all on function private.daily_question_target() from public, anon, authenticated;
create trigger daily_question_target before insert on public.notifications
for each row execute function private.daily_question_target();

update public.notifications set safe_target = '/study/daily/' || coalesce(context->'question_ids'->>0, context->>'question_version_id')
where kind = 'daily_questions' and coalesce(context->'question_ids'->>0, context->>'question_version_id') ~ '^[0-9a-f-]{36}$';

-- A question stays openable after its day is over (it used to fall back to the settings page).
create or replace function public.open_notification_v1(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); n public.notifications;
begin
  select * into n from public.notifications where id = p_id and user_id = u;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  update public.notifications set read_at = coalesce(read_at, now()) where id = n.id;
  return private.envelope(jsonb_build_object('target', case
    when n.kind = 'daily_questions' and n.safe_target like '/study/daily/%' then n.safe_target
    when private.push_relevant(n) and n.safe_target !~ '^//' then n.safe_target
    else '/notification-settings' end));
end $$;
commit;
