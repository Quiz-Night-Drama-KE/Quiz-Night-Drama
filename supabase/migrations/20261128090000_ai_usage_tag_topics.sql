-- Topic tagging and the out-of-date check record their AI requests as 'tag_topics', but the
-- feature check only allowed the first three features, so every such request was refused.
-- Allow it (weighted 1 unit, like editor help).
alter table public.ai_usage drop constraint ai_usage_feature_check;
alter table public.ai_usage
  add constraint ai_usage_feature_check check (feature in ('fill_round', 'editor_help', 'check_answers', 'tag_topics'));
