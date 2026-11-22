-- Timed questions. Each night sets how long teams get per question (default 30 seconds); going live
-- copies it into the game. The clock starts when the host reveals a question. Only the newest question
-- takes answers, and only until its time is up (plus 2 seconds for the network): revealing the next
-- question closes the one before, so nobody goes back and changes an answer.
alter table public.nights
  add column question_seconds smallint not null default 30 check (question_seconds between 5 and 300);
alter table public.games
  add column question_seconds smallint not null default 30 check (question_seconds between 5 and 300),
  add column revealed_at timestamptz;

-- Whole seconds left on the game's newest question; null outside a question or before the first reveal.
create function private.seconds_left(g public.games)
returns integer
language sql
stable
set search_path = ''
as $$
  select case when g.phase = 'question' and g.revealed_at is not null
              then greatest(0, ceil(extract(epoch from (g.revealed_at + make_interval(secs => g.question_seconds) - now()))))::integer
         end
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

  insert into public.answers (team_id, question_id, game_id, org_id, payload)
  values (me.team_id, answered_question_id, g.id, me.org_id, answer_payload)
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
    'team', (select jsonb_build_object('id', t.id, 'name', t.name) from public.teams t where t.id = me.team_id),
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object('number', r.round_number, 'topic', r.round_topic) order by r.round_number)
      from (select distinct round_number, round_topic from public.game_questions where game_id = g.id) r), '[]'::jsonb),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', q.id, 'round', gq.round_number, 'position', gq.position, 'type', q.type, 'text', q.text, 'body', q.body,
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
          'points', case when gq.round_number < g.marked_rounds then private.answer_points(a, q.type, q.answer) end))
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


