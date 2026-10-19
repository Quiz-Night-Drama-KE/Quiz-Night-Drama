-- Live games: a host runs a quiz night; teams join with a 6-digit PIN on one phone each.
-- Hosts (organization members) use these tables directly through RLS. Players have no
-- accounts: everything they do goes through the security-definer functions at the end,
-- which check a team token issued when they join. Tokens are stored hashed.

create extension if not exists pgcrypto with schema extensions;

-- ---------- games ----------

create table public.games (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  night_id uuid not null,
  pin text not null check (pin ~ '^[0-9]{6}$'),
  phase text not null default 'lobby' check (phase in ('lobby', 'question', 'marking', 'final', 'closed')),
  -- Zero-based index of the round being played or marked.
  current_round smallint not null default 0 check (current_round >= 0),
  -- How many questions of the current round have been revealed.
  shown smallint not null default 0 check (shown >= 0),
  -- How many rounds have been marked (rounds 0 .. marked_rounds - 1).
  marked_rounds smallint not null default 0 check (marked_rounds >= 0),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  foreign key (night_id, org_id) references public.nights(id, org_id) on delete cascade,
  unique (id, org_id)
);

-- A PIN works for one running game at a time, and an organization runs one game at a time.
create unique index games_running_pin_key on public.games (pin) where phase <> 'closed';
create unique index games_running_org_key on public.games (org_id) where phase <> 'closed';
create index games_night_idx on public.games (night_id);

create trigger games_set_updated_at
  before update on public.games
  for each row execute function public.set_updated_at();

-- The questions a game plays, frozen when it starts so later edits to the night can't shift a live game.
create table public.game_questions (
  game_id uuid not null,
  question_id uuid not null,
  org_id uuid not null,
  round_number smallint not null check (round_number >= 0),
  round_topic text not null,
  position smallint not null check (position >= 0),
  primary key (game_id, question_id),
  unique (game_id, round_number, position),
  foreign key (game_id, org_id) references public.games(id, org_id) on delete cascade,
  foreign key (question_id, org_id) references public.questions(id, org_id) on delete cascade
);

-- ---------- teams, answers, disputes ----------

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  game_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 30),
  name_key text generated always as (lower(trim(name))) stored,
  token_hash text not null unique,
  joined_at timestamptz not null default now(),
  unique (game_id, name_key),
  unique (id, org_id),
  foreign key (game_id, org_id) references public.games(id, org_id) on delete cascade
);

create table public.answers (
  team_id uuid not null,
  question_id uuid not null,
  game_id uuid not null,
  org_id uuid not null,
  payload jsonb not null check (length(payload::text) <= 2000),
  -- Set when the round is marked.
  auto_correct boolean,
  is_close_match boolean not null default false,
  -- The host's decision, when it differs from the automatic mark.
  override boolean,
  submitted_at timestamptz not null default now(),
  primary key (team_id, question_id),
  foreign key (team_id, org_id) references public.teams(id, org_id) on delete cascade,
  foreign key (game_id, question_id) references public.game_questions(game_id, question_id) on delete cascade
);

create index answers_game_idx on public.answers (game_id);

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  game_id uuid not null,
  team_id uuid not null,
  question_id uuid not null,
  note text not null default '' check (length(note) <= 300),
  status text not null default 'open' check (status in ('open', 'awarded', 'kept')),
  reply text not null default '' check (length(reply) <= 300),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (team_id, question_id),
  foreign key (team_id, org_id) references public.teams(id, org_id) on delete cascade,
  foreign key (game_id, question_id) references public.game_questions(game_id, question_id) on delete cascade
);

create index disputes_game_idx on public.disputes (game_id);

-- Failed PIN attempts, for slowing down PIN guessing.
create table private.pin_attempts (
  client_key text not null,
  created_at timestamptz not null default now()
);
create index pin_attempts_created_idx on private.pin_attempts (created_at);
create index pin_attempts_client_idx on private.pin_attempts (client_key, created_at);

-- ---------- host access: organization members, through RLS ----------

alter table public.games enable row level security;
alter table public.game_questions enable row level security;
alter table public.teams enable row level security;
alter table public.answers enable row level security;
alter table public.disputes enable row level security;

create policy "Members manage their organization's games" on public.games for all to authenticated
  using (org_id in (select private.user_org_ids())) with check (org_id in (select private.user_org_ids()));
create policy "Members manage their organization's game questions" on public.game_questions for all to authenticated
  using (org_id in (select private.user_org_ids())) with check (org_id in (select private.user_org_ids()));
create policy "Members manage their organization's teams" on public.teams for all to authenticated
  using (org_id in (select private.user_org_ids())) with check (org_id in (select private.user_org_ids()));
create policy "Members manage their organization's answers" on public.answers for all to authenticated
  using (org_id in (select private.user_org_ids())) with check (org_id in (select private.user_org_ids()));
create policy "Members manage their organization's disputes" on public.disputes for all to authenticated
  using (org_id in (select private.user_org_ids())) with check (org_id in (select private.user_org_ids()));

grant select, insert, update, delete on table
  public.games, public.game_questions, public.answers, public.disputes
  to authenticated;
-- Team token hashes never leave the database, even for hosts: every column but token_hash.
grant select (id, org_id, game_id, name, name_key, joined_at) on public.teams to authenticated;
grant insert, update, delete on public.teams to authenticated;
revoke all on table
  public.games, public.game_questions, public.teams, public.answers, public.disputes
  from anon;

-- ---------- player access: functions that check the team token ----------

create function private.hash_token(token text)
returns text
language sql
immutable
set search_path = ''
as $$ select encode(extensions.digest(token, 'sha256'), 'hex') $$;

-- The team (and its game) for a token, or nothing once the game has closed.
create function private.team_for_token(team_token text)
returns table (team_id uuid, game_id uuid, org_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.game_id, t.org_id
  from public.teams t
  join public.games g on g.id = t.game_id
  where t.token_hash = private.hash_token(team_token) and g.phase <> 'closed';
$$;

-- Joins a running game. Returns a token the player keeps; only its hash is stored.
-- A wrong PIN comes back as error_code TNP02 rather than an exception, so the failed
-- attempt is kept (an exception would roll it back). Raised errors: TNP01 too many
-- attempts, TNP03 name taken, TNP04 the game has finished, 22023 invalid input.
create function public.join_game(game_pin text, team_name text, device_key text)
returns table (team_token text, joined_game_id uuid, error_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  digits text := regexp_replace(coalesce(game_pin, ''), '[^0-9]', '', 'g');
  clean_name text := trim(coalesce(team_name, ''));
  found_game public.games;
  new_token text;
begin
  if length(digits) <> 6 then
    raise exception 'Enter all 6 digits of the game PIN.' using errcode = '22023';
  end if;
  if length(clean_name) not between 1 and 30 then
    raise exception 'Enter a team name of up to 30 characters.' using errcode = '22023';
  end if;

  delete from private.pin_attempts where created_at < now() - interval '1 hour';
  -- 10 wrong PINs per device per 10 minutes, and a ceiling across everyone, so guessing a PIN takes too long to be worth it.
  if (select count(*) from private.pin_attempts where client_key = coalesce(device_key, '') and created_at > now() - interval '10 minutes') >= 10
     or (select count(*) from private.pin_attempts where created_at > now() - interval '1 minute') >= 300 then
    raise exception 'Too many attempts. Wait a few minutes, then try again.' using errcode = 'TNP01';
  end if;

  select * into found_game from public.games where pin = digits and phase <> 'closed';
  if not found then
    insert into private.pin_attempts (client_key) values (coalesce(device_key, ''));
    return query select null::text, null::uuid, 'TNP02'::text;
    return;
  end if;
  if found_game.phase = 'final' then
    raise exception 'This game has finished.' using errcode = 'TNP04';
  end if;
  if exists (select 1 from public.teams where game_id = found_game.id and name_key = lower(clean_name)) then
    raise exception 'Another team already has that name.' using errcode = 'TNP03';
  end if;

  new_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.teams (org_id, game_id, name, token_hash)
  values (found_game.org_id, found_game.id, clean_name, private.hash_token(new_token));

  return query select new_token, found_game.id, null::text;
end;
$$;

-- Everything one team may see: the game's progress, questions revealed so far
-- (answers only for rounds already marked), its own answers, marks and flags.
create function public.player_game_data(team_token text)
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
      'title', (select n.title from public.nights n where n.id = g.night_id),
      'venue', (select n.venue from public.nights n where n.id = g.night_id)),
    'team', (select jsonb_build_object('id', t.id, 'name', t.name) from public.teams t where t.id = me.team_id),
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object('number', r.round_number, 'topic', r.round_topic) order by r.round_number)
      from (select distinct round_number, round_topic from public.game_questions where game_id = g.id) r), '[]'::jsonb),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', q.id, 'round', gq.round_number, 'position', gq.position, 'type', q.type, 'text', q.text, 'body', q.body,
          -- Button and Checkbox options are safe to show; reorder items come in a fixed scrambled order.
          'options', case when q.type in ('button', 'checkbox') then q.options end,
          'items', case when q.type = 'reorder' then (
            select jsonb_agg(item order by md5(item || q.id::text)) from jsonb_array_elements_text(q.answer -> 'items') item) end,
          'unit', case when q.type = 'range' then q.answer ->> 'unit' end,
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
          'correct', case when gq.round_number < g.marked_rounds then coalesce(a.override, a.auto_correct, false) end))
      from public.answers a
      join public.game_questions gq on gq.game_id = a.game_id and gq.question_id = a.question_id
      where a.team_id = me.team_id), '[]'::jsonb),
    'disputes', coalesce((
      select jsonb_agg(jsonb_build_object('questionId', d.question_id, 'status', d.status, 'reply', d.reply))
      from public.disputes d where d.team_id = me.team_id), '[]'::jsonb)
  );
end;
$$;

-- Saves (or replaces) a team's answer while its question is open.
create function public.submit_answer(team_token text, answered_question_id uuid, answer_payload jsonb)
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
  if g.phase <> 'question' or not exists (
      select 1 from public.game_questions
      where game_id = g.id and question_id = answered_question_id
        and round_number = g.current_round and position < g.shown) then
    raise exception 'Answers for this question are closed.' using errcode = 'TNP06';
  end if;

  insert into public.answers (team_id, question_id, game_id, org_id, payload)
  values (me.team_id, answered_question_id, g.id, me.org_id, answer_payload)
  on conflict (team_id, question_id) do update set payload = excluded.payload, submitted_at = now();
end;
$$;

-- Flags a mark the team thinks is wrong, for the host to settle.
create function public.flag_mark(team_token text, flagged_question_id uuid, flag_note text)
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
      select 1 from public.game_questions
      where game_id = g.id and question_id = flagged_question_id and round_number < g.marked_rounds) then
    raise exception 'That question hasn’t been marked yet.' using errcode = 'TNP06';
  end if;

  insert into public.disputes (org_id, game_id, team_id, question_id, note)
  values (me.org_id, g.id, me.team_id, flagged_question_id, left(trim(coalesce(flag_note, '')), 300))
  on conflict (team_id, question_id) do nothing;
end;
$$;

revoke execute on function public.join_game(text, text, text) from public;
revoke execute on function public.player_game_data(text) from public;
revoke execute on function public.submit_answer(text, uuid, jsonb) from public;
revoke execute on function public.flag_mark(text, uuid, text) from public;
grant execute on function public.join_game(text, text, text) to anon, authenticated;
grant execute on function public.player_game_data(text) to anon, authenticated;
grant execute on function public.submit_answer(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.flag_mark(text, uuid, text) to anon, authenticated;
