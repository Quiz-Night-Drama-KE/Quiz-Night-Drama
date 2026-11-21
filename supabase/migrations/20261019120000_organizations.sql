-- Multi-tenancy: every row belongs to an organization, and Row Level Security
-- limits each person to the organizations they're a member of.
-- One shared database with an org_id column; the client's business is the first organization.

-- ---------- organizations and members ----------

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.organization_members (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'host' check (role in ('owner', 'admin', 'host')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create index organization_members_user_idx on public.organization_members (user_id);

-- Functions the policies call live outside the API-exposed schema.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- The organizations the signed-in person belongs to. Security definer so policies
-- can read memberships without recursing into organization_members' own policies.
create function private.user_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select org_id from public.organization_members where user_id = (select auth.uid());
$$;

create function private.user_admin_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select org_id from public.organization_members
  where user_id = (select auth.uid()) and role in ('owner', 'admin');
$$;

revoke all on function private.user_org_ids() from public, anon;
revoke all on function private.user_admin_org_ids() from public, anon;
grant execute on function private.user_org_ids() to authenticated;
grant execute on function private.user_admin_org_ids() to authenticated;

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;

create policy "Members see their organizations"
  on public.organizations for select to authenticated
  using (id in (select private.user_org_ids()));

create policy "Owners and admins rename their organizations"
  on public.organizations for update to authenticated
  using (id in (select private.user_admin_org_ids()))
  with check (id in (select private.user_admin_org_ids()));

-- Joining and leaving organizations (invites) comes later, through server code.
create policy "Members see who else is in their organizations"
  on public.organization_members for select to authenticated
  using (org_id in (select private.user_org_ids()));

-- ---------- backfill: the client's business is the first organization ----------

-- Everyone who has signed up so far, and all existing data, joins it. Rename it in the app later.
insert into public.organizations (id, name)
values ('00000000-0000-4000-8000-000000000001', 'Trivia Night');

insert into public.organization_members (org_id, user_id, role)
select '00000000-0000-4000-8000-000000000001', id, 'owner' from auth.users;

-- ---------- new sign-ups get their own organization ----------

-- Self-serve SaaS: a new host starts in an organization of their own, as its owner.
-- (Joining an existing organization by invite will come later.)
create function private.create_organization_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_org_id uuid;
begin
  insert into public.organizations (name)
  values (coalesce(nullif(split_part(new.email, '@', 1), ''), 'My') || '’s quiz nights')
  returning id into new_org_id;

  insert into public.organization_members (org_id, user_id, role)
  values (new_org_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created_create_organization
  after insert on auth.users
  for each row execute function private.create_organization_for_new_user();

-- ---------- org_id on every table ----------

alter table public.nights add column org_id uuid references public.organizations(id) on delete cascade;
alter table public.rounds add column org_id uuid references public.organizations(id) on delete cascade;
alter table public.questions add column org_id uuid references public.organizations(id) on delete cascade;
alter table public.question_uses add column org_id uuid references public.organizations(id) on delete cascade;

update public.nights set org_id = '00000000-0000-4000-8000-000000000001';
update public.rounds r set org_id = n.org_id from public.nights n where n.id = r.night_id;
update public.questions q set org_id = n.org_id from public.nights n where n.id = q.night_id;
update public.question_uses u set org_id = q.org_id from public.questions q where q.id = u.question_id;

alter table public.nights alter column org_id set not null;
alter table public.rounds alter column org_id set not null;
alter table public.questions alter column org_id set not null;
alter table public.question_uses alter column org_id set not null;

-- Children must belong to the same organization as their parent. Foreign keys
-- bypass RLS, so these composite keys are what stop a row pointing across organizations.
alter table public.nights add constraint nights_id_org_id_key unique (id, org_id);
alter table public.questions add constraint questions_id_org_id_key unique (id, org_id);

alter table public.rounds
  add constraint rounds_night_org_fkey foreign key (night_id, org_id) references public.nights(id, org_id) on delete cascade;
alter table public.questions
  add constraint questions_night_org_fkey foreign key (night_id, org_id) references public.nights(id, org_id) on delete cascade;
alter table public.question_uses
  add constraint question_uses_question_org_fkey foreign key (question_id, org_id) references public.questions(id, org_id) on delete cascade,
  add constraint question_uses_night_org_fkey foreign key (night_id, org_id) references public.nights(id, org_id) on delete cascade;

-- "One quiz per venue per date" now applies within an organization, not per person.
alter table public.nights drop constraint nights_owner_id_venue_key_night_date_key;
alter table public.nights add constraint nights_org_venue_date_key unique (org_id, venue_key, night_date);

-- Lists are always scoped to one organization.
drop index public.nights_owner_date_idx;
create index nights_org_date_idx on public.nights (org_id, night_date);
create index rounds_org_idx on public.rounds (org_id);
create index questions_org_idx on public.questions (org_id);
create index question_uses_org_venue_idx on public.question_uses (org_id, venue_key);

-- owner_id stays as "who created it"; access is now by organization, so any member can edit.
alter table public.nights alter column owner_id set default auth.uid();
alter table public.questions alter column owner_id set default auth.uid();
comment on column public.nights.owner_id is 'The member who created the night. Access is controlled by org_id.';
comment on column public.questions.owner_id is 'The member who created the question. Access is controlled by org_id.';

-- ---------- policies: by organization membership ----------

drop policy "Hosts manage their own nights" on public.nights;
drop policy "Hosts manage rounds of their own nights" on public.rounds;
drop policy "Hosts manage their own questions" on public.questions;
drop policy "Hosts manage uses of their own questions" on public.question_uses;

create policy "Members manage their organization's nights"
  on public.nights for all to authenticated
  using (org_id in (select private.user_org_ids()))
  with check (org_id in (select private.user_org_ids()));

create policy "Members manage their organization's rounds"
  on public.rounds for all to authenticated
  using (org_id in (select private.user_org_ids()))
  with check (org_id in (select private.user_org_ids()));

create policy "Members manage their organization's questions"
  on public.questions for all to authenticated
  using (org_id in (select private.user_org_ids()))
  with check (org_id in (select private.user_org_ids()));

create policy "Members manage their organization's question uses"
  on public.question_uses for all to authenticated
  using (org_id in (select private.user_org_ids()))
  with check (org_id in (select private.user_org_ids()));

grant select, update on table public.organizations to authenticated;
grant select on table public.organization_members to authenticated;
revoke all on table public.organizations, public.organization_members from anon;

-- ---------- import: now creates the quiz in a given organization ----------

drop function public.import_quiz(text, date, jsonb);

create function public.import_quiz(quiz_org_id uuid, quiz_title text, played_on date, quiz_questions jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  host uuid := auth.uid();
  new_night_id uuid;
begin
  if host is null then
    raise exception 'Sign in to import questions.' using errcode = '28000';
  end if;
  if jsonb_typeof(quiz_questions) <> 'array'
     or jsonb_array_length(quiz_questions) not between 1 and 500 then
    raise exception 'An import needs 1 to 500 questions.' using errcode = '22023';
  end if;

  -- RLS rejects these inserts unless the caller is a member of quiz_org_id.
  insert into public.nights (org_id, owner_id, title, venue, night_date, status, imported)
  values (quiz_org_id, host, quiz_title, null, played_on, 'played', true)
  returning id into new_night_id;

  insert into public.questions
    (org_id, owner_id, night_id, round_id, position, type, text, body, options, answer,
     status, source, times_played, times_correct)
  select
    quiz_org_id,
    host,
    new_night_id,
    null,
    (item.position - 1)::smallint,
    item.question ->> 'type',
    item.question ->> 'text',
    item.question ->> 'body',
    nullif(item.question -> 'options', 'null'::jsonb),
    coalesce(item.question -> 'answer', '{}'::jsonb),
    'approved',
    'import',
    coalesce((item.question ->> 'times_played')::integer, 0),
    coalesce((item.question ->> 'times_correct')::integer, 0)
  from jsonb_array_elements(quiz_questions) with ordinality as item(question, position);

  return new_night_id;
end;
$$;

revoke execute on function public.import_quiz(uuid, text, date, jsonb) from public, anon;
grant execute on function public.import_quiz(uuid, text, date, jsonb) to authenticated;
