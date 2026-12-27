-- Info slides and polls (questions of type 'info') are removed from the app. No question of that type
-- exists, so the questions table now refuses the type, and every function that treated info slides
-- differently no longer does. The slide-images storage bucket stays for now; it is removed separately.

alter table public.questions drop constraint questions_type_check;
alter table public.questions
  add constraint questions_type_check check (type in ('button', 'checkbox', 'reorder', 'range', 'typeanswer', 'music'));

-- ---------- the question library ----------
-- Same as 20261224130000_library_keeps_approved_questions.sql, without the info slide exception.
-- A question kept in the library once it leaves its round or night.
create or replace function private.is_library_original(question public.questions)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select question.status = 'approved' and question.copied_from is null;
$$;

-- Same as 20261226130100_topic_spelling_any_collation.sql, without the info slide exception.
create or replace function public.question_topic_counts(topics_org_id uuid)
returns table (name text, question_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select min(trim(q.topic) collate "C"), count(*)
  from public.questions q
  where q.org_id = topics_org_id and q.archived_at is null and q.topic is not null
  group by lower(trim(q.topic))
  order by 1
$$;

-- ---------- running a game ----------
-- Same as 20261210090000_early_question_leaderboard.sql: every question can now close early.
create or replace function public.host_show_leaderboard_early(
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

-- Same as 20261224090000_checkin_locks_in.sql; only a comment changed.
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
  -- And only once.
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

-- Same as 20261226110100_phone_functions_throttled.sql, without info slides' text, image and check-in,
-- and every question counts towards a round's total.
create or replace function public.player_game_data(team_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
  g public.games;
begin
  if not private.is_team_token(team_token) then
    return null;
  end if;
  perform private.throttle_phone('read', team_token, 240);
  -- The regular team_for_token helper intentionally stops mutations after close.
  -- Keep closed-game recap access to 12 hours after close; mutations remain blocked.
  select t.id as team_id, t.game_id, t.org_id
    into me
  from public.teams t
  join public.games joined_game on joined_game.id = t.game_id
  where t.token_hash = private.hash_token(team_token)
    and (joined_game.phase <> 'closed' or joined_game.closed_at > now() - interval '12 hours');
  if not found then
    return null;
  end if;
  select * into g from public.games where id = me.game_id;

  return jsonb_build_object(
    'game', jsonb_build_object(
      'id', g.id, 'phase', g.phase, 'currentRound', g.current_round, 'shown', g.shown, 'markedRounds', g.marked_rounds,
      -- Seconds left on the newest question, worked out here so a phone's own clock doesn't matter.
      'secondsLeft', private.seconds_left(g), 'questionSeconds', g.question_seconds + g.extra_seconds,
      'leaderboardShown', g.leaderboard_shown,
      'title', (select n.title from public.nights n where n.id = g.night_id),
      'venue', (select n.venue from public.nights n where n.id = g.night_id)),
    'team', (select jsonb_build_object('id', t.id, 'name', t.name, 'avatar', t.avatar, 'colour', t.colour, 'code', t.rejoin_code) from public.teams t where t.id = me.team_id),
    -- After the host shows the leaderboard: how this team did on that question, and where it stands.
    'result', case when g.phase = 'question' and g.leaderboard_shown then g.question_results -> (me.team_id::text) end,
    -- Between rounds: this team's pick in the "How's it going?" check-in.
    'checkinChoice', (select v.choice from public.checkin_votes v where v.game_id = g.id and v.team_id = me.team_id and v.round_number = g.current_round),
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object('number', r.round_number, 'topic', r.round_topic, 'questionCount', r.question_count) order by r.round_number)
      from (
        select gq.round_number, gq.round_topic, count(*) as question_count
        from public.game_questions gq
        join public.questions q on q.id = gq.question_id
        where gq.game_id = g.id
        group by gq.round_number, gq.round_topic
      ) r), '[]'::jsonb),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', q.id, 'round', gq.round_number, 'position', gq.position, 'type', q.type, 'text', q.text,
          -- 2 on the final question when the host turned on double points.
          'multiplier', gq.points_multiplier,
          -- Button and Checkbox options are safe to show; reorder items come in a fixed scrambled order.
          'options', case when q.type in ('button', 'checkbox') then q.options end,
          'items', case when q.type = 'reorder' then (
            select jsonb_agg(item order by md5(item || q.id::text)) from jsonb_array_elements_text(q.answer -> 'items') item) end,
          'unit', case when q.type = 'range' then q.answer ->> 'unit' end,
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
             or (gq.round_number = g.current_round and g.phase in ('question', 'marking', 'final', 'closed') and gq.position < g.shown))), '[]'::jsonb),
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

-- ---------- closing a game ----------
-- Same as 20261226100100_close_game_once.sql: every question's statistics are counted.
create or replace function private.record_game_results(target_game_id uuid)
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
      where q.id in (select question_id from public.game_questions where game_id = g.id);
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
