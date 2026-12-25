-- Phone-side functions callable with just a team token: shaped-token check, per-token limits, nothing leaked.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000d6a1', 'phone-limits@example.com', '{"organization_name":"Phone Limits"}');
create temporary table orgs on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000d6a1';
insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000d6b1', org_id, '00000000-0000-4000-8000-00000000d6a1', 'Limits quiz', 'Venue', '2026-02-01', 'live' from orgs;
insert into public.games (id, org_id, night_id, pin, phase)
select '00000000-0000-4000-8000-00000000d6d1', org_id, '00000000-0000-4000-8000-00000000d6b1', '918273', 'lobby' from orgs;
insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000d6e1', org_id, '00000000-0000-4000-8000-00000000d6d1', 'Limit Testers', private.hash_token('limits-token-one') from orgs;

-- ---------- the counters table ----------
select ok(
  (select relrowsecurity from pg_class where oid = 'private.phone_rate_limits'::regclass)
  and not exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'phone_rate_limits'),
  'The counters have row level security and no policies');
select ok(
  not has_table_privilege('anon', 'private.phone_rate_limits', 'select,insert,update,delete')
  and not has_table_privilege('authenticated', 'private.phone_rate_limits', 'select,insert,update,delete'),
  'Phones and members cannot touch the counters');
select ok(
  not has_function_privilege('anon', 'private.throttle_phone(text, text, integer)', 'execute')
  and not has_function_privilege('authenticated', 'private.throttle_phone(text, text, integer)', 'execute'),
  'The counting function is only callable inside the other functions');

-- ---------- token shape ----------
select ok(private.is_team_token(repeat('a', 64)), 'A 64-character token is accepted');
select ok(not private.is_team_token('short') and not private.is_team_token(repeat('a', 129))
  and not private.is_team_token('has space in it') and not private.is_team_token(null)
  and not private.is_team_token('abc%def!'),
  'Too short, too long, odd characters and null are not tokens');
select is(public.player_game_data('x'), null, 'A malformed token reads nothing');
select is((select count(*) from private.phone_rate_limits), 0::bigint, 'Malformed tokens write no counter rows');
select throws_ok($$ select public.submit_answer('x', gen_random_uuid(), '{}'::jsonb) $$, 'TNP05', 'This game has ended.', 'A malformed token can''t answer');
select throws_ok($$ select public.flag_mark('has space in it', gen_random_uuid(), 'note') $$, 'TNP05', 'This game has ended.', 'A malformed token can''t flag a mark');
select throws_ok($$ select public.submit_checkin(repeat('a', 129), 1::smallint) $$, 'TNP05', 'This game has ended.', 'A malformed token can''t answer a check-in');

-- ---------- limits ----------
select is((public.player_game_data('limits-token-one') ->> 'game') is not null, true, 'A real token reads its game');
select is((select count(*) from private.phone_rate_limits where bucket = 'read'), 1::bigint, 'Reads are counted under a hash, not the token');
select is((select count(*) from private.phone_rate_limits where key_hash = 'limits-token-one'), 0::bigint, 'The raw token is never stored');

-- Reading is refused past 240 a minute, for the game and the check-in together.
update private.phone_rate_limits set hits = 240 where bucket = 'read';
select throws_ok($$ select public.player_game_data('limits-token-one') $$, 'TNP12', 'Slow down a moment, then try again.', 'Reading the game is refused past the limit');
select throws_ok($$ select public.player_checkin('limits-token-one') $$, 'TNP12', 'Slow down a moment, then try again.', 'Reading the check-in shares the limit');

-- An old window starts again.
update private.phone_rate_limits set window_start = now() - interval '2 minutes' where bucket = 'read';
select lives_ok($$ select public.player_game_data('limits-token-one') $$, 'The count starts again after a minute');

-- Leaving: 10 a minute; an unknown token, even when throttled, reveals nothing different from a known one.
insert into private.phone_rate_limits (bucket, key_hash, hits) values ('leave', private.hash_token('unknown-token-xyz'), 10);
select throws_ok($$ select public.leave_game('unknown-token-xyz') $$, 'TNP12', 'Slow down a moment, then try again.', 'Leaving is limited too, whether or not the token exists');

select * from finish(true);
rollback;
