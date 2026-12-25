-- A question asked on a played night is part of that night's record (its answers, scores and the
-- venue's history), so it can't be deleted. Questions only on draft nights or in the library can.
-- Deleting the whole organization still clears everything: by the time its questions are removed the
-- organization row is already gone.

create function private.block_played_question_deletes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.organizations where id = old.org_id) then
    return old;
  end if;
  if exists (select 1 from public.nights where id = old.night_id and status = 'played')
     or exists (
       select 1 from public.game_questions gq join public.games g on g.id = gq.game_id
       join public.nights n on n.id = g.night_id
       where gq.question_id = old.id and n.status = 'played'
     ) then
    raise exception 'This question was asked on a played night, so it can''t be deleted.' using errcode = 'TNQ01';
  end if;
  return old;
end;
$$;

create trigger questions_on_played_nights_stay
  before delete on public.questions
  for each row execute function private.block_played_question_deletes();
