-- Nights held at each venue, counted in the database. Counting in the app read every night in one
-- request, which stops at 1,000 rows without saying so. Runs as the caller, so row-level security applies.

create function public.venue_night_stats(stats_org_id uuid)
returns table (
  venue_key text,
  night_count bigint,
  played_count bigint,
  planned_count bigint,
  last_played_on date,
  is_live boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select n.venue_key,
         count(*),
         count(*) filter (where n.status = 'played'),
         count(*) filter (where n.status = 'draft'),
         max(n.night_date) filter (where n.status = 'played'),
         coalesce(bool_or(n.status = 'live'), false)
  from public.nights n
  where n.org_id = stats_org_id and n.venue_key is not null
  group by n.venue_key
$$;

revoke execute on function public.venue_night_stats(uuid) from public, anon;
grant execute on function public.venue_night_stats(uuid) to authenticated;
