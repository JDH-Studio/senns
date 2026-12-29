-- Publishing many lessons or practice sets at once must not spam students (John, 2026-12-29).
-- Every publishing route goes through private.notification_event, so the limit lives there.
begin;
create or replace function private.notification_event(p_user uuid,p_kind text,p_body text,p_target text,p_key text,p_category text,p_context jsonb default '{}',p_expiry timestamptz default(now()+interval '24 hours'),p_title text default 'Senns') returns void
language plpgsql security definer set search_path='' as $$
declare course uuid; summary_key text; today text:=(now() at time zone 'Africa/Lagos')::date::text; first_today boolean;
begin
 if p_kind='course_content' then
   select course_id into course from public.lessons where id=(p_context->>'lesson_id')::uuid;
   if course is null then select course_id into course from public.assessments where id=(p_context->>'assessment_id')::uuid; end if;
   if course is null then return; end if;
   insert into private.course_notification_events(user_id,event_key) values(p_user,p_key) on conflict do nothing;
   if not found then return; end if;
   -- One course update per student per day, whatever is published and however much.
   insert into private.course_notification_events(user_id,event_key) values(p_user,'day:'||today) on conflict do nothing;
   first_today:=found;
   if not first_today then
     select event_key into summary_key from public.notifications where user_id=p_user and kind='course_content'
       and (created_at at time zone 'Africa/Lagos')::date::text=today order by created_at desc limit 1;
     update public.notifications set read_at=null,context=context||jsonb_build_object('updates',coalesce((context->>'updates')::integer,1)+1)
       where event_key=summary_key;
     return;
   end if;
   insert into public.notifications(user_id,kind,title,body,safe_target,event_key,category,context,expires_at)
   select p_user,p_kind,'Senns · Course updates','New lessons and practice are available in your courses. Open Study to see them.',
     '/study',p_key,p_category,jsonb_build_object('course_id',course,'updates',1),p_expiry
   where exists(select 1 from public.profiles where id=p_user and deactivated_at is null)
   on conflict(event_key) do nothing;
   return;
 end if;
 insert into public.notifications(user_id,kind,title,body,safe_target,event_key,category,context,expires_at)
 select p_user,p_kind,p_title,p_body,p_target,p_key,p_category,p_context,p_expiry
 where exists(select 1 from public.profiles where id=p_user and deactivated_at is null)
 on conflict(event_key) do nothing;
end $$;
-- Anyone who already had a course update today gets no second one.
insert into private.course_notification_events(user_id,event_key)
select distinct user_id,'day:'||(now() at time zone 'Africa/Lagos')::date::text from public.notifications
where kind='course_content' and (created_at at time zone 'Africa/Lagos')::date=(now() at time zone 'Africa/Lagos')::date
on conflict do nothing;
commit;
