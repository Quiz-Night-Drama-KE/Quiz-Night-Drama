-- Everyone in an organization hosts quiz nights, so "host" is not a role of its own: members are the
-- owner or admins. The single-owner migration already made every non-owner an admin; this moves any
-- straggler and closes the door on the old role.

update public.organization_members set role = 'admin' where role = 'host';
update public.invitations set role = 'admin' where role = 'host';

alter table public.organization_members alter column role set default 'admin';
alter table public.organization_members drop constraint organization_members_role_check;
alter table public.organization_members add constraint organization_members_role_check check (role in ('owner', 'admin'));

alter table public.invitations drop constraint invitations_role_check;
alter table public.invitations add constraint invitations_role_check check (role = 'admin');

-- Only the owner manages members, and every member they manage is an admin.
create or replace function private.can_manage(target_org_id uuid, target_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.member_role(target_org_id) = 'owner' and target_role = 'admin';
$$;
