create table public.nights (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  venue text not null,
  venue_key text generated always as (lower(trim(venue))) stored,
  night_date date not null,
  status text not null default 'draft' check (status in ('draft','live','played')),
  created_at timestamptz not null default now(),
  unique (owner_id, venue_key, night_date)
);

alter table public.nights enable row level security;

create policy "Hosts manage their own nights"
  on public.nights for all
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
 v
