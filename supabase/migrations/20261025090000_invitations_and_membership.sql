-- Teams within an organization:
-- * Owners sign up with an organization name; everyone else joins by invitation.
-- * Owners invite admins and hosts; admins invite hosts. Invitations expire after 7 days.
-- * Removing someone deletes their account when this was their only organization;
--   otherwise they just lose this one. Deleting an organization does the same for every member.
-- * Work stays with the organization: the "created by" links become empty when an account goes.

-- ---------- keep the organization's work when an account is deleted ----------

alter table public.nights alter column owner_id drop not null;
alter table public.nights drop constraint nights_owner_id_fkey,
  add constraint nights_owner_id_fkey foreign key (owner_id) references auth.users(id) on delete set null;

alter table public.questions alter column owner_id drop not null;
alter table public.questions drop constraint questions_owner_id_fkey,
  add constraint questions_owner_id_fkey foreign key (owner_id) references auth.users(id) on delete set null;

alter table public.rejections alter column owner_id drop not null;
alter table public.rejections drop constraint rejections_owner_id_fkey,
  add constraint rejections_owner_id_fkey foreign key (owner_id) references auth.users(id) on delete set null;

alter table public.games alter column created_by drop not null;
alter table public.games drop constraint games_created_by_fkey,
  add constraint games_created_by_fkey foreign key (created_by) references auth.users(id) on delete set null;

-- AI usage keeps counting against the organization after the person who used it leaves.
alter table public.ai_usage alter column user_id drop not null;
alter table public.ai_usage drop constraint ai_usage_user_id_fkey,
  add constraint ai_usage_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null;

-- ---------- invitations ----------

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  email text not null check (email = lower(trim(email)) and length(email) between 3 and 320),
  role text not null check (role in ('admin', 'host')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  unique (org_id, email)
);

alter table public.invitations enable row level security;

-- Members see their organization's pending invitations. Changes go through the functions below.
create policy "Members see their organization's invitations"
  on public.invitations for select to authenticated
  using (org_id in (select private.user_org_ids()));

grant select on table public.invitations to authenticated;
revoke all on table public.invitations from anon;

-- The caller's role in an organization, or null.
create function private.member_role(target_org_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.organization_members where org_id = target_org_id and user_id = (select auth.uid());
$$;

-- Owners manage admins and hosts; admins manage hosts.
create function private.can_manage(target_org_id uuid, target_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case private.member_role(target_org_id)
    when 'owner' then target_role in ('admin', 'host')
    when 'admin' then target_role = 'host'
    else false
  end;
$$;

revoke all on function private.member_role(uuid) from public, anon;
revoke all on function private.can_manage(uuid, text) from public, anon;
grant execute on function private.member_role(uuid) to authenticated;
grant execute on function private.can_manage(uuid, text) to authenticated;

-- Creates (or renews) an invitation. has_account tells the app whether to email a sign-up
-- link (new people) or rely on the in-app invitation (people who already have an account).
create function public.create_invitation(target_org_id uuid, invite_email text, invite_role text)
returns table (invitation_id uuid, has_account boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_email text := lower(trim(coalesce(invite_email, '')));
  new_id uuid;
begin
  if not private.can_manage(target_org_id, invite_role) then
    raise exception 'You can''t invite people with that role.' using errcode = '42501';
  end if;
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.organization_members m join auth.users u on u.id = m.user_id
    where m.org_id = target_org_id and lower(u.email) = clean_email
  ) then
    raise exception 'That person is already in this organization.' using errcode = '23505';
  end if;

  insert into public.invitations (org_id, email, role, invited_by)
  values (target_org_id, clean_email, invite_role, (select auth.uid()))
  on conflict (org_id, email) do update
    set role = excluded.role, invited_by = excluded.invited_by, created_at = now(), expires_at = now() + interval '7 days'
  returning id into new_id;

  return query select new_id, exists (
    select 1 from auth.users where lower(email) = clean_email and email_confirmed_at is not null
  );
end;
$$;

-- Cancels an invitation. An invited account that never finished signing up, and has no
-- organization, is deleted with it so no empty accounts are left behind.
create function public.cancel_invitation(target_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations;
begin
  select * into invitation from public.invitations where id = target_invitation_id;
  if invitation.id is null or not private.can_manage(invitation.org_id, invitation.role) then
    raise exception 'You can''t cancel this invitation.' using errcode = '42501';
  end if;
  delete from public.invitations where id = target_invitation_id;
  delete from auth.users u
  where lower(u.email) = invitation.email
    and u.last_sign_in_at is null
    and not exists (select 1 from public.organization_members m where m.user_id = u.id)
    and not exists (select 1 from public.invitations i where i.email = invitation.email);
end;
$$;

-- Pending invitations for the signed-in person's email, for the in-app banner and the welcome page.
create function public.my_invitations()
returns table (invitation_id uuid, org_id uuid, organization_name text, role text, invited_by_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.org_id, o.name, i.role,
         coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), u.email, 'Someone')::text
  from public.invitations i
  join public.organizations o on o.id = i.org_id
  left join auth.users u on u.id = i.invited_by
  where i.email = lower((select email from auth.users where id = (select auth.uid())))
    and i.expires_at > now()
  order by i.created_at;
$$;

-- Accepts or declines one of the caller's invitations.
create function public.respond_to_invitation(target_invitation_id uuid, accept boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations;
  caller_email text := lower((select email from auth.users where id = (select auth.uid())));
begin
  select * into invitation from public.invitations where id = target_invitation_id;
  if invitation.id is null or invitation.email <> caller_email then
    raise exception 'This invitation isn''t for you.' using errcode = '42501';
  end if;
  if invitation.expires_at <= now() then
    raise exception 'This invitation has expired. Ask for a new one.' using errcode = '22023';
  end if;
  delete from public.invitations where id = target_invitation_id;
  if accept then
    insert into public.organization_members (org_id, user_id, role)
    values (invitation.org_id, (select auth.uid()), invitation.role)
    on conflict (org_id, user_id) do nothing;
    return invitation.org_id;
  end if;
  return null;
end;
$$;

revoke execute on function public.create_invitation(uuid, text, text) from public, anon;
revoke execute on function public.cancel_invitation(uuid) from public, anon;
revoke execute on function public.my_invitations() from public, anon;
revoke execute on function public.respond_to_invitation(uuid, boolean) from public, anon;
grant execute on function public.create_invitation(uuid, text, text) to authenticated;
grant execute on function public.cancel_invitation(uuid) to authenticated;
grant execute on function public.my_invitations() to authenticated;
grant execute on function public.respond_to_invitation(uuid, boolean) to authenticated;

-- ---------- sign-up: owners name their organization; invited people don't get one ----------

create or replace function private.create_organization_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_org_id uuid;
  org_name text := trim(coalesce(new.raw_user_meta_data ->> 'organization_name', ''));
begin
  -- Invited people join the inviting organization when they accept, on the welcome page.
  if new.raw_user_meta_data ? 'invitation_id' then
    return new;
  end if;
  if length(org_name) not between 1 and 120 then
    org_name := coalesce(nullif(split_part(new.email, '@', 1), ''), 'My') || '’s quiz nights';
  end if;

  insert into public.organizations (name) values (org_name) returning id into new_org_id;
  insert into public.organization_members (org_id, user_id, role) values (new_org_id, new.id, 'owner');
  return new;
end;
$$;

-- ---------- removing people and deleting organizations ----------

drop function public.remove_organization_member(uuid, uuid);

-- Removes someone from an organization. Returns true when their account was deleted
-- because this was their only organization.
create function public.remove_organization_member(target_org_id uuid, target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role text;
begin
  if target_user_id = (select auth.uid()) then
    raise exception 'You can''t remove yourself.' using errcode = '22023';
  end if;
  select role into target_role from public.organization_members where org_id = target_org_id and user_id = target_user_id;
  if target_role is null then
    raise exception 'That person isn''t in this organization.' using errcode = 'P0002';
  end if;
  if not private.can_manage(target_org_id, target_role) then
    raise exception 'You can''t remove this person.' using errcode = '42501';
  end if;

  delete from public.organization_members where org_id = target_org_id and user_id = target_user_id;
  if not exists (select 1 from public.organization_members where user_id = target_user_id) then
    delete from auth.users where id = target_user_id;
    return true;
  end if;
  return false;
end;
$$;

-- Only the owner deletes an organization. Everyone whose only organization it was,
-- the owner included, has their account deleted too. Returns true when the caller's
-- own account was deleted (the app then signs them out).
drop function public.delete_organization(uuid, text);

create function public.delete_organization(target_org_id uuid, confirm_name text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  org_name text;
  former_members uuid[];
  caller_deleted boolean := false;
begin
  if private.member_role(target_org_id) is distinct from 'owner' then
    raise exception 'Only the owner can delete this organization.' using errcode = '42501';
  end if;
  select name into org_name from public.organizations where id = target_org_id;
  if lower(trim(confirm_name)) <> lower(trim(org_name)) then
    raise exception 'The name you typed doesn''t match the organization.' using errcode = '22023';
  end if;

  select array_agg(user_id) into former_members from public.organization_members where org_id = target_org_id;
  delete from public.organizations where id = target_org_id;

  delete from auth.users u
  where u.id = any (former_members)
    and not exists (select 1 from public.organization_members m where m.user_id = u.id);
  caller_deleted := not exists (select 1 from auth.users where id = caller);
  return caller_deleted;
end;
$$;

-- How many members would lose their account if the organization were deleted (for the warning).
create function public.organization_deletion_impact(target_org_id uuid)
returns table (member_count integer, accounts_deleted integer)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer,
         count(*) filter (where not exists (
           select 1 from public.organization_members other where other.user_id = m.user_id and other.org_id <> target_org_id
         ))::integer
  from public.organization_members m
  where m.org_id = target_org_id and target_org_id in (select private.user_org_ids());
$$;

revoke execute on function public.remove_organization_member(uuid, uuid) from public, anon;
revoke execute on function public.delete_organization(uuid, text) from public, anon;
revoke execute on function public.organization_deletion_impact(uuid) from public, anon;
grant execute on function public.remove_organization_member(uuid, uuid) to authenticated;
grant execute on function public.delete_organization(uuid, text) to authenticated;
grant execute on function public.organization_deletion_impact(uuid) to authenticated;
