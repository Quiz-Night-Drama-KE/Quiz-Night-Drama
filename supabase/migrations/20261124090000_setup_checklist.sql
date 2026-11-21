-- The Plan page's setup checklist can be hidden for an organization. Any member may hide it
-- (organizations are otherwise only updatable by owners and admins), so it goes through a function
-- that checks membership instead of a column grant.

alter table public.organizations add column setup_checklist_dismissed_at timestamptz;

create function public.dismiss_setup_checklist(target_org_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.organizations o
  set setup_checklist_dismissed_at = coalesce(o.setup_checklist_dismissed_at, now())
  where o.id = target_org_id
    and o.id in (select private.user_org_ids());
$$;

revoke execute on function public.dismiss_setup_checklist(uuid) from public, anon;
grant execute on function public.dismiss_setup_checklist(uuid) to authenticated;
