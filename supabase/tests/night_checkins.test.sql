begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000c9a1', 'night-checkins@example.com', '{"organization_name":"Night Checkins"}');

create temporary table checkin_org on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000c9a1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000c9b1', org_id, '00000000-0000-4000-8000-00000000c9a1', 'Office quiz', 'Boardroom', '2026-02-02', 'live'
from checkin_org;

select is((select checkin_tone from public.nights where id = '00000000-0000-4000-8000-00000000c9b1'), 'playful', 'a night starts with the playful set');
select throws_ok(
  $$ update public.nights set checkin_tone = 'spicy' where id = '00000000-0000-4000-8000-00000000c9b1' $$,
  '23514', null, 'only the known tones are allowed');
-- A draft night: a live night's rounds can't change.
insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000c9b2', org_id, '00000000-0000-4000-8000-00000000c9a1', 'Office quiz 2', 'Boardroom', '2026-02-09', 'draft'
from checkin_org;
select throws_ok(
  $$ insert into public.rounds (night_id, org_id, position, topic, planned_count, checkin)
     select '00000000-0000-4000-8000-00000000c9b2', org_id, 0, 'Music', 5, '{"question":"How is it going?","answers":["Good","Fine"]}'
     from checkin_org $$,
  '23514', null, 'a custom check-in needs 4 answers');

-- Round 0 has a check-in, round 1 has none.
insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds, checkins)
select '00000000-0000-4000-8000-00000000c9d1', org_id, '00000000-0000-4000-8000-00000000c9b1', '829179', 'marking', 0, 1, 1,
       '[{"question":"Coffee count?","answers":["0","1","2","Lost count"]}, null]'
from checkin_org;

insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000c9e1', org_id, '00000000-0000-4000-8000-00000000c9d1', 'Finance', private.hash_token('checkin-finance')
from checkin_org;

set local role anon;
select is(public.player_checkin('checkin-finance') -> 'checkin' ->> 'question', 'Coffee count?', 'a phone gets this break''s check-in');
select is(public.player_checkin('nobody'), null, 'an unknown team gets nothing');
reset role;

update public.games set current_round = 1 where id = '00000000-0000-4000-8000-00000000c9d1';
set local role anon;
select is(jsonb_typeof(public.player_checkin('checkin-finance') -> 'checkin'), 'null', 'a break without a check-in sends none');
select throws_ok($$ select public.submit_checkin('checkin-finance', 1::smallint) $$, 'TNP06', null, 'and takes no answer');
reset role;

select * from finish();
rollback;
