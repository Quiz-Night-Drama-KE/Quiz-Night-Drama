-- A saved venue is just a name: area, usual team limits and notes are removed.

alter table public.venues
  drop column area,
  drop column notes,
  drop column default_max_teams,
  drop column default_players_per_team;

drop function public.update_venue(uuid, text, text, text, smallint, smallint);

-- Renames a venue. The organization's nights (and the record of which questions were asked there)
-- follow, so "don't repeat questions at this venue" keeps working.
-- Runs as the caller, so row-level security still limits it to their organization.
create function public.update_venue(
  venue_id uuid,
  venue_name text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  existing public.venues;
  new_name text := trim(venue_name);
begin
  select * into existing from public.venues v where v.id = venue_id for update;
  if not found then
    raise exception 'Venue not found.' using errcode = 'P0002';
  end if;

  update public.venues v set name = new_name where v.id = venue_id;

  if new_name <> trim(existing.name) then
    update public.nights n set venue = new_name
    where n.org_id = existing.org_id and n.venue_key = lower(trim(existing.name));
    update public.question_uses u set venue_key = lower(new_name)
    where u.org_id = existing.org_id and u.venue_key = lower(trim(existing.name));
  end if;
end;
$$;

revoke execute on function public.update_venue(uuid, text) from public, anon;
grant execute on function public.update_venue(uuid, text) to authenticated;
