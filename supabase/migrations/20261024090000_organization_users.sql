-- Users page: members see who else is in their organization; owners and admins remove members.
-- Removing someone takes them out of this organization only (their sign-in account stays).
-- If that leaves them with no organization, they get a fresh empty one, as with deletion.

create function public.list_organization_members(target_org_id uuid)
returns table (user_id uuid, email text, display_name text, role text, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, u.email::text, coalesce(u.raw_user_meta_data ->> 'display_name', ''), m.role, m.created_at
  from public.organization_members m
  join auth.users u on u.id = m.user_id
  where m.org_id = target_org_id
    and target_org_id in (select private.user_org_ids())
  order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, m.created_at;
$$;

create function public.remove_organization_member(target_org_id uuid, target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role text;
  new_org_id uuid;
begin
  if target_org_id not in (select private.user_admin_org_ids()) then
    raise exception 'Only an owner or admin can remove people.' using errcode = '42501';
  end if;
  if target_user_id = (select auth.uid()) then
    raise exception 'You can''t remove yourself.' using errcode = '22023';
  end if;
  select role into target_role from public.organization_members where org_id = target_org_id and user_id = target_user_id;
  if target_role is null then
    raise exception 'That person isn''t in this organization.' using errcode = 'P0002';
  end if;
  if target_role = 'owner' then
    raise exception 'The owner can''t be removed.' using errcode = '22023';
  end if;

  delete from public.organization_members where org_id = target_org_id and user_id = target_user_id;

  if not exists (select 1 from public.organization_members where user_id = target_user_id) then
    insert into public.organizations (name)
    select coalesce(nullif(split_part(email, '@', 1), ''), 'My') || '’s quiz nights' from auth.users where id = target_user_id
    returning id into new_org_id;
    insert into public.organization_members (org_id, user_id, role) values (new_org_id, target_user_id, 'owner');
  end if;
end;
$$;

revoke execute on function public.list_organization_members(uuid) from public, anon;
revoke execute on function public.remove_organization_member(uuid, uuid) from public, anon;
grant execute on function public.list_organization_members(uuid) to authenticated;
grant execute on function public.remove_organization_member(uuid, uuid) to authenticated;
