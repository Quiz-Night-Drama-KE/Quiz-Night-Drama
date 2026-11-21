-- Archived questions: a question on the Questions page is the original record that also belongs to
-- the past quiz it was asked in, so it is archived rather than deleted. An archived question stays
-- in its past quiz and history but is not offered when picking questions for new nights.
-- archived_at is null for live questions. Covered by the existing table grants and org RLS policies.

alter table public.questions add column archived_at timestamptz;

-- The library and the bank only look at live originals; this keeps those lookups small.
create index questions_org_live_idx on public.questions (org_id, created_at desc)
  where archived_at is null and copied_from is null and type <> 'info';
