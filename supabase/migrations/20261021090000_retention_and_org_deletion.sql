-- Data retention (Privacy Policy, "How long we keep it") and deleting an organization (Terms, "Ending your use").

-- ---------- retention clean-up ----------

create extension if not exists pg_cron with schema pg_catalog;

-- Deletes personal data whose retention period has passed. Runs daily via pg_cron.
-- Team names and answers: 90 days after the game closed (or, for a game never closed, its last update).
-- Deleting a team cascades to its answers and flagged marks. Games, questions and venue history stay.
create function private.purge_expired_data()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.teams t
  using public.games g
  where g.id = t.game_id
    and coalesce(g.closed_at, g.updated_at) < now() - interval '90 days';

  delete from public.rejections where created_at < now() - interval '2 years';

  delete from private.pin_attempts where created_at < now() - interval '1 day';
end;
$$;

revoke all on function private.purge_expired_data() from public, anon, authenticated;

-- 03:15 UTC (06:15 in Nairobi), well after any quiz night has finished.
select cron.schedule('purge-expired-data', '15 3 * * *', $$select private.purge_expired_data()$$);

-- ---------- deleting an organization ----------

-- Owners and admins delete their organization and everything in it (nights, questions,
-- games, teams, answers, AI usage and rejections all cascade). The caller types the
-- organization's name to confirm. Members left without any organization get a fresh,
-- empty one, so nobody is locked out of their account. Slide images are removed from
-- Storage by the server action first, since Storage objects can't be deleted in SQL.
create function public.delete_organization(target_org_id uuid, confirm_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  org_name text;
  former_members uuid[];
  member uuid;
  new_org_id uuid;
begin
  if not exists (
    select 1 from public.organization_members
    where org_id = target_org_id and user_id = (select auth.uid()) and role in ('owner', 'admin')
  ) then
    raise exception 'Only an owner or admin can delete this organization.' using errcode = '42501';
  end if;

  select name into org_name from public.organizations where id = target_org_id;
  if lower(trim(confirm_name)) <> lower(trim(org_name)) then
    raise exception 'The name you typed doesn''t match the organization.' using errcode = '22023';
  end if;

  select array_agg(user_id) into former_members from public.organization_members where org_id = target_org_id;

  delete from public.organizations where id = target_org_id;

  foreach member in array former_members loop
    if not exists (select 1 from public.organization_members where user_id = member) then
      insert into public.organizations (name)
      select coalesce(nullif(split_part(email, '@', 1), ''), 'My') || '’s quiz nights' from auth.users where id = member
      returning id into new_org_id;
      insert into public.organization_members (org_id, user_id, role) values (new_org_id, member, 'owner');
    end if;
  end loop;
end;
$$;

revoke execute on function public.delete_organization(uuid, text) from public, anon;
grant execute on function public.delete_organization(uuid, text) to authenticated;

-- Members can list their organization's slide images, so the app can remove them all
-- before the organization is deleted. (The bucket is public for reading by exact path only.)
create policy "Members list their organization's slide images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'slide-images'
    and (storage.foldername(name))[1] in (select org_id::text from private.user_org_ids() as org_id)
  );
