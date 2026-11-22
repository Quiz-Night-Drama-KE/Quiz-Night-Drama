-- Pending invitations (and invitees' emails) are visible to the organization's owner only, not its admins.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(2);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000e1001', 'inv-owner@example.com', '{"organization_name":"Invites Only"}'),
  ('00000000-0000-4000-8000-0000000e1002', 'inv-admin@example.com', '{"organization_name":"Admin Own Org"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-0000000e1001';

-- The second person joins the first organization as an admin.
insert into public.organization_members (org_id, user_id, role)
select id, '00000000-0000-4000-8000-0000000e1002', 'admin' from org;
insert into public.invitations (org_id, email, role, invited_by)
select id, 'waiting@example.com', 'admin', '00000000-0000-4000-8000-0000000e1001' from org;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000e1001","role":"authenticated"}';
select is((select count(*)::int from public.invitations where email = 'waiting@example.com'), 1, 'the owner sees who is waiting to accept');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000e1002","role":"authenticated"}';
select is((select count(*)::int from public.invitations where email = 'waiting@example.com'), 0, 'an admin does not');
reset role;

select * from finish(true);
rollback;
