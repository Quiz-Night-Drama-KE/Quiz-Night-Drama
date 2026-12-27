-- Questions inside a round can't be reordered in the app; only rounds can (reorder_rounds).
-- reorder_questions was never called, so it goes rather than stay callable on the API.
drop function if exists public.reorder_questions(uuid, uuid[]);
