-- Team badges: joins to one game take turns, so no two teams get the same avatar and colour.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Paste into the Supabase SQL Editor: "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000ba01', 'badge-host@example.com', '{"organization_name":"Badge Host"}');

create temporary table badge_org on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000ba01';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000ba11', org_id, '00000000-0000-4000-8000-00000000ba01', 'Badge quiz', 'Pub', '2026-02-01', 'live'
from badge_org;

insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds)
select '00000000-0000-4000-8000-00000000ba21', org_id, '00000000-0000-4000-8000-00000000ba11', '731905', 'lobby', 0, 0, 0
from badge_org;

-- 15 teams: one for every character.
insert into public.teams (org_id, game_id, name, token_hash)
select org_id, '00000000-0000-4000-8000-00000000ba21', 'Team ' || n, private.hash_token('badge-' || n)
from badge_org, generate_series(1, 15) n;

select matches(pg_get_functiondef('private.assign_team_badge()'::regprocedure), 'pg_advisory_xact_lock', 'badge picks for one game take turns');
select is((select count(distinct avatar) from public.teams where game_id = '00000000-0000-4000-8000-00000000ba21'), 15::bigint, 'the first 15 teams each get a different character');
select is((select count(distinct (avatar, colour)) from public.teams where game_id = '00000000-0000-4000-8000-00000000ba21'), 15::bigint, 'no two teams share an avatar and colour');

select * from finish(true);
rollback;
