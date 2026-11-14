-- 1. join_game: drop the cap of 300 wrong PINs a minute across everyone. An attacker could
--    hit it on purpose (rotating devices and IPs) and stop every venue's teams from joining.
--    Wrong guesses stay limited per device and per IP.
-- 2. finish_ai_request: only the app server can record what an AI request used. Browsers
--    could call it directly and record 0 tokens before the server recorded the real numbers.
-- 3. organizations: members may rename their organization, nothing else. Updating the whole
--    row let an admin raise ai_daily_request_limit and use up the platform's AI budget.
-- 4. Game channels: only open games can be listened to (team phones and venue screens), plus
--    the organization's own games. Ex-team phones and other organizations hear nothing once a
--    game closes. Messages stay empty ("something changed"): never put data in them.
-- 5. Invitations: cancelling one only deletes the account the invitation created, and only a
--    confirmed email can accept one.

create or replace function public.join_game(game_pin text, team_name text, device_key text, client_ip text)
returns table (team_token text, joined_game_id uuid, error_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  digits text := regexp_replace(coalesce(game_pin, ''), '[^0-9]', '', 'g');
  clean_name text := trim(coalesce(team_name, ''));
  device text := left(coalesce(device_key, ''), 64);
  ip text := left(coalesce(client_ip, ''), 64);
  found_game public.games;
  new_token text;
begin
  if length(digits) <> 6 then
    raise exception 'Enter all 6 digits of the game PIN.' using errcode = '22023';
  end if;
  if length(clean_name) not between 1 and 30 then
    raise exception 'Enter a team name of up to 30 characters.' using errcode = '22023';
  end if;

  -- Wrong PINs allowed per 10 minutes: 10 per device, 30 per IP (a venue's teams often
  -- share one Wi-Fi address).
  if (select count(*) from private.pin_attempts pa where pa.client_key = device and pa.created_at > now() - interval '10 minutes') >= 10
     or (ip <> '' and (select count(*) from private.pin_attempts pa where pa.client_ip = ip and pa.created_at > now() - interval '10 minutes') >= 30) then
    raise exception 'Too many attempts. Wait a few minutes, then try again.' using errcode = 'TNP01';
  end if;

  select * into found_game from public.games g where g.pin = digits and g.phase <> 'closed';
  if not found then
    insert into private.pin_attempts (client_key, client_ip) values (device, ip);
    return query select null::text, null::uuid, 'TNP02'::text;
    return;
  end if;
  if found_game.phase = 'final' then
    raise exception 'This game has finished.' using errcode = 'TNP04';
  end if;
  if exists (select 1 from public.teams t where t.game_id = found_game.id and t.name_key = lower(clean_name)) then
    raise exception 'Another team already has that name.' using errcode = 'TNP03';
  end if;

  new_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.teams (org_id, game_id, name, token_hash)
  values (found_game.org_id, found_game.id, clean_name, private.hash_token(new_token));

  return query select new_token, found_game.id, null::text;
end;
$$;

-- Called with the secret key, so there's no signed-in user to check: the request id
-- from start_ai_request identifies the request.
create or replace function public.finish_ai_request(request_id uuid, request_model text, used_input_tokens integer, used_output_tokens integer, request_succeeded boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage
  set model = request_model,
      input_tokens = used_input_tokens,
      output_tokens = used_output_tokens,
      succeeded = request_succeeded,
      finished_at = now()
  where id = request_id and finished_at is null;
$$;

revoke execute on function public.finish_ai_request(uuid, text, integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.finish_ai_request(uuid, text, integer, integer, boolean) to service_role;

-- ---------- 3. organizations: rename only ----------
revoke update on table public.organizations from authenticated;
grant update (name) on table public.organizations to authenticated;

-- ---------- 4. game channels ----------
-- Whether the caller may listen to a channel: an open game, or a game of their organization.
-- Security definer because team phones are anonymous and can't read games. Topics are
-- "game:<game id>", matched exactly so the lookup uses the primary key.
create function public.can_listen_to_game(topic text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select topic ~ '^game:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and exists (
      select 1 from public.games g
      where g.id = substring(topic from 6)::uuid
        and (g.phase <> 'closed' or g.org_id in (select private.user_org_ids()))
    );
$$;

revoke execute on function public.can_listen_to_game(text) from public;
grant execute on function public.can_listen_to_game(text) to anon, authenticated;

drop policy "Anyone can listen to game channels" on realtime.messages;
create policy "Listen to open games and your organization's games"
  on realtime.messages for select to anon, authenticated
  using (realtime.messages.extension = 'broadcast' and (select public.can_listen_to_game(realtime.topic())));

-- Same rule as before, but matching the game by id so it uses the primary key.
drop policy "Organization members broadcast on their games" on realtime.messages;
create policy "Organization members broadcast on their games"
  on realtime.messages for insert to authenticated
  with check (
    realtime.messages.extension = 'broadcast'
    and realtime.topic() ~ '^game:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and exists (
      select 1 from public.games g
      where g.id = substring(realtime.topic() from 6)::uuid
        and g.org_id in (select private.user_org_ids())
    )
  );

-- ---------- 5. invitations ----------
create or replace function public.cancel_invitation(target_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations;
begin
  select * into invitation from public.invitations where id = target_invitation_id;
  if invitation.id is null or not private.can_manage(invitation.org_id, invitation.role) then
    raise exception 'You can''t cancel this invitation.' using errcode = '42501';
  end if;
  delete from public.invitations where id = target_invitation_id;
  -- Only the account this invitation created (inviteUserByEmail tags it with invitation_id),
  -- never someone who signed up another way and hasn't signed in yet.
  delete from auth.users u
  where lower(u.email) = invitation.email
    and u.raw_user_meta_data ->> 'invitation_id' = invitation.id::text
    and u.last_sign_in_at is null
    and not exists (select 1 from public.organization_members m where m.user_id = u.id)
    and not exists (select 1 from public.invitations i where i.email = invitation.email);
end;
$$;

create or replace function public.respond_to_invitation(target_invitation_id uuid, accept boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations;
  -- Only a confirmed address counts: otherwise anyone could sign up with the invitee's email.
  caller_email text := lower((select email from auth.users where id = (select auth.uid()) and email_confirmed_at is not null));
begin
  select * into invitation from public.invitations where id = target_invitation_id;
  if invitation.id is null or caller_email is null or invitation.email <> caller_email then
    raise exception 'This invitation isn''t for you.' using errcode = '42501';
  end if;
  if invitation.expires_at <= now() then
    raise exception 'This invitation has expired. Ask for a new one.' using errcode = '22023';
  end if;
  delete from public.invitations where id = target_invitation_id;
  if accept then
    insert into public.organization_members (org_id, user_id, role)
    values (invitation.org_id, (select auth.uid()), invitation.role)
    on conflict (org_id, user_id) do nothing;
    return invitation.org_id;
  end if;
  return null;
end;
$$;
