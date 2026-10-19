-- Limits and logging for AI requests, so one organization can't run up the AI bill.
-- Every request is claimed before it's sent (limits checked) and finished after (tokens recorded).

alter table public.organizations
  add column ai_daily_request_limit integer not null default 200 check (ai_daily_request_limit >= 0);

comment on column public.organizations.ai_daily_request_limit is
  'AI requests the organization may make in any 24 hours. 0 turns AI off.';

create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (feature in ('fill_round', 'editor_help', 'check_answers')),
  model text,
  input_tokens integer check (input_tokens >= 0),
  output_tokens integer check (output_tokens >= 0),
  succeeded boolean,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index ai_usage_org_created_idx on public.ai_usage (org_id, created_at);
create index ai_usage_user_created_idx on public.ai_usage (user_id, created_at);

alter table public.ai_usage enable row level security;

-- Members can see their organization's usage (for a usage screen later).
-- Rows are only written through the two functions below, never directly.
create policy "Members see their organization's AI usage"
  on public.ai_usage for select to authenticated
  using (org_id in (select private.user_org_ids()));

grant select on table public.ai_usage to authenticated;
revoke all on table public.ai_usage from anon;

-- One person may start this many AI requests per minute.
create function private.ai_requests_per_minute() returns integer language sql immutable as $$ select 10 $$;

-- Claims one AI request: checks membership and both limits, then records it.
-- Raises TNA01 when the organization's daily limit is used up, TNA02 when the
-- person is going too fast. An advisory lock per organization stops two
-- requests both slipping under the limit at once.
create function public.start_ai_request(request_org_id uuid, request_feature text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  requester uuid := auth.uid();
  daily_limit integer;
  new_id uuid;
begin
  if requester is null
     or request_org_id not in (select private.user_org_ids()) then
    raise exception 'Not a member of this organization.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(request_org_id::text, 0));

  select ai_daily_request_limit into daily_limit from public.organizations where id = request_org_id;
  if (select count(*) from public.ai_usage
      where org_id = request_org_id and created_at > now() - interval '24 hours') >= daily_limit then
    raise exception 'The organization has used its AI requests for the last 24 hours.' using errcode = 'TNA01';
  end if;

  if (select count(*) from public.ai_usage
      where user_id = requester and created_at > now() - interval '1 minute') >= private.ai_requests_per_minute() then
    raise exception 'Too many AI requests in the last minute.' using errcode = 'TNA02';
  end if;

  insert into public.ai_usage (org_id, user_id, feature)
  values (request_org_id, requester, request_feature)
  returning id into new_id;
  return new_id;
end;
$$;

-- Records what a claimed request used. Only the person who started it can finish it.
create function public.finish_ai_request(request_id uuid, request_model text, used_input_tokens integer, used_output_tokens integer, request_succeeded boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage
  set model = request_model,
      input_tokens = used_input_tokens,
      output_tokens = used_output_tokens,
      succeeded = request_succeeded,
      finished_at = now()
  where id = request_id and user_id = (select auth.uid()) and finished_at is null;
$$;

revoke execute on function public.start_ai_request(uuid, text) from public, anon;
revoke execute on function public.finish_ai_request(uuid, text, integer, integer, boolean) from public, anon;
grant execute on function public.start_ai_request(uuid, text) to authenticated;
grant execute on function public.finish_ai_request(uuid, text, integer, integer, boolean) to authenticated;
