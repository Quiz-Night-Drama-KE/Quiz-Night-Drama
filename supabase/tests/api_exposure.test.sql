-- Database API exposure: what someone holding only the public (publishable) key, or a signed-in
-- stranger with no organization, can reach. Every public table has row-level security, no rule
-- opens a table to anonymous visitors, both see zero rows everywhere and can't write, only the
-- known token-guarded functions are callable without signing in, joining and rejoining are
-- server-only, slide images can't be listed, and rejoin codes come from a secure random source.
-- Checks are read from the catalog, so a new table or function is covered automatically.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Run with `supabase test db` (needs Docker; CI), or paste into the Supabase SQL Editor:
-- "Success. No rows returned" = every check passed; any failure raises an error naming it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

-- An organization with a running game, a question, a team and an answer, so every
-- "sees nothing" check below has real rows it could have leaked.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000ae01', 'exposure-owner@example.com', '{"organization_name":"Exposure Org"}'),
  -- Signed up from an invitation they never accepted, so they belong to no organization.
  ('00000000-0000-4000-8000-00000000ae02', 'exposure-stranger@example.com', '{"invitation_id":"00000000-0000-4000-8000-00000000ae99"}');

create temporary table org on commit drop as
select org_id as id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000ae01';
grant select on org to anon, authenticated;

insert into public.nights (id, org_id, owner_id, title, venue, night_date)
select '00000000-0000-4000-8000-00000000ae11', id, '00000000-0000-4000-8000-00000000ae01', 'Exposure night', 'Pub', '2026-03-01' from org;
insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select '00000000-0000-4000-8000-00000000ae21', id, '00000000-0000-4000-8000-00000000ae01', '00000000-0000-4000-8000-00000000ae11',
  'typeanswer', 'Capital of Kenya?', '{"value":"Nairobi","alts":[]}', 'approved', 'manual' from org;
insert into public.games (id, org_id, night_id, pin, phase)
select '00000000-0000-4000-8000-00000000ae31', id, '00000000-0000-4000-8000-00000000ae11', '736251', 'question' from org;
insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position)
select '00000000-0000-4000-8000-00000000ae31', '00000000-0000-4000-8000-00000000ae21', id, 0, 'Kenya', 0 from org;
insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000ae41', id, '00000000-0000-4000-8000-00000000ae31', 'Exposure Team', 'exposure-token-hash' from org;
insert into public.answers (team_id, question_id, game_id, org_id, payload)
select '00000000-0000-4000-8000-00000000ae41', '00000000-0000-4000-8000-00000000ae21', '00000000-0000-4000-8000-00000000ae31', id, '{"value":"Nairobi"}' from org;

-- ---------- The catalog ----------
select is(
  (select array_agg(c.relname::text order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity),
  null,
  'Every public table has row-level security switched on');

select is(
  (select array_agg(tablename || ': ' || policyname order by tablename) from pg_policies
   where schemaname in ('public', 'storage') and (roles && array['anon', 'public']::name[])),
  null,
  'No table or storage rule applies to anonymous visitors');

select is(
  (select array_agg(c.relname::text order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('v', 'm')
     and has_table_privilege('anon', c.oid, 'select')),
  null,
  'No public view is readable by anonymous visitors (views skip row-level security)');

-- Callable without signing in: only functions guarded by a team token.
-- Trigger functions are listed by Postgres but can't be called through the API.
select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
     and pg_get_function_result(p.oid) not in ('trigger', 'event_trigger')),
  array['flag_mark', 'leave_game', 'player_checkin', 'player_game_data', 'submit_answer', 'submit_checkin'],
  'Anonymous visitors can call only the known token-guarded functions');

select ok(
  not has_function_privilege('anon', 'public.join_game(text, text, text, text)', 'execute')
  and not has_function_privilege('authenticated', 'public.join_game(text, text, text, text)', 'execute'),
  'Joining a game goes through the app server only (it passes the real IP for guess limits)');

select ok(
  not has_function_privilege('anon', 'public.rejoin_team(text, text, text, text)', 'execute')
  and not has_function_privilege('authenticated', 'public.rejoin_team(text, text, text, text)', 'execute'),
  'Rejoining a team goes through the app server only');

-- ---------- Anonymous visitor (the publishable key) ----------
-- Count every public table's rows; a table the role can't read at all counts as 0.
create temporary table visible_rows (role_name text, table_name text, row_count bigint) on commit drop;
grant insert, select on visible_rows to anon, authenticated;


set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
declare
  table_record record;
  row_total bigint;
begin
  for table_record in select tablename from pg_tables where schemaname = 'public' loop
    begin
      execute format('select count(*) from public.%I', table_record.tablename) into row_total;
    exception when insufficient_privilege then
      row_total := 0;
    end;
    insert into visible_rows values ('anon', table_record.tablename, row_total);
  end loop;
end;
$$;

select is(
  (select array_agg(table_name || ' (' || row_count || ')' order by table_name) from visible_rows where role_name = 'anon' and row_count > 0),
  null,
  'An anonymous visitor reads zero rows from every public table');

select throws_ok(
  $$ insert into public.games (org_id, night_id, pin, phase) select id, '00000000-0000-4000-8000-00000000ae11', '111222', 'lobby' from org $$,
  '42501', null,
  'An anonymous visitor cannot create a game');

select throws_ok(
  $$ update public.teams set name = 'Hacked' where id = '00000000-0000-4000-8000-00000000ae41' $$,
  '42501', null,
  'An anonymous visitor cannot rename a team');

select is_empty(
  $$ select id from storage.objects where bucket_id = 'slide-images' $$,
  'An anonymous visitor cannot list slide images');

select is(public.player_game_data('not-a-real-team-token'), null,
  'Player game data with a made-up token returns nothing');

select throws_ok(
  $$ select public.submit_answer('not-a-real-team-token', '00000000-0000-4000-8000-00000000ae21', '{"value":"Nairobi"}') $$,
  null, null,
  'Submitting an answer with a made-up token is refused');

reset role;

-- ---------- Signed-in stranger (an account with no organization) ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000ae02","role":"authenticated"}';
do $$
declare
  table_record record;
  row_total bigint;
begin
  for table_record in select tablename from pg_tables where schemaname = 'public' loop
    begin
      execute format('select count(*) from public.%I', table_record.tablename) into row_total;
    exception when insufficient_privilege then
      row_total := 0;
    end;
    insert into visible_rows values ('stranger', table_record.tablename, row_total);
  end loop;
end;
$$;

select is(
  (select array_agg(table_name || ' (' || row_count || ')' order by table_name) from visible_rows
   where role_name = 'stranger' and row_count > 0),
  null,
  'A signed-in stranger reads zero rows of any organization''s data');

select is_empty(
  $$ delete from public.nights where id = '00000000-0000-4000-8000-00000000ae11' returning id $$,
  'A signed-in stranger cannot delete another organization''s night');

reset role;

-- ---------- Rejoin codes ----------
select ok(
  (select bool_and(private.new_rejoin_code() ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$') from generate_series(1, 500)),
  'Rejoin codes are 5 characters from the unambiguous alphabet');

select ok(
  (select pg_get_functiondef('private.new_rejoin_code()'::regprocedure) ~ 'gen_random_bytes'
     and pg_get_functiondef('private.new_rejoin_code()'::regprocedure) !~ 'random\(\)'),
  'Rejoin codes come from a secure random source, not random()');

select ok(
  to_regprocedure('public.can_listen_to_game(text)') is null
  and has_function_privilege('anon', 'realtime_checks.can_listen_to_game(text)', 'execute'),
  'The realtime listen check is off the REST API, but phones can still run it');

select ok(
  exists (select 1 from pg_policies where schemaname = 'realtime' and tablename = 'messages'
          and qual like '%realtime_checks.can_listen_to_game%'),
  'The realtime policy still uses the listen check');

select ok(
  to_regprocedure('public.reorder_questions(uuid, uuid[])') is null,
  'The unused reorder_questions function is gone from the API');

select * from finish();
rollback;
