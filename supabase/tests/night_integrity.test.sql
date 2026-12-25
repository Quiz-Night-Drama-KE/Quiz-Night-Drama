-- Played nights stay played, ending a quiz is one retry-safe step that counts results once, and
-- questions asked on a played night can't be deleted.
-- Runs in a transaction that is rolled back, so it never changes real data.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000f0a1', 'integrity@example.com', '{"organization_name":"Integrity"}');
create temporary table ids on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000f0a1';
grant select on ids to authenticated;

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select v.id::uuid, org_id, '00000000-0000-4000-8000-00000000f0a1', v.title, 'Boardroom', v.d::date, v.status
from ids, (values
  ('00000000-0000-4000-8000-00000000f0b1', 'Tonight', '2026-04-01', 'live'),
  ('00000000-0000-4000-8000-00000000f0b2', 'Planned', '2026-04-08', 'draft')
) as v(id, title, d, status);
insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select q.id::uuid, org_id, '00000000-0000-4000-8000-00000000f0a1', q.night::uuid, 'typeanswer', q.text, '{"value":"Nairobi","alts":[]}', 'approved', 'manual'
from ids, (values
  ('00000000-0000-4000-8000-00000000f0d1', '00000000-0000-4000-8000-00000000f0b1', 'Capital of Kenya?'),
  ('00000000-0000-4000-8000-00000000f0d2', '00000000-0000-4000-8000-00000000f0b2', 'Draft question?')
) as q(id, night, text);
insert into public.games (id, org_id, night_id, pin, phase)
select '00000000-0000-4000-8000-00000000f0e1', org_id, '00000000-0000-4000-8000-00000000f0b1', '910001', 'question' from ids;
insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position)
select '00000000-0000-4000-8000-00000000f0e1', '00000000-0000-4000-8000-00000000f0d1', org_id, 0, 'Kenya', 0 from ids;
insert into public.teams (id, org_id, game_id, name, token_hash)
select t.id::uuid, org_id, '00000000-0000-4000-8000-00000000f0e1', t.name, md5(t.name)
from ids, (values ('00000000-0000-4000-8000-00000000f0f1', 'Right team'), ('00000000-0000-4000-8000-00000000f0f2', 'Wrong team')) as t(id, name);
insert into public.answers (team_id, question_id, game_id, org_id, payload, auto_correct)
select t.id::uuid, '00000000-0000-4000-8000-00000000f0d1', '00000000-0000-4000-8000-00000000f0e1', org_id, '{"value":"x"}', t.right
from ids, (values ('00000000-0000-4000-8000-00000000f0f1', true), ('00000000-0000-4000-8000-00000000f0f2', false)) as t(id, right);

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000f0a1","role":"authenticated"}';

select throws_ok($$select public.close_game('00000000-0000-4000-8000-00000000f0e1')$$, 'TNC02', null, 'a quiz still in its rounds can''t be closed');

reset role;
update public.games set phase = 'final' where id = '00000000-0000-4000-8000-00000000f0e1';
set local role authenticated;

select lives_ok($$select public.close_game('00000000-0000-4000-8000-00000000f0e1')$$, 'the host closes a finished quiz');
select lives_ok($$select public.close_game('00000000-0000-4000-8000-00000000f0e1')$$, 'closing again is a safe retry');

reset role;
select is((select (times_played, times_correct)::text from public.questions where id = '00000000-0000-4000-8000-00000000f0d1'), '(2,1)',
  'difficulty counts every team once, even after a retry');
select is((select status from public.nights where id = '00000000-0000-4000-8000-00000000f0b1'), 'played', 'the night is played');
select ok((select phase = 'closed' and results_recorded_at is not null from public.games where id = '00000000-0000-4000-8000-00000000f0e1'), 'the game is closed with its results recorded');
select is((select count(*)::int from public.question_uses where night_id = '00000000-0000-4000-8000-00000000f0b1'), 1, 'question use is recorded once');

set local role authenticated;
select throws_ok($$update public.nights set status = 'draft' where id = '00000000-0000-4000-8000-00000000f0b1'$$, 'TNN01', null, 'a played night can''t go back to a draft');
select throws_ok($$update public.nights set status = 'live' where id = '00000000-0000-4000-8000-00000000f0b1'$$, 'TNN01', null, 'or back to live');
select throws_ok($$delete from public.questions where id = '00000000-0000-4000-8000-00000000f0d1'$$, 'TNQ01', null, 'a question asked on a played night can''t be deleted');
select lives_ok($$delete from public.questions where id = '00000000-0000-4000-8000-00000000f0d2'$$, 'a question on a draft night can');

reset role;
delete from public.organizations where id = (select org_id from ids);
select is((select count(*)::int from public.nights where id = '00000000-0000-4000-8000-00000000f0b1'), 0, 'deleting the organization still clears played nights');

select * from finish();
rollback;
