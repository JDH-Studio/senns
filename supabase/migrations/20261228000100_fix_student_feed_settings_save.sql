-- Saving the feed settings always failed in the app. Supabase refuses an update without a where clause when it comes
-- through the API, even on a table with one row. Everything else in this function is unchanged.
create or replace function public.admin_set_feed_settings_v1(p_is_open boolean, p_faculty_ids uuid[], p_level_ids uuid[], p_words text[], p_revision integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_admin(); s private.feed_settings; v_words text[];
begin
  if p_is_open is null or p_faculty_ids is null or p_level_ids is null or p_words is null or cardinality(p_words) > 500
    or exists (select 1 from unnest(p_faculty_ids) x where not exists (select 1 from public.faculties where id = x))
    or exists (select 1 from unnest(p_level_ids) x where not exists (select 1 from public.levels where id = x)) then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  select coalesce(array_agg(distinct w), '{}') into v_words
  from (select btrim(regexp_replace(lower(x), '\s+', ' ', 'g')) as w from unnest(p_words) x) y where w <> '';
  if exists (select 1 from unnest(v_words) w where w !~ '^[a-z][a-z ]*[a-z]\*?$' or length(w) > 40) then
    perform private.raise_error('VALIDATION_FAILED', 'Blocked words can only use the letters a to z, with a star at the end if you want one.');
  end if;
  select * into s from private.feed_settings for update;
  if s.revision is distinct from p_revision then perform private.raise_error('STALE_REVISION'); end if;
  update private.feed_settings set is_open = p_is_open, faculty_ids = p_faculty_ids, level_ids = p_level_ids, revision = revision + 1 where only_row;
  delete from private.feed_blocked_words where not (word = any(v_words));
  insert into private.feed_blocked_words(word) select unnest(v_words) on conflict do nothing;
  perform private.audit(u, 'set_feed_settings', 'feed_settings', null, null, null,
    jsonb_build_object('is_open', p_is_open, 'faculty_ids', to_jsonb(p_faculty_ids), 'level_ids', to_jsonb(p_level_ids)));
  return public.admin_get_feed_settings_v1();
end;
$$;
