-- Security: rejections, question uses and AI usage rows stay inside their organization.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

-- Two owners; the sign-up trigger gives each their own organization.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000c0a1', 'rows-a@example.com', '{"organization_name":"Rows A"}'),
  ('00000000-0000-4000-8000-00000000c0b1', 'rows-b@example.com', '{"organization_name":"Rows B"}');

create temporary table orgs on commit drop as
select
  (select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000c0a1') as a,
  (select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000c0b1') as b;
grant select on orgs to authenticated;

-- One of each row in organization B.
insert into public.nights (id, org_id, owner_id, title, venue, night_date)
select '00000000-0000-4000-8000-00000000c0c1', b, '00000000-0000-4000-8000-00000000c0b1', 'B night', 'B venue', '2026-01-01' from orgs;
insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select '00000000-0000-4000-8000-00000000c0e1', b, '00000000-0000-4000-8000-00000000c0b1', '00000000-0000-4000-8000-00000000c0c1',
  'typeanswer', 'Capital of Kenya?', '{"value":"Nairobi","alts":[]}', 'approved', 'manual' from orgs;
insert into public.question_uses (question_id, night_id, org_id, venue_key, used_on)
select '00000000-0000-4000-8000-00000000c0e1', '00000000-0000-4000-8000-00000000c0c1', b, 'b venue', '2026-01-01' from orgs
on conflict do nothing;
insert into public.rejections (org_id, owner_id, question_text)
select b, '00000000-0000-4000-8000-00000000c0b1', 'B rejection' from orgs;
insert into public.ai_usage (org_id, user_id, feature)
select b, '00000000-0000-4000-8000-00000000c0b1', 'fill_round' from orgs;

-- ---------- Signed in as organization A's owner ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}';

select is((select count(*) from public.rejections where org_id = (select b from orgs)), 0::bigint,
  'A cannot read B''s rejections');
select is((select count(*) from public.question_uses where org_id = (select b from orgs)), 0::bigint,
  'A cannot read B''s question uses');
select is((select count(*) from public.ai_usage where org_id = (select b from orgs)), 0::bigint,
  'A cannot read B''s AI usage');

with removed as (
  delete from public.rejections where org_id = (select b from orgs) returning 1
)
select is((select count(*) from removed), 0::bigint, 'A cannot delete B''s rejections');

with removed as (
  delete from public.question_uses where org_id = (select b from orgs) returning 1
)
select is((select count(*) from removed), 0::bigint, 'A cannot delete B''s question uses');

select throws_ok(
  $$ insert into public.rejections (org_id, question_text) select b, 'Planted' from orgs $$,
  '42501', null, 'A cannot add a rejection to B''s organization');

select throws_ok(
  $$ insert into public.ai_usage (org_id, user_id, feature)
     select a, '00000000-0000-4000-8000-00000000c0a1', 'fill_round' from orgs $$,
  '42501', null, 'A member cannot write AI usage directly');

reset role;

select * from finish();
rollback;
