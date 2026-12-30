-- Completion XP for the four course arcade games. This migration is intentionally not applied here.
create table private.arcade_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null check(game in ('code-order','sort-it','bug-hunt','mini-crossword')),
  course_id uuid,
  level integer not null check(level between 1 and 40),
  created_at timestamptz not null default now()
);

create unique index arcade_completions_unique on private.arcade_completions(user_id, game, coalesce(course_id, '00000000-0000-0000-0000-000000000000'::uuid), level);

create function public.finish_arcade_v1(p_id uuid, p_game text, p_course_id uuid, p_level integer, p_score integer, p_total integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); inserted integer;
begin
  if p_id is null or p_game not in ('code-order','sort-it','bug-hunt','mini-crossword') or p_level is null or p_level < 1 or p_level > 40
    or p_score is null or p_total is null or p_total < 1 or p_score < 0 or p_score > p_total then
    perform private.raise_error('VALIDATION_FAILED','Invalid game result.');
  end if;
  if p_score * 2 < p_total then return jsonb_build_object('saved',false); end if;
  if p_course_id is not null and not authz.is_enrolled_in_course(p_course_id) then perform private.raise_error('NOT_ENROLLED'); end if;
  insert into private.arcade_completions(user_id,game,course_id,level) values(u,p_game,p_course_id,p_level) on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted=1 then perform private.award_points(u,'puzzle_complete',p_game,p_id,p_game||':'||coalesce(p_course_id::text,'general')||':'||p_level::text,10); end if;
  return jsonb_build_object('saved',true);
end $$;
revoke all on function public.finish_arcade_v1(uuid,text,uuid,integer,integer,integer) from public,anon;
grant execute on function public.finish_arcade_v1(uuid,text,uuid,integer,integer,integer) to authenticated;
