-- PHY 107: maths in 1 live lessons written as proper formulas. A reason was added for each check-question option that had none. Wording and answers unchanged.
-- Old versions stay stored. Nothing is deleted. All or nothing. Sends no notifications.
do $body$
declare v_admin uuid; r jsonb; v_course uuid; v_old public.lesson_versions; v_id uuid; v_n bigint; v_s bigint;
begin
  select id into strict v_course from public.courses where code='PHY 107';
  select user_id into v_admin from public.user_roles where role='admin' order by user_id limit 1;
  perform set_config('request.jwt.claim.sub',v_admin::text,true);
  perform set_config('request.jwt.claim.role','authenticated',true);
  perform set_config('request.jwt.claims',json_build_object('sub',v_admin::text,'role','authenticated','aal','aal1')::text,true);
  select count(*) into v_n from private.notification_recipients; select count(*) into v_s from public.notifications where kind='course_content';
  for r in select * from jsonb_array_elements($senns$[{"old":"282ff859-b228-4960-b03e-5664289bcd61","h":"1c482fd67b7642ac39c33358da42021c","title":"Upthrust and apparent weight","objective":"Explain the core ideas, work through an example, and apply them to a new question.","estimated_minutes":5,"blocks":[{"text":"A body immersed in a fluid experiences an upward force called upthrust. Archimedes principle states that this force equals the weight of fluid displaced. If the weight in air is \\(W\\) and the apparent weight when immersed is \\(T\\), the upthrust is \\(U = W - T\\). The apparent weight falls because the fluid supports part of the load; immersion does not remove the mass of the object. A pendulum period is the time per complete oscillation: divide elapsed time by the oscillation count. Frequency is \\(f = \\frac{1}{T}\\). Plot the independent variable on the horizontal x-axis.","type":"paragraph"},{"text":"For \\(W = 0.09\\ \\mathrm{N}\\) and \\(T = 0.02\\ \\mathrm{N}\\), \\(U = 0.09 - 0.02 = 0.07\\ \\mathrm{N}\\).","title":"Worked example","tone":"example","type":"callout"},{"text":"Do not reverse the subtraction or claim that immersion reduces the gravitational weight of the body.","title":"Check this","tone":"warning","type":"callout"},{"correct_index":2,"explanation":"Upthrust is the loss of apparent weight: \\(0.09 - 0.02 = 0.07\\ \\mathrm{N}\\).","options":["0.11 N","0.09 N","0.07 N","0.02 N"],"question":"A solid weighs 0.09 N in air and has apparent weight 0.02 N in a liquid. Find the upthrust.","type":"checkpoint","option_explanations":{"0":"This adds the two weights instead of subtracting them.","1":"This is the weight in air, not the upthrust.","2":"The loss of weight is \\(0.09 - 0.02 = 0.07\\ \\mathrm{N}\\).","3":"This is the apparent weight in the liquid, not the upthrust."}}],"flashcards":[],"source_reference":"PHY 107 QUESTIONS.docx, document body (extracted section 1) [source SHA-256 c0b75643f97c]"}]$senns$::jsonb) loop
    select v.* into strict v_old from public.lesson_versions v join public.lessons l on l.id=v.lesson_id
      where v.id=(r->>'old')::uuid and l.course_id=v_course and v.title=r->>'title' and v.status='published' and md5(v.blocks::text||v.flashcards::text)=r->>'h';
    if not exists(select 1 from private.lesson_notification_publications where lesson_id=v_old.lesson_id) then raise exception 'Not marked as announced. Nothing was changed.'; end if;
    v_id:=(public.admin_editorial_mutate_v1('lesson_version',v_old.id,v_old.editorial_revision,'clone','{}',gen_random_uuid())->'document'->>'id')::uuid;
    if v_id is null or v_id=v_old.id then raise exception 'No new version was made. Nothing was changed.'; end if;
    perform public.admin_editorial_mutate_v1('lesson_version',v_id,(select editorial_revision from public.lesson_versions where id=v_id),'save',r-'old'-'h',gen_random_uuid());
    perform public.admin_editorial_mutate_v1('lesson_version',v_id,(select editorial_revision from public.lesson_versions where id=v_id),'approve',jsonb_build_object('note','Maths written as proper formulas and missing option reasons added, published at the owner''s request.'),gen_random_uuid());
    perform public.admin_publish_v1('lesson_version',v_id,gen_random_uuid());
    if (select blocks from public.lesson_versions where id=v_id and status='published') is distinct from r->'blocks' then raise exception 'The published text is not as expected. Nothing was changed.'; end if;
  end loop;
  if (select count(*) from private.notification_recipients)<>v_n or (select count(*) from public.notifications where kind='course_content')<>v_s then raise exception 'A notification was queued, so everything was undone.'; end if;
end $body$;
