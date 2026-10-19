-- One owner per organization. Everyone else is an admin.
-- Existing organizations: the earliest member becomes the owner; the others become admins.
-- From now on invitations always add admins, and only the owner invites and removes people.

with ranked as (
  select org_id, user_id, row_number() over (partition by org_id order by created_at, user_id) as position
  from public.organization_members
)
update public.organization_members m
set role = case when r.position = 1 then 'owner' else 'admin' end
from ranked r
where r.org_id = m.org_id and r.user_id = m.user_id;

update public.invitations set role = 'admin' where role <> 'admin';

create unique index organization_members_one_owner on public.organization_members (org_id) where role = 'owner';

-- Only the owner manages members (admins and any remaining hosts).
create or replace function private.can_manage(target_org_id uuid, target_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.member_role(target_org_id) = 'owner' and target_role in ('admin', 'host');
$$;
