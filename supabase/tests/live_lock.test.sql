-- Live nights are locked: rounds and questions can't change mid-game, except what the game itself
-- needs (accepting an answer, recording results), and the night can end.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000110c1', 'live-lock@example.com', '{"organization_name":"Live Lock"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-0000000110c1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-0000000110a1'::uuid, id, '00000000-0000-4000-8000-0000000110c1'::uuid, 'Live night', '', '2026-12-04'::date, 'draft' from org;
insert into public.rounds (id, org_id, night_id, position, topic, planned_count)
select '00000000-0000-4000-8000-0000000110b1'::uuid, id, '00000000-0000-4000-8000-0000000110a1'::uuid, 0, 'Geography', 10 from org;
insert into public.questions (id, org_id, owner_id, night_id, round_id, position, type, text, answer, status, source)
select '00000000-0000-4000-8000-0000000110d1'::uuid, id, '00000000-0000-4000-8000-0000000110c1'::uuid, '00000000-0000-4000-8000-0000000110a1'::uuid,
       '00000000-0000-4000-8000-0000000110b1'::uuid, 0, 'typeanswer', 'Capital of Kenya?', '{"value":"Nairobi","alts":[]}'::jsonb, 'approved', 'manual' from org;

update public.nights set status = 'live' where id = '00000000-0000-4000-8000-0000000110a1';

select throws_ok($$ update public.questions set text = 'Changed?' where id = '00000000-0000-4000-8000-0000000110d1' $$, 'TNL01', null, 'a live night''s question can''t be reworded');
select throws_ok($$ delete from public.questions where id = '00000000-0000-4000-8000-0000000110d1' $$, 'TNL01', null, 'or removed');
select throws_ok($$ insert into public.questions (org_id, owner_id, night_id, round_id, position, type, text, answer, status)
                    select org_id, owner_id, night_id, round_id, 1, type, 'New?', answer, status from public.questions where id = '00000000-0000-4000-8000-0000000110d1' $$,
                 'TNL01', null, 'or added to');
select throws_ok($$ update public.rounds set topic = 'Sports' where id = '00000000-0000-4000-8000-0000000110b1' $$, 'TNL01', null, 'its rounds can''t change');
select throws_ok($$ update public.nights set title = 'Renamed' where id = '00000000-0000-4000-8000-0000000110a1' $$, 'TNL01', null, 'nor its details');
select throws_ok($$ delete from public.nights where id = '00000000-0000-4000-8000-0000000110a1' $$, 'TNL01', null, 'nor can it be deleted');
select lives_ok($$ update public.questions set answer = '{"value":"Nairobi","alts":["Nai"]}'::jsonb, times_played = times_played + 1
                   where id = '00000000-0000-4000-8000-0000000110d1' $$, 'accepting an answer and recording results still work');
select lives_ok($$ update public.nights set status = 'draft' where id = '00000000-0000-4000-8000-0000000110a1' $$, 'the game can end');
select lives_ok($$ update public.questions set text = 'Changed?' where id = '00000000-0000-4000-8000-0000000110d1' $$, 'and once it has, editing works again');

select * from finish(true);
rollback;
