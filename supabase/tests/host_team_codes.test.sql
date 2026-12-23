begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000c0a1', 'codes-host@example.com', '{"organization_name":"Codes Host"}'),
       ('00000000-0000-4000-8000-00000000c0a2', 'codes-other@example.com', '{"organization_name":"Codes Other"}');

create temporary table codes_org on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000c0a1';
grant select on codes_org to authenticated;

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000c0b1', org_id, '00000000-0000-4000-8000-00000000c0a1', 'Codes quiz', 'Club', '2026-02-01', 'live'
from codes_org;

insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds, question_seconds)
select '00000000-0000-4000-8000-00000000c0d1', org_id, '00000000-0000-4000-8000-00000000c0b1', '718293', 'question', 0, 1, 0, 30
from codes_org;

insert into public.teams (id, org_id, game_id, name, token_hash, rejoin_code)
select '00000000-0000-4000-8000-00000000c0e1', org_id, '00000000-0000-4000-8000-00000000c0d1', 'Brainiacs', private.hash_token('codes-brainiacs'), 'ABCDE'
from codes_org;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}';

select is(public.host_team_code('00000000-0000-4000-8000-00000000c0e1'), 'ABCDE', 'the host can read their team''s code');
select throws_ok(
  $$ select rejoin_code from public.teams where id = '00000000-0000-4000-8000-00000000c0e1' $$,
  '42501', null, 'the code column itself stays unreadable'
);

create temporary table new_code on commit drop as select public.host_new_team_code('00000000-0000-4000-8000-00000000c0e1') as code;
select ok((select code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$' and code <> 'ABCDE' from new_code), 'a new code replaces the old one');
select is(public.host_team_code('00000000-0000-4000-8000-00000000c0e1'), (select code from new_code), 'the new code is the one that works');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000c0a2","role":"authenticated"}';
select is(public.host_team_code('00000000-0000-4000-8000-00000000c0e1'), null, 'another organization can''t read it');
select is(public.host_new_team_code('00000000-0000-4000-8000-00000000c0e1'), null, 'or change it');

reset role;
select ok(
  not has_function_privilege('anon', 'public.host_team_code(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.host_new_team_code(uuid)', 'execute'),
  'players can''t call either'
);

select * from finish();
rollback;
