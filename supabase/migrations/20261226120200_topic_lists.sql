-- Topic lists from the database. The app used to read every round or question just to find the
-- distinct topics. Both run as the caller, so row-level security applies.

-- Every topic used for a round, for the topic picker in the night form.
create function public.round_topics(topics_org_id uuid)
returns table (topic text)
language sql
stable
security invoker
set search_path = ''
as $$
  select distinct r.topic from public.rounds r where r.org_id = topics_org_id order by r.topic
$$;

-- The Questions library's topics with how many questions each holds. Spellings that differ only in
-- case or spaces are one topic, shown under the first spelling alphabetically.
create function public.question_topic_counts(topics_org_id uuid)
returns table (name text, question_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select min(trim(q.topic)), count(*)
  from public.questions q
  where q.org_id = topics_org_id and q.type <> 'info' and q.archived_at is null and q.topic is not null
  group by lower(trim(q.topic))
  order by min(trim(q.topic))
$$;

revoke execute on function public.round_topics(uuid) from public, anon;
grant execute on function public.round_topics(uuid) to authenticated;
revoke execute on function public.question_topic_counts(uuid) from public, anon;
grant execute on function public.question_topic_counts(uuid) to authenticated;
