-- Approving a new lesson queues one notification for every enrolled student, even while notifications are paused.
-- A whole folder can hold hundreds of lessons, so lessons from folders are marked as already announced.
begin;
create function private.quiet_folder_lessons() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into private.lesson_notification_publications (lesson_id)
  select unnest(new.lesson_ids) on conflict do nothing;
  return new;
end;
$$;
revoke all on function private.quiet_folder_lessons() from public, anon, authenticated;
create trigger quiet_folder_lessons after update of status on private.folder_uploads
  for each row when (new.status = 'done') execute function private.quiet_folder_lessons();
insert into private.lesson_notification_publications (lesson_id)
select l.id from private.folder_uploads f join public.lessons l on l.id = any (f.lesson_ids) where f.status = 'done'
on conflict do nothing;
commit;
