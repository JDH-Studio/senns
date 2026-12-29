create extension if not exists pgtap with schema extensions;
begin;
select plan(2);
select ok(
  (select prosrc not like '%study_reminder_followup%' from pg_proc where oid='private.prepare_streak_reminders(timestamptz)'::regprocedure),
  'there is no second streak reminder in a day');
select ok(
  (select prosrc like '%r.pick<=1%' from pg_proc where oid='private.prepare_daily_questions(timestamptz)'::regprocedure),
  'a daily question notification carries one question');
select * from finish();
rollback;
