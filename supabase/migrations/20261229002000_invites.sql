begin;

-- Every student has one invite link. An invite counts once, for a new account only.
create table private.invite_codes (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$')
);
create table private.invites (
  invited_id uuid primary key references public.profiles(id) on delete cascade,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (invited_id <> inviter_id)
);
create index invites_inviter on private.invites(inviter_id, created_at desc);
alter table private.invite_codes enable row level security;
alter table private.invites enable row level security;
revoke all on private.invite_codes, private.invites from public, anon, authenticated;

create function public.get_my_invites_v1() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v text; alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; bytes bytea;
begin
  loop
    select code into v from private.invite_codes where user_id = u;
    exit when v is not null;
    bytes := extensions.gen_random_bytes(8);
    select string_agg(substr(alphabet, get_byte(bytes, i) % 32 + 1, 1), '') into v from generate_series(0, 7) i;
    insert into private.invite_codes(user_id, code) values (u, v) on conflict do nothing;
    v := null;
  end loop;
  return jsonb_build_object(
    'code', v,
    'joined', (select count(*) from private.invites where inviter_id = u),
    'people', coalesce((select jsonb_agg(jsonb_build_object('name', x.display_name, 'joined_at', x.created_at) order by x.created_at desc)
      from (select p.display_name, i.created_at from private.invites i join public.profiles p on p.id = i.invited_id
        where i.inviter_id = u order by i.created_at desc limit 50) x), '[]'::jsonb));
end $$;

-- The invite page is seen before signing up, so it gets a first name and nothing else.
create function public.get_invite_v1(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', case when p.display_name ~* '^student[_ ]' then null else split_part(btrim(p.display_name), ' ', 1) end)
  from private.invite_codes c join public.profiles p on p.id = c.user_id
  where c.code = upper(p_code);
$$;

-- Called by the new student. Without a code it uses the one saved at email sign-up, for a link opened on another device.
create function public.claim_invite_v1(p_code text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); inviter uuid; added integer;
begin
  select c.user_id into inviter from auth.users a
    join private.invite_codes c on c.code = upper(coalesce(nullif(p_code, ''), a.raw_user_meta_data->>'invite_code'))
    where a.id = u and a.created_at > now() - interval '7 days';
  if inviter is null or inviter = u then return false; end if;
  insert into private.invites(invited_id, inviter_id) values (u, inviter) on conflict do nothing;
  get diagnostics added = row_count;
  return added > 0;
end $$;

revoke all on function public.get_my_invites_v1(), public.get_invite_v1(text), public.claim_invite_v1(text) from public, anon;
grant execute on function public.get_my_invites_v1(), public.claim_invite_v1(text) to authenticated;
grant execute on function public.get_invite_v1(text) to anon, authenticated;

commit;
