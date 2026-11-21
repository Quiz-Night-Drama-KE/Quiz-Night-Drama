-- Saved venues: a managed list for hosts to pick from, instead of free text on every night.
-- nights.venue stays plain text (history and imports have no venue, and the question-repeat rule
-- keys on its lower-cased form), so a venue is matched to its nights by name. Renaming a venue
-- rewrites that text for the organization's nights in the same transaction.

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  area text check (area is null or length(area) between 1 and 80),
  notes text check (notes is null or length(notes) between 1 and 500),
  default_max_teams smallint check (default_max_teams between 1 and 100),
  default_players_per_team smallint check (default_players_per_team between 1 and 20),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id)
);

-- One venue per name in an organization, however it is capitalized.
create unique index venues_org_name_key on public.venues (org_id, lower(trim(name)));

create trigger venues_set_updated_at
  before update on public.venues
  for each row execute function public.set_updated_at();

alter table public.venues enable row level security;

create policy "Members manage their organization's venues" on public.venues for all to authenticated
  using (org_id in (select private.user_org_ids())) with check (org_id in (select private.user_org_ids()));

grant select, insert, update, delete on table public.venues to authenticated;
revoke all on table public.venues from anon;

-- One venue for each distinct night venue, ignoring case and surrounding spaces; the newest spelling wins.
insert into public.venues (org_id, name)
select distinct on (n.org_id, lower(trim(n.venue))) n.org_id, left(trim(n.venue), 80)
from public.nights n
where n.venue is not null and trim(n.venue) <> ''
order by n.org_id, lower(trim(n.venue)), n.night_date desc, n.created_at desc;

-- Saves a venue's details. When the name changes, the organization's nights (and the record of
-- which questions were asked there) follow, so "don't repeat questions at this venue" keeps working.
-- Runs as the caller, so row-level security still limits it to their organization.
create function public.update_venue(
  venue_id uuid,
  venue_name text,
  venue_area text,
  venue_notes text,
  venue_max_teams smallint,
  venue_players_per_team smallint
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

  update public.venues v
  set name = new_name,
      area = nullif(trim(venue_area), ''),
      notes = nullif(trim(venue_notes), ''),
      default_max_teams = venue_max_teams,
      default_players_per_team = venue_players_per_team
  where v.id = venue_id;

  if new_name <> trim(existing.name) then
    update public.nights n set venue = new_name
    where n.org_id = existing.org_id and n.venue_key = lower(trim(existing.name));
    update public.question_uses u set venue_key = lower(new_name)
    where u.org_id = existing.org_id and u.venue_key = lower(trim(existing.name));
  end if;
end;
$$;

revoke execute on function public.update_venue(uuid, text, text, text, smallint, smallint) from public, anon;
grant execute on function public.update_venue(uuid, text, text, text, smallint, smallint) to authenticated;
