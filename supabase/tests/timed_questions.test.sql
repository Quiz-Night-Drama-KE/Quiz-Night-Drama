-- Timed questions: the per-night setting and the question clock.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Paste into the Supabase SQL Editor: "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

create temp table clock_case as
select jsonb_populate_record(null::public.games, jsonb_build_object(
  'phase', 'question', 'question_seconds', 30, 'extra_seconds', 0, 'revealed_at', now() - interval '10 seconds')) as g;

select is(private.seconds_left((select g from clock_case)), 20, '30 seconds, revealed 10 seconds ago: 20 left');
select is(
  private.seconds_left(jsonb_populate_record((select g from clock_case), jsonb_build_object('revealed_at', now() - interval '1 minute'))),
  0, 'never below zero');
select is(
  private.seconds_left(jsonb_populate_record((select g from clock_case), jsonb_build_object('phase', 'marking'))),
  null, 'no clock while marking');
select is(
  private.seconds_left(jsonb_populate_record((select g from clock_case), '{"revealed_at": null}'::jsonb)),
  null, 'no clock before a question is revealed');

select col_default_is('public', 'nights', 'question_seconds', '30', 'nights default to 30 seconds per question');
select col_default_is('public', 'games', 'question_seconds', '30', 'games default to 30 seconds per question');
select matches(
  pg_get_functiondef('public.submit_answer(text, uuid, jsonb)'::regprocedure),
  'TNP07', 'submit_answer refuses answers after the clock runs out');

select * from finish(true);
rollback;
