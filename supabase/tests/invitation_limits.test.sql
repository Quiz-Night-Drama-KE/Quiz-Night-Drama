-- Invitation limits: one email per address every 10 minutes, and at most 20 invitations an hour
-- per organization, so a script can't send invite emails without limit.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000f1001', 'limit-owner@example.com', '{"organization_name":"Invite Limits"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-0000000f1001';
grant select on org to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000f1001","role":"authenticated"}';

select lives_ok(
  $$ select public.create_invitation((select id from org), 'first@example.com', 'admin') $$,
  'the first invitation to an address is sent'
);
select throws_ok(
  $$ select public.create_invitation((select id from org), 'First@Example.com', 'admin') $$,
  'TNI02', null, 'sending to the same address again within 10 minutes is refused'
);

-- 19 more addresses reach the hourly limit of 20.
select lives_ok(
  $$ select public.create_invitation((select id from org), 'guest' || n || '@example.com', 'admin') from generate_series(1, 19) n $$,
  'up to 20 invitations an hour are sent'
);
select throws_ok(
  $$ select public.create_invitation((select id from org), 'one-too-many@example.com', 'admin') $$,
  'TNI01', null, 'the 21st invitation in an hour is refused'
);
reset role;

select * from finish(true);
rollback;
