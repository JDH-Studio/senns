begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
\ir ../helpers/legal-fixtures.inc

select set_config('t.student','90000000-0000-4000-8000-000000000001',true);
insert into private.notification_preferences(user_id,academic) select id,false from public.profiles on conflict(user_id) do update set academic=false;
update private.notification_preferences set academic=true,timezone='UTC' where user_id=current_setting('t.student')::uuid;
delete from private.daily_question_history where user_id=current_setting('t.student')::uuid;
delete from public.notifications where user_id=current_setting('t.student')::uuid;

select is(private.prepare_daily_questions(((now() at time zone 'UTC')::date+time '09:00')::text::timestamptz),1,'one daily question notification in the morning');
select is(private.prepare_daily_questions(((now() at time zone 'UTC')::date+time '13:00')::text::timestamptz),0,'none again at midday');
select is(private.prepare_daily_questions(((now() at time zone 'UTC')::date+time '17:00')::text::timestamptz),0,'none again in the afternoon');
select is((select count(*)::int from public.notifications where user_id=current_setting('t.student')::uuid and kind='daily_questions'),1,'one a day');

select ok((select prosrc ~ 'last_wake_at ?= ?clock_timestamp\(\) where singleton' from pg_proc where oid='private.wake_push_worker()'::regprocedure),'push wake update has a WHERE');
select ok((select prosrc ~ 'last_wake_at = clock_timestamp\(\) where singleton' from pg_proc where oid='private.wake_registration_welcome_worker()'::regprocedure),'welcome wake update has a WHERE');

-- 40 welcome emails in a day, then the rest wait.
update private.welcome_email_events set state='sent', claimed_at=null;
insert into private.welcome_email_events(user_id) select id from public.profiles on conflict do nothing;
update private.welcome_email_events set state='pending', attempts=0, next_attempt_at=now();
select ok((select count(*) from public.claim_registration_welcome_emails_v1())>0,'pending welcome emails are claimed');
insert into private.engagement_email_jobs(user_id,kind,episode,claimed_at) select current_setting('t.student')::uuid,'streak','cap-'||g,now() from generate_series(1,30) g;
select is((select count(*)::int from public.claim_engagement_emails_v1()),0,'no reminder beyond the daily cap');
-- With 45 new sign-ups waiting, one day sends 40: two runs of 20, then nothing.
update private.welcome_email_events set state='sent', claimed_at=null;
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at)
select ('91000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid,'authenticated','authenticated','cap'||g||'@example.test',now(),'{}','{}',now() from generate_series(1,45) g;
insert into public.profiles(id,display_name) select id,'Cap' from auth.users where email like 'cap%@example.test' on conflict do nothing;
insert into private.welcome_email_events(user_id) select id from auth.users where email like 'cap%@example.test' on conflict do nothing;
update private.welcome_email_events set state='pending',attempts=0,next_attempt_at=now() where user_id::text like '91000000%';
select is((select count(*)::int from public.claim_registration_welcome_emails_v1()),20,'first run takes 20');
select is((select count(*)::int from public.claim_registration_welcome_emails_v1()),20,'second run takes 20');
select is((select count(*)::int from public.claim_registration_welcome_emails_v1()),0,'the rest wait for tomorrow');

select * from finish();
rollback;
