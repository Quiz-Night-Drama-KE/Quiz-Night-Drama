begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000b1a1', 'bulk-host@example.com', '{"organization_name":"Bulk Host"}'),
       ('00000000-0000-4000-8000-00000000b1a2', 'bulk-other@example.com', '{"organization_name":"Bulk Other"}');

create temporary table bulk_org on commit drop as
select org_id from public.organization_members where user_id = '00000000-0000-4000-8000-00000000b1a1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000b1b1', org_id, '00000000-0000-4000-8000-00000000b1a1', 'Bulk quiz', 'Pub', '2026-02-01', 'played'
from bulk_org;

insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select '00000000-0000-4000-8000-00000000b1c1', org_id, '00000000-0000-4000-8000-00000000b1a1',
  '00000000-0000-4000-8000-00000000b1b1', 'typeanswer', 'Capital of Kenya?', '{"value":"Nairobi","alts":[]}', 'approved', 'manual'
from bulk_org;

insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds)
select '00000000-0000-4000-8000-00000000b1d1', org_id, '00000000-0000-4000-8000-00000000b1b1', '829175', 'marking', 0, 1, 1
from bulk_org;

insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position)
select '00000000-0000-4000-8000-00000000b1d1', '00000000-0000-4000-8000-00000000b1c1', org_id, 0, 'Geography', 0
from bulk_org;

insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000b1e1'::uuid, org_id, '00000000-0000-4000-8000-00000000b1d1'::uuid, 'Brainiacs', private.hash_token('bulk-brainiacs')
from bulk_org
union all
select '00000000-0000-4000-8000-00000000b1e2', org_id, '00000000-0000-4000-8000-00000000b1d1', 'Cheetahs', private.hash_token('bulk-cheetahs')
from bulk_org;

insert into public.answers (team_id, question_id, game_id, org_id, payload, override, override_points)
select t.id, '00000000-0000-4000-8000-00000000b1c1', t.game_id, t.org_id, '{"value":"Nairobi"}', false, 0
from public.teams t
where t.game_id = '00000000-0000-4000-8000-00000000b1d1';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000b1a2","role":"authenticated"}';

select is(
  public.host_mark_answers('00000000-0000-4000-8000-00000000b1d1',
    '[{"team_id":"00000000-0000-4000-8000-00000000b1e1","question_id":"00000000-0000-4000-8000-00000000b1c1","auto_correct":true,"auto_points":null,"is_close_match":false}]'),
  0,
  'a host from another organization marks nothing'
);

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000b1a1","role":"authenticated"}';

select is(
  public.host_mark_answers('00000000-0000-4000-8000-00000000b1d1',
    '[{"team_id":"00000000-0000-4000-8000-00000000b1e1","question_id":"00000000-0000-4000-8000-00000000b1c1","auto_correct":true,"auto_points":null,"is_close_match":false},
      {"team_id":"00000000-0000-4000-8000-00000000b1e2","question_id":"00000000-0000-4000-8000-00000000b1c1","auto_correct":false,"auto_points":null,"is_close_match":true}]'),
  2,
  'the host marks every answer in one call'
);
select is(
  (select array_agg(auto_correct order by team_id) from public.answers where game_id = '00000000-0000-4000-8000-00000000b1d1'),
  array[true, false],
  'each answer gets its own mark'
);
select is(
  (select count(*)::int from public.answers where game_id = '00000000-0000-4000-8000-00000000b1d1' and (override is not null or override_points is not null)),
  0,
  'automatic marking clears the host''s changes'
);
select is(public.host_mark_answers('00000000-0000-4000-8000-00000000b1d1', '[]'), 0, 'no marks changes nothing');

reset role;
select ok(
  not has_function_privilege('anon', 'public.host_mark_answers(uuid, jsonb)', 'execute'),
  'visitors who are not signed in cannot mark answers'
);

select * from finish();
rollback;
