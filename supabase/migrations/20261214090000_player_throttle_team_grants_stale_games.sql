-- 1. Rate limit: each team may answer, flag or check in at most 30 times a minute. Real play is a
--    handful a minute; this stops a script with a stolen team token from flooding the database.
-- 2. Hosts can no longer write a team's hidden token (or insert teams): only the join and rejoin
--    functions create teams. Hosts keep delete (removing a team) and changing name, avatar or colour.
-- 3. Games left open for 12 hours are closed nightly, so an abandoned game doesn't block the
--    organization from starting another. A finished game counts as played; anything else goes back to draft.

-- ---------- 1. rate limit ----------

create table private.team_throttle (
  team_id uuid primary key references public.teams(id) on delete cascade,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

-- Counts one action for the team in the current minute; raises TNP10 past 30.
create function private.throttle_team(target_team_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  used integer;
begin
  insert into private.team_throttle as t (team_id, window_start, hits)
  values (target_team_id, now(), 1)
  on conflict (team_id) do update
    set hits = case when t.window_start < now() - interval '1 minute' then 1 else t.hits + 1 end,
        window_start = case when t.window_start < now() - interval '1 minute' then now() else t.window_start end
  returning hits into used;
  if used > 30 then
    raise exception 'Slow down a moment, then try again.' using errcode = 'TNP10';
  end if;
end;
$$;

revoke all on function private.throttle_team(uuid) from public, anon, authenticated;

create or replace function public.submit_answer(team_token text, answered_question_id uuid, answer_payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
  g public.games;
begin
  select * into me from private.team_for_token(team_token);
  if not found then
    raise exception 'This game has ended.' using errcode = 'TNP05';
  end if;
  perform private.throttle_team(me.team_id);
  select * into g from public.games where id = me.game_id for update;
  -- Only the newest question in the current round takes answers, until its leaderboard is shown.
  if g.phase <> 'question' or g.leaderboard_shown or not exists (
      select 1 from public.game_questions
      where game_id = g.id and question_id = answered_question_id
        and round_number = g.current_round and position = g.shown - 1) then
    raise exception 'Answers for this question are closed.' using errcode = 'TNP06';
  end if;
  -- And only until its time is up (2 seconds' grace for the network).
  if g.revealed_at is not null and now() > g.revealed_at + make_interval(secs => g.question_seconds + g.extra_seconds + 2) then
    raise exception 'Time''s up for this question.' using errcode = 'TNP07';
  end if;
  -- And only once.
  if exists (
      select 1 from public.answers a
      join public.questions q on q.id = a.question_id
      where a.team_id = me.team_id and a.question_id = answered_question_id and q.type <> 'info') then
    raise exception 'Your answer is already locked in.' using errcode = 'TNP08';
  end if;

  -- How long the team took, from the question appearing to locking in: breaks ties between teams on the same points.
  insert into public.answers (team_id, question_id, game_id, org_id, payload, answer_ms)
  values (me.team_id, answered_question_id, g.id, me.org_id, answer_payload,
          case when g.revealed_at is not null then greatest(0, round(extract(epoch from (now() - g.revealed_at)) * 1000))::integer end)
  on conflict (team_id, question_id) do update set payload = excluded.payload, submitted_at = now();
end;
$$;

create or replace function public.flag_mark(team_token text, flagged_question_id uuid, flag_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
  g public.games;
begin
  select * into me from private.team_for_token(team_token);
  if not found then
    raise exception 'This game has ended.' using errcode = 'TNP05';
  end if;
  perform private.throttle_team(me.team_id);
  select * into g from public.games where id = me.game_id;
  if not exists (
      select 1 from public.game_questions gq
      where gq.game_id = g.id and gq.question_id = flagged_question_id
        and (gq.round_number < g.marked_rounds
             or exists (select 1 from public.answers a where a.team_id = me.team_id and a.question_id = gq.question_id and a.auto_correct is not null))) then
    raise exception 'That question hasn’t been marked yet.' using errcode = 'TNP06';
  end if;

  insert into public.disputes (org_id, game_id, team_id, question_id, note)
  values (me.org_id, g.id, me.team_id, flagged_question_id, left(trim(coalesce(flag_note, '')), 300))
  on conflict (team_id, question_id) do nothing;
end;
$$;

create or replace function public.submit_checkin(team_token text, picked smallint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
  g public.games;
begin
  select * into me from private.team_for_token(team_token);
  if not found then
    raise exception 'This game has ended.' using errcode = 'TNP05';
  end if;
  perform private.throttle_team(me.team_id);
  select * into g from public.games where id = me.game_id;
  if g.phase <> 'marking' then
    raise exception 'The check-in has closed.' using errcode = 'TNP06';
  end if;
  insert into public.checkin_votes (game_id, org_id, round_number, team_id, choice)
  values (g.id, me.org_id, g.current_round, me.team_id, picked)
  on conflict (game_id, round_number, team_id) do update set choice = excluded.choice;
end;
$$;

-- ---------- 2. team token ----------

revoke insert, update on public.teams from authenticated;
grant update (name, avatar, colour) on public.teams to authenticated;

-- ---------- 3. stale games ----------

create function private.close_stale_games()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Read the phase before closing: an update's returning clause only sees the new values.
  with stale as (
    select id, night_id, org_id, phase = 'final' as finished
    from public.games
    where phase <> 'closed' and updated_at < now() - interval '12 hours'
    for update
  ), closed as (
    update public.games g
    set phase = 'closed', closed_at = now()
    from stale
    where g.id = stale.id
    returning stale.night_id, stale.org_id, stale.finished
  )
  update public.nights n
  set status = case when closed.finished then 'played' else 'draft' end
  from closed
  where n.id = closed.night_id and n.org_id = closed.org_id;

  delete from private.team_throttle where window_start < now() - interval '1 day';
end;
$$;

revoke all on function private.close_stale_games() from public, anon, authenticated;

-- 03:30 UTC (06:30 in Nairobi), after the nightly retention clean-up.
select cron.schedule('close-stale-games', '30 3 * * *', $$select private.close_stale_games()$$);
