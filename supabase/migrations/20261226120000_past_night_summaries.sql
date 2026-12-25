-- The Nights page's Past tab, one page at a time. Each night comes with its question count and the
-- answers given and right, summed in the database instead of loading every question of every night.
-- Runs as the caller (security invoker), so row-level security still limits it to their organizations.
-- Played nights run in the app only: imported quizzes live in the Questions library.

create index if not exists nights_org_status_date_idx on public.nights (org_id, status, night_date desc);

create function public.past_night_summaries(
  summary_org_id uuid,
  search_text text default null,
  venue_name text default null,
  without_venue boolean default false,
  from_date date default null,
  to_date date default null,
  page_limit integer default 10,
  page_offset integer default 0
)
returns table (
  id uuid,
  title text,
  venue text,
  night_date date,
  status text,
  question_count bigint,
  times_played bigint,
  times_correct bigint,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with matching as (
    select n.id, n.title, n.venue, n.night_date, n.status
    from public.nights n
    where n.org_id = summary_org_id
      and n.status = 'played'
      and not n.imported
      and (coalesce(trim(search_text), '') = ''
           or strpos(lower(n.title || ' ' || coalesce(n.venue, '')), lower(trim(search_text))) > 0)
      and (venue_name is null or n.venue_key = lower(trim(venue_name)))
      and (not without_venue or n.venue is null)
      and (from_date is null or n.night_date >= from_date)
      and (to_date is null or n.night_date <= to_date)
  ),
  page as (
    select m.*, count(*) over () as total_count
    from matching m
    order by m.night_date desc, m.id
    limit greatest(page_limit, 1) offset greatest(page_offset, 0)
  )
  select p.id, p.title, p.venue, p.night_date, p.status,
         count(q.id), coalesce(sum(q.times_played), 0)::bigint, coalesce(sum(q.times_correct), 0)::bigint,
         p.total_count
  from page p
  left join public.questions q on q.night_id = p.id
  group by p.id, p.title, p.venue, p.night_date, p.status, p.total_count
  order by p.night_date desc, p.id
$$;

revoke execute on function public.past_night_summaries(uuid, text, text, boolean, date, date, integer, integer) from public, anon;
grant execute on function public.past_night_summaries(uuid, text, text, boolean, date, date, integer, integer) to authenticated;
