-- Nights, venue counts, topic lists and running scores are summed in the database. Checks the
-- numbers, that paging and filters work, that another organization's rows never show, and that
-- anonymous visitors can't call these functions.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000f1a1', 'scale-owner@example.com', '{"organization_name":"Scale Org"}'),
  ('00000000-0000-4000-8000-00000000f1a2', 'scale-other@example.com', '{"organization_name":"Other Scale Org"}');

create temporary table orgs on commit drop as
select user_id, org_id from public.organization_members
where user_id in ('00000000-0000-4000-8000-00000000f1a1', '00000000-0000-4000-8000-00000000f1a2');
grant select on orgs to authenticated;

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status, imported)
select v.id::uuid, o.org_id, o.user_id, v.title, v.venue, v.night_date::date, v.status, v.imported
from orgs o, (values
  ('00000000-0000-4000-8000-00000000f1b1', 'Arc Friday', 'The Arc', '2026-03-06', 'played', false),
  ('00000000-0000-4000-8000-00000000f1b2', 'Arc Friday two', ' the arc ', '2026-03-13', 'played', false),
  ('00000000-0000-4000-8000-00000000f1b3', 'Kilimani Quiz', 'Kilimani', '2026-03-20', 'played', false),
  ('00000000-0000-4000-8000-00000000f1b4', 'Imported quiz', 'The Arc', '2026-02-01', 'played', true),
  ('00000000-0000-4000-8000-00000000f1b5', 'Arc draft', 'The Arc', '2026-04-03', 'draft', false),
  ('00000000-0000-4000-8000-00000000f1b6', 'Arc live', 'The Arc', '2026-04-10', 'live', false)
) as v(id, title, venue, night_date, status, imported)
where o.user_id = '00000000-0000-4000-8000-00000000f1a1';
-- A played night without a venue, and one in the other organization.
insert into public.nights (id, org_id, owner_id, title, venue, night_date, status, imported)
select '00000000-0000-4000-8000-00000000f1b7', org_id, user_id, 'No venue night', null, '2026-03-27', 'played', false
from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1';
insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000f1b8', org_id, user_id, 'Other org night', 'The Arc', '2026-03-06', 'played'
from orgs where user_id = '00000000-0000-4000-8000-00000000f1a2';

-- Night 1: two questions, 10 asked and 6 right in total. Night 2: none.
insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source, times_played, times_correct, topic)
select v.id::uuid, o.org_id, o.user_id, v.night_id::uuid, 'typeanswer', v.text, '{"value":"x","alts":[]}', 'approved', 'manual', v.played, v.correct, v.topic
from orgs o, (values
  ('00000000-0000-4000-8000-00000000f1c1', '00000000-0000-4000-8000-00000000f1b1', 'Q one', 6, 4, 'Geography'),
  ('00000000-0000-4000-8000-00000000f1c2', '00000000-0000-4000-8000-00000000f1b1', 'Q two', 4, 2, ' geography '),
  ('00000000-0000-4000-8000-00000000f1c3', '00000000-0000-4000-8000-00000000f1b5', 'Q three', 0, 0, 'Music')
) as v(id, night_id, text, played, correct, topic)
where o.user_id = '00000000-0000-4000-8000-00000000f1a1';

insert into public.rounds (night_id, org_id, topic, position, planned_count)
select '00000000-0000-4000-8000-00000000f1b1', org_id, t.topic, t.position, 10
from orgs, (values ('Geography', 0), ('Music', 1)) as t(topic, position)
where user_id = '00000000-0000-4000-8000-00000000f1a1';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000f1a1","role":"authenticated"}';

-- ---------- Past nights ----------
select is(
  (select array_agg(title order by night_date desc) from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'))),
  array['No venue night', 'Kilimani Quiz', 'Arc Friday two', 'Arc Friday'],
  'Past nights are the played ones run in the app, newest first, without drafts, live or imported nights');

select is(
  (select (question_count, times_played, times_correct)::text from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1')) where id = '00000000-0000-4000-8000-00000000f1b1'),
  '(2,10,6)',
  'A night comes with its question count and the answers given and right, summed');

select is(
  (select (question_count, times_played)::text from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1')) where id = '00000000-0000-4000-8000-00000000f1b2'),
  '(0,0)',
  'A night with no questions counts zero');

select is(
  (select array_agg(title order by night_date desc) from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'), page_limit => 2, page_offset => 1)),
  array['Kilimani Quiz', 'Arc Friday two'],
  'A page is cut from the list with a limit and an offset');

select is(
  (select max(total_count) from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'), page_limit => 1)),
  4::bigint,
  'Every row carries the total, so the pager knows how many pages there are');

select is(
  (select array_agg(title order by night_date) from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'), search_text => 'ARC')),
  array['Arc Friday', 'Arc Friday two'],
  'Search matches the title or venue ignoring case');

select is(
  (select count(*)::int from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'), search_text => '%')),
  0,
  'A percent sign in the search is plain text, not a wildcard');

select is(
  (select array_agg(title order by night_date) from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'), venue_name => 'The Arc')),
  array['Arc Friday', 'Arc Friday two'],
  'The venue filter ignores case and spaces');

select is(
  (select array_agg(title) from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'), without_venue => true)),
  array['No venue night'],
  'The no-venue filter finds nights without a venue');

select is(
  (select array_agg(title order by night_date) from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'), from_date => '2026-03-13', to_date => '2026-03-20')),
  array['Arc Friday two', 'Kilimani Quiz'],
  'The date filters include both ends');

select is(
  (select count(*)::int from public.past_night_summaries((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a2'))),
  0,
  'Asking for another organization''s nights returns nothing');

-- ---------- Venue counts ----------
select is(
  (select (night_count, played_count, planned_count, last_played_on, is_live)::text from public.venue_night_stats((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1')) where venue_key = 'the arc'),
  '(5,3,1,2026-03-13,t)',
  'Venue counts group nights by venue ignoring case and spaces, and say whether one is live');

select is(
  (select count(*)::int from public.venue_night_stats((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a2'))),
  0,
  'Venue counts never include another organization''s nights');

-- ---------- Topics ----------
select is(
  (select array_agg(topic) from public.round_topics((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'))),
  array['Geography', 'Music'],
  'Round topics are the distinct topics used, alphabetically');

select is(
  (select array_agg((name, question_count)::text order by name) from public.question_topic_counts((select org_id from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1'))),
  array['(Geography,2)', '(Music,1)'],
  'Question topics are counted with spellings that differ in case or spaces as one');

-- ---------- Running scores ----------
reset role;
insert into public.games (id, org_id, night_id, pin, phase)
select '00000000-0000-4000-8000-00000000f1d1', org_id, '00000000-0000-4000-8000-00000000f1b1', '736252', 'question'
from orgs where user_id = '00000000-0000-4000-8000-00000000f1a1';
insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position, points_multiplier)
select '00000000-0000-4000-8000-00000000f1d1', v.id::uuid, o.org_id, 0, 'Geography', v.position, v.multiplier
from orgs o, (values ('00000000-0000-4000-8000-00000000f1c1', 0, 1), ('00000000-0000-4000-8000-00000000f1c2', 1, 2)) as v(id, position, multiplier)
where o.user_id = '00000000-0000-4000-8000-00000000f1a1';
insert into public.teams (id, org_id, game_id, name, token_hash)
select v.id::uuid, o.org_id, '00000000-0000-4000-8000-00000000f1d1', v.name, v.hash
from orgs o, (values ('00000000-0000-4000-8000-00000000f1e1', 'Alpha', 'scale-hash-a'), ('00000000-0000-4000-8000-00000000f1e2', 'Beta', 'scale-hash-b')) as v(id, name, hash)
where o.user_id = '00000000-0000-4000-8000-00000000f1a1';
-- Alpha: right on Q one (auto, 1 point), host marked Q two right (2 with the double). Beta: wrong, then auto right on Q two... host overrides it to wrong.
insert into public.answers (team_id, question_id, game_id, org_id, payload, auto_correct, override, answer_ms)
select v.team::uuid, v.question::uuid, '00000000-0000-4000-8000-00000000f1d1', o.org_id, '{"value":"x"}', v.auto, v.override, v.ms
from orgs o, (values
  ('00000000-0000-4000-8000-00000000f1e1', '00000000-0000-4000-8000-00000000f1c1', true, null::boolean, 3000),
  ('00000000-0000-4000-8000-00000000f1e1', '00000000-0000-4000-8000-00000000f1c2', false, true, 5000),
  ('00000000-0000-4000-8000-00000000f1e2', '00000000-0000-4000-8000-00000000f1c1', false, null::boolean, 1000),
  ('00000000-0000-4000-8000-00000000f1e2', '00000000-0000-4000-8000-00000000f1c2', true, false, 2000)
) as v(team, question, auto, override, ms)
where o.user_id = '00000000-0000-4000-8000-00000000f1a1';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000f1a1","role":"authenticated"}';

select is(
  (select (score, time_ms, score_before, time_ms_before)::text from public.game_standings(
    '00000000-0000-4000-8000-00000000f1d1',
    array['00000000-0000-4000-8000-00000000f1c1', '00000000-0000-4000-8000-00000000f1c2']::uuid[],
    array['00000000-0000-4000-8000-00000000f1c1']::uuid[]) where team_id = '00000000-0000-4000-8000-00000000f1e1'),
  '(3,8000,1,3000)',
  'A team''s score adds its points, a host-approved answer counts the question''s double, and time counts on scored answers');

select is(
  (select (score, time_ms, score_before, time_ms_before)::text from public.game_standings(
    '00000000-0000-4000-8000-00000000f1d1',
    array['00000000-0000-4000-8000-00000000f1c1', '00000000-0000-4000-8000-00000000f1c2']::uuid[],
    array['00000000-0000-4000-8000-00000000f1c1']::uuid[]) where team_id = '00000000-0000-4000-8000-00000000f1e2'),
  '(0,0,0,0)',
  'Wrong answers and a host override to wrong score nothing and add no time');

reset role;
set local role anon;
select throws_ok(
  $$select * from public.past_night_summaries('00000000-0000-4000-8000-000000000000')$$,
  '42501', null, 'Anonymous visitors can''t call past_night_summaries');
reset role;

select * from finish();
rollback;
