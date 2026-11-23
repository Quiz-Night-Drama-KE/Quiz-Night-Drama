-- Leaderboard after every question, ties broken by answer time, team avatars, and double points on the final question.

-- How long each answer took (ms from the question appearing to locking in). Breaks ties: fewer points never win.
alter table public.answers add column answer_ms integer check (answer_ms >= 0);

-- The host shows the leaderboard after each question's time is up; the next question hides it.
alter table public.games add column leaderboard_shown boolean not null default false;

-- Double points on the final question: a per-night choice, copied onto the game when it starts.
alter table public.nights add column final_bonus boolean not null default false;
alter table public.games add column final_bonus boolean not null default false;
alter table public.game_questions add column points_multiplier smallint not null default 1 check (points_multiplier in (1, 2));

-- Each team gets one of 15 avatars and one of 8 colours, picked at random, never the same pair as another team in the game.
alter table public.teams add column avatar smallint check (avatar between 0 and 14);
alter table public.teams add column colour smallint check (colour between 0 and 7);
-- Hosts read teams column by column (tokens stay hidden), so the new columns need their own grant.
grant select (avatar, colour) on public.teams to authenticated;

create function private.assign_team_badge()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  pick record;
begin
  if new.avatar is not null and new.colour is not null then
    return new;
  end if;
  -- Prefer an avatar no team has yet, then a colour no team has, then any unused pair.
  select a.n as avatar, c.n as colour into pick
  from generate_series(0, 14) a(n)
  cross join generate_series(0, 7) c(n)
  where not exists (select 1 from public.teams t where t.game_id = new.game_id and t.avatar = a.n and t.colour = c.n)
  order by (select count(*) from public.teams t where t.game_id = new.game_id and t.avatar = a.n),
           (select count(*) from public.teams t where t.game_id = new.game_id and t.colour = c.n),
           random()
  limit 1;
  new.avatar := coalesce(pick.avatar, floor(random() * 15)::smallint);
  new.colour := coalesce(pick.colour, floor(random() * 8)::smallint);
  return new;
end;
$$;

create trigger teams_assign_badge
before insert on public.teams
for each row execute function private.assign_team_badge();

-- Teams already in a running game get theirs now.
update public.teams set avatar = floor(random() * 15)::smallint, colour = floor(random() * 8)::smallint where avatar is null;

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
  select * into g from public.games where id = me.game_id;
  -- Only the newest question in the current round takes answers.
  if g.phase <> 'question' or not exists (
      select 1 from public.game_questions
      where game_id = g.id and question_id = answered_question_id
        and round_number = g.current_round and position = g.shown - 1) then
    raise exception 'Answers for this question are closed.' using errcode = 'TNP06';
  end if;
  -- And only until its time is up (2 seconds' grace for the network).
  if g.revealed_at is not null and now() > g.revealed_at + make_interval(secs => g.question_seconds + 2) then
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

create or replace function public.player_game_data(team_token text)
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

  return jsonb_build_object(
    'game', jsonb_build_object(
      'id', g.id, 'phase', g.phase, 'currentRound', g.current_round, 'shown', g.shown, 'markedRounds', g.marked_rounds,
      -- Seconds left on the newest question, worked out here so a phone's own clock doesn't matter.
      'secondsLeft', private.seconds_left(g), 'questionSeconds', g.question_seconds,
      'title', (select n.title from public.nights n where n.id = g.night_id),
      'venue', (select n.venue from public.nights n where n.id = g.night_id)),
    'team', (select jsonb_build_object('id', t.id, 'name', t.name, 'avatar', t.avatar, 'colour', t.colour) from public.teams t where t.id = me.team_id),
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object('number', r.round_number, 'topic', r.round_topic) order by r.round_number)
      from (select distinct round_number, round_topic from public.game_questions where game_id = g.id) r), '[]'::jsonb),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', q.id, 'round', gq.round_number, 'position', gq.position, 'type', q.type, 'text', q.text, 'body', q.body,
          -- 2 on the final question when the host turned on double points.
          'multiplier', gq.points_multiplier,
          -- Button and Checkbox options are safe to show; reorder items come in a fixed scrambled order.
          'options', case when q.type in ('button', 'checkbox') then q.options end,
          'items', case when q.type = 'reorder' then (
            select jsonb_agg(item order by md5(item || q.id::text)) from jsonb_array_elements_text(q.answer -> 'items') item) end,
          'unit', case when q.type = 'range' then q.answer ->> 'unit' end,
          -- Info slides: an optional image path and, when a check-in is on, its choices.
          'image', case when q.type = 'info' then q.answer ->> 'image' end,
          'checkin', case when q.type = 'info' and coalesce((q.answer -> 'checkin' ->> 'on')::boolean, false)
                          then q.answer -> 'checkin' -> 'options' end,
          -- Music: only what teams name. The clip (video id, start) never reaches phones: the video shows the answer.
          'musicAsk', case when q.type = 'music' then
                        case when q.answer ? 'song' and q.answer ? 'artist' then 'both'
                             when q.answer ? 'artist' then 'artist' else 'song' end end,
          -- The correct answer only once the round has been marked.
          'answer', case when gq.round_number < g.marked_rounds then q.answer end)
        order by gq.round_number, gq.position)
      from public.game_questions gq
      join public.questions q on q.id = gq.question_id
      where gq.game_id = g.id
        and (gq.round_number < g.current_round
             or (gq.round_number = g.current_round and g.phase in ('question', 'marking', 'final') and gq.position < g.shown))), '[]'::jsonb),
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object(
          'questionId', a.question_id, 'payload', a.payload,
          'correct', case when gq.round_number < g.marked_rounds then coalesce(a.override, a.auto_correct, false) end,
          -- Points, for questions worth more than 1 (a music question naming song and artist: 1 each).
          'points', case when gq.round_number < g.marked_rounds then
            case when a.override is true and a.override_points is null
                 then private.question_max_points(q.type, q.answer) * gq.points_multiplier
                 else private.answer_points(a, q.type, q.answer) end end))
      from public.answers a
      join public.game_questions gq on gq.game_id = a.game_id and gq.question_id = a.question_id
      join public.questions q on q.id = a.question_id
      where a.team_id = me.team_id), '[]'::jsonb),
    'disputes', coalesce((
      select jsonb_agg(jsonb_build_object('questionId', d.question_id, 'status', d.status, 'reply', d.reply))
      from public.disputes d where d.team_id = me.team_id), '[]'::jsonb)
  );
end;
$$;
