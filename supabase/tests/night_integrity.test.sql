-- Played nights stay correct and permanent: a played night can't go back to a draft, closing a game
-- is one retry-safe call that adds question statistics once, questions asked on a played night can't
-- be deleted, and the daily clean-up clears old AI usage and expired invitations but no results.
-- Runs in a transaction that is rolled back, so it never changes real data.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000c0a1', 'integrity@example.com', '{"organization_name":"Integrity"}'),
  ('00000000-0000-4000-8000-00000000c0a2', 'integrity-stranger@example.com', '{"organization_name":"Stranger"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000c0a1';
grant select on org to authenticated;

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select v.id::uuid, org.id, '00000000-0000-4000-8000-00000000c0a1', v.title, ' Boardroom ', v.d::date, 'draft'
from org, (values ('00000000-0000-4000-8000-00000000c0b1', 'Closing', '2026-04-01'), ('00000000-0000-4000-8000-00000000c0b2', 'Draft', '2026-04-08')) as v(id, title, d);

insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select v.id::uuid, org.id, '00000000-0000-4000-8000-00000000c0a1', v.night::uuid, 'typeanswer', v.text, '{"value":"Nairobi","alts":[]}', 'approved', 'manual'
from org, (values
  ('00000000-0000-4000-8000-00000000c0d1', '00000000-0000-4000-8000-00000000c0b1', 'Capital of Kenya?'),
  ('00000000-0000-4000-8000-00000000c0d2', '00000000-0000-4000-8000-00000000c0b2', 'Draft question?')
) as v(id, night, text);

update public.nights set status = 'live' where id = '00000000-0000-4000-8000-00000000c0b1';
insert into public.games (id, org_id, night_id, pin, phase)
select '00000000-0000-4000-8000-00000000c0e1', id, '00000000-0000-4000-8000-00000000c0b1', '913579', 'final' from org;
insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position)
select '00000000-0000-4000-8000-00000000c0e1', '00000000-0000-4000-8000-00000000c0d1', id, 0, 'Kenya', 0 from org;
insert into public.teams (id, org_id, game_id, name, token_hash)
select t.id::uuid, org.id, '00000000-0000-4000-8000-00000000c0e1', t.name, md5(t.name)
from org, (values ('00000000-0000-4000-8000-00000000c0f1', 'Right team'), ('00000000-0000-4000-8000-00000000c0f2', 'Wrong team')) as t(id, name);
insert into public.answers (team_id, question_id, game_id, org_id, payload, auto_correct)
select t.id::uuid, '00000000-0000-4000-8000-00000000c0d1', '00000000-0000-4000-8000-00000000c0e1', org.id, '{"value":"x"}', t.ok
from org, (values ('00000000-0000-4000-8000-00000000c0f1', true), ('00000000-0000-4000-8000-00000000c0f2', false)) as t(id, ok);

-- ---------- closing a game ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000c0a2","role":"authenticated"}';
select throws_ok($$select public.close_game('00000000-0000-4000-8000-00000000c0e1')$$, 'TNC01', null, 'a stranger can''t close another organization''s game');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}';
select lives_ok($$select public.close_game('00000000-0000-4000-8000-00000000c0e1')$$, 'the host closes the game');
select lives_ok($$select public.close_game('00000000-0000-4000-8000-00000000c0e1')$$, 'closing again (a retry) succeeds');
reset role;

select is((select (times_played, times_correct)::text from public.questions where id = '00000000-0000-4000-8000-00000000c0d1'), '(2,1)',
  'statistics are added once, however many times it is closed');
select is((select status from public.nights where id = '00000000-0000-4000-8000-00000000c0b1'), 'played', 'the night is played');
select ok((select phase = 'closed' and results_recorded_at is not null from public.games where id = '00000000-0000-4000-8000-00000000c0e1'), 'the game is closed with its results recorded');
select is((select venue_key from public.question_uses where night_id = '00000000-0000-4000-8000-00000000c0b1'), 'boardroom', 'the question''s use at the venue is recorded');

-- ---------- played nights stay played ----------
set local role authenticated;
select throws_ok($$update public.nights set status = 'draft' where id = '00000000-0000-4000-8000-00000000c0b1'$$, 'TNN01', null, 'a played night can''t go back to a draft');
select throws_ok($$update public.nights set status = 'live' where id = '00000000-0000-4000-8000-00000000c0b1'$$, 'TNN01', null, 'or back to live');

-- ---------- questions on played nights stay ----------
select throws_ok($$delete from public.questions where id = '00000000-0000-4000-8000-00000000c0d1'$$, 'TNQ01', null, 'a question asked on a played night can''t be deleted');
delete from public.questions where id = '00000000-0000-4000-8000-00000000c0d2';
select is((select count(*)::int from public.questions where id = '00000000-0000-4000-8000-00000000c0d2'), 0, 'a question only on a draft night can');
reset role;

-- ---------- clean-up ----------
insert into public.ai_usage (org_id, user_id, feature, created_at)
select id, '00000000-0000-4000-8000-00000000c0a1', 'editor_help', v.at
from org, (values (now() - interval '91 days'), (now() - interval '1 day')) as v(at);
insert into public.invitations (org_id, email, role, expires_at)
select id, v.email, 'admin', v.expires from org,
  (values ('old-invite@example.com', now() - interval '31 days'), ('recent-invite@example.com', now() - interval '2 days')) as v(email, expires);

select private.purge_expired_data();

select is((select count(*)::int from public.ai_usage where org_id = (select id from org)), 1, 'AI usage older than 90 days is deleted');
select is((select array_agg(email) from public.invitations where org_id = (select id from org)), array['recent-invite@example.com'],
  'invitations 30 days past expiry are deleted');
select is((select count(*)::int from public.teams where game_id = '00000000-0000-4000-8000-00000000c0e1'), 2, 'teams and results are kept');

select * from finish();
rollback;
