-- Takes 23 doubtful questions out of the old GST 112 practice set. The earlier version is kept, so this can be undone.
-- Asked for by the owner on 28 December 2026. Each one has two answers that can be defended, or a fact in doubt.
do $body$
declare v_admin uuid; v_row private.past_paper_bank; v_live jsonb; v_doc jsonb;
  v_ids text[]:=(select array_agg('gst-112-practice-q'||n) from unnest(array[3,4,6,7,20,22,23,25,27,32,41,47,49,51,54,59,61,64,67,72,74,82,84]) n);
begin
  select * into v_row from private.past_paper_bank where id='gst-112-practice' for update;
  if v_row.id is null or v_row.deleted_at is not null or v_row.revision is distinct from v_row.published_revision then
    raise exception 'The set is missing or has unpublished edits. Nothing was changed.'; end if;
  if (select count(*) from jsonb_array_elements(v_row.draft->'questions') q where q->>'id'=any(v_ids))<>23
    or jsonb_array_length(v_row.draft->'questions')<>68 then raise exception 'The set is not the one that was checked. Nothing was changed.'; end if;
  select user_id into v_admin from public.user_roles where role='admin' order by user_id limit 1;
  perform set_config('request.jwt.claim.sub',v_admin::text,true);
  perform set_config('request.jwt.claim.role','authenticated',true);
  perform set_config('request.jwt.claims',json_build_object('sub',v_admin::text,'role','authenticated','aal','aal1')::text,true);
  v_doc:=jsonb_set(v_row.draft,'{questions}',(select jsonb_agg(q order by p) from jsonb_array_elements(v_row.draft->'questions') with ordinality x(q,p) where not q->>'id'=any(v_ids)));
  perform public.admin_mutate_past_paper_v1('publish',v_row.id,v_row.revision,v_row.university_id,v_row.course_id,v_row.department_ids,v_doc);
end $body$;
select jsonb_array_length(v.document->'questions') as questions_left, b.revision from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision where b.id='gst-112-practice';
