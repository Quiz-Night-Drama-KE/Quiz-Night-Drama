-- Out-of-date questions: AI flags past questions whose answer has probably changed since
-- they were written ("Who is the current Miss Universe?"), so they aren't reused unchecked.
-- * freshness_checked_at: when AI last judged the question (null = never; the bank offers a backfill).
-- * is_time_sensitive: AI thinks the answer has changed or soon will.
-- * freshness_reason: why, in plain English, shown to the host.
-- * timeless_rewrite: a suggested rewording that can't go stale, { "question": text, "answer": text }.
--   The answer may be "" when the original answer still fits the reworded question.
-- AI never edits a question itself; the host chooses to keep it, use the rewording or edit it.
-- Covered by the existing table grants and org RLS policies on questions.

alter table public.questions
  add column freshness_checked_at timestamptz,
  add column is_time_sensitive boolean,
  add column freshness_reason text check (freshness_reason is null or length(freshness_reason) <= 300),
  add column timeless_rewrite jsonb check (
    timeless_rewrite is null
    or (jsonb_typeof(timeless_rewrite) = 'object' and jsonb_typeof(timeless_rewrite -> 'question') = 'string' and jsonb_typeof(timeless_rewrite -> 'answer') = 'string')
  );

-- Finds tagged questions still waiting for a freshness check.
create index questions_org_unchecked_freshness_idx on public.questions (org_id)
  where freshness_checked_at is null and type <> 'info';
