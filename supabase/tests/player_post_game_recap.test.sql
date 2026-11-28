-- Closed games return their own team's marked answers, but closed tokens still
-- cannot use the regular player mutation helper.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000c1a1', 'recap@example.com', '{"organization_name":"Recap"}');

create temporary table recap_org on commit drop as
select org_id
from public.organization_members
where user_id = '00000000-0000-4000-8000-00000000c1a1';

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status)
select '00000000-0000-4000-8000-00000000c1b1', org_id, '00000000-0000-4000-8000-00000000c1a1',
  'Recap night', 'Recap pub', '2026-02-01', 'played'
from recap_org;

insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select q.id, recap_org.org_id, '00000000-0000-4000-8000-00000000c1a1', '00000000-0000-4000-8000-00000000c1b1',
  'typeanswer', q.text, q.answer, 'approved', 'manual'
from recap_org
cross join (values
  ('00000000-0000-4000-8000-00000000c1c1'::uuid, 'Capital of Kenya?', '{"value":"Nairobi","alts":[]}'::jsonb),
  ('00000000-0000-4000-8000-00000000c1c2'::uuid, 'Longest river in Kenya?', '{"value":"Tana","alts":[]}'::jsonb),
  ('00000000-0000-4000-8000-00000000c1c4'::uuid, 'Highest mountain in Kenya?', '{"value":"Mount Kenya","alts":[]}'::jsonb)
) as q(id, text, answer);

insert into public.questions (id, org_id, owner_id, night_id, type, text, answer, status, source)
select '00000000-0000-4000-8000-00000000c1c3', org_id, '00000000-0000-4000-8000-00000000c1a1',
  '00000000-0000-4000-8000-00000000c1b1', 'info', 'Break time', '{}'::jsonb, 'approved', 'manual'
from recap_org;

insert into public.games (id, org_id, night_id, pin, phase, current_round, shown, marked_rounds, closed_at)
select '00000000-0000-4000-8000-00000000c1d1', org_id, '00000000-0000-4000-8000-00000000c1b1',
  '829173', 'closed', 1, 1, 2, now()
from recap_org;

insert into public.game_questions (game_id, question_id, org_id, round_number, round_topic, position)
select '00000000-0000-4000-8000-00000000c1d1', q.id, recap_org.org_id, q.round_number, q.topic, q.position
from recap_org
cross join (values
  ('00000000-0000-4000-8000-00000000c1c1'::uuid, 0::smallint, 'Geography', 0),
  ('00000000-0000-4000-8000-00000000c1c2'::uuid, 1::smallint, 'Kenya', 0),
  ('00000000-0000-4000-8000-00000000c1c3'::uuid, 1::smallint, 'Kenya', 1),
  ('00000000-0000-4000-8000-00000000c1c4'::uuid, 1::smallint, 'Kenya', 2)
) as q(id, round_number, topic, position);

insert into public.teams (id, org_id, game_id, name, token_hash)
select '00000000-0000-4000-8000-00000000c1e1', org_id, '00000000-0000-4000-8000-00000000c1d1',
  'Brainiacs', private.hash_token('recap-team-token')
from recap_org;

insert into public.answers (team_id, question_id, game_id, org_id, payload, auto_correct)
select '00000000-0000-4000-8000-00000000c1e1', q.id, '00000000-0000-4000-8000-00000000c1d1', recap_org.org_id,
  q.payload, q.correct
from recap_org
cross join (values
  ('00000000-0000-4000-8000-00000000c1c1'::uuid, '{"value":"Nairobi"}'::jsonb, true),
  ('00000000-0000-4000-8000-00000000c1c2'::uuid, '{"value":"Nile"}'::jsonb, false)
) as q(id, payload, correct);

select is(
  jsonb_array_length(public.player_game_data('recap-team-token')->'questions'),
  2,
  'a closed game includes questions from its final round'
);
select is(
  (select question->'answer'->>'value'
   from jsonb_array_elements(public.player_game_data('recap-team-token')->'questions') as question
   where question->>'id' = '00000000-0000-4000-8000-00000000c1c2'),
  'Tana',
  'a closed game includes the correct answer from its final round'
);
select is(
  (public.player_game_data('recap-team-token')->'game'->>'phase'),
  'closed',
  'the player data identifies the game as closed'
);
select is(
  (select (entry->>'questionCount')::integer
   from jsonb_array_elements(public.player_game_data('recap-team-token')->'rounds') as entry
   where entry->>'number' = '1'),
  2,
  'round progress includes unrevealed scored questions and excludes info slides'
);
select is(
  (select count(*) from private.team_for_token('recap-team-token')),
  0::bigint,
  'closed teams remain unavailable to mutation helpers'
);
select is(
  public.player_game_data('not-a-team-token'),
  null::jsonb,
  'an unknown token receives no recap'
);
select is(
  (select question->'answer'->>'value'
   from jsonb_array_elements(public.player_game_data('recap-team-token')->'questions') as question
   where question->>'id' = '00000000-0000-4000-8000-00000000c1c1'),
  'Nairobi',
  'an earlier round answer is included in the recap'
);
update public.games
set closed_at = now() - interval '13 hours'
where id = '00000000-0000-4000-8000-00000000c1d1';
select is(
  public.player_game_data('recap-team-token'),
  null::jsonb,
  'closed-game recap access expires after the post-game window'
);

select * from finish(true);
rollback;
