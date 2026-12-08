-- Broadcast live-game changes from the database, the moment they're saved.
--
-- Until now only the host's browser broadcast, and only after its server action had finished
-- re-rendering the host page, so the venue screen showed a new question late (with its timer
-- already running). Phones can't broadcast at all, so a team's answer only reached the venue
-- on its next poll, and sometimes after the question had closed.
--
-- Two events on the game's private channel ("game:<game id>"):
--   changed:  the game itself moved on (phase, question shown, answer shown, timer). Everyone refetches.
--   activity: a team answered, joined, left, checked in or flagged a mark. Only the venue screen and
--             the host refetch, so 50 phones aren't asked to reload for every answer.
-- Statement-level triggers send one message per game per statement, so marking a whole round
-- sends one message, not one per answer. A broadcast that fails never blocks the write.

create function private.broadcast_game_event(game_ids uuid[], event text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  foreach target in array coalesce(game_ids, '{}') loop
    begin
      perform realtime.send('{}'::jsonb, event, 'game:' || target::text, true);
    exception when others then
      -- Polling still brings the change; never fail the write over a broadcast.
      null;
    end;
  end loop;
end;
$$;
revoke execute on function private.broadcast_game_event(uuid[], text) from public, anon, authenticated;

create function private.broadcast_game_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.broadcast_game_event(array(select distinct id from changed_rows), 'changed');
  return null;
end;
$$;

-- For tables with a game_id column. TG_OP picks the transition table that exists.
create function private.broadcast_game_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.broadcast_game_event(array(select distinct game_id from changed_rows), 'activity');
  return null;
end;
$$;
revoke execute on function private.broadcast_game_changed() from public, anon, authenticated;
revoke execute on function private.broadcast_game_activity() from public, anon, authenticated;

create trigger broadcast_game_changed after update on public.games
  referencing new table as changed_rows for each statement execute function private.broadcast_game_changed();

-- A trigger with a transition table can only fire on one kind of change, hence one per change.
create trigger broadcast_answer_insert after insert on public.answers
  referencing new table as changed_rows for each statement execute function private.broadcast_game_activity();
create trigger broadcast_answer_update after update on public.answers
  referencing new table as changed_rows for each statement execute function private.broadcast_game_activity();

create trigger broadcast_team_insert after insert on public.teams
  referencing new table as changed_rows for each statement execute function private.broadcast_game_activity();
create trigger broadcast_team_delete after delete on public.teams
  referencing old table as changed_rows for each statement execute function private.broadcast_game_activity();

create trigger broadcast_checkin_insert after insert on public.checkin_votes
  referencing new table as changed_rows for each statement execute function private.broadcast_game_activity();
create trigger broadcast_checkin_update after update on public.checkin_votes
  referencing new table as changed_rows for each statement execute function private.broadcast_game_activity();

create trigger broadcast_dispute_insert after insert on public.disputes
  referencing new table as changed_rows for each statement execute function private.broadcast_game_activity();
create trigger broadcast_dispute_update after update on public.disputes
  referencing new table as changed_rows for each statement execute function private.broadcast_game_activity();
