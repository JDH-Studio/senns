-- Moving between semesters is free: it never uses up the one change of academic details a period.
begin;
alter table public.academic_profile_changes drop constraint academic_profile_changes_kind_check;
alter table public.academic_profile_changes add constraint academic_profile_changes_kind_check
  check (kind in ('initial','self_change','semester_change','admin_correction'));
do $migration$
declare d text; anchor text:=$a$elsif p_kind = 'self_change' and exists ($a$;
begin
  d:=pg_get_functiondef((select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='private' and p.proname='apply_academic_profile'));
  if position(anchor in d)=0 then raise exception 'Change limit anchor missing'; end if;
  execute replace(d,anchor,$r$elsif p_kind = 'self_change' and (v_before - 'semester_id') = (v_after - 'semester_id') then
    v_kind := 'semester_change';
  $r$||anchor);
end $migration$;
commit;
