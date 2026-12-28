begin;

-- Students' own notes. Only the words are kept, never the file, and only the owner can reach them.
create table private.my_materials (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  title text not null check (length(title) between 1 and 120),
  pages integer not null check (pages between 1 and 40),
  lesson jsonb not null,
  questions jsonb not null,
  best_score integer,
  created_at timestamptz not null default now()
);
create index my_materials_user on private.my_materials(user_id, created_at desc);
create table private.my_material_pages (
  material_id uuid not null references private.my_materials(id) on delete cascade,
  page integer not null check (page between 1 and 40),
  part integer not null,
  body text not null check (length(body) between 1 and 1600),
  primary key (material_id, page, part)
);
-- One row for each time Google's free AI was asked. The day is Google's: its free allowance starts again at midnight in California.
create table private.my_material_uses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('upload', 'question')),
  day date not null,
  state text not null default 'started' check (state in ('started', 'done', 'failed')),
  created_at timestamptz not null default now()
);
create index my_material_uses_day on private.my_material_uses(day, kind);
create index my_material_uses_user on private.my_material_uses(user_id);
alter table private.my_materials enable row level security;
alter table private.my_material_pages enable row level security;
alter table private.my_material_uses enable row level security;
revoke all on private.my_materials, private.my_material_pages, private.my_material_uses from public, anon, authenticated;

-- Everything that can be tuned sits here. Google allows 500 free requests a day; an upload can take two.
create function private.my_material_limits() returns jsonb language sql immutable set search_path = '' as $$
  select '{"saved": 8, "upload": {"each": 1, "tries": 3, "all": 100}, "question": {"each": 10, "tries": 15, "all": 250}, "space": 80000000}'::jsonb;
$$;
create function private.google_day() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Los_Angeles')::date;
$$;

-- How many more a student can start now. A failed try is given back, up to a limit.
create function private.my_material_left(p_user uuid, p_kind text) returns integer
language sql stable set search_path = '' as $$
  select greatest(0, least(
    (l->>'each')::int - count(*) filter (where u.user_id = p_user
      and (u.state = 'done' or (u.state = 'started' and u.created_at > now() - interval '5 minutes'))),
    (l->>'tries')::int - count(*) filter (where u.user_id = p_user),
    (l->>'all')::int - count(*)))::int
  from (select private.my_material_limits()->p_kind as l) x
  left join private.my_material_uses u on u.day = private.google_day() and u.kind = p_kind
  group by l;
$$;

create function private.claim_my_material_use(p_user uuid, p_kind text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  -- One at a time, so two students can't both take the last place.
  perform pg_advisory_xact_lock(hashtextextended('my-material-uses', 0));
  if private.my_material_left(p_user, p_kind) < 1 then
    perform private.raise_error('RATE_LIMITED', case p_kind
      when 'upload' then 'You can''t add more notes today. Try again tomorrow.'
      else 'You can''t ask more questions today. Try again tomorrow.' end);
  end if;
  delete from private.my_material_uses where day < private.google_day() - 7;
  insert into private.my_material_uses(user_id, kind, day) values (p_user, p_kind, private.google_day()) returning id into v_id;
  return v_id;
end $$;

create function public.list_my_materials_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  return private.envelope(jsonb_build_object(
    'saved_limit', (private.my_material_limits()->>'saved')::int,
    'uploads_left', private.my_material_left(u, 'upload'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'title', m.title, 'course_code', c.code, 'pages', m.pages,
        'created_at', m.created_at, 'best_score', m.best_score, 'question_count', jsonb_array_length(m.questions)) order by m.created_at desc)
      from private.my_materials m left join public.courses c on c.id = m.course_id where m.user_id = u), '[]'::jsonb)));
end $$;

create function public.get_my_material_v1(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user(); v jsonb;
begin
  select jsonb_build_object('id', m.id, 'title', m.title, 'course_code', c.code, 'pages', m.pages, 'created_at', m.created_at,
    'lesson', m.lesson, 'questions', m.questions, 'best_score', m.best_score, 'questions_left', private.my_material_left(u, 'question')) into v
  from private.my_materials m left join public.courses c on c.id = m.course_id where m.id = p_id and m.user_id = u;
  if v is null then perform private.raise_error('NOT_FOUND', 'These notes were deleted or are not yours.'); end if;
  return private.envelope(v);
end $$;

-- Takes a place for today before the AI is asked. The ticket is needed to save the result.
create function public.start_my_material_v1(p_offering_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); l jsonb := private.my_material_limits();
begin
  perform private.assert_client_supported();
  if p_offering_id is not null then perform private.require_offering_enrollment(u, p_offering_id); end if;
  if (select count(*) from private.my_materials where user_id = u) >= (l->>'saved')::int then
    perform private.raise_error('RATE_LIMITED', format('You have %s sets of notes saved. Delete one to add another.', l->>'saved'));
  end if;
  if pg_total_relation_size('private.my_material_pages') + pg_total_relation_size('private.my_materials') > (l->>'space')::bigint then
    perform private.raise_error('RATE_LIMITED', 'There is no room for more notes right now. Please try again another day.');
  end if;
  return private.envelope(jsonb_build_object('ticket', private.claim_my_material_use(u, 'upload')));
end $$;

create function public.fail_my_material_use_v1(p_ticket uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  update private.my_material_uses set state = 'failed' where id = p_ticket and user_id = u and state = 'started';
end $$;

-- p_passages: [{page, body}], in reading order.
create function public.save_my_material_v1(p_ticket uuid, p_offering_id uuid, p_title text, p_pages integer, p_lesson jsonb, p_questions jsonb, p_passages jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_course uuid;
begin
  if p_offering_id is not null then v_course := (private.require_offering_enrollment(u, p_offering_id)).course_id; end if;
  if p_title is null or length(btrim(p_title)) not between 1 and 120 or p_pages is null or p_pages not between 1 and 40
    or coalesce(jsonb_typeof(p_lesson), '') <> 'object' or octet_length(p_lesson::text) > 60000
    or coalesce(jsonb_typeof(p_questions), '') <> 'array' or octet_length(p_questions::text) > 40000
    or coalesce(jsonb_typeof(p_passages), '') <> 'array' or octet_length(p_passages::text) > 400000 then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  if jsonb_array_length(p_questions) not between 1 and 20 or jsonb_array_length(p_passages) not between 1 and 300
    or exists (select 1 from jsonb_array_elements(p_questions) q where jsonb_typeof(q->'prompt') is distinct from 'string'
      or jsonb_typeof(q->'options') is distinct from 'array' or jsonb_typeof(q->'correct') is distinct from 'number') then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  update private.my_material_uses set state = 'done' where id = p_ticket and user_id = u and kind = 'upload' and state = 'started';
  if not found then perform private.raise_error('NOT_FOUND', 'This upload has already ended. Please start again.'); end if;
  insert into private.my_materials(id, user_id, course_id, title, pages, lesson, questions)
  values (p_ticket, u, v_course, btrim(p_title), p_pages, p_lesson, p_questions);
  insert into private.my_material_pages(material_id, page, part, body)
  select p_ticket, (x.v->>'page')::int, x.n::int, x.v->>'body' from jsonb_array_elements(p_passages) with ordinality x(v, n);
  return private.envelope(jsonb_build_object('id', p_ticket));
end $$;

create function public.delete_my_material_v1(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  delete from private.my_materials where id = p_id and user_id = u;
  if not found then perform private.raise_error('NOT_FOUND', 'These notes were deleted or are not yours.'); end if;
  delete from private.saved_mistakes where user_id = u and source = 'my_material' and source_id = p_id::text;
end $$;

-- Takes one of today's questions and finds the parts of the notes to answer from. Short notes are used whole.
create function public.start_my_material_question_v1(p_id uuid, p_question text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v private.my_materials; v_words tsquery; v_found jsonb; v_ticket uuid;
begin
  perform private.assert_client_supported();
  if p_question is null or length(btrim(p_question)) not between 2 and 700 then perform private.raise_error('VALIDATION_FAILED'); end if;
  select * into v from private.my_materials where id = p_id and user_id = u;
  if not found then perform private.raise_error('NOT_FOUND', 'These notes were deleted or are not yours.'); end if;
  -- Any of the words may match. The best parts come first.
  v_words := replace(plainto_tsquery('english', p_question)::text, ' & ', ' | ')::tsquery;
  with parts as (
    select page, part, body, ts_rank(to_tsvector('english', body), v_words, 1) as fit, sum(length(body)) over () as total
    from private.my_material_pages where material_id = p_id
  ), chosen as (
    select page, part, body from parts where total <= 12000 or fit > 0 order by fit desc, page, part
    limit case when (select max(total) from parts) <= 12000 then 100 else 8 end
  )
  select coalesce(jsonb_agg(jsonb_build_object('page', page, 'body', body) order by page, part), '[]'::jsonb) into v_found from chosen;
  v_ticket := private.claim_my_material_use(u, 'question');
  return private.envelope(jsonb_build_object('ticket', v_ticket, 'title', v.title,
    'key_points', v.lesson->'key_points', 'passages', v_found, 'left', private.my_material_left(u, 'question')));
end $$;

create function public.finish_my_material_question_v1(p_ticket uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  update private.my_material_uses set state = 'done' where id = p_ticket and user_id = u and kind = 'question' and state = 'started';
end $$;

-- p_answers: chosen position by question position. Missed questions join My mistakes when the notes belong to a course.
create function public.finish_my_material_quiz_v1(p_id uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v private.my_materials; r record; v_right integer := 0;
begin
  select * into v from private.my_materials where id = p_id and user_id = u for update;
  if not found then perform private.raise_error('NOT_FOUND', 'These notes were deleted or are not yours.'); end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or octet_length(p_answers::text) > 2000 then perform private.raise_error('VALIDATION_FAILED'); end if;
  for r in select (q.n - 1)::text as position, q.v as question from jsonb_array_elements(v.questions) with ordinality q(v, n)
    where jsonb_typeof(p_answers->(q.n - 1)::text) = 'number' loop
    if p_answers->r.position = r.question->'correct' then v_right := v_right + 1; end if;
    if v.course_id is not null then
      perform private.save_mistake(u, 'my_material', p_id::text, r.position, v.course_id, v.title, r.question, p_answers->r.position = r.question->'correct', now());
    end if;
  end loop;
  update private.my_materials set best_score = greatest(coalesce(best_score, 0), v_right) where id = p_id;
  return private.envelope(jsonb_build_object('score', v_right));
end $$;

alter table private.saved_mistakes drop constraint saved_mistakes_source_check;
alter table private.saved_mistakes add constraint saved_mistakes_source_check check (source in ('class_quiz', 'past_paper', 'my_material'));

revoke all on function private.my_material_limits(), private.google_day(), private.my_material_left(uuid, text), private.claim_my_material_use(uuid, text) from public, anon, authenticated;
revoke all on function public.list_my_materials_v1(), public.get_my_material_v1(uuid), public.start_my_material_v1(uuid), public.fail_my_material_use_v1(uuid),
  public.save_my_material_v1(uuid, uuid, text, integer, jsonb, jsonb, jsonb), public.delete_my_material_v1(uuid), public.start_my_material_question_v1(uuid, text),
  public.finish_my_material_question_v1(uuid), public.finish_my_material_quiz_v1(uuid, jsonb) from public, anon;
grant execute on function public.list_my_materials_v1(), public.get_my_material_v1(uuid), public.start_my_material_v1(uuid), public.fail_my_material_use_v1(uuid),
  public.save_my_material_v1(uuid, uuid, text, integer, jsonb, jsonb, jsonb), public.delete_my_material_v1(uuid), public.start_my_material_question_v1(uuid, text),
  public.finish_my_material_question_v1(uuid), public.finish_my_material_quiz_v1(uuid, jsonb) to authenticated;

commit;
