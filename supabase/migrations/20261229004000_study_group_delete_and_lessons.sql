-- Study groups: the person who started a group can delete it, and members can share Senns' own lessons.
begin;

alter table private.study_group_posts add column lesson_id uuid references public.lessons(id) on delete set null;

-- A published lesson of a course the student is taking.
create function private.takes_lesson(p_user uuid, p_lesson uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lessons l
    join public.lesson_versions v on v.lesson_id = l.id and v.status = 'published'
    join public.course_offerings o on o.course_id = l.course_id and o.status = 'published'
    join public.enrollments e on e.offering_id = o.id and e.user_id = p_user and e.ended_at is null
    where l.id = p_lesson);
$$;
revoke all on function private.takes_lesson(uuid, uuid) from public, anon, authenticated;

create function public.delete_study_group_v1(p_group_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_group_member(p_group_id);
begin
  delete from private.study_groups where id = p_group_id and owner_id = u;
  if not found then
    perform private.raise_error('FORBIDDEN', 'Only the person who started the group can delete it.');
  end if;
  return private.envelope(jsonb_build_object('deleted', true));
end $$;

-- The lessons the student can put in a group, by course.
create function public.list_shareable_lessons_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_group_student();
begin
  return private.envelope(jsonb_build_object('courses', coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'code', c.code, 'title', c.title, 'lessons', x.lessons) order by c.code)
    from (select l.course_id, jsonb_agg(jsonb_build_object('id', l.id, 'title', v.title) order by m.position, l.position) as lessons
      from public.lessons l
      join public.modules m on m.id = l.module_id
      join public.lesson_versions v on v.lesson_id = l.id and v.status = 'published'
      where l.course_id in (select o.course_id from public.enrollments e join public.course_offerings o on o.id = e.offering_id
        where e.user_id = u and e.ended_at is null and o.status = 'published')
      group by l.course_id) x
    join public.courses c on c.id = x.course_id), '[]'::jsonb)));
end $$;

-- The same post function as before, with one more thing a post can carry.
drop function public.create_study_group_post_v1(uuid, text, uuid, uuid);
create function public.create_study_group_post_v1(p_group_id uuid, p_body text, p_material_id uuid, p_request_key uuid, p_lesson_id uuid default null) returns jsonb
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
  -- One of Senns' own lessons, from a course the writer is taking.
  if p_lesson_id is not null then
    if p_material_id is not null then perform private.raise_error('VALIDATION_FAILED', 'Share one lesson at a time.'); end if;
    if not private.takes_lesson(u, p_lesson_id) then
      perform private.raise_error('NOT_FOUND', 'You can only share lessons from your own courses.');
    end if;
  end if;
  if (select count(*) from private.study_group_posts where author_id = u
      and (created_at at time zone 'Africa/Lagos')::date = private.lagos_date()) >= 10 then
    perform private.raise_error('RATE_LIMITED', 'You have used your 10 posts for today.');
  end if;
  insert into private.study_group_posts(group_id, author_id, body, material_id, has_material, lesson_id, request_key)
  values (p_group_id, u, v_body, p_material_id, p_material_id is not null, p_lesson_id, p_request_key) returning id into v_id;
  return private.envelope(jsonb_build_object('id', v_id), p_request_key);
end $$;

create or replace function public.list_study_group_posts_v1(p_group_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_group_member(p_group_id);
begin
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id, 'body', x.body, 'at', x.created_at, 'name', x.display_name,
      'avatar_path', x.avatar_path, 'mine', x.author_id = u, 'has_material', x.has_material, 'material', x.title,
      'questions', x.question_count,
      'lesson', (select jsonb_build_object('id', l.lesson_id, 'title', v.title, 'course_code', c.code, 'can_open', private.takes_lesson(u, l.lesson_id))
        from (select x.lesson_id) l join public.lessons s on s.id = l.lesson_id join public.courses c on c.id = s.course_id
        join public.lesson_versions v on v.lesson_id = s.id and v.status = 'published')) order by x.created_at desc)
    from (select f.*, p.display_name, p.avatar_path, m.title, jsonb_array_length(m.questions) as question_count
      from private.study_group_posts f join public.profiles p on p.id = f.author_id and p.deactivated_at is null
      left join private.my_materials m on m.id = f.material_id
      where f.group_id = p_group_id and f.state = 'live'
        and not exists (select 1 from private.study_group_reports r where r.post_id = f.id and r.reporter_id = u)
        and not exists (select 1 from public.friendships b where b.user_low = least(u, f.author_id)
          and b.user_high = greatest(u, f.author_id) and b.state = 'blocked')
      order by f.created_at desc limit 50) x), '[]'::jsonb)));
end $$;

revoke all on function public.delete_study_group_v1(uuid), public.list_shareable_lessons_v1(),
  public.create_study_group_post_v1(uuid, text, uuid, uuid, uuid) from public, anon;
grant execute on function public.delete_study_group_v1(uuid), public.list_shareable_lessons_v1(),
  public.create_study_group_post_v1(uuid, text, uuid, uuid, uuid) to authenticated;

commit;
