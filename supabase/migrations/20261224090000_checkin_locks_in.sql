-- A check-in answer locks in like any other: a team's first pick stands, a second is refused.
-- That covers the check-in between rounds and an info slide's poll.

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
  if g.phase <> 'marking' then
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

  -- A failed call rolls back its throttle hit, so turn away closed questions before taking the lock.
  -- The same checks run again under the lock below, in case the question closed in between.
  select * into g from public.games where id = me.game_id;
  if g.phase <> 'question' or g.leaderboard_shown or not exists (
      select 1 from public.game_questions
      where game_id = g.id and question_id = answered_question_id
        and round_number = g.current_round and position = g.shown - 1) then
    raise exception 'Answers for this question are closed.' using errcode = 'TNP06';
  end if;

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
  -- And only once, an info slide's poll included.
  if exists (
      select 1 from public.answers a
      where a.team_id = me.team_id and a.question_id = answered_question_id) then
    raise exception 'Your answer is already locked in.' using errcode = 'TNP08';
  end if;

  -- How long the team took, from the question appearing to locking in: breaks ties between teams on the same points.
  insert into public.answers (team_id, question_id, game_id, org_id, payload, answer_ms)
  values (me.team_id, answered_question_id, g.id, me.org_id, answer_payload,
          case when g.revealed_at is not null then greatest(0, round(extract(epoch from (now() - g.revealed_at)) * 1000))::integer end)
  on conflict (team_id, question_id) do update set payload = excluded.payload, submitted_at = now();
end;
$$;
