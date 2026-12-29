-- Before notifications and emails are switched back on:
-- daily questions once a day, no UPDATE without WHERE in the worker wake-ups (the API refuses it),
-- and a daily cap on emails so sign-up codes and password resets keep room in the free email quota.
begin;

create or replace function private.wake_push_worker() returns void language plpgsql security definer set search_path='' as $$
declare endpoint text; secret text;
begin
 if not pg_try_advisory_xact_lock(hashtextextended('scholau.push.wake',0)) then return; end if;
 if exists(select 1 from private.push_control where last_wake_at>clock_timestamp()-interval '2 seconds') then return; end if;
 select decrypted_secret into endpoint from vault.decrypted_secrets where name='push_worker_url' limit 1;
 select decrypted_secret into secret from vault.decrypted_secrets where name='push_worker_secret' limit 1;
 if endpoint is null or secret is null then return; end if;
 perform net.http_post(url:=endpoint,headers:=jsonb_build_object('Content-Type','application/json','x-push-worker-secret',secret),body:='{}'::jsonb,timeout_milliseconds:=60000);
 update private.push_control set last_wake_at=clock_timestamp() where singleton;
exception when others then
 raise warning 'Push wake failed; scheduled recovery will retry';
end $$;

create or replace function private.wake_registration_welcome_worker() returns void
language plpgsql security definer set search_path = '' as $$
declare endpoint text; secret text;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('scholau.registration-welcome.wake', 0)) then return; end if;
  if exists (
    select 1 from private.registration_welcome_control
    where last_wake_at > clock_timestamp() - interval '2 seconds'
  ) then return; end if;

  select decrypted_secret into endpoint
  from vault.decrypted_secrets where name = 'registration_welcome_worker_url';
  select decrypted_secret into secret
  from vault.decrypted_secrets where name = 'welcome_email_webhook_secret';
  if endpoint is null or secret is null then return; end if;

  perform net.http_post(
    url := endpoint,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-welcome-webhook-secret', secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  update private.registration_welcome_control set last_wake_at = clock_timestamp() where singleton;
exception when others then
  raise warning 'Registration welcome wake failed; scheduled recovery will retry';
end $$;

alter table private.welcome_email_events add column if not exists claimed_at timestamptz;
alter table if exists private.engagement_email_jobs add column if not exists claimed_at timestamptz;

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
   select id,timezone,local_now::date as day,case when extract(hour from local_now) between 8 and 19 then 0 end as slot from people
  ), due as materialized (
   select s.* from slots s where s.slot = 0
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
   (p.day+time '20:00') at time zone p.timezone,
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

create or replace function public.claim_registration_welcome_emails_v1()
returns table (id uuid, audience text, email text, display_name text, attempt integer)
language plpgsql security definer set search_path = '' as $$
declare room integer;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('scholau.registration-welcome.claim', 0)) then return; end if;
  -- At most 40 welcome emails in 24 hours. The rest wait; the newest sign-ups go first.
  select greatest(0, least(20, 40 - count(*)))::integer into room
  from private.welcome_email_events c where c.claimed_at > now() - interval '24 hours';

  return query
  with due as (
    select e.user_id
    from private.welcome_email_events e
    join auth.users u on u.id = e.user_id
    join public.profiles p on p.id = e.user_id
    where e.state = 'pending'
      and e.next_attempt_at <= now()
      and e.attempts < 3
      and u.email_confirmed_at is not null
      and nullif(btrim(u.email), '') is not null
      and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
      and p.deactivated_at is null
    order by u.created_at desc, e.user_id
    limit room
    for update of e skip locked
  ), updated as (
    update private.welcome_email_events e set
      attempts = e.attempts + 1,
      claimed_at = now(),
      next_attempt_at = now() + interval '10 minutes'
    from due where e.user_id = due.user_id and e.state = 'pending'
    returning e.user_id, e.attempts
  )
  select
    u.id,
    case when exists (
      select 1 from public.user_roles r where r.user_id = u.id and r.role = 'lecturer'
    ) then 'lecturer' else 'student' end,
    u.email::text,
    coalesce(nullif(btrim(p.display_name), ''), 'User')::text,
    updated.attempts
  from updated
  join auth.users u on u.id = updated.user_id
  join public.profiles p on p.id = u.id;
end $$;

create or replace function public.claim_engagement_emails_v1()
returns table (id uuid, kind text, email text, attempt integer)
language plpgsql security definer set search_path = '' as $$
declare room integer;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('scholau.engagement-email.claim', 0)) then return; end if;
  -- At most 30 reminder emails in 24 hours. Reminders left over expire unsent.
  select greatest(0, least(20, 30 - count(*)))::integer into room
  from private.engagement_email_jobs c where c.claimed_at > now() - interval '24 hours';

  insert into private.engagement_email_jobs(user_id, kind, episode)
  select c.user_id, c.kind, c.episode
  from private.engagement_email_candidates(now()) c
  where not exists (
    select 1 from private.engagement_email_jobs j
    where j.user_id = c.user_id and j.kind = c.kind and j.episode = c.episode
  )
  order by c.kind, c.user_id limit 40
  on conflict do nothing;

  return query
  with candidates as materialized (select * from private.engagement_email_candidates(now())),
  due as (
    select j.id, (
      j.expires_at > now() and j.attempts < 3 and exists (
        select 1 from candidates c where c.user_id = j.user_id and c.kind = j.kind and c.episode = j.episode
      )
    ) as eligible
    from private.engagement_email_jobs j
    where j.state = 'pending' and j.next_attempt_at <= now()
    order by j.next_attempt_at, j.id limit room
    for update of j skip locked
  ), updated as (
    update private.engagement_email_jobs j set
      state = case when due.eligible then 'pending'
                   when j.expires_at <= now() or j.attempts >= 3 then 'failed'
                   else 'skipped' end,
      attempts = j.attempts + case when due.eligible then 1 else 0 end,
      claimed_at = case when due.eligible then now() else j.claimed_at end,
      next_attempt_at = now() + interval '10 minutes'
    from due where j.id = due.id
    returning j.id, j.kind, j.user_id, j.attempts, j.state
  )
  select j.id, j.kind, u.email::text, j.attempts
  from updated j join auth.users u on u.id = j.user_id where j.state = 'pending';
end $$;

commit;
