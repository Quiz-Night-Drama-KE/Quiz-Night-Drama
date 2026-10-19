-- Fix: join_game's client_ip parameter clashed with pin_attempts.client_ip, so every join
-- failed with "column reference is ambiguous". Table columns are now qualified with aliases.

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
  -- share one Wi-Fi address), and 300 a minute across everyone.
  if (select count(*) from private.pin_attempts pa where pa.client_key = device and pa.created_at > now() - interval '10 minutes') >= 10
     or (ip <> '' and (select count(*) from private.pin_attempts pa where pa.client_ip = ip and pa.created_at > now() - interval '10 minutes') >= 30)
     or (select count(*) from private.pin_attempts pa where pa.created_at > now() - interval '1 minute') >= 300 then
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
