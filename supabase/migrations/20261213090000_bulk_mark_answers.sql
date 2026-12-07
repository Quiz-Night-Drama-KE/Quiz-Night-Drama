-- Saves the automatic marks for many answers in one call, so ending a round with 50 teams is one
-- round trip instead of one per answer. Marks are worked out in the app; this only writes them.
-- Runs with the caller's rights: row level security still limits hosts to their own games.
-- Any host change is cleared, as automatic marking always did.
create function public.host_mark_answers(target_game_id uuid, marks jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  marked integer;
begin
  -- Lock the game so two tabs ending the same round mark one after the other.
  perform 1 from public.games where id = target_game_id for update;

  update public.answers a
  set auto_correct = m.auto_correct,
      auto_points = m.auto_points,
      is_close_match = m.is_close_match,
      override = null,
      override_points = null
  from jsonb_to_recordset(coalesce(marks, '[]'::jsonb))
    as m(team_id uuid, question_id uuid, auto_correct boolean, auto_points smallint, is_close_match boolean)
  where a.game_id = target_game_id
    and a.team_id = m.team_id
    and a.question_id = m.question_id;
  get diagnostics marked = row_count;
  return marked;
end;
$$;

revoke execute on function public.host_mark_answers(uuid, jsonb) from public, anon;
grant execute on function public.host_mark_answers(uuid, jsonb) to authenticated;
