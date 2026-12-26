-- Administrators add whole folders of source files at once, without any AI.
-- Their own browser reads each file and splits it into lessons. This keeps a record of each file, so a stopped
-- upload can carry on, and saves a file's lessons together: either all of them are there or none.
-- Every lesson is a draft in a new topic: nothing here publishes, notifies anyone or replaces existing work.
begin;

create table private.folder_uploads (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id),
  uploaded_by uuid references public.profiles(id) on delete set null,
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  filename text not null check (length(filename) between 1 and 240),
  pages integer not null check (pages between 1 and 5000),
  topic_title text not null check (length(btrim(topic_title)) between 1 and 200),
  -- What the uploader confirmed about their right to use the file, and when.
  rights_statement text not null check (length(btrim(rights_statement)) between 10 and 500),
  rights_confirmed_at timestamptz not null default now(),
  -- Given out before the pictures are sent, because a picture's place in storage holds its lesson's id.
  lesson_ids uuid[] not null check (cardinality(lesson_ids) between 1 and 300),
  picture_bytes bigint not null default 0 check (picture_bytes >= 0),
  status text not null default 'sending' check (status in ('sending', 'done')),
  module_id uuid references public.modules(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, sha256)
);
alter table private.folder_uploads enable row level security;
revoke all on private.folder_uploads from public, anon, authenticated;

-- The free plans hold 10 GB of files and 500 MB of database. Uploads stop a little before either is full.
create function private.folder_upload_room()
returns table (file_bytes bigint, file_limit bigint, database_bytes bigint, database_limit bigint)
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(picture_bytes) from private.folder_uploads), 0)
      + coalesce((select sum(bytes) from (select max(bytes) as bytes from private.course_materials group by sha256) m), 0))::bigint,
    9000000000::bigint, pg_catalog.pg_database_size(pg_catalog.current_database()), 450000000::bigint;
$$;

-- Which of these files does the app already hold, and for which courses?
create function public.admin_known_folder_files_v1(p_sha256s text[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_sha256s is null or cardinality(p_sha256s) > 5000 then perform private.raise_error('VALIDATION_FAILED'); end if;
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object('sha256', k.sha256, 'course_code', c.code))
    from (
      select course_id, sha256 from private.course_materials where sha256 = any (p_sha256s)
      union
      -- A topic somebody deleted may be added again.
      select course_id, sha256 from private.folder_uploads where sha256 = any (p_sha256s) and status = 'done' and module_id is not null
    ) k join public.courses c on c.id = k.course_id
  ), '[]'::jsonb)));
end;
$$;

-- Before a file's pictures are sent: checks the room left and gives out the lesson ids.
create function public.admin_begin_folder_file_v1(
  p_offering_id uuid, p_sha256 text, p_filename text, p_pages integer, p_topic_title text,
  p_rights_statement text, p_lessons integer, p_picture_bytes bigint
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_admin();
  v_course uuid;
  v_file private.folder_uploads;
  v_room record;
  v_ids uuid[];
begin
  select course_id into v_course from public.course_offerings where id = p_offering_id and status = 'published';
  if not found then perform private.raise_error('NOT_FOUND', 'Choose a course that is open in the app.'); end if;
  if coalesce(p_sha256, '') !~ '^[a-f0-9]{64}$' or coalesce(p_lessons, 0) not between 1 and 300 or coalesce(p_picture_bytes, -1) < 0 then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  if coalesce(length(btrim(p_rights_statement)), 0) < 10 then
    perform private.raise_error('VALIDATION_FAILED', 'Confirm that you may use these files in Senns.');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('folder-upload:' || v_course::text || p_sha256, 0));
  select * into v_file from private.folder_uploads where course_id = v_course and sha256 = p_sha256 for update;
  if exists (select 1 from private.course_materials where course_id = v_course and sha256 = p_sha256)
    or (v_file.status = 'done' and v_file.module_id is not null) then
    return private.envelope(jsonb_build_object('duplicate', true));
  end if;

  select * into v_room from private.folder_upload_room();
  if v_room.file_bytes - coalesce(v_file.picture_bytes, 0) + p_picture_bytes > v_room.file_limit then
    perform private.raise_error('VALIDATION_FAILED', 'The free file storage is almost full, so nothing more is sent. Nothing has been charged.');
  end if;
  if v_room.database_bytes > v_room.database_limit then
    perform private.raise_error('VALIDATION_FAILED', 'The free database is almost full, so nothing more is sent. Nothing has been charged.');
  end if;

  -- A second try keeps its ids, so its pictures replace the earlier ones instead of adding to them.
  -- Ids of a finished file are never used again: its lessons may still exist elsewhere.
  select array_agg(coalesce(case when v_file.status = 'sending' then v_file.lesson_ids[n] end, gen_random_uuid()) order by n)
  into v_ids from generate_series(1, p_lessons) n;
  insert into private.folder_uploads
    (course_id, uploaded_by, sha256, filename, pages, topic_title, rights_statement, lesson_ids, picture_bytes)
  values (v_course, v_uid, p_sha256, btrim(p_filename), p_pages, btrim(p_topic_title), btrim(p_rights_statement), v_ids, p_picture_bytes)
  on conflict (course_id, sha256) do update set uploaded_by = excluded.uploaded_by, filename = excluded.filename, pages = excluded.pages,
    topic_title = excluded.topic_title, rights_statement = excluded.rights_statement, rights_confirmed_at = now(),
    lesson_ids = excluded.lesson_ids, picture_bytes = excluded.picture_bytes, status = 'sending', updated_at = now()
  returning * into v_file;
  perform private.audit(v_uid, 'add_folder_file', 'folder_upload', v_file.id, null, null,
    jsonb_build_object('course_id', v_course, 'sha256', p_sha256, 'rights', btrim(p_rights_statement)));
  return private.envelope(jsonb_build_object('duplicate', false, 'id', v_file.id, 'course_id', v_course, 'lesson_ids', to_jsonb(v_ids)));
end;
$$;

-- After the pictures have arrived: saves the whole file as one new topic of draft lessons.
create function public.admin_finish_folder_file_v1(p_id uuid, p_lessons jsonb, p_picture_bytes bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_admin();
  v_file private.folder_uploads;
  v_module public.modules;
  v_result jsonb;
begin
  select * into v_file from private.folder_uploads where id = p_id for update;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  if v_file.status = 'done' then return private.envelope(jsonb_build_object('duplicate', true)); end if;
  if jsonb_typeof(p_lessons) is distinct from 'array' or coalesce(p_picture_bytes, -1) < 0 then perform private.raise_error('VALIDATION_FAILED'); end if;
  if jsonb_array_length(p_lessons) <> cardinality(v_file.lesson_ids) then perform private.raise_error('VALIDATION_FAILED'); end if;
  -- A lesson may only show its own pictures.
  if exists (
    select 1 from jsonb_array_elements(p_lessons) with ordinality l(item, n)
    cross join lateral jsonb_array_elements(case when jsonb_typeof(l.item->'blocks') = 'array' then l.item->'blocks' else '[]'::jsonb end) b
    where b->>'type' = 'image'
      and coalesce(b->>'path', '') !~ ('^' || v_file.course_id::text || '/' || v_file.lesson_ids[l.n]::text || '/[a-z0-9-]+\.webp$')
  ) then perform private.raise_error('VALIDATION_FAILED', 'A picture does not belong to its lesson.'); end if;

  -- The same lock as approving a student's file, so two topics never take one place.
  perform pg_advisory_xact_lock(hashtextextended('material-new-topic:' || v_file.course_id::text, 0));
  insert into public.modules (course_id, title, position)
  values (v_file.course_id, v_file.topic_title, 1 + greatest(
    coalesce((select max(position) from public.modules where course_id = v_file.course_id), 0),
    coalesce((select max(module_position) from private.material_ingestion_jobs
      where course_id = v_file.course_id and status in ('pending', 'processing', 'awaiting_outline')), 0)))
  returning * into v_module;
  insert into public.lessons (id, course_id, module_id, position)
  select id, v_file.course_id, v_module.id, n from unnest(v_file.lesson_ids) with ordinality ids(id, n);

  -- The usual import checks every lesson. The course and the place are decided here, not by the browser.
  v_result := public.admin_import_lessons_v1((
    select jsonb_agg(l.item || jsonb_build_object('flashcards', '[]'::jsonb,
      'course_code', (select code from public.courses where id = v_file.course_id),
      'module_position', v_module.position, 'module_title', v_module.title, 'lesson_position', l.n) order by l.n)
    from jsonb_array_elements(p_lessons) with ordinality l(item, n)), false, gen_random_uuid());
  if (v_result->>'imported')::boolean is distinct from true then
    perform private.raise_error('VALIDATION_FAILED', left('The lessons were not accepted: ' || (v_result->'errors')::text, 400));
  end if;
  update private.folder_uploads set status = 'done', module_id = v_module.id, picture_bytes = p_picture_bytes, updated_at = now() where id = p_id;
  return private.envelope(jsonb_build_object('duplicate', false, 'lessons', cardinality(v_file.lesson_ids)));
end;
$$;

create function public.admin_list_folder_uploads_v1()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return private.envelope(jsonb_build_object(
    'courses', coalesce((
      select jsonb_agg(x.item order by x.code) from (
        select c.code, jsonb_build_object('course_id', c.id, 'code', c.code, 'title', c.title, 'files', count(*),
          'pages', sum(f.pages), 'lessons', sum(cardinality(f.lesson_ids))) as item
        from private.folder_uploads f join public.courses c on c.id = f.course_id
        where f.status = 'done' and f.module_id is not null
        group by c.id
      ) x), '[]'::jsonb),
    'room', (select to_jsonb(r) from private.folder_upload_room() r)));
end;
$$;

revoke all on function private.folder_upload_room(), public.admin_known_folder_files_v1(text[]),
  public.admin_begin_folder_file_v1(uuid, text, text, integer, text, text, integer, bigint),
  public.admin_finish_folder_file_v1(uuid, jsonb, bigint), public.admin_list_folder_uploads_v1() from public, anon, authenticated;
grant execute on function public.admin_known_folder_files_v1(text[]),
  public.admin_begin_folder_file_v1(uuid, text, text, integer, text, text, integer, bigint),
  public.admin_finish_folder_file_v1(uuid, jsonb, bigint), public.admin_list_folder_uploads_v1() to authenticated;
commit;
