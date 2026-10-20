-- Question bank: reuse past questions in new nights without AI.
-- * questions.topic: what a question is about, so the bank can be searched by topic.
--   Questions in rounds take their round's topic; imported ones are tagged by AI once.
-- * questions.copied_from: the past question a reused one came from (the original stays as it was).
-- * source 'library' marks questions reused from the bank.

alter table public.questions add column topic text check (topic is null or length(topic) between 1 and 80);
alter table public.questions add column copied_from uuid references public.questions(id) on delete set null;

alter table public.questions drop constraint questions_source_check;
alter table public.questions add constraint questions_source_check check (source in ('import', 'ai', 'manual', 'library'));

-- Questions already in a round take its topic.
update public.questions q
set topic = left(trim(r.topic), 80)
from public.rounds r
where r.id = q.round_id and q.topic is null;

create index questions_org_topic_idx on public.questions (org_id, lower(topic));
create index questions_org_untagged_idx on public.questions (org_id) where topic is null and type <> 'info';
