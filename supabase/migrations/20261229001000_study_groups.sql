-- Study groups: private groups joined with a code, a shared streak, short tips and shared "My materials" lessons.
-- Every rule lives here. Nothing sends a notification or an email.
begin;

create table private.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 3 and 40),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  owner_id uuid references public.profiles(id) on delete set null,
  -- Days before this one are already settled.
  settled_to date not null,
  created_at timestamptz not null default now()
);
create table private.study_group_members (
  group_id uuid not null references private.study_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index study_group_members_user on private.study_group_members(user_id);
-- People the group's creator removed. They cannot come back with the same code.
create table private.study_group_bans (
  group_id uuid not null references private.study_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (group_id, user_id)
);
-- Days the group earned. Kept, so someone leaving later cannot change the past.
create table private.study_group_days (
  group_id uuid not null references private.study_groups(id) on delete cascade,
  day date not null,
  primary key (group_id, day)
);
-- "I've read today", for reading done outside Senns. It counts for groups only, never for the personal streak or XP.
create table private.reading_checkins (
  user_id uuid not null references public.profiles(id) on delete cascade,
  local_date date not null,
  note text not null check (length(note) between 3 and 140),
  primary key (user_id, local_date)
);
create table private.study_group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references private.study_groups(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 500),
  material_id uuid references private.my_materials(id) on delete set null,
  -- Set when the post shared a lesson, so a deleted lesson can be said to be gone.
  has_material boolean not null default false,
  state text not null default 'live' check (state in ('live', 'hidden', 'removed')),
  request_key uuid not null,
  created_at timestamptz not null default now(),
  unique (author_id, request_key)
);
create index study_group_posts_group on private.study_group_posts(group_id, created_at desc);
create table private.study_group_reports (
  post_id uuid not null references private.study_group_posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, reporter_id)
);
create table private.study_group_reminders (
  group_id uuid not null references private.study_groups(id) on delete cascade,
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  local_date date not null,
  primary key (group_id, from_id, to_id, local_date)
);
create table private.study_group_wrong_codes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  local_date date not null,
  tries integer not null default 1,
  primary key (user_id, local_date)
);

alter table private.study_groups enable row level security;
alter table private.study_group_members enable row level security;
alter table private.study_group_bans enable row level security;
alter table private.study_group_days enable row level security;
alter table private.reading_checkins enable row level security;
alter table private.study_group_posts enable row level security;
alter table private.study_group_reports enable row level security;
alter table private.study_group_reminders enable row level security;
alter table private.study_group_wrong_codes enable row level security;
revoke all on private.study_groups, private.study_group_members, private.study_group_bans, private.study_group_days,
  private.reading_checkins, private.study_group_posts, private.study_group_reports, private.study_group_reminders,
  private.study_group_wrong_codes from public, anon, authenticated;

-- 20 people in a group, 5 groups each, 10 posts a day.
create function private.require_group_student() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  if not exists (select 1 from public.profiles p join public.user_roles r on r.user_id = p.id and r.role = 'student'
      where p.id = u and p.deactivated_at is null and p.level_id is not null)
    or exists (select 1 from private.pending_registrations q where q.user_id = u) then
    perform private.raise_error('FORBIDDEN', 'Study groups are for students.');
  end if;
  return u;
end $$;

create function private.require_group_member(p_group uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_group_student();
begin
  if not exists (select 1 from private.study_group_members where group_id = p_group and user_id = u) then
    perform private.raise_error('NOT_FOUND', 'You are not in this group.');
  end if;
  return u;
end $$;

-- The feed's checks for phone numbers, links and bad words, in words that fit a group.
create function private.require_group_text(p_text text) returns void
language plpgsql stable security definer set search_path = '' as $$
declare v text := private.feed_text_problem(p_text);
begin
  if v is not null then perform private.raise_error('VALIDATION_FAILED', replace(v, 'in the feed', 'in study groups')); end if;
end $$;

create function private.studied_on(p_user uuid, p_day date) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.activity_events where user_id = p_user and local_date = p_day)
    or exists (select 1 from private.reading_checkins where user_id = p_user and local_date = p_day);
$$;

-- How many studied, how many count, and how many are needed. Someone who joined that day only counts once they study.
create function private.study_group_tally(p_group uuid, p_day date, out studied integer, out people integer, out needed integer)
language sql stable security definer set search_path = '' as $$
  with m as (
    select (joined_at at time zone 'Africa/Lagos')::date as joined, private.studied_on(user_id, p_day) as did
    from private.study_group_members where group_id = p_group
  ), t as (
    select count(*) filter (where did and joined <= p_day)::integer as studied,
      count(*) filter (where joined < p_day or (did and joined = p_day))::integer as people from m
  )
  select studied, people, greatest(2, people / 2 + 1) from t;
$$;

-- Writes down every finished day the group earned. Call before members change and before showing the streak.
create function private.settle_study_group(p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare g private.study_groups; d date; v_today date := private.lagos_date(); t record;
begin
  select * into g from private.study_groups where id = p_group for update;
  if not found or g.settled_to >= v_today then return; end if;
  -- Older than two months makes no difference to a streak that was already broken.
  for d in select x::date from generate_series(greatest(g.settled_to, v_today - 62), v_today - 1, interval '1 day') x loop
    t := private.study_group_tally(p_group, d);
    if t.studied >= t.needed then
      insert into private.study_group_days(group_id, day) values (p_group, d) on conflict do nothing;
    end if;
  end loop;
  update private.study_groups set settled_to = v_today where id = p_group;
end $$;

create function private.study_group_streak(p_group uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare v_today date := private.lagos_date(); v_count integer := 0; t record;
begin
  while exists (select 1 from private.study_group_days where group_id = p_group and day = v_today - 1 - v_count) loop
    v_count := v_count + 1;
  end loop;
  t := private.study_group_tally(p_group, v_today);
  return v_count + case when t.studied >= t.needed then 1 else 0 end;
end $$;

revoke all on function private.require_group_student(), private.require_group_member(uuid), private.require_group_text(text),
  private.studied_on(uuid, date), private.study_group_tally(uuid, date), private.settle_study_group(uuid),
  private.study_group_streak(uuid) from public, anon, authenticated;

create function public.list_my_study_groups_v1() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_student(); g record;
begin
  for g in select group_id from private.study_group_members where user_id = u order by group_id loop
    perform private.settle_study_group(g.group_id);
  end loop;
  return private.envelope(jsonb_build_object(
    'read_today', (select note from private.reading_checkins where user_id = u and local_date = private.lagos_date()),
    'studied_today', private.studied_on(u, private.lagos_date()),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name,
        'members', (select count(*) from private.study_group_members where group_id = s.id),
        'streak', private.study_group_streak(s.id)) order by m.joined_at)
      from private.study_group_members m join private.study_groups s on s.id = m.group_id where m.user_id = u), '[]'::jsonb)));
end $$;

-- Reminders sent to me today that I have not acted on yet.
create function public.get_my_group_reminders_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_today date := private.lagos_date();
begin
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object('group_id', s.id, 'group', s.name, 'from', p.display_name))
    from private.study_group_reminders r
    join private.study_groups s on s.id = r.group_id
    join public.profiles p on p.id = r.from_id
    join private.study_group_members m on m.group_id = r.group_id and m.user_id = u
    where r.to_id = u and r.local_date = v_today and not private.studied_on(u, v_today)), '[]'::jsonb)));
end $$;

create function private.new_group_code() returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  loop
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', (get_byte(x.b, i) % 32) + 1, 1), '') into v
    from (select uuid_send(gen_random_uuid()) as b) x, generate_series(0, 5) i;
    exit when not exists (select 1 from private.study_groups where code = v);
  end loop;
  return v;
end $$;

create function private.require_group_room(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('study-group-user:' || p_user::text, 0));
  if (select count(*) from private.study_group_members where user_id = p_user) >= 5 then
    perform private.raise_error('RATE_LIMITED', 'You can be in 5 groups. Leave one to join another.');
  end if;
end $$;
revoke all on function private.new_group_code(), private.require_group_room(uuid) from public, anon, authenticated;

create function public.create_study_group_v1(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_student(); v_name text := private.feed_clean(p_name); v_id uuid;
begin
  perform private.assert_client_supported();
  if length(v_name) not between 3 and 40 or v_name ~ E'\n' then
    perform private.raise_error('VALIDATION_FAILED', 'Give the group a name of 3 to 40 characters.');
  end if;
  perform private.require_group_text(v_name);
  perform private.require_group_room(u);
  insert into private.study_groups(name, code, owner_id, settled_to)
  values (v_name, private.new_group_code(), u, private.lagos_date()) returning id into v_id;
  insert into private.study_group_members(group_id, user_id) values (v_id, u);
  return private.envelope(jsonb_build_object('id', v_id));
end $$;

-- A wrong code is answered, not raised, so the try is counted.
create function public.join_study_group_v1(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_student(); g private.study_groups;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  perform private.assert_client_supported();
  if coalesce((select tries from private.study_group_wrong_codes where user_id = u and local_date = private.lagos_date()), 0) >= 15 then
    perform private.raise_error('RATE_LIMITED', 'Too many wrong codes today. Try again tomorrow.');
  end if;
  select * into g from private.study_groups where code = v_code for update;
  if not found or exists (select 1 from private.study_group_bans where group_id = g.id and user_id = u) then
    insert into private.study_group_wrong_codes(user_id, local_date) values (u, private.lagos_date())
    on conflict (user_id, local_date) do update set tries = private.study_group_wrong_codes.tries + 1;
    return private.envelope(jsonb_build_object('id', null));
  end if;
  if not exists (select 1 from private.study_group_members where group_id = g.id and user_id = u) then
    perform private.require_group_room(u);
    perform private.settle_study_group(g.id);
    if (select count(*) from private.study_group_members where group_id = g.id) >= 20 then
      perform private.raise_error('RATE_LIMITED', 'This group is full. A group holds 20 people.');
    end if;
    insert into private.study_group_members(group_id, user_id) values (g.id, u);
  end if;
  return private.envelope(jsonb_build_object('id', g.id));
end $$;

create function public.get_study_group_v1(p_group_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_member(p_group_id); g private.study_groups; t record;
  v_today date := private.lagos_date(); v_monday date := date_trunc('week', private.lagos_date())::date;
begin
  perform private.settle_study_group(p_group_id);
  select * into g from private.study_groups where id = p_group_id;
  t := private.study_group_tally(p_group_id, v_today);
  return private.envelope(jsonb_build_object(
    'id', g.id, 'name', g.name, 'code', g.code, 'is_owner', g.owner_id is not distinct from u,
    'streak', private.study_group_streak(g.id), 'studied', t.studied, 'needed', t.needed,
    'read_today', (select note from private.reading_checkins where user_id = u and local_date = v_today),
    'week', (select jsonb_agg(jsonb_build_object('date', d::date,
        'earned', exists (select 1 from private.study_group_days where group_id = g.id and day = d::date)
          or (d::date = v_today and t.studied >= t.needed),
        'today', d::date = v_today) order by d)
      from generate_series(v_monday, v_monday + 6, interval '1 day') d),
    'members', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'avatar_path', p.avatar_path,
        'me', p.id = u, 'owner', p.id is not distinct from g.owner_id, 'joined_at', m.joined_at,
        'studied', private.studied_on(p.id, v_today),
        'note', (select note from private.reading_checkins where user_id = p.id and local_date = v_today),
        'reminded', exists (select 1 from private.study_group_reminders r where r.group_id = g.id and r.from_id = u
          and r.to_id = p.id and r.local_date = v_today))
        order by private.studied_on(p.id, v_today) desc, m.joined_at)
      from private.study_group_members m join public.profiles p on p.id = m.user_id where m.group_id = g.id)));
end $$;

create function public.check_in_reading_v1(p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_student(); v_note text := private.feed_clean(p_note);
begin
  perform private.assert_client_supported();
  if length(v_note) not between 3 and 140 then
    perform private.raise_error('VALIDATION_FAILED', 'Say what you read, in 3 to 140 characters.');
  end if;
  perform private.require_group_text(v_note);
  insert into private.reading_checkins(user_id, local_date, note) values (u, private.lagos_date(), v_note)
  on conflict (user_id, local_date) do update set note = excluded.note;
  return private.envelope(jsonb_build_object('note', v_note));
end $$;

create function public.remind_study_group_member_v1(p_group_id uuid, p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_member(p_group_id);
begin
  if p_user_id = u or not exists (select 1 from private.study_group_members where group_id = p_group_id and user_id = p_user_id)
    or exists (select 1 from public.friendships b where b.user_low = least(u, p_user_id) and b.user_high = greatest(u, p_user_id) and b.state = 'blocked') then
    perform private.raise_error('NOT_FOUND', 'You cannot remind this person.');
  end if;
  insert into private.study_group_reminders(group_id, from_id, to_id, local_date)
  values (p_group_id, u, p_user_id, private.lagos_date()) on conflict do nothing;
  delete from private.study_group_reminders where group_id = p_group_id and local_date < private.lagos_date();
  return private.envelope(jsonb_build_object('reminded', true));
end $$;

-- Takes someone out, then hands the group on or deletes it if needed.
create function private.drop_group_member(p_group uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.settle_study_group(p_group);
  delete from private.study_group_members where group_id = p_group and user_id = p_user;
  delete from private.study_group_posts where group_id = p_group and author_id = p_user and state = 'live';
  if not exists (select 1 from private.study_group_members where group_id = p_group) then
    delete from private.study_groups where id = p_group;
  else
    update private.study_groups set owner_id = (select user_id from private.study_group_members
      where group_id = p_group order by joined_at, user_id limit 1)
    where id = p_group and owner_id = p_user;
  end if;
end $$;
revoke all on function private.drop_group_member(uuid, uuid) from public, anon, authenticated;

create function public.leave_study_group_v1(p_group_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_member(p_group_id);
begin
  perform private.drop_group_member(p_group_id, u);
  return private.envelope(jsonb_build_object('left', true));
end $$;

create function public.remove_study_group_member_v1(p_group_id uuid, p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_member(p_group_id);
begin
  if p_user_id = u or not exists (select 1 from private.study_groups where id = p_group_id and owner_id = u) then
    perform private.raise_error('FORBIDDEN', 'Only the person who started the group can remove people.');
  end if;
  if exists (select 1 from private.study_group_members where group_id = p_group_id and user_id = p_user_id) then
    insert into private.study_group_bans(group_id, user_id) values (p_group_id, p_user_id) on conflict do nothing;
    perform private.drop_group_member(p_group_id, p_user_id);
  end if;
  return private.envelope(jsonb_build_object('removed', true));
end $$;

create function public.create_study_group_post_v1(p_group_id uuid, p_body text, p_material_id uuid, p_request_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_member(p_group_id); v_body text := private.feed_clean(p_body); v_id uuid; v_block timestamptz;
begin
  perform private.assert_client_supported();
  perform private.require_request_key(p_request_key);
  perform pg_advisory_xact_lock(hashtextextended('study-group-post:' || u::text, 0));
  select id into v_id from private.study_group_posts where author_id = u and request_key = p_request_key;
  if found then return private.envelope(jsonb_build_object('id', v_id), p_request_key); end if;
  -- A strike in the student feed stops posting here too.
  v_block := private.feed_block(u);
  if v_block is not null then perform private.raise_error('FORBIDDEN', 'You cannot post right now because of a removed post.'); end if;
  if v_body = '' then perform private.raise_error('VALIDATION_FAILED', 'Write something first.'); end if;
  if length(v_body) > 500 then perform private.raise_error('VALIDATION_FAILED', 'Keep it to 500 characters.'); end if;
  perform private.require_group_text(v_body);
  if p_material_id is not null then
    if not exists (select 1 from private.my_materials where id = p_material_id and user_id = u) then
      perform private.raise_error('NOT_FOUND', 'These notes were deleted or are not yours.');
    end if;
    perform private.require_group_text((select title from private.my_materials where id = p_material_id));
  end if;
  if (select count(*) from private.study_group_posts where author_id = u
      and (created_at at time zone 'Africa/Lagos')::date = private.lagos_date()) >= 10 then
    perform private.raise_error('RATE_LIMITED', 'You have used your 10 posts for today.');
  end if;
  insert into private.study_group_posts(group_id, author_id, body, material_id, has_material, request_key)
  values (p_group_id, u, v_body, p_material_id, p_material_id is not null, p_request_key) returning id into v_id;
  return private.envelope(jsonb_build_object('id', v_id), p_request_key);
end $$;

create function public.list_study_group_posts_v1(p_group_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_group_member(p_group_id);
begin
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id, 'body', x.body, 'at', x.created_at, 'name', x.display_name,
      'avatar_path', x.avatar_path, 'mine', x.author_id = u, 'has_material', x.has_material, 'material', x.title,
      'questions', x.question_count) order by x.created_at desc)
    from (select f.*, p.display_name, p.avatar_path, m.title, jsonb_array_length(m.questions) as question_count
      from private.study_group_posts f join public.profiles p on p.id = f.author_id and p.deactivated_at is null
      left join private.my_materials m on m.id = f.material_id
      where f.group_id = p_group_id and f.state = 'live'
        and not exists (select 1 from private.study_group_reports r where r.post_id = f.id and r.reporter_id = u)
        and not exists (select 1 from public.friendships b where b.user_low = least(u, f.author_id)
          and b.user_high = greatest(u, f.author_id) and b.state = 'blocked')
      order by f.created_at desc limit 50) x), '[]'::jsonb)));
end $$;

-- A shared lesson and its quiz. The words of the notes themselves stay with their owner.
create function public.get_study_group_material_v1(p_post_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_group_student(); v jsonb;
begin
  select jsonb_build_object('group_id', f.group_id, 'by', p.display_name, 'id', m.id, 'title', m.title, 'course_code', c.code,
    'pages', m.pages, 'created_at', m.created_at, 'lesson', m.lesson, 'questions', m.questions, 'best_score', null, 'questions_left', 0) into v
  from private.study_group_posts f
  join private.study_group_members g on g.group_id = f.group_id and g.user_id = u
  join private.my_materials m on m.id = f.material_id
  join public.profiles p on p.id = f.author_id and p.deactivated_at is null
  left join public.courses c on c.id = m.course_id
  where f.id = p_post_id and f.state = 'live';
  if v is null then perform private.raise_error('NOT_FOUND', 'This lesson is no longer shared.'); end if;
  return private.envelope(v);
end $$;

create function public.delete_study_group_post_v1(p_post_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_student();
begin
  delete from private.study_group_posts where id = p_post_id and author_id = u and state = 'live'
    and not exists (select 1 from private.study_group_reports where post_id = p_post_id);
  if not found then perform private.raise_error('INVALID_STATE', 'This post cannot be deleted while it is being checked.'); end if;
  return private.envelope(jsonb_build_object('deleted', true));
end $$;

-- The reporter stops seeing it at once. Two reports hide it from everyone until an administrator decides.
create function public.report_study_group_post_v1(p_post_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_student(); f private.study_group_posts;
begin
  select * into f from private.study_group_posts where id = p_post_id for update;
  if not found or not exists (select 1 from private.study_group_members where group_id = f.group_id and user_id = u) then
    perform private.raise_error('NOT_FOUND', 'This post is no longer there.');
  end if;
  if f.author_id = u then perform private.raise_error('VALIDATION_FAILED', 'You cannot report your own post.'); end if;
  insert into private.study_group_reports(post_id, reporter_id) values (p_post_id, u) on conflict do nothing;
  if f.state = 'live' and (select count(*) from private.study_group_reports where post_id = p_post_id) >= 2 then
    update private.study_group_posts set state = 'hidden' where id = p_post_id;
  end if;
  return private.envelope(jsonb_build_object('reported', true));
end $$;

create function public.admin_list_study_group_reports_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object('id', f.id, 'body', f.body, 'at', f.created_at, 'name', p.display_name,
      'group', s.name, 'material', m.title, 'reports', r.n) order by f.created_at)
    from (select post_id, count(*) as n from private.study_group_reports group by post_id) r
    join private.study_group_posts f on f.id = r.post_id and f.state <> 'removed'
    join private.study_groups s on s.id = f.group_id
    join public.profiles p on p.id = f.author_id
    left join private.my_materials m on m.id = f.material_id), '[]'::jsonb)));
end $$;

create function public.admin_decide_study_group_post_v1(p_post_id uuid, p_keep boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_admin();
begin
  update private.study_group_posts set state = case when p_keep then 'live' else 'removed' end where id = p_post_id;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  if p_keep then delete from private.study_group_reports where post_id = p_post_id; end if;
  perform private.audit(u, 'decide_study_group_post', 'study_group_post', p_post_id, null, null, jsonb_build_object('kept', p_keep));
  return private.envelope(jsonb_build_object('id', p_post_id));
end $$;

do $$
declare f text;
begin
  foreach f in array array['list_my_study_groups_v1()', 'get_my_group_reminders_v1()', 'create_study_group_v1(text)',
    'join_study_group_v1(text)', 'get_study_group_v1(uuid)', 'check_in_reading_v1(text)', 'remind_study_group_member_v1(uuid, uuid)',
    'leave_study_group_v1(uuid)', 'remove_study_group_member_v1(uuid, uuid)', 'create_study_group_post_v1(uuid, text, uuid, uuid)',
    'list_study_group_posts_v1(uuid)', 'get_study_group_material_v1(uuid)', 'delete_study_group_post_v1(uuid)',
    'report_study_group_post_v1(uuid)', 'admin_list_study_group_reports_v1()', 'admin_decide_study_group_post_v1(uuid, boolean)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

commit;
