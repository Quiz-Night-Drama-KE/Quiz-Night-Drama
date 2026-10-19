-- Rounds and questions for quiz nights, plus where each question has been used.
-- Every question belongs to a night (design.md, section 1). Hosts reach only their own rows.

-- ---------- shared ----------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- nights: columns from the target model ----------

alter table public.nights
  add column imported boolean not null default false,
  add column updated_at timestamptz not null default now();

create trigger nights_set_updated_at
  before update on public.nights
  for each row execute function public.set_updated_at();

-- Quizzes and Library list a host's nights by date.
create index nights_owner_date_idx on public.nights (owner_id, night_date);

-- ---------- rounds ----------

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  night_id uuid not null references public.nights(id) on delete cascade,
  position smallint not null check (position >= 0),
  topic text not null check (length(trim(topic)) > 0),
  planned_count smallint not null check (planned_count between 1 and 21),
  ai_notes text not null default '',
  created_at timestamptz not null default now(),
  -- Deferred, so rounds can be reordered by swapping positions in one transaction.
  unique (night_id, position) deferrable initially deferred,
  -- Lets questions check that their round belongs to the same night.
  unique (id, night_id)
);

alter table public.rounds enable row level security;

create policy "Hosts manage rounds of their own nights"
  on public.rounds for all
  to authenticated
  using (exists (
    select 1 from public.nights n
    where n.id = night_id and n.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.nights n
    where n.id = night_id and n.owner_id = (select auth.uid())
  ));

-- ---------- questions ----------

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  night_id uuid not null references public.nights(id) on delete cascade,
  round_id uuid,
  position smallint not null default 0 check (position >= 0),
  type text not null check (type in ('button', 'checkbox', 'reorder', 'range', 'typeanswer', 'info')),
  text text not null,
  -- Info slides only: formatted text (bold, italic, bullets).
  body text,
  -- Button and Checkbox: the 4 options.
  options jsonb,
  -- Type-specific answer: {value} | {answers} | {items} | {value, min, max, unit} | {value, alts}.
  answer jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved')),
  source text not null check (source in ('import', 'ai', 'manual')),
  ai_check jsonb,
  times_played integer not null default 0 check (times_played >= 0),
  times_correct integer not null default 0 check (times_correct between 0 and times_played),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A question's round must belong to the question's own night.
  foreign key (round_id, night_id) references public.rounds(id, night_id) on delete cascade
);

create index questions_night_round_position_idx on public.questions (night_id, round_id, position);
create index questions_owner_idx on public.questions (owner_id);

create trigger questions_set_updated_at
  before update on public.questions
  for each row execute function public.set_updated_at();

alter table public.questions enable row level security;

-- Foreign keys skip RLS, so the night check stops a host attaching questions to someone else's night.
create policy "Hosts manage their own questions"
  on public.questions for all
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.nights n
      where n.id = night_id and n.owner_id = (select auth.uid())
    )
  );

-- ---------- question uses: so questions aren't repeated at a venue ----------

create table public.question_uses (
  question_id uuid not null references public.questions(id) on delete cascade,
  night_id uuid not null references public.nights(id) on delete cascade,
  venue_key text not null,
  used_on date not null,
  primary key (question_id, night_id)
);

create index question_uses_venue_idx on public.question_uses (venue_key);

alter table public.question_uses enable row level security;

create policy "Hosts manage uses of their own questions"
  on public.question_uses for all
  to authenticated
  using (exists (
    select 1 from public.questions q
    where q.id = question_id and q.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.questions q
    where q.id = question_id and q.owner_id = (select auth.uid())
  ));

-- ---------- Data API access ----------
-- Signed-in hosts reach these tables through the API; RLS decides which rows.
-- Signed-out visitors (anon) get nothing.

grant select, insert, update, delete on table
  public.nights, public.rounds, public.questions, public.question_uses
  to authenticated;
revoke all on table
  public.nights, public.rounds, public.questions, public.question_uses
  from anon;
