-- Topics that differ only in case or spaces show under one spelling. min() followed the database's
-- collation, which puts "geography" before "Geography" in some locales; byte order ("C") prefers the
-- capitalised spelling everywhere.
create or replace function public.question_topic_counts(topics_org_id uuid)
returns table (name text, question_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select min(trim(q.topic) collate "C"), count(*)
  from public.questions q
  where q.org_id = topics_org_id and q.type <> 'info' and q.archived_at is null and q.topic is not null
  group by lower(trim(q.topic))
  order by 1
$$;
