-- A team's first answer is final (check-ins on info slides excepted).
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Paste into the Supabase SQL Editor: "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select matches(pg_get_functiondef('public.submit_answer(text, uuid, jsonb)'::regprocedure), 'TNP08', 'a second answer is refused');
select doesnt_match(pg_get_functiondef('public.submit_answer(text, uuid, jsonb)'::regprocedure), 'q.type <> ''info''', 'an info slide''s poll locks in like any answer');
select matches(pg_get_functiondef('public.submit_answer(text, uuid, jsonb)'::regprocedure), 'TNP07', 'the clock still applies');

select * from finish(true);
rollback;
