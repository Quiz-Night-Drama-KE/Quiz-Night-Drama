-- Leaderboard, answer times, team avatars and double points.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Paste into the Supabase SQL Editor: "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

select has_column('public', 'answers', 'answer_ms', 'answers record how long they took');
select has_column('public', 'games', 'leaderboard_shown', 'games know when the leaderboard is up');
select col_default_is('public', 'nights', 'final_bonus', 'false', 'double points is off unless the host turns it on');
select col_default_is('public', 'game_questions', 'points_multiplier', '1', 'questions are worth their normal points by default');
select has_column('public', 'teams', 'avatar', 'teams have an avatar');
select has_column('public', 'teams', 'colour', 'teams have a colour');
select has_trigger('public', 'teams', 'teams_assign_badge', 'a new team gets an avatar and colour');
select matches(pg_get_functiondef('public.submit_answer(text, uuid, jsonb)'::regprocedure), 'answer_ms', 'answers are timed when they are locked in');
select matches(pg_get_functiondef('public.player_game_data(text)'::regprocedure), 'avatar', 'phones get their team''s avatar');

select * from finish(true);
rollback;
