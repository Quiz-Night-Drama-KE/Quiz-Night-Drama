-- Importing past questions creates a played quiz with no venue (design.md, section 3.4).

-- Imported quizzes have no venue. venue_key is then null, so the
-- "one quiz per venue per date" rule doesn't apply to them.
alter table public.nights alter column venue drop not null;

-- Creates the quiz and its questions in one transaction, so a failed import leaves nothing behind.
-- Runs as the caller (security invoker): RLS checks every row it writes.
create function public.import_quiz(quiz_title text, played_on date, quiz_questions jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  host uuid := auth.uid();
  new_night_id uuid;
begin
  if host is null then
    raise exception 'Sign in to import questions.' using errcode = '28000';
  end if;
  if jsonb_typeof(quiz_questions) <> 'array'
     or jsonb_array_length(quiz_questions) not between 1 and 500 then
    raise exception 'An import needs 1 to 500 questions.' using errcode = '22023';
  end if;

  insert into public.nights (owner_id, title, venue, night_date, status, imported)
  values (host, quiz_title, null, played_on, 'played', true)
  returning id into new_night_id;

  insert into public.questions
    (owner_id, night_id, round_id, position, type, text, body, options, answer,
     status, source, times_played, times_correct)
  select
    host,
    new_night_id,
    null,
    (item.position - 1)::smallint,
    item.question ->> 'type',
    item.question ->> 'text',
    item.question ->> 'body',
    nullif(item.question -> 'options', 'null'::jsonb),
    coalesce(item.question -> 'answer', '{}'::jsonb),
    'approved',
    'import',
    coalesce((item.question ->> 'times_played')::integer, 0),
    coalesce((item.question ->> 'times_correct')::integer, 0)
  from jsonb_array_elements(quiz_questions) with ordinality as item(question, position);

  return new_night_id;
end;
$$;

revoke execute on function public.import_quiz(text, date, jsonb) from public, anon;
grant execute on function public.import_quiz(text, date, jsonb) to authenticated;
