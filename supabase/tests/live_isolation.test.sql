-- Tenant isolation for live games and invitations: one organization can't read, change or
-- delete another's games, game questions, teams, answers, disputes or invitations.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- Two owners; the sign-up trigger gives each their own organization.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000a1a1', 'iso-a@example.com', '{"organization_name":"Iso A"}'),
  ('00000000-0000-4000-8000-00000000b1b1', 'iso-b@example.com', '{"organization_name":"Iso B"}');

create temporary table orgs on commit drop as
select
  (select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000a1a1') as a,
  (select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000b1b1') as b;
grant select on orgs to authenticated;

-- Organization B's running game, with a question, a team, its answer, a flag and an invitation.
insert into public.nights (id, org_id, owner_id, title, venue, night_date)
select '00000000-0000-4000-8000-00000000b1c1', b, '00000000-0000-4000-8000-00000000b1b1', 'B night', 'B Pub', '2026-02-01' from orgs;
insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select '00000000-0000-4000-8000-00000000b1e1', b, '00000000-0000-4000-8000-00000000b1b1', '00000000-0000-4000-8000-00000000b1c1',
  'typeanswer', 'Capital of Kenya?', '{"value":"Nairobi","alts":[]}', 'approved', 'manual' from orgs;
insert into public.games (id, org_id, night_id, pin, phase)
select '00000000-0000-4000-8000-00000000b1d1', b, '00000000-0000-4000-8000-00000000b1c1', '918273', 'question' from orgs;
insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position)
select '00000000-0000-4000-8000-00000000b1d1', '00000000-0000-4000-8000-00000000b1e1', b, 0, 'Kenya', 0 from orgs;
insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000b1f1', b, '00000000-0000-4000-8000-00000000b1d1', 'B Team', 'iso-test-token-hash' from orgs;
insert into public.answers (team_id, question_id, game_id, org_id, payload)
select '00000000-0000-4000-8000-00000000b1f1', '00000000-0000-4000-8000-00000000b1e1', '00000000-0000-4000-8000-00000000b1d1', b, '{"value":"Nairobi"}' from orgs;
insert into public.disputes (id, org_id, game_id, team_id, question_id, note)
select '00000000-0000-4000-8000-00000000b1a2', b, '00000000-0000-4000-8000-00000000b1d1', '00000000-0000-4000-8000-00000000b1f1', '00000000-0000-4000-8000-00000000b1e1', 'Spelling' from orgs;
insert into public.invitations (id, org_id, email, role, invited_by)
select '00000000-0000-4000-8000-00000000b1a3', b, 'invitee@example.com', 'admin', '00000000-0000-4000-8000-00000000b1b1' from orgs;

-- ---------- Signed in as organization A's owner ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000a1a1","role":"authenticated"}';

select is((select count(*) from public.games where id = '00000000-0000-4000-8000-00000000b1d1'), 0::bigint,
  'A cannot read B''s running game');
select is((select count(*) from public.game_questions where game_id = '00000000-0000-4000-8000-00000000b1d1'), 0::bigint,
  'A cannot read B''s game questions');
select is((select count(*) from public.teams where id = '00000000-0000-4000-8000-00000000b1f1'), 0::bigint,
  'A cannot read B''s teams');
select is((select count(*) from public.answers where game_id = '00000000-0000-4000-8000-00000000b1d1'), 0::bigint,
  'A cannot read B''s answers');
select is((select count(*) from public.disputes where id = '00000000-0000-4000-8000-00000000b1a2'), 0::bigint,
  'A cannot read B''s disputes');
select is((select count(*) from public.invitations where id = '00000000-0000-4000-8000-00000000b1a3'), 0::bigint,
  'A cannot read B''s invitations');

with changed as (
  update public.games set phase = 'closed' where id = '00000000-0000-4000-8000-00000000b1d1' returning 1
)
select is((select count(*) from changed), 0::bigint, 'A cannot end B''s game');

with changed as (
  update public.game_questions set round_topic = 'Taken' where game_id = '00000000-0000-4000-8000-00000000b1d1' returning 1
)
select is((select count(*) from changed), 0::bigint, 'A cannot change B''s game questions');

with changed as (
  update public.teams set name = 'Renamed' where id = '00000000-0000-4000-8000-00000000b1f1' returning 1
)
select is((select count(*) from changed), 0::bigint, 'A cannot rename B''s teams');

with changed as (
  update public.answers set override = false where game_id = '00000000-0000-4000-8000-00000000b1d1' returning 1
)
select is((select count(*) from changed), 0::bigint, 'A cannot mark B''s answers');

with changed as (
  update public.disputes set status = 'kept' where id = '00000000-0000-4000-8000-00000000b1a2' returning 1
)
select is((select count(*) from changed), 0::bigint, 'A cannot settle B''s disputes');

-- Counted rather than expecting an error: Supabase's default grants may let the update run,
-- and row-level security then leaves B's invitation untouched (invitations have no update policy).
with changed as (
  update public.invitations set email = 'taken@example.com' where id = '00000000-0000-4000-8000-00000000b1a3' returning 1
)
select is((select count(*) from changed), 0::bigint, 'A cannot change B''s invitations');

with removed as (
  delete from public.teams where id = '00000000-0000-4000-8000-00000000b1f1' returning 1
)
select is((select count(*) from removed), 0::bigint, 'A cannot remove B''s teams');

with removed as (
  delete from public.answers where game_id = '00000000-0000-4000-8000-00000000b1d1' returning 1
)
select is((select count(*) from removed), 0::bigint, 'A cannot delete B''s answers');

select throws_ok(
  $$ insert into public.teams (org_id, game_id, name, token_hash)
     select b, '00000000-0000-4000-8000-00000000b1d1', 'Planted', 'planted-hash' from orgs $$,
  '42501', null, 'A cannot add a team to B''s game');

reset role;
select * from finish(true);
rollback;
