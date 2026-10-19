-- AI cost control across all organizations.
-- * Requests are weighted by what they cost: filling a round = 5 units, checking answers = 2,
--   one editor suggestion = 1. Organization allowances (ai_daily_request_limit) count units.
-- * A platform-wide daily budget and per-minute cap protect the shared OpenAI account.
--   Hitting them raises TNA03, so hosts see "AI is busy" rather than a generic error.
-- * ai_allowance() lets the app show how much of today's allowance is left.

alter table public.ai_usage add column weight smallint not null default 1 check (weight between 1 and 20);

comment on column public.organizations.ai_daily_request_limit is
  'AI units an organization may use in any rolling 24 hours (fill a round = 5, check answers = 2, editor help = 1).';
alter table public.organizations alter column ai_daily_request_limit set default 300;
-- Organizations still on the old request-count default move to the new unit default.
update public.organizations set ai_daily_request_limit = 300 where ai_daily_request_limit = 200;

create table private.ai_platform_limits (
  id boolean primary key default true check (id),
  daily_units integer not null default 20000 check (daily_units >= 0),
  requests_per_minute integer not null default 120 check (requests_per_minute >= 0)
);
insert into private.ai_platform_limits default values;

create index ai_usage_created_idx on public.ai_usage (created_at);

create function private.ai_feature_weight(feature text)
returns smallint
language sql
immutable
as $$
  select case feature when 'fill_round' then 5 when 'check_answers' then 2 else 1 end::smallint
$$;

create or replace function public.start_ai_request(request_org_id uuid, request_feature text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  requester uuid := auth.uid();
  request_weight smallint := private.ai_feature_weight(request_feature);
  limits private.ai_platform_limits;
  daily_limit integer;
  new_id uuid;
begin
  if requester is null or request_org_id not in (select private.user_org_ids()) then
    raise exception 'Not a member of this organization.' using errcode = '42501';
  end if;
  select * into limits from private.ai_platform_limits;

  -- Platform-wide first: one lock so concurrent requests can't all slip under the cap.
  perform pg_advisory_xact_lock(hashtextextended('ai_platform', 0));
  if (select count(*) from public.ai_usage where created_at > now() - interval '1 minute') >= limits.requests_per_minute
     or (select coalesce(sum(weight), 0) from public.ai_usage where created_at > now() - interval '24 hours') + request_weight > limits.daily_units then
    raise exception 'AI is busy across Trivia Night.' using errcode = 'TNA03';
  end if;

  select ai_daily_request_limit into daily_limit from public.organizations where id = request_org_id;
  if (select coalesce(sum(weight), 0) from public.ai_usage
      where org_id = request_org_id and created_at > now() - interval '24 hours') + request_weight > daily_limit then
    raise exception 'The organization has used its AI allowance for the last 24 hours.' using errcode = 'TNA01';
  end if;
  if (select count(*) from public.ai_usage
      where user_id = requester and created_at > now() - interval '1 minute') >= private.ai_requests_per_minute() then
    raise exception 'Too many AI requests in the last minute.' using errcode = 'TNA02';
  end if;

  insert into public.ai_usage (org_id, user_id, feature, weight)
  values (request_org_id, requester, request_feature, request_weight)
  returning id into new_id;
  return new_id;
end;
$$;

-- Units used in the last 24 hours and the organization's allowance, for members.
create function public.ai_allowance(target_org_id uuid)
returns table (used integer, daily_limit integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select coalesce(sum(u.weight), 0)::integer from public.ai_usage u
      where u.org_id = target_org_id and u.created_at > now() - interval '24 hours'),
    o.ai_daily_request_limit
  from public.organizations o
  where o.id = target_org_id and o.id in (select private.user_org_ids());
$$;

revoke execute on function public.ai_allowance(uuid) from public, anon;
grant execute on function public.ai_allowance(uuid) to authenticated;
