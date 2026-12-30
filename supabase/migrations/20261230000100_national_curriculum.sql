-- Students outside Adeleke study the national (CCMAS) curriculum through one shared catalogue entry.
-- Only courses whose published lessons, quiz questions and exam questions are all Senns-written
-- from the CCMAS outlines are offered there. Nothing changes for Adeleke students.
begin;

insert into public.universities(name,slug) values('Other Nigerian university','national-curriculum')
on conflict(slug) do nothing;

-- Same faculties, departments, levels and semesters to choose from.
insert into public.faculties(university_id,name)
select n.id,f.name from public.universities n join public.universities a on a.slug='adeleke-university-ede-osun-state'
  join public.faculties f on f.university_id=a.id and f.active
where n.slug='national-curriculum' on conflict(university_id,name) do nothing;
insert into public.departments(university_id,faculty_id,name)
select nf.university_id,nf.id,d.name from public.departments d
  join public.faculties f on f.id=d.faculty_id and f.active
  join public.universities a on a.id=f.university_id and a.slug='adeleke-university-ede-osun-state'
  join public.universities n on n.slug='national-curriculum'
  join public.faculties nf on nf.university_id=n.id and nf.name=f.name
where d.active on conflict(faculty_id,name) do nothing;
insert into public.levels(university_id,label,sort_order)
select n.id,l.label,l.sort_order from public.levels l
  join public.universities a on a.id=l.university_id and a.slug='adeleke-university-ede-osun-state'
  join public.universities n on n.slug='national-curriculum'
where l.active on conflict(university_id,label) do nothing;
insert into public.academic_periods(university_id,label,starts_on,ends_on)
select n.id,p.label,p.starts_on,p.ends_on from public.academic_periods p
  join public.universities a on a.id=p.university_id and a.slug='adeleke-university-ede-osun-state'
  join public.universities n on n.slug='national-curriculum'
where p.active on conflict(university_id,label) do nothing;
insert into public.semesters(university_id,academic_period_id,label,sort_order)
select n.id,np.id,s.label,s.sort_order from public.semesters s
  join public.academic_periods p on p.id=s.academic_period_id and p.active
  join public.universities a on a.id=p.university_id and a.slug='adeleke-university-ede-osun-state'
  join public.universities n on n.slug='national-curriculum'
  join public.academic_periods np on np.university_id=n.id and np.label=p.label
where s.active on conflict(academic_period_id,label) do nothing;

create function private.is_ccmas_source(p_source text) returns boolean
language sql immutable set search_path='' as $$
  select coalesce(p_source like 'Written by Senns from the NUC CCMAS outline%',false)
$$;

-- A course is offered nationally only while everything published in it is ours.
create function private.sync_national_course(p_course_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare v_national uuid; v_shared boolean;
begin
  select id into v_national from public.universities where slug='national-curriculum' and active;
  if v_national is null then return; end if;
  v_shared :=
    exists(select 1 from public.courses c where c.id=p_course_id and c.active and c.code not like 'AUE%')
    and exists(select 1 from public.lesson_versions v join public.lessons l on l.id=v.lesson_id
      where l.course_id=p_course_id and v.status='published' and private.is_ccmas_source(v.source_reference))
    and not exists(select 1 from public.lesson_versions v join public.lessons l on l.id=v.lesson_id
      where l.course_id=p_course_id and v.status='published' and not private.is_ccmas_source(v.source_reference))
    and not exists(select 1 from public.question_versions v join public.questions q on q.id=v.question_id
      where q.course_id=p_course_id and v.status='published' and not private.is_ccmas_source(v.source_reference))
    and exists(select 1 from private.past_paper_bank b join private.past_paper_versions v
      on v.paper_id=b.id and v.revision=b.published_revision
      where b.deleted_at is null and v.course_id=p_course_id and private.is_ccmas_source(v.document->>'sourceReference'));
  if not v_shared then
    update public.curriculum_courses set active=false where university_id=v_national and course_id=p_course_id and active;
    update public.course_offerings set status='retired' where university_id=v_national and course_id=p_course_id and status='published';
    return;
  end if;

  insert into public.curriculum_courses(university_id,department_id,level_id,semester_number,course_id,unit_count,
    requirement_status,position,source_reference,lecture_hours,practical_hours,elective_group)
  select v_national,nd.id,nl.id,cc.semester_number,cc.course_id,cc.unit_count,
    cc.requirement_status,cc.position,'NUC CCMAS',cc.lecture_hours,cc.practical_hours,cc.elective_group
  from public.curriculum_courses cc
  join public.universities a on a.id=cc.university_id and a.slug='adeleke-university-ede-osun-state'
  join public.departments d on d.id=cc.department_id
  join public.faculties f on f.id=d.faculty_id
  join public.faculties nf on nf.university_id=v_national and nf.name=f.name
  join public.departments nd on nd.faculty_id=nf.id and nd.name=d.name
  join public.levels l on l.id=cc.level_id
  join public.levels nl on nl.university_id=v_national and nl.label=l.label
  where cc.course_id=p_course_id and cc.active
  on conflict(department_id,level_id,semester_number,course_id) do update set active=true;

  insert into public.course_offerings(course_id,university_id,department_id,level_id,semester_id,status,
    unit_count,requirement_status,lecture_hours,practical_hours,elective_group)
  select cc.course_id,v_national,cc.department_id,cc.level_id,s.id,'published',
    cc.unit_count,cc.requirement_status,cc.lecture_hours,cc.practical_hours,cc.elective_group
  from public.curriculum_courses cc
  join public.semesters s on s.university_id=v_national and s.sort_order=cc.semester_number and s.active
  join public.academic_periods p on p.id=s.academic_period_id and p.active
  where cc.university_id=v_national and cc.course_id=p_course_id and cc.active
  on conflict(course_id,department_id,level_id,semester_id) do update set status='published'
    where public.course_offerings.status<>'published';
end $$;

-- New courses (and anything that stops qualifying) follow automatically.
create function private.national_content_changed() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='lesson_versions' then
    perform private.sync_national_course((select course_id from public.lessons where id=new.lesson_id));
  elsif tg_table_name='question_versions' then
    perform private.sync_national_course((select course_id from public.questions where id=new.question_id));
  else
    perform private.sync_national_course(new.course_id);
  end if;
  return null;
end $$;
create trigger national_lesson_sync after update of status on public.lesson_versions
  for each row when (new.status is distinct from old.status) execute function private.national_content_changed();
create trigger national_question_sync after update of status on public.question_versions
  for each row when (new.status is distinct from old.status) execute function private.national_content_changed();
create trigger national_paper_sync after insert or update of published_revision,deleted_at on private.past_paper_bank
  for each row execute function private.national_content_changed();
create trigger national_paper_version_sync after insert on private.past_paper_versions
  for each row execute function private.national_content_changed();
revoke all on function private.is_ccmas_source(text),private.sync_national_course(uuid),
  private.national_content_changed() from public,anon,authenticated;

do $$ declare r record; begin
  for r in select id from public.courses order by code loop perform private.sync_national_course(r.id); end loop;
end $$;

-- Any university we have no catalogue for gets the national one, at sign-up and in the app.
create or replace function public.get_registration_options_v1(p_university_slug text)
returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object(
 'university_id',u.id,
 'faculties',coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'name',f.name) order by f.name) from public.faculties f where f.university_id=u.id and f.active),'[]'::jsonb),
 'departments',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'faculty_id',d.faculty_id,'name',d.name) order by d.name) from public.departments d join public.faculties f on f.id=d.faculty_id and f.active where d.university_id=u.id and d.active),'[]'::jsonb),
 'levels',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'label',l.label) order by l.sort_order) from public.levels l where l.university_id=u.id and l.active),'[]'::jsonb),
 'academic_periods',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'label',a.label) order by a.starts_on desc) from public.academic_periods a where a.university_id=u.id and a.active),'[]'::jsonb),
 'semesters',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'academic_period_id',s.academic_period_id,'label',s.label) order by s.sort_order) from public.semesters s join public.academic_periods a on a.id=s.academic_period_id and a.active where s.university_id=u.id and s.active),'[]'::jsonb)
) from public.universities u where u.active and u.slug=coalesce(
  (select k.slug from public.universities k where k.slug=p_university_slug),
  case when nullif(p_university_slug,'') is not null then 'national-curriculum' end);
$$;

do $migration$
declare d text; anchor text:=$a$u.slug=new.raw_user_meta_data->'academic_profile'->>'universitySlug'$a$;
begin
  d:=pg_get_functiondef('private.initialize_registration_academic()'::regprocedure);
  if position(anchor in d)=0 then raise exception 'Registration anchor missing'; end if;
  execute replace(d,anchor,$r$u.slug=coalesce((select k.slug from public.universities k where k.slug=new.raw_user_meta_data->'academic_profile'->>'universitySlug'),'national-curriculum')$r$);

  -- National students also see our own exam questions for the course, never a school's papers.
  d:=pg_get_functiondef('public.list_past_papers_v1(uuid)'::regprocedure);
  anchor:='v.university_id=o.university_id';
  if position(anchor in d)=0 then raise exception 'Paper list anchor missing'; end if;
  execute replace(d,anchor,$r$(v.university_id=o.university_id or (o.university_id=(select id from public.universities where slug='national-curriculum') and private.is_ccmas_source(v.document->>'sourceReference')))$r$);
  d:=pg_get_functiondef('public.open_past_paper_v1(uuid,text)'::regprocedure);
  anchor:='pv.university_id=o.university_id';
  if position(anchor in d)=0 then raise exception 'Paper open anchor missing'; end if;
  execute replace(d,anchor,$r$(pv.university_id=o.university_id or (o.university_id=(select id from public.universities where slug='national-curriculum') and private.is_ccmas_source(pv.document->>'sourceReference')))$r$);

  -- Course files are uploaded school material: not shown outside the school.
  foreach anchor in array array['public.get_course_materials_v1(uuid)','public.get_course_material_access_v1(uuid,text)'] loop
    d:=pg_get_functiondef(anchor::regprocedure);
    if position('course_id = v_offering.course_id' in d)=0 then raise exception 'Materials anchor missing: %',anchor; end if;
    execute replace(d,'course_id = v_offering.course_id',$r$course_id = v_offering.course_id and v_offering.university_id is distinct from (select id from public.universities where slug='national-curriculum')$r$);
  end loop;
end $migration$;

commit;
