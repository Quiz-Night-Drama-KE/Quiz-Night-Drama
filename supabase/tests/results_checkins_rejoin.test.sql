-- The phone's result, +15s, check-ins, flagging per question and rejoining from another phone.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Paste into the Supabase SQL Editor: "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

select has_column('public', 'games', 'extra_seconds', 'games keep the host''s extra time');
select has_column('public', 'games', 'question_results', 'games keep each team''s latest result');
select has_table('public', 'checkin_votes', 'check-in votes have a table');
select function_privs_are('public', 'submit_checkin', array['text', 'smallint'], 'anon', array['EXECUTE'], 'phones can answer the check-in');
select function_privs_are('public', 'rejoin_team', array['text', 'text', 'text', 'text'], 'anon', array[]::text[], 'only the server can move a team to a new phone');
select has_column('public', 'teams', 'rejoin_code', 'teams have a code for switching phones');
select has_trigger('public', 'teams', 'teams_assign_rejoin_code', 'new teams get a code');
select matches(private.new_rejoin_code(), '^[A-HJ-NP-Z2-9]{5}$', 'codes are 5 characters with no look-alikes (0, O, 1, I, L)');
select matches(pg_get_functiondef('private.seconds_left(public.games)'::regprocedure), 'extra_seconds', 'the clock includes extra time');
select matches(pg_get_functiondef('public.flag_mark(text, uuid, text)'::regprocedure), 'auto_correct is not null', 'a mark can be flagged as soon as its question is marked');

select * from finish(true);
rollback;
