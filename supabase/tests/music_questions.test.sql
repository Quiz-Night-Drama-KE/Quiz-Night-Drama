-- Music questions: the questions table accepts the new type, phones get what to name but not the clip,
-- and answers score 1 point per part (song, artist).
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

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

-- Points: the same rule the app uses (lib/live/scoring.ts pointsFor).
select is(private.question_max_points('music', '{"song": {}, "artist": {}}'::jsonb), 2::smallint, 'song and artist are worth 2');
select is(private.question_max_points('typeanswer', '{}'::jsonb), 1::smallint, 'other questions are worth 1');
select is(private.answer_points(row(null, null, null, null, '{}', true, false, null, now(), null, null)::public.answers, 'typeanswer', '{}'::jsonb),
          1::smallint, 'an older right answer with no points still scores 1');
select is(private.answer_points(row(null, null, null, null, '{}', false, false, null, now(), 1, null)::public.answers, 'music', '{"song": {}, "artist": {}}'::jsonb),
          1::smallint, 'half right scores its automatic point');
select is(private.answer_points(row(null, null, null, null, '{}', false, false, true, now(), 1, null)::public.answers, 'music', '{"song": {}, "artist": {}}'::jsonb),
          2::smallint, 'the host marking it right gives full points');

select * from finish(true);
rollback;
