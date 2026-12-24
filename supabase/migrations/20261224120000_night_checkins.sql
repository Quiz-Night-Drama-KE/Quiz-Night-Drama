-- Check-ins per night: a tone for the built-in set (or none at all), and an optional custom
-- check-in on any round. Go live freezes the night's list onto the game, one entry per round.

alter table public.nights
  add column checkin_tone text not null default 'playful'
    constraint nights_checkin_tone_check check (checkin_tone in ('playful', 'workplace', 'none'));

-- A custom check-in after this round: { "question": text, "answers": [4 texts] }.
alter table public.rounds
  add column checkin jsonb
    constraint rounds_checkin_check check (
      checkin is null or (
        jsonb_typeof(checkin) = 'object'
        and char_length(checkin ->> 'question') between 1 and 200
        and jsonb_typeof(checkin -> 'answers') = 'array'
        and jsonb_array_length(checkin -> 'answers') = 4));

-- The check-in after each round of the game, null for a break without one. Null for games from before
-- this, which keep the built-in set.
alter table public.games
  add column checkins jsonb
    constraint games_checkins_check check (checkins is null or jsonb_typeof(checkins) = 'array');

-- The check-in on a team's phone between rounds: the game's frozen list (null entry: none this break),
-- or isFrozen false for an older game that uses the built-in set.
create function public.player_checkin(team_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me record;
  g public.games;
begin
  select * into me from private.team_for_token(team_token);
  if not found then
    return null;
  end if;
  select * into g from public.games where id = me.game_id;
  return jsonb_build_object('isFrozen', g.checkins is not null, 'checkin', g.checkins -> g.current_round);
end;
$$;

revoke execute on function public.player_checkin(text) from public;
grant execute on function public.player_checkin(text) to anon, authenticated;

-- No check-in this break (the host turned check-ins off): nothing to answer.
create or replace function public.submit_checkin(team_token text, picked smallint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
  g public.games;
  saved integer;
begin
  select * into me from private.team_for_token(team_token);
  if not found then
    raise exception 'This game has ended.' using errcode = 'TNP05';
  end if;
  perform private.throttle_team(me.team_id);
  select * into g from public.games where id = me.game_id;
  if g.phase <> 'marking' or (g.checkins is not null and coalesce(jsonb_typeof(g.checkins -> g.current_round), 'null') = 'null') then
    raise exception 'The check-in has closed.' using errcode = 'TNP06';
  end if;
  insert into public.checkin_votes (game_id, org_id, round_number, team_id, choice)
  values (g.id, me.org_id, g.current_round, me.team_id, picked)
  on conflict (game_id, round_number, team_id) do nothing;
  get diagnostics saved = row_count;
  if saved = 0 then
    raise exception 'Your team has already answered.' using errcode = 'TNP11';
  end if;
end;
$$;
