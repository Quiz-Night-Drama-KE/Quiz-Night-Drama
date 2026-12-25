-- Members are the owner or admins; "host" is no longer a role.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000f1001', 'no-host-owner@example.com', '{"organization_name":"No Hosts"}'),
  ('00000000-0000-4000-8000-0000000f1002', 'no-host-admin@example.com', '{"organization_name":"Admin Home"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-0000000f1001';

select throws_ok(
  $$insert into public.organization_members (org_id, user_id, role) select id, '00000000-0000-4000-8000-0000000f1002', 'host' from org$$,
  '23514', null, 'a member can''t be given the host role'
);
select throws_ok(
  $$insert into public.invitations (org_id, email, role, invited_by) select id, 'new@example.com', 'host', '00000000-0000-4000-8000-0000000f1001' from org$$,
  '23514', null, 'an invitation can''t be for the host role'
);

insert into public.organization_members (org_id, user_id) select id, '00000000-0000-4000-8000-0000000f1002' from org;
select is(
  (select m.role from public.organization_members m, org where m.org_id = org.id and m.user_id = '00000000-0000-4000-8000-0000000f1002'),
  'admin', 'a member added without a role is an admin'
);

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000f1001","role":"authenticated"}';
select ok((select private.can_manage(id, 'admin') from org), 'the owner manages admins');
select ok(not (select private.can_manage(id, 'host') from org), 'there are no hosts to manage');

select * from finish();
rollback;
