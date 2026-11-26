-- Hosts can close a scored question early only after every team has answered.
-- The game-row lock serializes this with joins and answer submissions.
create function public.host_show_leaderboard_early(
  target_game_id uuid,
  target_question_id uuid,
  target_shown smallint,
  target_results jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.games;
begin
  select * into g
  from public.games
  where id = target_game_id
  for update;

  if not found or g.phase <> 'question' or g.shown <> target_shown or g.leaderboard_shown then
    return false;
  end if;
  if not exists (
    select 1 from public.organization_members m
    where m.org_id = g.org_id and m.user_id = auth.uid()
  ) then
    raise exception 'Not allowed to show this leaderboard.' using errcode = '42501';
  end if;
  if g.revealed_at is null
     or now() >= g.revealed_at + make_interval(secs => g.question_seconds + g.extra_seconds) then
    return false;
  end if;
  if not exists (
    select 1
    from public.game_questions gq
    join public.questions q on q.id = gq.question_id
    where gq.game_id = g.id
      and gq.question_id = target_question_id
      and gq.round_number = g.current_round
      and gq.position = g.shown - 1
      and q.type <> 'info'
  ) then
    return false;
  end if;
  if not exists (select 1 from public.teams t where t.game_id = g.id)
     or exists (
       select 1
       from public.teams t
       where t.game_id = g.id
         and not exists (
           select 1
           from public.answers a
           where a.game_id = g.id
             and a.team_id = t.id
             and a.question_id = target_question_id
         )
     ) then
    return false;
  end if;

  update public.games
  set leaderboard_shown = true,
      question_results = coalesce(target_results, '{}'::jsonb)
  where id = g.id;
  return true;
end;
$$;

revoke execute on function public.host_show_leaderboard_early(uuid, uuid, smallint, jsonb) from public, anon;
grant execute on function public.host_show_leaderboard_early(uuid, uuid, smallint, jsonb) to authenticated;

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
