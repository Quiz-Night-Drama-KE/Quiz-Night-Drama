-- The three phone-side functions that had no limit now count calls per team token and refuse past it
-- (error TNP12), and reject anything that isn't shaped like a token before touching a table.
-- Limits are per token, per minute, and well above real use:
--   reading the game / check-in: 240. A phone refreshes every 4 s (15 a minute) when live updates are
--     down and on each game event otherwise; a check-in break reads twice per refresh.
--   leaving a game: 10. One tap.
-- They were `stable` (read-only); counting needs a write, so they are now volatile.
-- Unknown or malformed tokens still get the same quiet answer as before (nothing), so a guess learns nothing.

-- ---------- reading the game ----------
-- Same body as 20261211090000_player_round_progress.sql, plus the token check and the limit.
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
        select gq.round_number, gq.round_topic, count(*) filter (where q.type <> 'info') as question_count
        from public.game_questions gq
        join public.questions q on q.id = gq.question_id
        where gq.game_id = g.id
        group by gq.round_number, gq.round_topic
      ) r), '[]'::jsonb),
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

-- ---------- reading the check-in ----------
create or replace function public.player_checkin(team_token text)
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
  select * into me from private.team_for_token(team_token);
  if not found then
    return null;
  end if;
  select * into g from public.games where id = me.game_id;
  return jsonb_build_object('isFrozen', g.checkins is not null, 'checkin', g.checkins -> g.current_round);
end;
$$;

-- ---------- leaving a game ----------
create or replace function public.leave_game(team_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
begin
  if not private.is_team_token(team_token) then
    return;
  end if;
  perform private.throttle_phone('leave', team_token, 10);
  select * into me from private.team_for_token(team_token);
  if not found then
    return;
  end if;
  delete from public.teams t
  using public.games g
  where t.id = me.team_id
    and g.id = t.game_id
    and g.phase = 'lobby'
    and not exists (select 1 from public.answers a where a.team_id = t.id);
end;
$$;

-- Answers, flags and check-in answers find their team through this lookup: a malformed token now finds
-- nothing before any table is read, and fails the same way an unknown one does ("This game has ended.").
create or replace function private.team_for_token(team_token text)
returns table (team_id uuid, game_id uuid, org_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.game_id, t.org_id
  from public.teams t
  join public.games g on g.id = t.game_id
  where private.is_team_token(team_token)
    and t.token_hash = private.hash_token(team_token) and g.phase <> 'closed';
$$;
