-- Brings the setup checklist back for an organization that hid it (or finished it), from the help button's
-- "Show setup checklist". Any member can, like hiding it; the steps already done stay ticked, since they're counted live.
create function public.restore_setup_checklist(target_org_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.organizations o
  set setup_checklist_dismissed_at = null
  where o.id = target_org_id
    and o.id in (select private.user_org_ids());
$$;

revoke execute on function public.restore_setup_checklist(uuid) from public, anon;
grant execute on function public.restore_setup_checklist(uuid) to authenticated;
