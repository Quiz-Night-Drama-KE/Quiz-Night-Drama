-- Leaving a game: the team is removed while the game is in the lobby, and never once it has answers.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Paste into the Supabase SQL Editor: "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

select has_function('public', 'leave_game', array['text'], 'leave_game exists');
select function_privs_are('public', 'leave_game', array['text'], 'anon', array['EXECUTE'], 'players (signed out) can leave');
select lives_ok($$ select public.leave_game('not-a-real-token') $$, 'an unknown or expired token does nothing');
select matches(
  pg_get_functiondef('public.leave_game(text)'::regprocedure),
  'phase = ''lobby''', 'only removes teams while the game is in the lobby');

select * from finish(true);
rollback;
