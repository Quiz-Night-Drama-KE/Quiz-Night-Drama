-- Info slides and polls are gone: the questions table refuses the 'info' type, and no function
-- treats it differently any more.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000d1a1', 'no-slides@example.com', '{"organization_name":"No slides"}');

create temporary table slide_org on commit drop as
select org_id
from public.organization_members
where user_id = '00000000-0000-4000-8000-00000000d1a1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date)
select '00000000-0000-4000-8000-00000000d1b1', org_id, '00000000-0000-4000-8000-00000000d1a1',
  'Slide-free night', 'Kilimani Taproom', '2026-12-31'
from slide_org;

select throws_ok(
  $$ insert into public.questions (org_id, owner_id, night_id, type, text, answer, status, source)
     select org_id, '00000000-0000-4000-8000-00000000d1a1', '00000000-0000-4000-8000-00000000d1b1',
       'info', 'Happy hour', '{}'::jsonb, 'approved', 'manual'
     from slide_org $$,
  '23514',
  null,
  'a question of type info is refused'
);
select lives_ok(
  $$ insert into public.questions (org_id, owner_id, night_id, type, text, answer, status, source)
     select org_id, '00000000-0000-4000-8000-00000000d1a1', '00000000-0000-4000-8000-00000000d1b1',
       'typeanswer', 'Capital of Kenya?', '{"value":"Nairobi","alts":[]}'::jsonb, 'approved', 'manual'
     from slide_org $$,
  'other question types are still accepted'
);
select ok(
  pg_get_constraintdef((select oid from pg_constraint where conname = 'questions_type_check')) not like '%''info''%',
  'the type check no longer lists info'
);
select ok(
  pg_get_constraintdef((select oid from pg_constraint where conname = 'questions_type_check')) like '%''music''%',
  'the type check still lists music'
);

select doesnt_match(pg_get_functiondef('public.player_game_data(text)'::regprocedure), '''info''|''image''', 'phones get no info slide fields');
select doesnt_match(pg_get_functiondef('public.submit_answer(text, uuid, jsonb)'::regprocedure), 'info', 'answers have no info slide case');
select doesnt_match(pg_get_functiondef('public.host_show_leaderboard_early(uuid, uuid, smallint, jsonb)'::regprocedure), '''info''', 'every question can close early');
select doesnt_match(pg_get_functiondef('private.record_game_results(uuid)'::regprocedure), '''info''', 'every question gets its statistics');
select doesnt_match(pg_get_functiondef('private.is_library_original(public.questions)'::regprocedure), '''info''', 'the library keeps every approved original');
select doesnt_match(pg_get_functiondef('public.question_topic_counts(uuid)'::regprocedure), '''info''', 'topic counts include every question');

select is(
  (select count(*)::int from pg_indexes where schemaname = 'public' and tablename = 'questions' and indexdef like '%info%'),
  0,
  'No index on questions still mentions info slides');

select * from finish(true);
rollback;
