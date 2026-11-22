-- While a night is live its plan is locked: the running game reads the night's questions, so editing
-- them mid-game would change what the venue screen and phones show. Allowed while live, because the
-- game itself needs them: accepting a team's answer when a flagged mark is settled (questions.answer),
-- recording results when the game closes (times_played, times_correct), topic sorting and
-- out-of-date checks, and the night's own status changing (going live, ending, closing).

create function private.block_live_night_question_edits()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  night uuid := case when tg_op = 'DELETE' then old.night_id else new.night_id end;
begin
  if night is null or not exists (select 1 from public.nights where id = night and status = 'live') then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_op = 'UPDATE'
     and (new.text, new.type, new.body, new.options, new.round_id, new.position, new.status, new.night_id)
         is not distinct from (old.text, old.type, old.body, old.options, old.round_id, old.position, old.status, old.night_id) then
    return new;
  end if;
  raise exception 'This night is live, so its questions can''t change until it ends.' using errcode = 'TNL01';
end;
$$;

create trigger questions_locked_while_live
  before insert or update or delete on public.questions
  for each row execute function private.block_live_night_question_edits();

create function private.block_live_night_round_edits()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.nights where id = case when tg_op = 'DELETE' then old.night_id else new.night_id end and status = 'live') then
    raise exception 'This night is live, so its rounds can''t change until it ends.' using errcode = 'TNL01';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger rounds_locked_while_live
  before insert or update or delete on public.rounds
  for each row execute function private.block_live_night_round_edits();

create function private.block_live_night_edits()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and old.status = 'live' then
    raise exception 'This night is live. End the game before deleting it.' using errcode = 'TNL01';
  end if;
  if tg_op = 'UPDATE' and old.status = 'live' and new.status = 'live'
     -- Venue isn't locked: renaming a venue on the Venues page renames it on every night held there.
     and (new.title, new.night_date) is distinct from (old.title, old.night_date) then
    raise exception 'This night is live, so its details can''t change until it ends.' using errcode = 'TNL01';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger nights_locked_while_live
  before update or delete on public.nights
  for each row execute function private.block_live_night_edits();
