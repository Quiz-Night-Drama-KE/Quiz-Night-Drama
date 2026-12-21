-- AI usage: every feature the app records (including topic tagging and the out-of-date check,
-- recorded as 'tag_topics') can start a request, and unknown features are refused.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000a1a01', 'ai-usage@example.com', '{"organization_name":"AI Usage"}'),
  ('00000000-0000-4000-8000-0000000a1a02', 'ai-outsider@example.com', '{"organization_name":"AI Outsider"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-0000000a1a01';
grant select on org to authenticated, service_role;

-- Browsers can't claim allowance: only the app server (service_role) can.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000a1a01","role":"authenticated"}';
select throws_ok(
  $$ select public.start_ai_request('00000000-0000-4000-8000-0000000a1a01', (select id from org), 'fill_round') $$,
  '42501', null, 'a signed-in browser cannot claim AI allowance'
);
reset role;

set local role service_role;
select isnt((select public.start_ai_request('00000000-0000-4000-8000-0000000a1a01', id, 'fill_round') from org), null, 'fill_round can start');
select isnt((select public.start_ai_request('00000000-0000-4000-8000-0000000a1a01', id, 'editor_help') from org), null, 'editor_help can start');
select isnt((select public.start_ai_request('00000000-0000-4000-8000-0000000a1a01', id, 'check_answers') from org), null, 'check_answers can start');
select isnt((select public.start_ai_request('00000000-0000-4000-8000-0000000a1a01', id, 'tag_topics') from org), null, 'tag_topics (topic tagging, out-of-date check) can start');
select throws_ok(
  $$ select public.start_ai_request('00000000-0000-4000-8000-0000000a1a01', (select id from org), 'not_a_feature') $$,
  null, null, 'an unknown feature is refused'
);
select throws_ok(
  $$ select public.start_ai_request('00000000-0000-4000-8000-0000000a1a02', (select id from org), 'fill_round') $$,
  '42501', null, 'someone outside the organization cannot use its allowance'
);
select throws_ok(
  $$ select public.start_ai_request(null, (select id from org), 'fill_round') $$,
  '42501', null, 'a request with no user is refused'
);

select * from finish(true);
rollback;
