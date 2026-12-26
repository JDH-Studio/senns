-- The live database was running the body from 20261028000200 (min(uuid) does not exist in Postgres 17),
-- so the push worker failed on every run between 08:00 and 20:00. Restore the fresh rotation from
-- 20261028002200, choose for up to 40 students in one query per run, and keep a failure here from blocking other pushes.
begin;

create or replace function private.prepare_daily_questions(p_now timestamptz default now())
returns integer language plpgsql security definer set search_path='' as $$
declare p record; n integer:=0; v_key text; v_started timestamptz:=clock_timestamp();
begin
 for p in
  with people as (
   select u.id,coalesce(pref.timezone,'Africa/Lagos') as timezone,p_now at time zone coalesce(pref.timezone,'Africa/Lagos') as local_now
   from public.profiles u left join private.notification_preferences pref on pref.user_id=u.id
   where u.deactivated_at is null and coalesce(pref.academic,true)
  ), slots as (
   select id,timezone,local_now::date as day,floor((extract(hour from local_now)-8)/4)::integer as slot from people
  ), due as materialized (
   select s.* from slots s where s.slot between 0 and 2
   and not exists(select 1 from public.notifications x where x.event_key='daily_questions:'||s.id||':'||s.day||':'||s.slot)
   and exists(select 1 from public.enrollments e join public.course_offerings o on o.id=e.offering_id and o.status='published'
    where e.user_id=s.id and e.ended_at is null)
   -- A small batch keeps each run short. The order changes every run, so nobody is left out for long.
   order by md5(s.id::text||p_now::text) limit 40
  ), courses as materialized (
   select distinct d.id as user_id,o.course_id from due d
   join public.enrollments e on e.user_id=d.id and e.ended_at is null
   join public.course_offerings o on o.id=e.offering_id and o.status='published'
  ), pool as materialized (
   select distinct q.id as question_id,q.course_id,v.id,v.prompt,
    md5(regexp_replace(lower(btrim(v.prompt)),'[[:space:][:punct:]]+','','g')) as fingerprint
   from public.question_versions v join public.questions q on q.id=v.question_id
   join public.assessment_questions aq on aq.question_version_id=v.id
   join public.assessment_versions av on av.id=aq.assessment_version_id and av.status='published'
   join public.assessments a on a.id=av.assessment_id and a.course_id=q.course_id
   where v.status='published' and q.pool='learning' and btrim(v.prompt)<>''
   and q.course_id in(select course_id from courses)
  ), eligible as (
   select c.user_id,x.question_id,x.course_id,x.id,x.fingerprint from courses c join pool x on x.course_id=c.course_id
   where not exists(select 1 from private.daily_question_history h where h.user_id=c.user_id and h.question_id=x.question_id)
   and not exists(select 1 from private.daily_question_history h where h.user_id=c.user_id and h.prompt_fingerprint=x.fingerprint)
  ), canonical as (
   select distinct on(user_id,fingerprint) * from eligible order by user_id,fingerprint,question_id,id
  ), one_version as (
   select distinct on(user_id,question_id) * from canonical order by user_id,question_id,id
  ), by_course as (
   select o.*,d.day,d.slot,row_number() over(partition by o.user_id,o.course_id order by md5(o.user_id::text||d.day::text||d.slot::text||o.id::text)) as course_rank
   from one_version o join due d on d.id=o.user_id
  ), ranked as (
   select *,row_number() over(partition by user_id order by course_rank,md5(user_id::text||day::text||slot::text||course_id::text),id) as pick
   from by_course where course_rank<=3
  )
  select d.id,d.timezone,d.day,d.slot,
   jsonb_agg(r.id order by r.course_rank,r.course_id,r.id) as ids,
   string_agg(left(x.prompt,180),E'\n\n' order by r.course_rank,r.course_id,r.id) as bodies,
   jsonb_agg(jsonb_build_object('question_id',r.question_id,'fingerprint',r.fingerprint)) as fingerprints
  from ranked r join due d on d.id=r.user_id join pool x on x.id=r.id
  where r.pick<=3
  group by d.id,d.timezone,d.day,d.slot
 loop
  -- The API allows 8 seconds. Anyone left over is picked up by the next run, a minute later.
  exit when clock_timestamp()>v_started+interval '4 seconds';
  v_key:='daily_questions:'||p.id||':'||p.day||':'||p.slot;
  perform pg_advisory_xact_lock(hashtextextended('daily-questions:'||p.id,0));
  if exists(select 1 from public.notifications where event_key=v_key) then continue; end if;
  -- Send only fresh items. A small/exhausted pool must never force a repeat.
  perform private.notification_event(p.id,'daily_questions',p.bodies,'/study',v_key,'academic',
   jsonb_build_object('date',p.day,'slot',p.slot,'question_ids',p.ids),
   ((p.day+time '08:00')+make_interval(hours=>(p.slot+1)*4)) at time zone p.timezone,
   case when jsonb_array_length(p.ids)=1 then '1 fresh question for you' else jsonb_array_length(p.ids)::text||' fresh questions for you' end);
  -- Only a notification that was really created uses up its questions.
  if exists(select 1 from public.notifications where event_key=v_key) then
   insert into private.daily_question_history(user_id,question_id,prompt_fingerprint,first_sent_at)
   select p.id,(item->>'question_id')::uuid,item->>'fingerprint',p_now from jsonb_array_elements(p.fingerprints) item
   on conflict do nothing;
   n:=n+1;
  end if;
 end loop;
 return n;
end $$;
revoke all on function private.prepare_daily_questions(timestamptz) from public,anon,authenticated;

create or replace function public.prepare_push_batch_v1()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; v_daily integer;
begin
 result:=public.prepare_push_batch_before_daily_questions();
 -- Daily questions are optional extras: if they fail, every other notification still goes out.
 begin
  v_daily:=private.prepare_daily_questions();
 exception when others then
  raise warning 'Daily questions failed (%): %',sqlstate,sqlerrm;
  return result||jsonb_build_object('daily_questions',0,'daily_questions_error',sqlstate);
 end;
 return result||jsonb_build_object('daily_questions',v_daily);
end $$;
revoke all on function public.prepare_push_batch_v1() from public,anon,authenticated;
grant execute on function public.prepare_push_batch_v1() to service_role;

commit;
