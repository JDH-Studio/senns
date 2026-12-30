-- Swipe true or false completion awards. This migration is intentionally not applied here.
create table private.swipe_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid,
  level integer not null check(level between 1 and 40),
  created_at timestamptz not null default now()
);

-- PostgreSQL treats NULLs as distinct in ordinary unique constraints; general rounds
-- use the zero UUID internally so they also award only once per learner and round.
create unique index swipe_completions_unique on private.swipe_completions(user_id, coalesce(course_id, '00000000-0000-0000-0000-000000000000'::uuid), level);

create function public.finish_swipe_v1(p_id uuid, p_course_id uuid, p_level integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); inserted integer;
begin
  if p_id is null or p_level is null or p_level < 1 or p_level > 40 then
    perform private.raise_error('VALIDATION_FAILED','Invalid Swipe result.');
  end if;
  if p_course_id is not null and not authz.is_enrolled_in_course(p_course_id) then perform private.raise_error('NOT_ENROLLED'); end if;
  insert into private.swipe_completions(user_id,course_id,level) values(u,p_course_id,p_level)
  on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted=1 then
    perform private.award_points(u,'puzzle_complete','swipe',p_id,'swipe:'||coalesce(p_course_id::text,'general')||':'||p_level::text,10);
  end if;
  return jsonb_build_object('saved',true);
end $$;
revoke all on function public.finish_swipe_v1(uuid,uuid,integer) from public,anon;
grant execute on function public.finish_swipe_v1(uuid,uuid,integer) to authenticated;
