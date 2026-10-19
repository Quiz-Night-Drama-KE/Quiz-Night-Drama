-- 1. PIN guessing: join_game is no longer callable from browsers. Only the app server
--    (with the secret key) calls it, passing the caller's IP, so limits can't be dodged
--    by inventing a new device key or calling the API directly.
-- 2. Realtime: game channels become private. Anyone may listen for "changed", but only
--    members of the game's organization may broadcast on it.

alter table private.pin_attempts add column client_ip text not null default '';
create index pin_attempts_ip_idx on private.pin_attempts (client_ip, created_at);

drop function public.join_game(text, text, text);

-- Raised errors as before: TNP01 too many attempts, TNP03 name taken, TNP04 finished, 22023 invalid input.
-- A wrong PIN returns error_code TNP02 so the failed attempt is kept.
create function public.join_game(game_pin text, team_name text, device_key text, client_ip text)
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
  -- share one Wi-Fi address), and 300 a minute across everyone.
  if (select count(*) from private.pin_attempts where client_key = device and created_at > now() - interval '10 minutes') >= 10
     or (ip <> '' and (select count(*) from private.pin_attempts where client_ip = ip and created_at > now() - interval '10 minutes') >= 30)
     or (select count(*) from private.pin_attempts where created_at > now() - interval '1 minute') >= 300 then
    raise exception 'Too many attempts. Wait a few minutes, then try again.' using errcode = 'TNP01';
  end if;

  select * into found_game from public.games where pin = digits and phase <> 'closed';
  if not found then
    insert into private.pin_attempts (client_key, client_ip) values (device, ip);
    return query select null::text, null::uuid, 'TNP02'::text;
    return;
  end if;
  if found_game.phase = 'final' then
    raise exception 'This game has finished.' using errcode = 'TNP04';
  end if;
  if exists (select 1 from public.teams where game_id = found_game.id and name_key = lower(clean_name)) then
    raise exception 'Another team already has that name.' using errcode = 'TNP03';
  end if;

  new_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.teams (org_id, game_id, name, token_hash)
  values (found_game.org_id, found_game.id, clean_name, private.hash_token(new_token));

  return query select new_token, found_game.id, null::text;
end;
$$;

revoke execute on function public.join_game(text, text, text, text) from public, anon, authenticated;
grant execute on function public.join_game(text, text, text, text) to service_role;

-- ---------- private realtime channels: topic "game:<game id>" ----------

create policy "Anyone can listen to game channels"
  on realtime.messages for select to anon, authenticated
  using (realtime.messages.extension = 'broadcast' and realtime.topic() like 'game:%');

create policy "Organization members broadcast on their games"
  on realtime.messages for insert to authenticated
  with check (
    realtime.messages.extension = 'broadcast'
    and exists (
      select 1 from public.games g
      where 'game:' || g.id::text = realtime.topic()
        and g.org_id in (select private.user_org_ids())
    )
  );
