-- @CODE@: @N@ lessons and one exam question set. All or nothing. Sends no notifications.
-- Records the owner's written approval of each lesson in the review queue, with a note that says how it was given.
-- Stops by itself if these lessons or the question set is already there.
do $body$
declare v_admin uuid; v_course uuid; v_uni uuid; v_import jsonb; v_item jsonb; v_row private.past_paper_bank; v_before bigint; v_doc jsonb;
begin
  select id into v_course from public.courses where code='@CODE@';
  if v_course is null then raise exception '@CODE@ was not found'; end if;
  if exists(@GUARD@) then raise exception '@CODE@ already has these lessons. Nothing was changed.'; end if;
  if exists(select 1 from private.past_paper_bank where id='@PID@') then raise exception 'The exam questions are already there. Nothing was changed.'; end if;
  select user_id into v_admin from public.user_roles where role='admin' order by user_id limit 1;
  select o.university_id into v_uni from public.course_offerings o join public.universities u on u.id=o.university_id where o.course_id=v_course order by (u.slug='adeleke-university-ede-osun-state') desc limit 1;
  perform set_config('request.jwt.claim.sub',v_admin::text,true);
  perform set_config('request.jwt.claim.role','authenticated',true);
  perform set_config('request.jwt.claims',json_build_object('sub',v_admin::text,'role','authenticated','aal','aal1')::text,true);
  select count(*) into v_before from private.notification_recipients;
  v_import:=public.admin_import_lessons_v1($senns$@LESSONS@$senns$::jsonb,false,gen_random_uuid());
  if (v_import->>'imported')::boolean is distinct from true then raise exception 'Lessons were not accepted: %',v_import->'errors'; end if;
  -- Marks the lessons as already announced, so publishing them queues no notification now or later.
  insert into private.lesson_notification_publications(lesson_id) select v.lesson_id from jsonb_array_elements(v_import->'created') c join public.lesson_versions v on v.id=(c->>'lesson_version_id')::uuid on conflict do nothing;
  for v_item in select value from jsonb_array_elements(v_import->'created') loop
    perform public.admin_editorial_mutate_v1('lesson_version',(v_item->>'lesson_version_id')::uuid,
      (select editorial_revision from public.lesson_versions where id=(v_item->>'lesson_version_id')::uuid),'approve',
      jsonb_build_object('note','Approved by the owner in writing, not opened one by one in the review queue. Drafted by Codex from the national curriculum and passed automated checks.'),gen_random_uuid());
    perform public.admin_publish_v1('lesson_version',(v_item->>'lesson_version_id')::uuid,gen_random_uuid());
  end loop;
  v_doc:=$senns$@PAPER@$senns$::jsonb;
  v_row:=jsonb_populate_record(null::private.past_paper_bank,public.admin_mutate_past_paper_v1('save','@PID@',0,v_uni,v_course,'{}',v_doc));
  perform public.admin_mutate_past_paper_v1('publish','@PID@',v_row.revision,v_uni,v_course,'{}',v_doc);
  if (select count(*) from private.notification_recipients)<>v_before then raise exception 'A notification was queued, so everything was undone.'; end if;
end $body$;
select (select count(*) from public.lesson_versions v join public.lessons l on l.id=v.lesson_id join public.courses c on c.id=l.course_id where c.code='@CODE@' and v.status='published') as lessons,
 (select jsonb_array_length(v.document->'questions') from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision where b.id='@PID@') as questions,
 pg_size_pretty(pg_database_size(current_database())) as database_size;
