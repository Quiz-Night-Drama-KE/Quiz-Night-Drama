-- Setup checklist: members can hide it and bring it back for their own organization, never for another one.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000f2001', 'checklist-owner@example.com', '{"organization_name":"Checklist Org"}'),
  ('00000000-0000-4000-8000-0000000f2002', 'checklist-other@example.com', '{"organization_name":"Other Org"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-0000000f2001';
grant select on org to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000f2001","role":"authenticated"}';
select public.dismiss_setup_checklist((select id from org));
reset role;
select isnt(
  (select setup_checklist_dismissed_at from public.organizations where id = (select id from org)), null,
  'a member hides the checklist'
);

-- Someone from another organization can't bring it back.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000f2002","role":"authenticated"}';
select lives_ok($$ select public.restore_setup_checklist((select id from org)) $$, 'restoring another organization''s checklist is a no-op');
reset role;
select isnt(
  (select setup_checklist_dismissed_at from public.organizations where id = (select id from org)), null,
  'another organization''s member leaves it hidden'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000f2001","role":"authenticated"}';
select public.restore_setup_checklist((select id from org));
reset role;
select is(
  (select setup_checklist_dismissed_at from public.organizations where id = (select id from org)), null,
  'a member brings it back'
);

select * from finish(true);
