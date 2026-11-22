-- Music questions: the questions table accepts the new type, and phones get what to name but not the clip.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

select ok(
  pg_get_constraintdef((select oid from pg_constraint where conname = 'questions_type_check')) like '%''music''%',
  'questions accept the music type'
);
select ok(
  pg_get_constraintdef((select oid from pg_constraint where conname = 'questions_type_check')) not like '%''video''%',
  'questions still refuse types the app does not know'
);

select ok(
  (select prosrc from pg_proc where proname = 'player_game_data') like '%''musicAsk''%',
  'phones learn whether a music question asks for the song, the artist or both'
);
select ok(
  (select prosrc from pg_proc where proname = 'player_game_data') not like '%''clip''%',
  'phones never get the clip while the question is open (the video shows the answer)'
);

select * from finish(true);
rollback;
