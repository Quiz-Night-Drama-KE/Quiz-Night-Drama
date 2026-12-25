-- Security: organizations can't see or change each other's data, members can't raise their AI
-- allowance, game channels are closed to outsiders once a game ends, invitations only reach the
-- confirmed invitee, PIN guessing elsewhere can't stop a team joining, and only the app server
-- can record AI usage.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Two owners; the sign-up trigger gives each their own organization.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000a0a1', 'org-a@example.com', '{"organization_name":"Org A"}'),
  ('00000000-0000-4000-8000-00000000b0b1', 'org-b@example.com', '{"organization_name":"Org B"}');

create temporary table orgs on commit drop as
select
  (select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000a0a1') as a,
  (select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000b0b1') as b;
grant select on orgs to authenticated;

-- Organization B's night, with a live game to join and a closed one.
insert into public.nights (id, org_id, owner_id, title, venue, night_date)
select '00000000-0000-4000-8000-00000000b0c1', b, '00000000-0000-4000-8000-00000000b0b1', 'B night', 'B Pub', '2026-01-01' from orgs;
insert into public.games (id, org_id, night_id, pin, phase)
select '00000000-0000-4000-8000-00000000b0d1', b, '00000000-0000-4000-8000-00000000b0c1', '987654', 'lobby' from orgs;
insert into public.games (id, org_id, night_id, pin, phase, closed_at)
select '00000000-0000-4000-8000-00000000b0d2', b, '00000000-0000-4000-8000-00000000b0c1', '987650', 'closed', now() from orgs;

-- ---------- Cross-organization access, signed in as organization A's owner ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000a0a1","role":"authenticated"}';

select is((select count(*) from public.nights where id = '00000000-0000-4000-8000-00000000b0c1'), 0::bigint,
  'A cannot read B''s nights');
select is((select count(*) from public.games where id = '00000000-0000-4000-8000-00000000b0d1'), 0::bigint,
  'A cannot read B''s games');
select is((select count(*) from public.organizations where id = (select b from orgs)), 0::bigint,
  'A cannot read B''s organization');

with changed as (
  update public.nights set title = 'Taken over' where id = '00000000-0000-4000-8000-00000000b0c1' returning 1
)
select is((select count(*) from changed), 0::bigint, 'A cannot update B''s nights');

with removed as (
  delete from public.nights where id = '00000000-0000-4000-8000-00000000b0c1' returning 1
)
select is((select count(*) from removed), 0::bigint, 'A cannot delete B''s nights');

select throws_ok(
  $$ insert into public.nights (org_id, owner_id, title, venue, night_date)
     select b, '00000000-0000-4000-8000-00000000a0a1', 'Planted', 'Pub', '2026-01-02' from orgs $$,
  '42501', null, 'A cannot create a night in B''s organization');

-- A night of A's own, to try moving into B.
insert into public.nights (org_id, owner_id, title, venue, night_date)
select a, '00000000-0000-4000-8000-00000000a0a1', 'A night', 'A Pub', '2026-01-03' from orgs;
select throws_ok(
  $$ update public.nights set org_id = (select b from orgs) where org_id = (select a from orgs) $$,
  '42501', null, 'A cannot move its own rows into B''s organization');

select throws_ok(
  $$ insert into public.rounds (org_id, night_id, position, topic, planned_count)
     select a, '00000000-0000-4000-8000-00000000b0c1', 0, 'Planted', 1 from orgs $$,
  '23503', null, 'A cannot add a round to B''s night');

-- Members may rename their organization, but not raise its AI allowance.
select lives_ok($$ update public.organizations set name = 'Org A renamed' where id = (select a from orgs) $$,
  'A can rename its own organization');
select throws_ok($$ update public.organizations set ai_daily_request_limit = 1000000 where id = (select a from orgs) $$,
  '42501', null, 'A cannot raise its own AI allowance');

-- Game channels: another organization hears nothing from a closed game.
select ok(not realtime_checks.can_listen_to_game('game:00000000-0000-4000-8000-00000000b0d2'),
  'A cannot listen to B''s closed game');

reset role;

-- Team phones (anonymous) hear open games only.
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select ok(realtime_checks.can_listen_to_game('game:00000000-0000-4000-8000-00000000b0d1'), 'A phone can listen to an open game');
select ok(not realtime_checks.can_listen_to_game('game:00000000-0000-4000-8000-00000000b0d2'), 'A phone cannot listen once the game closes');
select ok(not realtime_checks.can_listen_to_game('game:%'), 'A phone cannot listen to a pattern of channels');
reset role;

-- The organization's own members can still listen to a closed game.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000b0b1","role":"authenticated"}';
select ok(realtime_checks.can_listen_to_game('game:00000000-0000-4000-8000-00000000b0d2'), 'B can listen to its own closed game');
reset role;

-- ---------- Invitations ----------
-- A invites invitee@example.com. Someone signs up with that address but never confirms it.
insert into public.invitations (id, org_id, email, role, invited_by)
select '00000000-0000-4000-8000-00000000c0c1', a, 'invitee@example.com', 'admin', '00000000-0000-4000-8000-00000000a0a1' from orgs;
insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000c0c2', 'invitee@example.com', '{"organization_name":"Invitee"}');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000c0c2","role":"authenticated"}';
select throws_ok($$ select public.respond_to_invitation('00000000-0000-4000-8000-00000000c0c1', true) $$,
  '42501', null, 'An unconfirmed email cannot accept an invitation');
reset role;

-- Cancelling it leaves alone an account the invitation didn't create, even one with no
-- organization that has never signed in.
delete from public.organization_members where user_id = '00000000-0000-4000-8000-00000000c0c2';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000a0a1","role":"authenticated"}';
select public.cancel_invitation('00000000-0000-4000-8000-00000000c0c1');
reset role;
select is((select count(*) from auth.users where id = '00000000-0000-4000-8000-00000000c0c2'), 1::bigint,
  'Cancelling an invitation keeps accounts it didn''t create');

-- ---------- AI usage: only the app server records it ----------
select ok(not has_function_privilege('authenticated', 'public.finish_ai_request(uuid, text, integer, integer, boolean)', 'execute'),
  'Signed-in browsers cannot record AI usage');
select ok(has_function_privilege('service_role', 'public.finish_ai_request(uuid, text, integer, integer, boolean)', 'execute'),
  'The app server can record AI usage');

-- ---------- PIN guessing ----------
-- 400 wrong guesses in the last minute from different devices and IPs (an attack elsewhere)
-- don't stop a team with the right PIN from joining.
insert into private.pin_attempts (client_key, client_ip)
select 'attacker-device-' || n, '203.0.113.' || (n % 250) from generate_series(1, 400) as n;

select isnt((select team_token from public.join_game('987654', 'The Quizzards', 'team-device', '198.51.100.7')), null,
  'A team with the right PIN can join while others are guessing');

-- Wrong guesses are still limited per device.
insert into private.pin_attempts (client_key, client_ip)
select 'guessing-device', '' from generate_series(1, 10);
select throws_ok($$ select * from public.join_game('987654', 'Guessers', 'guessing-device', '') $$,
  'TNP01', null, 'A device with 10 wrong PINs in 10 minutes is told to wait');

select * from finish();
rollback;
