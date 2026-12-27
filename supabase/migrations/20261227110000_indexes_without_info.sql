-- Four partial indexes still carried "type <> 'info'" from before info slides were removed. The app's
-- queries no longer filter on type, so the planner couldn't use them. Same indexes, without that condition.

drop index if exists public.questions_org_untagged_idx;
create index questions_org_untagged_idx on public.questions (org_id) where topic is null;

drop index if exists public.questions_org_unchecked_freshness_idx;
create index questions_org_unchecked_freshness_idx on public.questions (org_id)
  where freshness_checked_at is null;

drop index if exists public.questions_org_live_idx;
create index questions_org_live_idx on public.questions (org_id, created_at desc)
  where archived_at is null and copied_from is null;

drop index if exists public.questions_library_idx;
create index questions_library_idx on public.questions (org_id, created_at desc)
  where status = 'approved' and copied_from is null;
