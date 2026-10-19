-- Rejection feedback (so AI learns what a host doesn't want) and drag-to-reorder for rounds and questions.

-- ---------- rejections ----------

-- When a host rejects an AI-written question, they can say why. Future generation
-- for the same topic (and the organization's most common reasons) steer the AI.
create table public.rejections (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic text not null default '',
  question_text text not null check (length(question_text) <= 500),
  answer text not null default '' check (length(answer) <= 300),
  reasons text[] not null default '{}'
    check (reasons <@ array['too_hard', 'too_easy', 'answer_wrong', 'unclear', 'off_topic', 'not_interesting', 'too_similar', 'other']),
  note text not null default '' check (length(note) <= 300),
  created_at timestamptz not null default now()
);

create index rejections_org_topic_idx on public.rejections (org_id, lower(topic), created_at desc);

alter table public.rejections enable row level security;

create policy "Members manage their organization's rejections"
  on public.rejections for all to authenticated
  using (org_id in (select private.user_org_ids()))
  with check (org_id in (select private.user_org_ids()));

grant select, insert, delete on table public.rejections to authenticated;
revoke all on table public.rejections from anon;

-- ---------- reordering ----------

-- Puts a night's rounds in the given order in one statement, so the
-- (night_id, position) uniqueness is checked only once all positions have moved.
-- Runs as the caller: RLS limits it to the host's own nights.
create function public.reorder_rounds(target_night_id uuid, ordered_round_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select count(*) from public.rounds where night_id = target_night_id) <> cardinality(ordered_round_ids)
     or exists (select 1 from public.rounds where night_id = target_night_id and not (id = any (ordered_round_ids))) then
    raise exception 'The new order must list every round of this night exactly once.' using errcode = '22023';
  end if;
  update public.rounds
  set position = (array_position(ordered_round_ids, id) - 1)::smallint
  where night_id = target_night_id;
end;
$$;

-- Puts a round's questions in the given order.
create function public.reorder_questions(target_round_id uuid, ordered_question_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select count(*) from public.questions where round_id = target_round_id) <> cardinality(ordered_question_ids)
     or exists (select 1 from public.questions where round_id = target_round_id and not (id = any (ordered_question_ids))) then
    raise exception 'The new order must list every question of this round exactly once.' using errcode = '22023';
  end if;
  update public.questions
  set position = (array_position(ordered_question_ids, id) - 1)::smallint
  where round_id = target_round_id;
end;
$$;

revoke execute on function public.reorder_rounds(uuid, uuid[]) from public, anon;
revoke execute on function public.reorder_questions(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_rounds(uuid, uuid[]) to authenticated;
grant execute on function public.reorder_questions(uuid, uuid[]) to authenticated;
