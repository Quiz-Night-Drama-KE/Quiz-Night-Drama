-- Running scores summed in the database: each team's points and answer time on the questions asked so
-- far, and the same without the latest question (for the leaderboard's movement). The app no longer
-- adds up every answer in code for this. The points rule is the one in pointsFor (lib/live/marks.ts):
-- the host's points, else the host's right/wrong (full points times the question's multiplier), else
-- the automatic points. Time counts only on answers that scored. Runs as the caller (row-level security).

create function public.game_standings(
  standings_game_id uuid,
  scored_question_ids uuid[],
  scored_before_question_ids uuid[]
)
returns table (team_id uuid, score integer, time_ms bigint, score_before integer, time_ms_before bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with points as (
    select a.team_id, a.question_id, coalesce(a.answer_ms, 0) as answer_ms,
           case when a.override is true and a.override_points is null
                then private.question_max_points(q.type, q.answer) * gq.points_multiplier
                else private.answer_points(a, q.type, q.answer) end as earned
    from public.answers a
    join public.game_questions gq on gq.game_id = a.game_id and gq.question_id = a.question_id
    join public.questions q on q.id = a.question_id
    where a.game_id = standings_game_id
      and a.question_id = any (scored_question_ids)
  )
  select t.id,
         coalesce(sum(p.earned), 0)::integer,
         coalesce(sum(p.answer_ms) filter (where p.earned > 0), 0)::bigint,
         coalesce(sum(p.earned) filter (where p.question_id = any (scored_before_question_ids)), 0)::integer,
         coalesce(sum(p.answer_ms) filter (where p.earned > 0 and p.question_id = any (scored_before_question_ids)), 0)::bigint
  from public.teams t
  left join points p on p.team_id = t.id
  where t.game_id = standings_game_id
  group by t.id
$$;

revoke execute on function public.game_standings(uuid, uuid[], uuid[]) from public, anon;
grant execute on function public.game_standings(uuid, uuid[], uuid[]) to authenticated;
