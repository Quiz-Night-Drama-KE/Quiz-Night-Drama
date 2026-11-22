-- Only an organization's owner sees its pending invitations (and the invitees' email addresses): the
-- owner is the one who invites. Admins don't. People who were invited still see their own invitations
-- through public.my_invitations(), which doesn't use this policy.
create function private.user_owned_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select org_id from public.organization_members where user_id = (select auth.uid()) and role = 'owner'
$$;

revoke all on function private.user_owned_org_ids() from public, anon;
grant execute on function private.user_owned_org_ids() to authenticated;

drop policy "Members see their organization's invitations" on public.invitations;
create policy "Owners see their organization's invitations"
  on public.invitations for select to authenticated
  using (org_id in (select private.user_owned_org_ids()));
