-- Word hunt made from each student's own courses. The puzzles are built from published lessons when they are opened,
-- so no puzzle is stored: only one small row per student and course, with the rounds they have finished.
create table private.course_word_hunts (
 user_id uuid not null references public.profiles(id) on delete cascade,
 course_id uuid not null references public.courses(id) on delete cascade,
 cleared smallint[] not null default '{}',
 updated_at timestamptz not null default now(),
 primary key(user_id,course_id)
);
alter table private.course_word_hunts enable row level security;
revoke all on private.course_word_hunts from public,anon,authenticated;

create function private.takes_course(p_user uuid,p_course uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.enrollments e join public.course_offerings o on o.id=e.offering_id
 where e.user_id=p_user and e.ended_at is null and o.course_id=p_course and o.status='published') $$;
revoke all on function private.takes_course(uuid,uuid) from public,anon,authenticated;

-- The student's courses, how many lessons each has, and the rounds already finished.
create function public.get_word_hunt_courses_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid := private.require_user();
begin
 return coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'code',c.code,'title',c.title,
 'lessons',(select count(*) from public.lessons l join public.lesson_versions v on v.lesson_id=l.id and v.status='published' where l.course_id=c.id),
 'cleared',coalesce((select to_jsonb(h.cleared) from private.course_word_hunts h where h.user_id=u and h.course_id=c.id),'[]'::jsonb)) order by c.code)
 from public.courses c where private.takes_course(u,c.id)),'[]'::jsonb);
end $$;

-- The lesson text a puzzle is made from. Only what the student can already read in the course.
create function public.get_word_hunt_lessons_v1(p_course_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid := private.require_user();
begin
 if p_course_id is null or not private.takes_course(u,p_course_id) then perform private.raise_error('NOT_ENROLLED'); end if;
 return coalesce((select jsonb_agg(jsonb_build_object('title',v.title,'module',m.title,'flashcards',v.flashcards,
 'blocks',coalesce((select jsonb_agg(b.value order by b.n) from jsonb_array_elements(v.blocks) with ordinality b(value,n) where b.value->>'type' in ('paragraph','callout','list','checkpoint')),'[]'::jsonb)) order by m.position,l.position)
 from public.lessons l join public.modules m on m.id=l.module_id join public.lesson_versions v on v.lesson_id=l.id and v.status='published'
 where l.course_id=p_course_id),'[]'::jsonb);
end $$;

-- Marks a round finished. XP is paid once for each course and round, and it counts for the daily streak.
create function public.finish_word_hunt_v1(p_id uuid,p_course_id uuid,p_round integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := private.require_user(); done smallint[]; lessons integer;
begin
 if p_id is null or p_course_id is null or p_round is null or p_round<1 or p_round>40 then perform private.raise_error('VALIDATION_FAILED','Invalid round.'); end if;
 if not private.takes_course(u,p_course_id) then perform private.raise_error('NOT_ENROLLED'); end if;
 select count(*) into lessons from public.lessons l join public.lesson_versions v on v.lesson_id=l.id and v.status='published' where l.course_id=p_course_id;
 if p_round>lessons*8 then perform private.raise_error('VALIDATION_FAILED','Invalid round.'); end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,1709));
 if (select count(*) from public.activity_events where user_id=u and kind='puzzle_completed' and created_at>now()-interval '1 minute' and source_id<>p_id)>=6 then
 perform private.raise_error('RATE_LIMITED','Please wait before finishing another game.'); end if;
 insert into private.course_word_hunts(user_id,course_id,cleared) values(u,p_course_id,array[p_round::smallint])
 on conflict(user_id,course_id) do update set updated_at=now(),
 cleared=case when p_round=any(course_word_hunts.cleared) then course_word_hunts.cleared else array_append(course_word_hunts.cleared,p_round::smallint) end
 returning cleared into done;
 insert into public.activity_events(user_id,kind,source_id,local_date) values(u,'puzzle_completed',p_id,private.lagos_date()) on conflict do nothing;
 perform private.award_points(u,'puzzle_complete','puzzle',p_id,'puzzle:course-words:'||p_course_id::text||':'||p_round::text,10);
 return jsonb_build_object('cleared',to_jsonb(done));
end $$;
revoke all on function public.get_word_hunt_courses_v1(),public.get_word_hunt_lessons_v1(uuid),public.finish_word_hunt_v1(uuid,uuid,integer) from public,anon;
grant execute on function public.get_word_hunt_courses_v1(),public.get_word_hunt_lessons_v1(uuid),public.finish_word_hunt_v1(uuid,uuid,integer) to authenticated;
