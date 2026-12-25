-- Ending a quiz in one transaction that is safe to retry. Before, the app wrote question use,
-- difficulty statistics, the night's status and the game's phase one by one: a failure part way left
-- the night half closed with no way to retry, and a retry could add the same results to a question's
-- statistics twice. Now private.record_game_results does all of it at once, and
-- games.results_recorded_at notes that the statistics were added, so they are only ever added once.

alter table public.games add column results_recorded_at timestamptz;

-- Games closed as played before this change already had their statistics added.
update public.games g
set results_recorded_at = coalesce(g.closed_at, g.updated_at)
from public.nights n
where n.id = g.night_id and g.phase = 'closed' and n.status = 'played';

-- Records a finished game's results and closes it: where each question was used (so it isn't repeated
-- at that venue), each question's difficulty from every team that played (once per game), the night
-- as played and the game as closed. Running it again changes nothing.
create function private.record_game_results(target_game_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.games;
  n public.nights;
  team_count integer;
begin
  select * into g from public.games where id = target_game_id for update;
  if not found then
    return;
  end if;
  select * into n from public.nights where id = g.night_id and org_id = g.org_id;

  if n.id is not null and trim(coalesce(n.venue, '')) <> '' then
    insert into public.question_uses (question_id, night_id, org_id, venue_key, used_on)
    select distinct gq.question_id, n.id, gq.org_id, lower(trim(n.venue)), (now() at time zone 'Africa/Nairobi')::date
    from public.game_questions gq
    where gq.game_id = g.id
    on conflict (question_id, night_id) do nothing;
  end if;

  if g.results_recorded_at is null then
    select count(*) into team_count from public.teams where game_id = g.id;
    if team_count > 0 then
      -- Fully right counts as correct, the same rule as isMarkedCorrect in the app.
      update public.questions q
      set times_played = q.times_played + team_count,
          times_correct = q.times_correct + (
            select count(*) from public.answers a
            where a.game_id = g.id and a.question_id = q.id
              and private.answer_points(a, q.type, q.answer) >= private.question_max_points(q.type, q.answer)
          )
      where q.id in (select question_id from public.game_questions where game_id = g.id)
        and q.type <> 'info';
    end if;
  end if;

  update public.games
  set phase = 'closed', closed_at = coalesce(closed_at, now()), results_recorded_at = coalesce(results_recorded_at, now())
  where id = g.id;

  if n.id is not null then
    update public.nights set status = 'played' where id = n.id and status <> 'played';
  end if;
end;
$$;

revoke all on function private.record_game_results(uuid) from public, anon, authenticated;

-- The host ends the quiz once the winner is revealed. Safe to call again: a game whose results are
-- already saved returns without changing anything, so a retry after a dropped connection succeeds.
create function public.close_game(target_game_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.games;
begin
  select * into g from public.games where id = target_game_id for update;
  if not found or g.org_id not in (select private.user_org_ids()) then
    raise exception 'That game isn''t running.' using errcode = 'TNC01';
  end if;
  if g.phase = 'closed' then
    if g.results_recorded_at is not null then
      return;
    end if;
    raise exception 'That game isn''t running.' using errcode = 'TNC01';
  end if;
  if g.phase <> 'final' then
    raise exception 'Finish the quiz before closing the night.' using errcode = 'TNC02';
  end if;
  if exists (select 1 from public.disputes where game_id = g.id and status = 'open') then
    raise exception 'Settle every flagged mark before closing the night.' using errcode = 'TNC03';
  end if;
  perform private.record_game_results(g.id);
end;
$$;

revoke execute on function public.close_game(uuid) from public, anon;
grant execute on function public.close_game(uuid) to authenticated;

-- The nightly clean-up now saves a finished game's results the same way, instead of only marking the
-- night played. A game left unfinished sends its live night back to drafts.
create or replace function private.close_stale_games()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  stale record;
begin
  for stale in
    select id, night_id, org_id, phase
    from public.games
    where phase <> 'closed' and updated_at < now() - interval '12 hours'
  loop
    if stale.phase = 'final' then
      perform private.record_game_results(stale.id);
    else
      update public.games set phase = 'closed', closed_at = now() where id = stale.id;
      update public.nights set status = 'draft' where id = stale.night_id and org_id = stale.org_id and status = 'live';
    end if;
  end loop;

  delete from private.team_throttle where window_start < now() - interval '1 day';
  delete from private.invitation_sends where sent_at < now() - interval '2 days';
end;
$$;
