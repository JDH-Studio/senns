begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select set_config('t.student','90000000-0000-4000-8000-000000000001',true);
select set_config('t.nine',((now() at time zone 'UTC')::date+time '09:00')::text||'+00',true);
insert into private.notification_preferences(user_id,academic) select id,false from public.profiles on conflict(user_id) do update set academic=false;
update private.notification_preferences set academic=true,timezone='UTC' where user_id=current_setting('t.student')::uuid;
delete from private.daily_question_history where user_id=current_setting('t.student')::uuid;
delete from public.notifications where user_id=current_setting('t.student')::uuid;

select ok((select prosrc !~ '\mmin\(' from pg_proc where oid='private.prepare_daily_questions(timestamptz)'::regprocedure),'does not use min(uuid), which Postgres 17 lacks');

-- A pause that discards every new notification must not use up anyone's questions.
create function pg_temp.discard() returns trigger language plpgsql as $$ begin return null; end $$;
create trigger aaa_test_pause before insert on public.notifications for each row execute function pg_temp.discard();
select is(private.prepare_daily_questions(current_setting('t.nine')::timestamptz),0,'nothing is prepared while notifications are paused');
select is((select count(*)::int from public.notifications where user_id=current_setting('t.student')::uuid),0,'no inbox row while paused');
select is((select count(*)::int from private.daily_question_history where user_id=current_setting('t.student')::uuid),0,'no question is marked as used while paused');
drop trigger aaa_test_pause on public.notifications;
select is(private.prepare_daily_questions(current_setting('t.nine')::timestamptz),1,'the same slot is still delivered once the pause ends');
select ok((select count(*) between 1 and 3 from private.daily_question_history where user_id=current_setting('t.student')::uuid),'delivered questions are remembered');
select is(private.prepare_daily_questions(((now() at time zone 'UTC')::date+time '21:00')::text::timestamptz),0,'nothing outside the daily windows');

-- A failure in daily questions must not hold back other notifications.
create or replace function private.prepare_daily_questions(p_now timestamptz default now()) returns integer language plpgsql security definer set search_path='' as $$ begin raise exception 'broken on purpose'; end $$;
insert into private.notification_recipients(event_key,user_id,kind,title,body,target,category,context)
values('test_isolation',current_setting('t.student')::uuid,'announcement','Test','Other notification','/home','announcement','{}');
select is(public.prepare_push_batch_v1()->>'daily_questions_error','P0001','the failure is reported, not raised');
select is((select count(*)::int from public.notifications where event_key='test_isolation:'||current_setting('t.student')),1,'other notifications are still prepared');
select ok(not has_function_privilege('authenticated','public.prepare_push_batch_v1()','execute') and has_function_privilege('service_role','public.prepare_push_batch_v1()','execute'),'only the worker may run the batch');

select * from finish();
rollback;
