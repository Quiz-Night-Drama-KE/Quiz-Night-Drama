-- Phones learn whether a music question asks for the song, the artist or both, so they show the
-- right answer boxes. Same function as before otherwise; the clip itself still never reaches phones.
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
          'correct', case when gq.round_number < g.marked_rounds then coalesce(a.override, a.auto_correct, false) end))
      from public.answers a
      join public.game_questions gq on gq.game_id = a.game_id and gq.question_id = a.question_id
      where a.team_id = me.team_id), '[]'::jsonb),
    'disputes', coalesce((
      select jsonb_agg(jsonb_build_object('questionId', d.question_id, 'status', d.status, 'reply', d.reply))
      from public.disputes d where d.team_id = me.team_id), '[]'::jsonb)
  );
end;
$$;
