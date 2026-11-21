-- Saved venues: organizations can't see or change each other's venues, names are unique per
-- organization ignoring case, renaming a venue rewrites its nights and question history, and the
-- migration's backfill makes one venue per distinct night venue.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000d0a1', 'venues-a@example.com', '{"organization_name":"Venues A"}'),
  ('00000000-0000-4000-8000-00000000d0b1', 'venues-b@example.com', '{"organization_name":"Venues B"}');

create temporary table orgs on commit drop as
select
  (select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000d0a1') as a,
  (select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000d0b1') as b;
grant select on orgs to authenticated;

-- Nights with messy venue text, to backfill from: "Pub" three ways in A, "pub" once in B.
insert into public.nights (org_id, owner_id, title, venue, night_date)
select a, '00000000-0000-4000-8000-00000000d0a1', 'N1', 'The Pub', '2026-01-01' from orgs
union all select a, '00000000-0000-4000-8000-00000000d0a1', 'N2', '  the pub ', '2026-02-01' from orgs
union all select a, '00000000-0000-4000-8000-00000000d0a1', 'N3', 'THE PUB', '2026-03-01' from orgs
union all select a, '00000000-0000-4000-8000-00000000d0a1', 'N4', 'Bar', '2026-04-01' from orgs
union all select a, '00000000-0000-4000-8000-00000000d0a1', 'N5', '   ', '2026-05-01' from orgs
union all select b, '00000000-0000-4000-8000-00000000d0b1', 'N6', 'the pub', '2026-01-01' from orgs;

delete from public.venues where org_id in (select a from orgs union select b from orgs);

-- The migration's backfill statement, run against these nights.
insert into public.venues (org_id, name)
select distinct on (n.org_id, lower(trim(n.venue))) n.org_id, left(trim(n.venue), 80)
from public.nights n
where n.venue is not null and trim(n.venue) <> ''
  and n.org_id in (select a from orgs union select b from orgs)
order by n.org_id, lower(trim(n.venue)), n.night_date desc, n.created_at desc;

select is((select count(*) from public.venues where org_id = (select a from orgs)), 2::bigint,
  'Backfill makes one venue per distinct trimmed, case-insensitive night venue');
select is((select name from public.venues where org_id = (select a from orgs) and lower(name) = 'the pub'), 'THE PUB',
  'Backfill keeps the newest spelling');
select is((select count(*) from public.venues where org_id = (select b from orgs)), 1::bigint,
  'Backfill keeps each organization''s venues apart');

-- ---------- organization A's owner ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000d0a1","role":"authenticated"}';

select is((select count(*) from public.venues), 2::bigint, 'A sees only A''s venues');

select throws_ok(
  $$ insert into public.venues (org_id, name) select a, 'the pub' from orgs $$,
  '23505', null, 'A venue name is unique within an organization, ignoring case');
select throws_ok(
  $$ insert into public.venues (org_id, name) select b, 'Intruder' from orgs $$,
  '42501', null, 'A cannot add a venue to B');

select lives_ok(
  $$ insert into public.venues (org_id, name, default_max_teams) select a, 'Cafe', 12 from orgs $$,
  'A can add a venue');
select throws_ok(
  $$ insert into public.venues (org_id, name, default_players_per_team) select a, 'Too big', 21 from orgs $$,
  '23514', null, 'Team size defaults are limited to 1-20');

select lives_ok(
  $$ select public.update_venue((select id from public.venues where lower(name) = 'bar'), 'Rooftop Bar', 'Westlands', null, 8::smallint, null) $$,
  'A can rename a venue');
select is((select venue from public.nights where title = 'N4'), 'Rooftop Bar', 'Renaming a venue rewrites its nights');
select is((select venue_key from public.nights where title = 'N4'), 'rooftop bar', 'The night''s venue key follows the new name');

-- ---------- organization B's owner ----------
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000d0b1","role":"authenticated"}';

select throws_ok(
  $$ select public.update_venue('00000000-0000-4000-8000-00000000dead', 'x', null, null, null, null) $$,
  'P0002', null, 'B cannot rename a venue that is not theirs');

select * from finish();
rollback;
