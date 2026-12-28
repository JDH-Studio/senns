-- Pairs made from the student's own courses: a term on one card, its meaning on the other.
-- Like Word hunt, the levels are made from the published lessons when opened. Only the finished ones are kept.
alter table private.course_word_hunts add column pairs_cleared smallint[] not null default '{}';

create or replace function public.get_word_hunt_courses_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid := private.require_user();
begin
 return coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'code',c.code,'title',c.title,
 'lessons',(select count(*) from public.lessons l join public.lesson_versions v on v.lesson_id=l.id and v.status='published' where l.course_id=c.id),
 'cleared',coalesce(to_jsonb(h.cleared),'[]'::jsonb),
 'pairs_cleared',coalesce(to_jsonb(h.pairs_cleared),'[]'::jsonb)) order by c.code)
 from public.courses c left join private.course_word_hunts h on h.user_id=u and h.course_id=c.id where private.takes_course(u,c.id)),'[]'::jsonb);
end $$;

-- Marks a level of course Pairs finished. XP is paid once for each course and level, and it counts for the daily streak.
create function public.finish_course_pairs_v1(p_id uuid,p_course_id uuid,p_level integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := private.require_user(); done smallint[]; lessons integer;
begin
 if p_id is null or p_course_id is null or p_level is null or p_level<1 or p_level>40 then perform private.raise_error('VALIDATION_FAILED','Invalid level.'); end if;
 if not private.takes_course(u,p_course_id) then perform private.raise_error('NOT_ENROLLED'); end if;
 select count(*) into lessons from public.lessons l join public.lesson_versions v on v.lesson_id=l.id and v.status='published' where l.course_id=p_course_id;
 if p_level>lessons*8 then perform private.raise_error('VALIDATION_FAILED','Invalid level.'); end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,1709));
 if (select count(*) from public.activity_events where user_id=u and kind='puzzle_completed' and created_at>now()-interval '1 minute' and source_id<>p_id)>=6 then
 perform private.raise_error('RATE_LIMITED','Please wait before finishing another game.'); end if;
 insert into private.course_word_hunts(user_id,course_id,pairs_cleared) values(u,p_course_id,array[p_level::smallint])
 on conflict(user_id,course_id) do update set updated_at=now(),
 pairs_cleared=case when p_level=any(course_word_hunts.pairs_cleared) then course_word_hunts.pairs_cleared else array_append(course_word_hunts.pairs_cleared,p_level::smallint) end
 returning pairs_cleared into done;
 insert into public.activity_events(user_id,kind,source_id,local_date) values(u,'puzzle_completed',p_id,private.lagos_date()) on conflict do nothing;
 perform private.award_points(u,'puzzle_complete','puzzle',p_id,'puzzle:course-pairs:'||p_course_id::text||':'||p_level::text,10);
 return jsonb_build_object('cleared',to_jsonb(done));
end $$;
revoke all on function public.finish_course_pairs_v1(uuid,uuid,integer) from public,anon;
grant execute on function public.finish_course_pairs_v1(uuid,uuid,integer) to authenticated;
