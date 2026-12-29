-- Student feed: an automatic check reads each new post, so an administrator only sees the doubtful ones.
-- The word, link and phone-number rules still run first, in create_feed_post_v1. A post the automatic
-- check does not clear or block, or never reaches, keeps waiting for a person exactly as before.
begin;

-- When the automatic check took the post. Set once, so one post is checked once.
alter table private.feed_posts add column auto_check_at timestamptz;

-- Hands a student's own waiting post to the check. Null when there is nothing to check.
create function public.claim_feed_check_v1(p_post_id uuid, p_user_id uuid) returns text
language sql security definer set search_path = '' as $$
  update private.feed_posts set auto_check_at = now()
  where id = p_post_id and author_id = p_user_id and status = 'waiting' and auto_check_at is null
  returning body;
$$;

-- publish: into the feed. block: not approved, with the reason, and no strike. A person who decided first wins.
create function public.finish_feed_check_v1(p_post_id uuid, p_verdict text, p_reason text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare v_status text;
begin
  if p_verdict is null or p_verdict not in ('publish','block')
    or (p_verdict = 'block') <> (p_reason is not null)
    or p_reason not in ('rude','private','advert','off_topic') then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  update private.feed_posts set
    status = case when p_verdict = 'publish' then 'live' else 'refused' end,
    auto_approved = p_verdict = 'publish',
    live_at = case when p_verdict = 'publish' then now() end,
    decided_at = now(), reason = p_reason
  where id = p_post_id and status = 'waiting' and auto_check_at is not null;
  select status into v_status from private.feed_posts where id = p_post_id;
  return v_status;
end;
$$;

revoke all on function public.claim_feed_check_v1(uuid,uuid), public.finish_feed_check_v1(uuid,text,text)
  from public, anon, authenticated;
grant execute on function public.claim_feed_check_v1(uuid,uuid), public.finish_feed_check_v1(uuid,text,text)
  to service_role;

-- Posting without waiting after five good posts has ended: every post is checked now.
create or replace function public.create_feed_post_v1(p_body text, p_request_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.require_feed_reader();
  v_body text := private.feed_clean(p_body);
  v_post private.feed_posts;
  v_profile public.profiles;
  v_level text;
  v_problem text;
  v_block timestamptz;
begin
  perform private.assert_client_supported();
  perform private.require_request_key(p_request_key);
  -- One post at a time for each student, so two quick taps cannot pass the daily limit.
  perform pg_advisory_xact_lock(hashtextextended('feed:' || u::text, 0));
  select * into v_post from private.feed_posts where author_id = u and request_key = p_request_key;
  if found then return private.envelope(jsonb_build_object('id', v_post.id, 'status', v_post.status), p_request_key); end if;

  select p.* into v_profile from public.profiles p
  join public.user_roles r on r.user_id = p.id and r.role = 'student' where p.id = u;
  select l.label into v_level from public.levels l where l.id = v_profile.level_id;
  if v_level is null then perform private.raise_error('FORBIDDEN', 'Only students can post in the feed.'); end if;
  v_block := private.feed_block(u);
  if v_block = 'infinity' then perform private.raise_error('FORBIDDEN', 'You can no longer post in the feed.'); end if;
  if v_block is not null then
    perform private.raise_error('FORBIDDEN', 'You can post again on ' || to_char(v_block at time zone 'Africa/Lagos', 'FMDD FMMonth') || '.');
  end if;
  if v_body = '' then perform private.raise_error('VALIDATION_FAILED', 'Write something first.'); end if;
  if length(v_body) > 500 then perform private.raise_error('VALIDATION_FAILED', 'Keep it to 500 characters.'); end if;
  v_problem := private.feed_text_problem(v_body);
  if v_problem is not null then perform private.raise_error('VALIDATION_FAILED', v_problem); end if;
  if private.feed_text_problem(v_profile.display_name) is not null then
    perform private.raise_error('VALIDATION_FAILED', 'Change the name on your profile to your real name before you post.');
  end if;
  if (select count(*) from private.feed_posts where author_id = u
      and (created_at at time zone 'Africa/Lagos')::date = (now() at time zone 'Africa/Lagos')::date) >= 2 then
    perform private.raise_error('RATE_LIMITED', 'You have used your two posts for today. You can post again tomorrow.');
  end if;

  -- Every post starts waiting. The automatic check or a person lets it in.
  insert into private.feed_posts(author_id, author_name, author_level, university_id, body, status, request_key)
  values (u, v_profile.display_name, v_level, v_profile.university_id, v_body, 'waiting', p_request_key)
  returning * into v_post;
  return private.envelope(jsonb_build_object('id', v_post.id, 'status', v_post.status), p_request_key);
end;
$$;

commit;
