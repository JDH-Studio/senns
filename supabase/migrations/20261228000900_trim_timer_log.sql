-- pg_cron writes a row for every run and never removes any. On 2026-12-28 that log was 280 of the 385 MB in the
-- live database, mostly from the sweep that runs every 5 seconds. Empty it now and once a day (00:20 in Lagos).
-- The log only says when timers ran; it holds no student or course content. TRUNCATE gives the space back at once.
begin;
set local lock_timeout = '5s';
truncate table cron.job_run_details;
select cron.schedule('senns-trim-timer-log', '20 23 * * *', $job$truncate table cron.job_run_details$job$);
commit;
