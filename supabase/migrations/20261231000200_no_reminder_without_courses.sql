-- A streak reminder asks for a lesson or practice, so it only goes to students who have a course.
begin;
do $migration$
declare d text; anchor text:=$a$and private.push_allowed(pref.user_id)$a$;
begin
  d:=pg_get_functiondef('private.prepare_streak_reminders(timestamptz)'::regprocedure);
  if position(anchor in d)=0 then raise exception 'Reminder anchor missing'; end if;
  execute replace(d,anchor,anchor||$r$
      and exists(select 1 from public.enrollments e where e.user_id=pref.user_id and e.ended_at is null)$r$);
end $migration$;
commit;
