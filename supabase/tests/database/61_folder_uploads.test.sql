-- Whole-folder uploads: administrators only, no overwriting, a file's lessons all together, drafts only.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated')::text,true);
end $$;
create function pg_temp.start(ch text, title text, lessons integer, rights text default 'I have the right to publish this.', bytes bigint default 1000) returns jsonb language sql as $$
  select public.admin_begin_folder_file_v1(current_setting('f.offering')::uuid,repeat(ch,64),title||'.pdf',12,title,rights,lessons,bytes);
$$;
create function pg_temp.lesson(title text, path text) returns jsonb language sql as $$
  select jsonb_build_object('course_code','WRONG','module_position',1,'lesson_position',1,'title',title,'objective','Read it.','estimated_minutes',5,
    'blocks',jsonb_build_array(jsonb_build_object('type','paragraph','text','The file''s own words.'),jsonb_build_object('type','image','path',path,'alt','Page 1')),
    'source_reference','Atoms.pdf, pages 1 to 6');
$$;
create function pg_temp.path(file jsonb, lesson integer) returns text language sql as $$
  select (file->>'course_id')||'/'||(file->'lesson_ids'->>(lesson-1))||'/page-1.webp';
$$;
grant execute on all functions in schema pg_temp to authenticated;

select set_config('f.student','90000000-0000-4000-8000-000000000001',true);
select set_config('f.admin','90000000-0000-4000-8000-000000000002',true);
select set_config('f.offering','20000000-0000-4000-8000-000000000002',true);
select set_config('f.course',(select course_id::text from public.course_offerings where id=current_setting('f.offering')::uuid),true);
select set_config('f.last',(select coalesce(max(position),0)::text from public.modules where course_id=current_setting('f.course')::uuid),true);
create temp table before_lessons as select id,status,title,version from public.lesson_versions;
create temp table before_modules as select id,title,position from public.modules;
create temp table before_notes as select count(*) n from public.notifications;

select pg_temp.login(current_setting('f.student')::uuid);
set local role authenticated;
select throws_like($$select pg_temp.start('a','Atoms',2)$$,'%FORBIDDEN%','a student cannot start a file');
select throws_like($$select public.admin_finish_folder_file_v1(gen_random_uuid(),'[]',0)$$,'%FORBIDDEN%','a student cannot save lessons');
select throws_like($$select public.admin_list_folder_uploads_v1()$$,'%FORBIDDEN%','a student cannot see the list');
select throws_like($$select public.admin_known_folder_files_v1('{}')$$,'%FORBIDDEN%','a student cannot look files up');
select throws_ok($$select * from private.folder_uploads$$,'42501',null,'the records are private');
reset role;

select pg_temp.login(current_setting('f.admin')::uuid);
set local role authenticated;
select throws_like($$select pg_temp.start('a','Atoms',2,'yes')$$,'%VALIDATION_FAILED%','the right to use the file must be confirmed');
select throws_like($$select pg_temp.start('a','Atoms',2,bytes=>9000000001)$$,'%VALIDATION_FAILED%','nothing is sent past the free storage');
select set_config('f.a',pg_temp.start('a','Atoms',3)::text,true);
select is(pg_temp.start('a','Atoms',2)->'lesson_ids',(current_setting('f.a')::jsonb->'lesson_ids')-2,'a second try keeps its ids');
select is(jsonb_array_length(public.admin_known_folder_files_v1(array[repeat('a',64)])->'items'),0,'an unfinished file is sent again');
select throws_like($$select public.admin_finish_folder_file_v1((current_setting('f.a')::jsonb->>'id')::uuid,jsonb_build_array(pg_temp.lesson('One',pg_temp.path(current_setting('f.a')::jsonb,1))),9)$$,
  '%VALIDATION_FAILED%','every planned lesson must be there');
select throws_like($$select public.admin_finish_folder_file_v1((current_setting('f.a')::jsonb->>'id')::uuid,jsonb_build_array(
  pg_temp.lesson('One',pg_temp.path(current_setting('f.a')::jsonb,2)),pg_temp.lesson('Two',pg_temp.path(current_setting('f.a')::jsonb,2))),9)$$,
  '%VALIDATION_FAILED%','a lesson cannot show another lesson''s picture');
select throws_like($$select public.admin_finish_folder_file_v1((current_setting('f.a')::jsonb->>'id')::uuid,jsonb_build_array(
  pg_temp.lesson('One',pg_temp.path(current_setting('f.a')::jsonb,1)),pg_temp.lesson('',pg_temp.path(current_setting('f.a')::jsonb,2))),9)$$,
  '%VALIDATION_FAILED%','a bad lesson stops the whole file');
reset role;
select is((select count(*) from public.modules),(select count(*) from before_modules),'and leaves no half-made topic');
set local role authenticated;
select is(public.admin_finish_folder_file_v1((current_setting('f.a')::jsonb->>'id')::uuid,jsonb_build_array(
  pg_temp.lesson('One',pg_temp.path(current_setting('f.a')::jsonb,1)),pg_temp.lesson('Two',pg_temp.path(current_setting('f.a')::jsonb,2))),2500)->>'lessons','2','a whole file is saved');
select is(public.admin_finish_folder_file_v1((current_setting('f.a')::jsonb->>'id')::uuid,'[]',0)->>'duplicate','true','saving twice changes nothing');
select is(pg_temp.start('a','Atoms',2)->>'duplicate','true','the same file is not added twice');
select is(public.admin_known_folder_files_v1(array[repeat('a',64)])->'items'->0->>'sha256',repeat('a',64),'a finished file is known');
select set_config('f.b',pg_temp.start('b','Bonds',1)::text,true);
select public.admin_finish_folder_file_v1((current_setting('f.b')::jsonb->>'id')::uuid,jsonb_build_array(pg_temp.lesson('Three',pg_temp.path(current_setting('f.b')::jsonb,1))),500);
select results_eq($$select (c->>'files')::int,(c->>'pages')::int,(c->>'lessons')::int from jsonb_array_elements(public.admin_list_folder_uploads_v1()->'courses') c$$,
  $$values (2,24,3)$$,'the list adds up');
select cmp_ok((public.admin_list_folder_uploads_v1()->'room'->>'file_bytes')::bigint,'>=',3000::bigint,'the real picture sizes are counted');
reset role;

select results_eq($$select m.position-current_setting('f.last')::int,m.title,l.position,v.title,v.status::text from public.lessons l join public.modules m on m.id=l.module_id
  join public.lesson_versions v on v.lesson_id=l.id where m.course_id=current_setting('f.course')::uuid and m.position>current_setting('f.last')::int order by 1,3$$,
  $$values (1,'Atoms',1,'One','draft'),(1,'Atoms',2,'Two','draft'),(2,'Bonds',1,'Three','draft')$$,'files become new topics of drafts, in order, in the right course');
select is((select rights_statement from private.folder_uploads where sha256=repeat('a',64)),'I have the right to publish this.','the rights answer is kept');
select is((select uploaded_by::text from private.folder_uploads where sha256=repeat('a',64)),current_setting('f.admin'),'with the name of the uploader');
select is_empty($$select * from before_lessons except select id,status,title,version from public.lesson_versions$$,'no existing lesson changed');
select is_empty($$select * from before_modules except select id,title,position from public.modules$$,'no existing topic changed');
select is((select count(*) from public.notifications),(select n from before_notes),'nobody is notified');
create temp table before_queue as select count(*) n from private.notification_recipients;
set local role authenticated;
select public.admin_publish_v1('lesson_version',v.id,gen_random_uuid()) from public.lesson_versions v where v.title='Three' and v.status='draft';
reset role;
select is((select status::text from public.lesson_versions where title='Three'),'published','an uploaded lesson can be approved');
select is((select count(*) from private.notification_recipients),(select n from before_queue),'and approving it queues no notification for later');
select * from finish();
rollback;
