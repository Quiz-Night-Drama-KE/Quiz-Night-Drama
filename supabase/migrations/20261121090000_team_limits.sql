-- Team limits and rejoining.
-- 1. Hosts can set how many teams may join a game and how many players a team should have
--    (shown to teams, not enforced: one phone plays for the whole team). Both are optional.
--    With no team limit set, a game still stops at 100 teams so one script can't flood the lobby.
-- 2. One team per phone: a team remembers the (hashed) device key that created it, and the
--    same phone joining again gets its own team back instead of a second one.

alter table public.games
  add column max_teams smallint check (max_teams between 1 and 100),
  add column players_per_team smallint check (players_per_team between 1 and 20);

-- Hashed like team tokens. Not in the column grant to hosts, so it never leaves the database.
alter table public.teams add column device_hash text;
create unique index teams_game_device_key on public.teams (game_id, device_hash) where device_hash is not null;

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
  phone_hash text;
  rejoined_team uuid;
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

  -- Locks the game row so two phones joining at once can't both take the last place.
  select * into found_game from public.games g where g.pin = digits and g.phase <> 'closed' for update;
  if not found then
    insert into private.pin_attempts (client_key, client_ip) values (device, ip);
    return query select null::text, null::uuid, 'TNP02'::text;
    return;
  end if;
  if found_game.phase = 'final' then
    raise exception 'This game has finished.' using errcode = 'TNP04';
  end if;
  -- A phone that already joined this game (it left, or lost its team cookie) gets its team back
  -- with a fresh token, whatever name it typed. The device key is an httpOnly cookie, so only
  -- that phone has it.
  if device <> '' then
    phone_hash := private.hash_token(device);
    new_token := encode(extensions.gen_random_bytes(32), 'hex');
    update public.teams t set token_hash = private.hash_token(new_token)
    where t.game_id = found_game.id and t.device_hash = phone_hash
    returning t.id into rejoined_team;
    if rejoined_team is not null then
      return query select new_token, found_game.id, null::text;
      return;
    end if;
  end if;

  -- The host's team limit, or 100 when they didn't set one, so nobody can flood the lobby.
  if (select count(*) from public.teams t where t.game_id = found_game.id) >= coalesce(found_game.max_teams, 100) then
    raise exception 'This game is full.' using errcode = 'TNP05';
  end if;

  if exists (select 1 from public.teams t where t.game_id = found_game.id and t.name_key = lower(clean_name)) then
    raise exception 'Another team already has that name.' using errcode = 'TNP03';
  end if;

  new_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.teams (org_id, game_id, name, token_hash, device_hash)
  values (found_game.org_id, found_game.id, clean_name, private.hash_token(new_token), phone_hash);

  return query select new_token, found_game.id, null::text;
end;
$$;
