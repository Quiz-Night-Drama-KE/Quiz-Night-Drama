begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000c8a1', 'checkin-lock@example.com', '{"organization_name":"Checkin Lock"}');

create temporary table lock_org on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000c8a1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000c8b1', org_id, '00000000-0000-4000-8000-00000000c8a1', 'Lock quiz', 'Club', '2026-02-01', 'live'
from lock_org;

insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds)
select '00000000-0000-4000-8000-00000000c8d1', org_id, '00000000-0000-4000-8000-00000000c8b1', '829178', 'marking', 0, 1, 1
from lock_org;

insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000c8e1', org_id, '00000000-0000-4000-8000-00000000c8d1', 'Brainiacs', private.hash_token('lock-brainiacs')
from lock_org;

set local role anon;
select lives_ok($$ select public.submit_checkin('lock-brainiacs', 2::smallint) $$, 'a team picks a check-in answer');
select throws_ok($$ select public.submit_checkin('lock-brainiacs', 0::smallint) $$, 'TNP11', null, 'a second pick is refused');
reset role;
select is(
  (select choice::int from public.checkin_votes where team_id = '00000000-0000-4000-8000-00000000c8e1'),
  2,
  'the first pick stands'
);

select * from finish();
rollback;
