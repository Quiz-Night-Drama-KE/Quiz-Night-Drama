-- Team limits: a game stops at the host's team limit (or 100 when none is set), a phone gets one
-- team per game, and a phone that joins again gets its own team back with a new token.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000c0c1', 'limits@example.com', '{"organization_name":"Limits Org"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000c0c1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date)
select '00000000-0000-4000-8000-00000000c0d1', id, '00000000-0000-4000-8000-00000000c0c1', 'Limits night', 'Pub', '2026-01-01' from org;
insert into public.games (id, org_id, night_id, pin, phase, max_teams, players_per_team)
select '00000000-0000-4000-8000-00000000c0e1', id, '00000000-0000-4000-8000-00000000c0d1', '555111', 'lobby', 2, 6 from org;

create temporary table first_join on commit drop as
select * from public.join_game('555111', 'Owls', 'phone-1', '198.51.100.1');

select isnt((select team_token from first_join), null, 'A phone joins a game below its team limit');

select is((select team_token from public.join_game('555111', 'Owls again', 'phone-1', '198.51.100.1')) is not null, true,
  'The same phone joining again gets a token');
select is((select count(*) from public.teams where game_id = '00000000-0000-4000-8000-00000000c0e1'), 1::bigint,
  'The same phone joining again does not make a second team');
select is((select name from public.teams where game_id = '00000000-0000-4000-8000-00000000c0e1'), 'Owls',
  'The same phone gets its original team back');
select is((select count(*) from public.teams t
           where t.game_id = '00000000-0000-4000-8000-00000000c0e1'
             and t.token_hash = private.hash_token((select team_token from first_join))), 0::bigint,
  'Rejoining replaces the old team token');

select isnt((select team_token from public.join_game('555111', 'Foxes', 'phone-2', '198.51.100.1')), null,
  'A second phone joins up to the limit');
select throws_ok($$ select * from public.join_game('555111', 'Bears', 'phone-3', '198.51.100.1') $$,
  'TNP05', null, 'A game at its team limit turns new teams away');

-- With no limit set, a game stops at 100 teams.
update public.games set max_teams = null where id = '00000000-0000-4000-8000-00000000c0e1';
insert into public.teams (org_id, game_id, name, token_hash)
select (select id from org), '00000000-0000-4000-8000-00000000c0e1', 'Team ' || n, 'hash-' || n from generate_series(1, 98) as n;
select throws_ok($$ select * from public.join_game('555111', 'One too many', 'phone-101', '198.51.100.1') $$,
  'TNP05', null, 'A game with no team limit stops at 100 teams');

select * from finish(true);
rollback;
