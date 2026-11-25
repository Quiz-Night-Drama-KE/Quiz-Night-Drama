-- Broad categories: the re-sort clears old topics on imported questions only, keeping categories and round topics.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000ca701', 'categories@example.com', '{"organization_name":"Categories"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-0000000ca701';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, imported, status)
select '00000000-0000-4000-8000-0000000ca7a1'::uuid, id, '00000000-0000-4000-8000-0000000ca701'::uuid, 'Imported', '', '2020-04-18'::date, true, 'played' from org
union all
select '00000000-0000-4000-8000-0000000ca7a2'::uuid, id, '00000000-0000-4000-8000-0000000ca701'::uuid, 'Planned', '', '2026-12-01'::date, false, 'draft' from org;

insert into public.questions (org_id, owner_id, night_id, type, text, answer, topic, source)
select id, '00000000-0000-4000-8000-0000000ca701'::uuid, '00000000-0000-4000-8000-0000000ca7a1'::uuid, 'typeanswer', 'Old topic', '{"value":"x","alts":[]}'::jsonb, 'Kenyan Politics', 'manual' from org
union all
select id, '00000000-0000-4000-8000-0000000ca701'::uuid, '00000000-0000-4000-8000-0000000ca7a1'::uuid, 'typeanswer', 'Category', '{"value":"x","alts":[]}'::jsonb, 'Geography', 'manual' from org
union all
select id, '00000000-0000-4000-8000-0000000ca701'::uuid, '00000000-0000-4000-8000-0000000ca7a2'::uuid, 'typeanswer', 'Round topic', '{"value":"x","alts":[]}'::jsonb, 'Kenyan Music', 'manual' from org;

-- The migration's statement, run again on this data.
update public.questions q set topic = null from public.nights n
where n.id = q.night_id and n.imported and q.topic is not null
  and q.topic not in ('History & Politics', 'Geography', 'Entertainment', 'Sports', 'Science & Tech', 'Food & Drink', 'Language', 'Business');

select is((select topic from public.questions where text = 'Old topic'), null, 'an imported question on an old topic is cleared for re-sorting');
select is((select topic from public.questions where text = 'Category'), 'Geography', 'an imported question already in a category keeps it');
select is((select topic from public.questions where text = 'Round topic'), 'Kenyan Music', 'a question written into a round keeps the round''s topic');

select * from finish(true);
rollback;
