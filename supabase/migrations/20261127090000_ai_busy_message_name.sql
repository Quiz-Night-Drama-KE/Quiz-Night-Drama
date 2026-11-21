-- Copy fix: the platform-wide AI limit message named the old product ("Trivia Night").
-- Re-creates the current start_ai_request from 20261023090000_ai_platform_limits.sql unchanged
-- apart from that message. Same signature, so create or replace keeps its grants.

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
    raise exception 'AI is busy across Quiz Night Drama.' using errcode = 'TNA03';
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


