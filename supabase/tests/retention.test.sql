-- Retention: private.purge_expired_data() keeps results for good (teams, answers, flagged marks)
-- and clears only short-lived data: old PIN attempts, rejection feedback, AI usage rows and
-- invitations long past expiry.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

-- An owner (the sign-up trigger creates their organization) and a night with one question.
insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-0000000000a1', 'retention-test@example.com', '{"organization_name":"Retention test"}');

create temporary table ids on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-0000000000a1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date)
select '00000000-0000-4000-8000-0000000000b1', org_id, '00000000-0000-4000-8000-0000000000a1', 'Retention night', 'Retention Pub', '2026-01-01' from ids;
insert into public.rounds (id, org_id, night_id, position, topic, planned_count)
select '00000000-0000-4000-8000-0000000000c1', org_id, '00000000-0000-4000-8000-0000000000b1', 0, 'General', 1 from ids;
insert into public.questions (id, org_id, owner_id, night_id, round_id, position, type, text, answer, status, source)
select '00000000-0000-4000-8000-0000000000d1', org_id, '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1',
       '00000000-0000-4000-8000-0000000000c1', 0, 'typeanswer', 'Capital of Kenya?', '{"value":"Nairobi","alts":[]}', 'approved', 'manual' from ids;

-- Three games: closed 91 days ago (expired), closed 89 days ago (kept), and still running (kept).
insert into public.games (id, org_id, night_id, pin, phase, closed_at)
select g.id, ids.org_id, '00000000-0000-4000-8000-0000000000b1', g.pin, g.phase, g.closed_at
from ids, (values
  ('00000000-0000-4000-8000-0000000000e1'::uuid, '900001', 'closed', now() - interval '91 days'),
  ('00000000-0000-4000-8000-0000000000e2'::uuid, '900002', 'closed', now() - interval '89 days'),
  ('00000000-0000-4000-8000-0000000000e3'::uuid, '900003', 'lobby', null::timestamptz)
) as g(id, pin, phase, closed_at);

insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position)
select g.id, '00000000-0000-4000-8000-0000000000d1', ids.org_id, 0, 'General', 0
from ids, public.games g where g.night_id = '00000000-0000-4000-8000-0000000000b1';

-- One team per game, each with an answer; the expired game's team also flagged a mark.
insert into public.teams (id, org_id, game_id, name, token_hash)
select t.id, ids.org_id, t.game_id, t.name, md5(t.name)
from ids, (values
  ('00000000-0000-4000-8000-0000000000f1'::uuid, '00000000-0000-4000-8000-0000000000e1'::uuid, 'Expired team'),
  ('00000000-0000-4000-8000-0000000000f2'::uuid, '00000000-0000-4000-8000-0000000000e2'::uuid, 'Recent team'),
  ('00000000-0000-4000-8000-0000000000f3'::uuid, '00000000-0000-4000-8000-0000000000e3'::uuid, 'Live team')
) as t(id, game_id, name);

insert into public.answers (team_id, question_id, game_id, org_id, payload)
select t.id, '00000000-0000-4000-8000-0000000000d1', t.game_id, t.org_id, '{"text":"Nairobi"}'
from public.teams t where t.id in ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000f3');

insert into public.disputes (org_id, game_id, team_id, question_id, note)
select org_id, '00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000d1', 'Check this' from ids;

-- Old and recent rejection feedback, and old and recent failed PIN attempts.
insert into public.rejections (org_id, owner_id, topic, question_text, created_at)
select org_id, '00000000-0000-4000-8000-0000000000a1', 'General', q.text, q.created_at
from ids, (values ('Old rejection', now() - interval '2 years 1 day'), ('Recent rejection', now() - interval '1 day')) as q(text, created_at);
insert into private.pin_attempts (client_key, created_at)
values ('retention-old', now() - interval '25 hours'), ('retention-new', now() - interval '1 hour');

insert into public.ai_usage (org_id, user_id, feature, created_at)
select org_id, '00000000-0000-4000-8000-0000000000a1', 'editor_help', c.created_at
from ids, (values (now() - interval '91 days'), (now() - interval '1 hour')) as c(created_at);
insert into public.invitations (org_id, email, role, expires_at)
select org_id, i.email, 'admin', i.expires_at
from ids, (values ('old-invite@example.com', now() - interval '31 days'), ('recent-invite@example.com', now() - interval '29 days')) as i(email, expires_at);

select private.purge_expired_data();

select is((select count(*)::int from public.teams where id in ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000f3')), 3,
  'teams are kept however long ago their game closed');
select ok(exists (select 1 from public.answers where team_id = '00000000-0000-4000-8000-0000000000f1'), 'their answers are kept');
select ok(exists (select 1 from public.disputes where team_id = '00000000-0000-4000-8000-0000000000f1'), 'their flagged marks are kept');
select is((select count(*)::int from public.ai_usage a join ids on ids.org_id = a.org_id), 1, 'AI usage rows older than 90 days are deleted');
select is((select array_agg(email) from public.invitations i join ids on ids.org_id = i.org_id), array['recent-invite@example.com'],
  'invitations 30 days past expiry are deleted');
select is((select count(*)::int from public.games where night_id = '00000000-0000-4000-8000-0000000000b1'), 3, 'games themselves are kept');
select ok(exists (select 1 from public.questions where id = '00000000-0000-4000-8000-0000000000d1'), 'questions are kept');
select is((select array_agg(question_text order by question_text) from public.rejections where owner_id = '00000000-0000-4000-8000-0000000000a1'),
  array['Recent rejection'], 'rejection feedback older than 2 years is deleted');
select is((select array_agg(client_key) from private.pin_attempts where client_key like 'retention-%'), array['retention-new'],
  'failed PIN attempts older than a day are deleted');

select * from finish(true);
rollback;
