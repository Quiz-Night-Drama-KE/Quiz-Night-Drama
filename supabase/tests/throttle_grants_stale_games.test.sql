begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000c7a1', 'throttle-host@example.com', '{"organization_name":"Throttle Host"}'),
       ('00000000-0000-4000-8000-00000000c7a2', 'stale-host@example.com', '{"organization_name":"Stale Host"}');

create temporary table orgs on commit drop as
select user_id, org_id from public.organization_members
where user_id in ('00000000-0000-4000-8000-00000000c7a1', '00000000-0000-4000-8000-00000000c7a2');

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select case when user_id = '00000000-0000-4000-8000-00000000c7a1' then '00000000-0000-4000-8000-00000000c7b1'::uuid
            else '00000000-0000-4000-8000-00000000c7b2'::uuid end,
       org_id, user_id, 'Throttle quiz', 'Pub', '2026-02-01', 'live'
from orgs;

-- A game in its check-in (marking), and another org's game left open 13 hours ago.
insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds, updated_at)
select '00000000-0000-4000-8000-00000000c7d1'::uuid, org_id, '00000000-0000-4000-8000-00000000c7b1'::uuid, '829176', 'marking', 0, 1, 1, now()
from orgs where user_id = '00000000-0000-4000-8000-00000000c7a1'
union all
select '00000000-0000-4000-8000-00000000c7d2', org_id, '00000000-0000-4000-8000-00000000c7b2', '829177', 'question', 0, 1, 0, now() - interval '13 hours'
from orgs where user_id = '00000000-0000-4000-8000-00000000c7a2';

insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000c7e1', org_id, '00000000-0000-4000-8000-00000000c7d1', 'Brainiacs', private.hash_token('throttle-brainiacs')
from orgs where user_id = '00000000-0000-4000-8000-00000000c7a1';

-- A check-in locks in, so clear the vote between tries: the limit counts every try all the same.
select lives_ok(
  $$ do $do$ begin for i in 1..30 loop
       perform public.submit_checkin('throttle-brainiacs', 1::smallint);
       delete from public.checkin_votes where team_id = '00000000-0000-4000-8000-00000000c7e1';
     end loop; end $do$ $$,
  'a team can act 30 times in a minute'
);
set local role anon;
select throws_ok(
  $$ select public.submit_checkin('throttle-brainiacs', 1::smallint) $$,
  'TNP10', null,
  'the 31st action in a minute is refused'
);
reset role;

update private.team_throttle set window_start = now() - interval '2 minutes'
where team_id = '00000000-0000-4000-8000-00000000c7e1';
set local role anon;
select lives_ok($$ select public.submit_checkin('throttle-brainiacs', 2::smallint) $$, 'the limit resets after a minute');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000c7a1","role":"authenticated"}';
select throws_ok(
  $$ update public.teams set token_hash = 'stolen' where id = '00000000-0000-4000-8000-00000000c7e1' $$,
  '42501', null,
  'hosts cannot overwrite a team''s token'
);
select lives_ok(
  $$ update public.teams set name = 'Brain Trust' where id = '00000000-0000-4000-8000-00000000c7e1' $$,
  'hosts can still rename their teams'
);
reset role;

select private.close_stale_games();
select is((select phase from public.games where id = '00000000-0000-4000-8000-00000000c7d2'), 'closed', 'a game open 13 hours is closed');
select is((select status from public.nights where id = '00000000-0000-4000-8000-00000000c7b2'), 'draft', 'its unfinished night goes back to draft');
select is((select phase from public.games where id = '00000000-0000-4000-8000-00000000c7d1'), 'marking', 'a game in use is left alone');

select * from finish();
rollback;
