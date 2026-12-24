begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000d1a1', 'library-keeps@example.com', '{"organization_name":"Library Keeps"}');

create temporary table keep_org on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000d1a1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000d1b1', org_id, '00000000-0000-4000-8000-00000000d1a1', 'Draft quiz', 'Boardroom', '2026-03-02', 'draft'
from keep_org;
insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000d1b2', org_id, '00000000-0000-4000-8000-00000000d1a1', 'Played quiz', 'Boardroom', '2026-03-09', 'played'
from keep_org;

insert into public.rounds (id, night_id, org_id, position, topic, planned_count)
select '00000000-0000-4000-8000-00000000d1c1', '00000000-0000-4000-8000-00000000d1b1', org_id, 0, 'Music', 5 from keep_org;
insert into public.rounds (id, night_id, org_id, position, topic, planned_count)
select '00000000-0000-4000-8000-00000000d1c2', '00000000-0000-4000-8000-00000000d1b1', org_id, 1, 'Sport', 5 from keep_org;
insert into public.rounds (id, night_id, org_id, position, topic, planned_count)
select '00000000-0000-4000-8000-00000000d1c3', '00000000-0000-4000-8000-00000000d1b2', org_id, 0, 'Film', 5 from keep_org;

-- Round 1: an approved original, a pending draft and a copy of the approved one.
insert into public.questions (id, org_id, owner_id, night_id, round_id, position, type, text, answer, status, source, copied_from)
select v.id::uuid, org_id, '00000000-0000-4000-8000-00000000d1a1', '00000000-0000-4000-8000-00000000d1b1', v.round_id::uuid, v.position,
       'typeanswer', v.text, '{"value":"x","alts":[]}', v.status, 'manual', v.copied_from::uuid
from keep_org, (values
  ('00000000-0000-4000-8000-00000000d1d1', '00000000-0000-4000-8000-00000000d1c1', 0, 'Approved one', 'approved', null),
  ('00000000-0000-4000-8000-00000000d1d2', '00000000-0000-4000-8000-00000000d1c1', 1, 'Pending one', 'pending', null),
  ('00000000-0000-4000-8000-00000000d1d3', '00000000-0000-4000-8000-00000000d1c1', 2, 'Copied one', 'approved', '00000000-0000-4000-8000-00000000d1d1'),
  ('00000000-0000-4000-8000-00000000d1d4', '00000000-0000-4000-8000-00000000d1c2', 0, 'Approved two', 'approved', null),
  ('00000000-0000-4000-8000-00000000d1d5', '00000000-0000-4000-8000-00000000d1c2', 1, 'Pending two', 'pending', null)
) as v(id, round_id, position, text, status, copied_from);

insert into public.questions (id, org_id, owner_id, night_id, round_id, position, type, text, answer, status, source)
select '00000000-0000-4000-8000-00000000d1d6', org_id, '00000000-0000-4000-8000-00000000d1a1', '00000000-0000-4000-8000-00000000d1b2',
       '00000000-0000-4000-8000-00000000d1c3', 0, 'typeanswer', 'Played one', '{"value":"x","alts":[]}', 'approved', 'import'
from keep_org;

-- Removing a round.
delete from public.rounds where id = '00000000-0000-4000-8000-00000000d1c1';
select ok(exists (select 1 from public.questions where id = '00000000-0000-4000-8000-00000000d1d1' and night_id is null and round_id is null),
  'an approved original leaves the round but stays in the library');
select ok(not exists (select 1 from public.questions where id = '00000000-0000-4000-8000-00000000d1d2'), 'a pending question goes with its round');
select ok(not exists (select 1 from public.questions where id = '00000000-0000-4000-8000-00000000d1d3'), 'a copy goes with its round');

-- Deleting a draft night.
delete from public.nights where id = '00000000-0000-4000-8000-00000000d1b1';
select ok(exists (select 1 from public.questions where id = '00000000-0000-4000-8000-00000000d1d4' and night_id is null),
  'deleting a draft night keeps its approved originals');
select ok(not exists (select 1 from public.questions where id = '00000000-0000-4000-8000-00000000d1d5'), 'and drops its pending questions');

-- Deleting a played night still takes its questions.
delete from public.nights where id = '00000000-0000-4000-8000-00000000d1b2';
select ok(not exists (select 1 from public.questions where id = '00000000-0000-4000-8000-00000000d1d6'), 'a played night still takes its questions with it');

-- A question can't be taken out of a live night.
insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000d1b3', org_id, '00000000-0000-4000-8000-00000000d1a1', 'Live quiz', 'Boardroom', '2026-03-16', 'draft'
from keep_org;
update public.questions set night_id = '00000000-0000-4000-8000-00000000d1b3' where id = '00000000-0000-4000-8000-00000000d1d4';
update public.nights set status = 'live' where id = '00000000-0000-4000-8000-00000000d1b3';
select throws_ok(
  $$ update public.questions set night_id = null where id = '00000000-0000-4000-8000-00000000d1d4' $$,
  'TNL01', null, 'a question can''t leave a live night');

-- Detached questions are still scoped to their organization.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-00000000d1f1","role":"authenticated"}';
select is((select count(*)::int from public.questions where id = '00000000-0000-4000-8000-00000000d1d1'), 0, 'another organization can''t see a detached question');
reset role;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-00000000d1a1","role":"authenticated"}';
set local role authenticated;
select is((select count(*)::int from public.questions where id = '00000000-0000-4000-8000-00000000d1d1'), 1, 'its own organization still can');
reset role;

select * from finish();
rollback;
