-- The phone's result after each question, flagging a mark straight away, +15s, "How's it going?" check-ins
-- between rounds, and rejoining a team from another phone.

-- Extra time the host gave the open question (+15s at a time); a new question starts at 0.
alter table public.games add column extra_seconds smallint not null default 0 check (extra_seconds between 0 and 300);

-- When the host shows the leaderboard: per team, how it did on that question and its place
-- ({"<team id>": {"questionId", "points", "maxPoints", "answered", "rank", "score"}}). Phones read their own.
alter table public.games add column question_results jsonb not null default '{}'::jsonb;

create or replace function private.seconds_left(g public.games)
returns integer
language sql
stable
set search_path = ''
as $$
  select case when g.phase = 'question' and g.revealed_at is not null
              then greatest(0, ceil(extract(epoch from (g.revealed_at + make_interval(secs => g.question_seconds + g.extra_seconds) - now()))))::integer
         end
$$;

-- "How's it going?" between rounds: each team picks one of 4 answers. The questions themselves live in the app.
create table public.checkin_votes (
  game_id uuid not null,
  org_id uuid not null,
  round_number smallint not null check (round_number >= 0),
  team_id uuid not null references public.teams(id) on delete cascade,
  choice smallint not null check (choice between 0 and 3),
  primary key (game_id, round_number, team_id),
  foreign key (game_id, org_id) references public.games(id, org_id) on delete cascade
);
alter table public.checkin_votes enable row level security;
create policy "Members read their organization's check-in votes" on public.checkin_votes for select to authenticated
  using (org_id in (select private.user_org_ids()));
grant select on public.checkin_votes to authenticated;

create function public.submit_checkin(team_token text, picked smallint)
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
  select * into g from public.games where id = me.game_id;
  if g.phase <> 'marking' then
    raise exception 'The check-in has closed.' using errcode = 'TNP06';
  end if;
  insert into public.checkin_votes (game_id, org_id, round_number, team_id, choice)
  values (g.id, me.org_id, g.current_round, me.team_id, picked)
  on conflict (game_id, round_number, team_id) do update set choice = excluded.choice;
end;
$$;
revoke execute on function public.submit_checkin(text, smallint) from public;
grant execute on function public.submit_checkin(text, smallint) to anon, authenticated;

-- A team can flag a mark as soon as its question is marked (after each question), not only after the round.
create or replace function public.flag_mark(team_token text, flagged_question_id uuid, flag_note text)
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
  select * into g from public.games where id = me.game_id;
  if not exists (
      select 1 from public.game_questions gq
      where gq.game_id = g.id and gq.question_id = flagged_question_id
        and (gq.round_number < g.marked_rounds
             or exists (select 1 from public.answers a where a.team_id = me.team_id and a.question_id = gq.question_id and a.auto_correct is not null))) then
    raise exception 'That question hasn’t been marked yet.' using errcode = 'TNP06';
  end if;

  insert into public.disputes (org_id, game_id, team_id, question_id, note)
  values (me.org_id, g.id, me.team_id, flagged_question_id, left(trim(coalesce(flag_note, '')), 300))
  on conflict (team_id, question_id) do nothing;
end;
$$;

-- Rejoining from another phone: each team gets a short code (shown on its phone). The PIN plus the code
-- moves the team to the new phone; the old phone stops working.
alter table public.teams add column rejoin_code text;
create unique index teams_game_rejoin_code on public.teams (game_id, rejoin_code);

create function private.new_rejoin_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
  from generate_series(1, 5)
$$;

create function private.assign_rejoin_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.rejoin_code is null then
    loop
      new.rejoin_code := private.new_rejoin_code();
      exit when not exists (select 1 from public.teams t where t.game_id = new.game_id and t.rejoin_code = new.rejoin_code);
    end loop;
  end if;
  return new;
end;
$$;
create trigger teams_assign_rejoin_code
before insert on public.teams
for each row execute function private.assign_rejoin_code();
update public.teams set rejoin_code = private.new_rejoin_code() where rejoin_code is null;

create function public.rejoin_team(game_pin text, team_code text, device_key text, client_ip text)
returns table (team_token text, joined_game_id uuid, error_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  digits text := regexp_replace(coalesce(game_pin, ''), '[^0-9]', '', 'g');
  code text := upper(regexp_replace(coalesce(team_code, ''), '[^A-Za-z0-9]', '', 'g'));
  device text := left(coalesce(device_key, ''), 64);
  ip text := left(coalesce(client_ip, ''), 64);
  found_team public.teams;
  new_token text;
begin
  -- Wrong PIN or code: the same limits as joining (10 per device, 30 per IP, per 10 minutes).
  if (select count(*) from private.pin_attempts pa where pa.client_key = device and pa.created_at > now() - interval '10 minutes') >= 10
     or (ip <> '' and (select count(*) from private.pin_attempts pa where pa.client_ip = ip and pa.created_at > now() - interval '10 minutes') >= 30) then
    raise exception 'Too many attempts. Wait a few minutes, then try again.' using errcode = 'TNP01';
  end if;
  select t.* into found_team from public.teams t join public.games g on g.id = t.game_id
  where g.pin = digits and g.phase not in ('closed', 'final') and t.rejoin_code = code;
  if not found then
    insert into private.pin_attempts (client_key, client_ip) values (device, ip);
    return query select null::text, null::uuid, 'TNP02'::text;
    return;
  end if;
  if device <> '' and exists (select 1 from public.teams t where t.game_id = found_team.game_id and t.device_hash = private.hash_token(device) and t.id <> found_team.id) then
    raise exception 'This phone is already playing in another team.' using errcode = 'TNP09';
  end if;
  new_token := encode(extensions.gen_random_bytes(32), 'hex');
  update public.teams set token_hash = private.hash_token(new_token), device_hash = case when device <> '' then private.hash_token(device) else device_hash end
  where id = found_team.id;
  return query select new_token, found_team.game_id, null::text;
end;
$$;
-- Server-only, like join_game: the server passes the real IP for the guessing limits.
revoke execute on function public.rejoin_team(text, text, text, text) from public, anon, authenticated;
grant execute on function public.rejoin_team(text, text, text, text) to service_role;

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
  select * into g from public.games where id = me.game_id;
  -- Only the newest question in the current round takes answers.
  if g.phase <> 'question' or not exists (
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

create or replace function public.player_game_data(team_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me record;
  g public.games;
begin
  select * into me from private.team_for_token(team_token);
  if not found then
    return null;
  end if;
  select * into g from public.games where id = me.game_id;

  return jsonb_build_object(
    'game', jsonb_build_object(
      'id', g.id, 'phase', g.phase, 'currentRound', g.current_round, 'shown', g.shown, 'markedRounds', g.marked_rounds,
      -- Seconds left on the newest question, worked out here so a phone's own clock doesn't matter.
      'secondsLeft', private.seconds_left(g), 'questionSeconds', g.question_seconds + g.extra_seconds,
      'leaderboardShown', g.leaderboard_shown,
      'title', (select n.title from public.nights n where n.id = g.night_id),
      'venue', (select n.venue from public.nights n where n.id = g.night_id)),
    'team', (select jsonb_build_object('id', t.id, 'name', t.name, 'avatar', t.avatar, 'colour', t.colour, 'code', t.rejoin_code) from public.teams t where t.id = me.team_id),
    -- After the host shows the leaderboard: how this team did on that question, and where it stands.
    'result', case when g.phase = 'question' and g.leaderboard_shown then g.question_results -> (me.team_id::text) end,
    -- Between rounds: this team's pick in the "How's it going?" check-in.
    'checkinChoice', (select v.choice from public.checkin_votes v where v.game_id = g.id and v.team_id = me.team_id and v.round_number = g.current_round),
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object('number', r.round_number, 'topic', r.round_topic) order by r.round_number)
      from (select distinct round_number, round_topic from public.game_questions where game_id = g.id) r), '[]'::jsonb),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', q.id, 'round', gq.round_number, 'position', gq.position, 'type', q.type, 'text', q.text, 'body', q.body,
          -- 2 on the final question when the host turned on double points.
          'multiplier', gq.points_multiplier,
          -- Button and Checkbox options are safe to show; reorder items come in a fixed scrambled order.
          'options', case when q.type in ('button', 'checkbox') then q.options end,
          'items', case when q.type = 'reorder' then (
            select jsonb_agg(item order by md5(item || q.id::text)) from jsonb_array_elements_text(q.answer -> 'items') item) end,
          'unit', case when q.type = 'range' then q.answer ->> 'unit' end,
          -- Info slides: an optional image path and, when a check-in is on, its choices.
          'image', case when q.type = 'info' then q.answer ->> 'image' end,
          'checkin', case when q.type = 'info' and coalesce((q.answer -> 'checkin' ->> 'on')::boolean, false)
                          then q.answer -> 'checkin' -> 'options' end,
          -- Music: only what teams name. The clip (video id, start) never reaches phones: the video shows the answer.
          'musicAsk', case when q.type = 'music' then
                        case when q.answer ? 'song' and q.answer ? 'artist' then 'both'
                             when q.answer ? 'artist' then 'artist' else 'song' end end,
          -- The correct answer only once the round has been marked.
          'answer', case when gq.round_number < g.marked_rounds then q.answer end)
        order by gq.round_number, gq.position)
      from public.game_questions gq
      join public.questions q on q.id = gq.question_id
      where gq.game_id = g.id
        and (gq.round_number < g.current_round
             or (gq.round_number = g.current_round and g.phase in ('question', 'marking', 'final') and gq.position < g.shown))), '[]'::jsonb),
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object(
          'questionId', a.question_id, 'payload', a.payload,
          'correct', case when gq.round_number < g.marked_rounds then coalesce(a.override, a.auto_correct, false) end,
          -- Points, for questions worth more than 1 (a music question naming song and artist: 1 each).
          'points', case when gq.round_number < g.marked_rounds then
            case when a.override is true and a.override_points is null
                 then private.question_max_points(q.type, q.answer) * gq.points_multiplier
                 else private.answer_points(a, q.type, q.answer) end end))
      from public.answers a
      join public.game_questions gq on gq.game_id = a.game_id and gq.question_id = a.question_id
      join public.questions q on q.id = a.question_id
      where a.team_id = me.team_id), '[]'::jsonb),
    'disputes', coalesce((
      select jsonb_agg(jsonb_build_object('questionId', d.question_id, 'status', d.status, 'reply', d.reply))
      from public.disputes d where d.team_id = me.team_id), '[]'::jsonb)
  );
end;
$$;
