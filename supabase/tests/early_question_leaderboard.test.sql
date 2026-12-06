begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000e1a1', 'early-host@example.com', '{"organization_name":"Early Host"}'),
       ('00000000-0000-4000-8000-00000000e1a2', 'other-host@example.com', '{"organization_name":"Other Host"}');

create temporary table early_org on commit drop as
select org_id
from public.organization_members
where user_id = '00000000-0000-4000-8000-00000000e1a1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000e1b1', org_id, '00000000-0000-4000-8000-00000000e1a1',
  'Early quiz', 'Pub', '2026-02-01', 'played'
from early_org;

insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select '00000000-0000-4000-8000-00000000e1c1', org_id, '00000000-0000-4000-8000-00000000e1a1',
  '00000000-0000-4000-8000-00000000e1b1', 'typeanswer', 'Capital of Kenya?',
  '{"value":"Nairobi","alts":[]}', 'approved', 'manual'
from early_org;

insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds, revealed_at, question_seconds)
select '00000000-0000-4000-8000-00000000e1d1', org_id, '00000000-0000-4000-8000-00000000e1b1',
  '829174', 'question', 0, 1, 0, now(), 300
from early_org;

insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position)
select '00000000-0000-4000-8000-00000000e1d1', '00000000-0000-4000-8000-00000000e1c1', org_id, 0, 'Geography', 0
from early_org;

insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000e1e1'::uuid, org_id, '00000000-0000-4000-8000-00000000e1d1'::uuid,
  'Brainiacs', private.hash_token('early-brainiacs')
from early_org
union all
select '00000000-0000-4000-8000-00000000e1e2', org_id, '00000000-0000-4000-8000-00000000e1d1',
  'Cheetahs', private.hash_token('early-cheetahs')
from early_org;

insert into public.answers (team_id, question_id, game_id, org_id, payload)
select t.id, '00000000-0000-4000-8000-00000000e1c1', t.game_id, t.org_id, '{"value":"Nairobi"}'
from public.teams t
where t.game_id = '00000000-0000-4000-8000-00000000e1d1';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000e1a1","role":"authenticated"}';

select is(
  public.host_show_leaderboard_early(
    '00000000-0000-4000-8000-00000000e1d1',
    '00000000-0000-4000-8000-00000000e1c1',
    1::smallint,
    '{"team":"result"}'
  ),
  true,
  'the host can close early once every team has answered'
);
select is(
  (select leaderboard_shown from public.games where id = '00000000-0000-4000-8000-00000000e1d1'),
  true,
  'early close shows the leaderboard'
);
select is(
  (select question_results from public.games where id = '00000000-0000-4000-8000-00000000e1d1'),
  '{"team":"result"}'::jsonb,
  'early close publishes the computed question results with the leaderboard'
);
select throws_ok(
  $$ select public.submit_answer('early-brainiacs', '00000000-0000-4000-8000-00000000e1c1', '{"value":"Nairobi"}') $$,
  'TNP06',
  null,
  'teams cannot submit after the leaderboard closes an early question'
);

update public.games set leaderboard_shown = false, question_results = '{}' where id = '00000000-0000-4000-8000-00000000e1d1';
delete from public.answers where team_id = '00000000-0000-4000-8000-00000000e1e2';
select is(
  public.host_show_leaderboard_early(
    '00000000-0000-4000-8000-00000000e1d1',
    '00000000-0000-4000-8000-00000000e1c1',
    1::smallint,
    '{}'
  ),
  false,
  'early close is refused while a team has not answered'
);
select is(
  (select leaderboard_shown from public.games where id = '00000000-0000-4000-8000-00000000e1d1'),
  false,
  'a refused early close leaves the leaderboard hidden'
);

insert into public.answers (team_id, question_id, game_id, org_id, payload)
select id, '00000000-0000-4000-8000-00000000e1c1', game_id, org_id, '{"value":"Nairobi"}'
from public.teams
where id = '00000000-0000-4000-8000-00000000e1e2';
update public.games set revealed_at = now() - interval '6 minutes' where id = '00000000-0000-4000-8000-00000000e1d1';
select is(
  public.host_show_leaderboard_early(
    '00000000-0000-4000-8000-00000000e1d1',
    '00000000-0000-4000-8000-00000000e1c1',
    1::smallint,
    '{}'
  ),
  false,
  'early close is refused after the timer expires'
);

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000e1a2","role":"authenticated"}';
select throws_ok(
  $$ select public.host_show_leaderboard_early(
    '00000000-0000-4000-8000-00000000e1d1',
    '00000000-0000-4000-8000-00000000e1c1',
    1::smallint,
    '{}'
  ) $$,
  '42501',
  null,
  'another organization cannot close the question'
);

select * from finish(true);
rollback;
