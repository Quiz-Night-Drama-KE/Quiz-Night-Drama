-- Live-game changes are broadcast from the database, so screens hear about them at once.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Paste into the Supabase SQL Editor: "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000bc01', 'broadcast-host@example.com', '{"organization_name":"Broadcast Host"}');

create temporary table broadcast_org on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000bc01';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000bc11', org_id, '00000000-0000-4000-8000-00000000bc01', 'Broadcast quiz', 'Pub', '2026-02-01', 'live'
from broadcast_org;

insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds)
select '00000000-0000-4000-8000-00000000bc21', org_id, '00000000-0000-4000-8000-00000000bc11', '731906', 'lobby', 0, 0, 0
from broadcast_org;

select is(
  (select count(*) from pg_trigger where tgname like 'broadcast_%' and not tgisinternal),
  9::bigint,
  'games, answers, teams, check-ins and flags each broadcast their changes'
);
select is(
  (select tgtype::int & 1 from pg_trigger where tgname = 'broadcast_answer_insert'),
  0,
  'answers broadcast once per statement, not once per row'
);
select ok(
  not has_function_privilege('authenticated', 'private.broadcast_game_event(uuid[], text)', 'execute'),
  'nobody can call the broadcast function directly'
);

-- Writes still succeed with the triggers in place.
select lives_ok(
  $$insert into public.teams (org_id, game_id, name, token_hash)
    select org_id, '00000000-0000-4000-8000-00000000bc21', 'Broadcasters', private.hash_token('broadcast-1') from broadcast_org$$,
  'a team can still join'
);
select lives_ok(
  $$update public.games set phase = 'question' where id = '00000000-0000-4000-8000-00000000bc21'$$,
  'the game can still move on'
);
select lives_ok(
  $$delete from public.teams where game_id = '00000000-0000-4000-8000-00000000bc21'$$,
  'a team can still leave'
);

select * from finish(true);
rollback;
