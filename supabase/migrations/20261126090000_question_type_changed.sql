-- When a question that has already been played changes type (say Button to Type answer), its
-- "% correct" was measured on the old type. The percentage stays, and this records when the type
-- changed so the Questions page can say so. Set by a trigger, so every way of editing a question
-- is covered. Covered by the existing table grants and org RLS policies.

alter table public.questions add column type_changed_at timestamptz;

create function public.note_question_type_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type is distinct from old.type and old.times_played > 0 then
    new.type_changed_at = now();
  end if;
  return new;
end;
$$;

create trigger questions_note_type_change
  before update of type on public.questions
  for each row execute function public.note_question_type_change();
