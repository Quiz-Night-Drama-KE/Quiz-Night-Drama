-- The question library grows from questions written in the app, not only from played or imported
-- nights. An approved, original question (not an info slide, not a copy of a library question) is
-- in the library as soon as it is approved, so taking it out of a round or a draft night must not
-- delete it: it is detached instead (night_id and round_id cleared) and stays in the library.
-- Pending questions and copies are still deleted outright. Deleting a played or imported night
-- still takes its questions with it, as before; the Questions page still deletes for good.

alter table public.questions alter column night_id drop not null;

comment on column public.questions.night_id is
  'The night the question is in. Null for an approved library question taken out of its round or night.';

-- A question kept in the library once it leaves its round or night.
create function private.is_library_original(question public.questions)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select question.status = 'approved' and question.type <> 'info' and question.copied_from is null;
$$;

-- Removing a round keeps its approved originals in the library; the rest cascade away with it.
-- When the round goes because its night is being deleted, the night's own trigger has decided.
create function private.release_round_library_questions()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.nights where id = old.night_id) then
    return old;
  end if;
  update public.questions q
     set night_id = null, round_id = null, position = 0
   where q.round_id = old.id and q.night_id = old.night_id and private.is_library_original(q);
  return old;
end;
$$;

create trigger rounds_release_library_questions
  before delete on public.rounds
  for each row execute function private.release_round_library_questions();

-- Deleting a night that was never played or imported keeps its approved originals in the library.
create function private.release_night_library_questions()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'played' and not old.imported then
    update public.questions q
       set night_id = null, round_id = null, position = 0
     where q.night_id = old.id and private.is_library_original(q);
  end if;
  return old;
end;
$$;

create trigger nights_release_library_questions
  before delete on public.nights
  for each row execute function private.release_night_library_questions();

-- A question can no longer be moved out of a live night by clearing its night_id: check the night it
-- was in as well as the one it is going to.
create or replace function private.block_live_night_question_edits()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.nights
     where status = 'live'
       and id in (
         case when tg_op in ('UPDATE', 'DELETE') then old.night_id end,
         case when tg_op in ('UPDATE', 'INSERT') then new.night_id end
       )
  ) then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_op = 'UPDATE'
     and (new.text, new.type, new.body, new.options, new.round_id, new.position, new.status, new.night_id)
         is not distinct from (old.text, old.type, old.body, old.options, old.round_id, old.position, old.status, old.night_id) then
    return new;
  end if;
  raise exception 'This night is live, so its questions can''t change until it ends.' using errcode = 'TNL01';
end;
$$;

-- The library lists approved originals, in a night or not.
create index questions_library_idx on public.questions (org_id, created_at desc)
  where status = 'approved' and copied_from is null and type <> 'info';
