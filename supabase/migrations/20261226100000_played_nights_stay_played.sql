-- A played night (run in the app or imported) is the record of what happened, so it can never go back
-- to a draft or live: its results, answers and venue history would stop counting as played. Details like
-- the title can still change. Deleting an organization deletes rather than updates, so it isn't affected.

create function private.block_unplaying_nights()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'played' and new.status is distinct from 'played' then
    raise exception 'This night has been played, so it can''t go back to a draft.' using errcode = 'TNN01';
  end if;
  return new;
end;
$$;

create trigger nights_stay_played
  before update of status on public.nights
  for each row execute function private.block_unplaying_nights();
