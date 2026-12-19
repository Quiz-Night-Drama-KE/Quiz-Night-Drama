-- Abuse limits, from the December 2026 security review:
-- 1. start_ai_request: only the app server can claim AI allowance. Browsers called it directly
--    and could use up the platform-wide AI budget without making a single AI request.
-- 2. create_invitation: at most 20 invitations an hour and 100 a day per organization, and one
--    email per address every 10 minutes, so a script can't send invite emails without limit.
-- 3. submit_answer: cheap checks before locking the game row, so a flood of closed-question
--    answers can't compete with the host for the lock.
-- 4. org_id indexes for the live-game tables' row level security.

-- ---------- 1. AI allowance: app server only ----------

drop function public.start_ai_request(uuid, text);

create function public.start_ai_request(request_user_id uuid, request_org_id uuid, request_feature text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_weight smallint := private.ai_feature_weight(request_feature);
  limits private.ai_platform_limits;
  daily_limit integer;
  new_id uuid;
begin
  if request_user_id is null or not exists (
      select 1 from public.organization_members
      where org_id = request_org_id and user_id = request_user_id) then
    raise exception 'Not a member of this organization.' using errcode = '42501';
  end if;
  select * into limits from private.ai_platform_limits;

  -- Platform-wide first: one lock so concurrent requests can't all slip under the cap.
  perform pg_advisory_xact_lock(hashtextextended('ai_platform', 0));
  if (select count(*) from public.ai_usage where created_at > now() - interval '1 minute') >= limits.requests_per_minute
     or (select coalesce(sum(weight), 0) from public.ai_usage where created_at > now() - interval '24 hours') + request_weight > limits.daily_units then
    raise exception 'AI is busy across Quiz Night Drama.' using errcode = 'TNA03';
  end if;

  select ai_daily_request_limit into daily_limit from public.organizations where id = request_org_id;
  if (select coalesce(sum(weight), 0) from public.ai_usage
      where org_id = request_org_id and created_at > now() - interval '24 hours') + request_weight > daily_limit then
    raise exception 'The organization has used its AI allowance for the last 24 hours.' using errcode = 'TNA01';
  end if;
  if (select count(*) from public.ai_usage
      where user_id = request_user_id and created_at > now() - interval '1 minute') >= private.ai_requests_per_minute() then
    raise exception 'Too many AI requests in the last minute.' using errcode = 'TNA02';
  end if;

  insert into public.ai_usage (org_id, user_id, feature, weight)
  values (request_org_id, request_user_id, request_feature, request_weight)
  returning id into new_id;
  return new_id;
end;
$$;

revoke execute on function public.start_ai_request(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.start_ai_request(uuid, uuid, text) to service_role;

-- ---------- 2. invitation limits ----------

-- One row per invitation sent. Kept apart from invitations, so cancelling doesn't free up the limit.
create table private.invitation_sends (
  org_id uuid not null,
  email text not null,
  sent_at timestamptz not null default now()
);
create index invitation_sends_org_sent_idx on private.invitation_sends (org_id, sent_at);
alter table private.invitation_sends enable row level security;

create or replace function public.create_invitation(target_org_id uuid, invite_email text, invite_role text)
returns table (invitation_id uuid, has_account boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_email text := lower(trim(coalesce(invite_email, '')));
  new_id uuid;
begin
  if not private.can_manage(target_org_id, invite_role) then
    raise exception 'You can''t invite people with that role.' using errcode = '42501';
  end if;
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.organization_members m join auth.users u on u.id = m.user_id
    where m.org_id = target_org_id and lower(u.email) = clean_email
  ) then
    raise exception 'That person is already in this organization.' using errcode = '23505';
  end if;

  -- One lock per organization, so parallel requests can't all slip under the limits.
  perform pg_advisory_xact_lock(hashtextextended('invite:' || target_org_id::text, 0));
  if exists (
    select 1 from private.invitation_sends
    where org_id = target_org_id and email = clean_email and sent_at > now() - interval '10 minutes'
  ) then
    raise exception 'An invitation was just sent to that address.' using errcode = 'TNI02';
  end if;
  if (select count(*) from private.invitation_sends where org_id = target_org_id and sent_at > now() - interval '1 hour') >= 20
     or (select count(*) from private.invitation_sends where org_id = target_org_id and sent_at > now() - interval '24 hours') >= 100 then
    raise exception 'Too many invitations in a short time.' using errcode = 'TNI01';
  end if;
  insert into private.invitation_sends (org_id, email) values (target_org_id, clean_email);

  insert into public.invitations (org_id, email, role, invited_by)
  values (target_org_id, clean_email, invite_role, (select auth.uid()))
  on conflict (org_id, email) do update
    set role = excluded.role, invited_by = excluded.invited_by, created_at = now(), expires_at = now() + interval '7 days'
  returning id into new_id;

  return query select new_id, exists (
    select 1 from auth.users where lower(email) = clean_email and email_confirmed_at is not null
  );
end;
$$;

-- Drop old send records with the nightly stale-game clean-up.
create or replace function private.close_stale_games()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Read the phase before closing: an update's returning clause only sees the new values.
  with stale as (
    select id, night_id, org_id, phase = 'final' as finished
    from public.games
    where phase <> 'closed' and updated_at < now() - interval '12 hours'
    for update
  ), closed as (
    update public.games g
    set phase = 'closed', closed_at = now()
    from stale
    where g.id = stale.id
    returning stale.night_id, stale.org_id, stale.finished
  )
  update public.nights n
  set status = case when closed.finished then 'played' else 'draft' end
  from closed
  where n.id = closed.night_id and n.org_id = closed.org_id;

  delete from private.team_throttle where window_start < now() - interval '1 day';
  delete from private.invitation_sends where sent_at < now() - interval '2 days';
end;
$$;

-- ---------- 3. answers: check before locking ----------

create or replace function public.submit_answer(team_token text, answered_question_id uuid, answer_payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
  g public.games;
begin
  select * into me from private.team_for_token(team_token);
  if not found then
    raise exception 'This game has ended.' using errcode = 'TNP05';
  end if;
  perform private.throttle_team(me.team_id);

  -- A failed call rolls back its throttle hit, so turn away closed questions before taking the lock.
  -- The same checks run again under the lock below, in case the question closed in between.
  select * into g from public.games where id = me.game_id;
  if g.phase <> 'question' or g.leaderboard_shown or not exists (
      select 1 from public.game_questions
      where game_id = g.id and question_id = answered_question_id
        and round_number = g.current_round and position = g.shown - 1) then
    raise exception 'Answers for this question are closed.' using errcode = 'TNP06';
  end if;

  select * into g from public.games where id = me.game_id for update;
  -- Only the newest question in the current round takes answers, until its leaderboard is shown.
  if g.phase <> 'question' or g.leaderboard_shown or not exists (
      select 1 from public.game_questions
      where game_id = g.id and question_id = answered_question_id
        and round_number = g.current_round and position = g.shown - 1) then
    raise exception 'Answers for this question are closed.' using errcode = 'TNP06';
  end if;
  -- And only until its time is up (2 seconds' grace for the network).
  if g.revealed_at is not null and now() > g.revealed_at + make_interval(secs => g.question_seconds + g.extra_seconds + 2) then
    raise exception 'Time''s up for this question.' using errcode = 'TNP07';
  end if;
  -- And only once.
  if exists (
      select 1 from public.answers a
      join public.questions q on q.id = a.question_id
      where a.team_id = me.team_id and a.question_id = answered_question_id and q.type <> 'info') then
    raise exception 'Your answer is already locked in.' using errcode = 'TNP08';
  end if;

  -- How long the team took, from the question appearing to locking in: breaks ties between teams on the same points.
  insert into public.answers (team_id, question_id, game_id, org_id, payload, answer_ms)
  values (me.team_id, answered_question_id, g.id, me.org_id, answer_payload,
          case when g.revealed_at is not null then greatest(0, round(extract(epoch from (now() - g.revealed_at)) * 1000))::integer end)
  on conflict (team_id, question_id) do update set payload = excluded.payload, submitted_at = now();
end;
$$;

-- ---------- 4. org_id indexes for row level security ----------

create index if not exists games_org_idx on public.games (org_id);
create index if not exists teams_org_idx on public.teams (org_id);
create index if not exists answers_org_idx on public.answers (org_id);
create index if not exists game_questions_org_idx on public.game_questions (org_id);
create index if not exists disputes_org_idx on public.disputes (org_id);
create index if not exists checkin_votes_org_idx on public.checkin_votes (org_id);
