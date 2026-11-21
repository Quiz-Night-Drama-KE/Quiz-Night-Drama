-- Copy fix: the signed-out error from import_quiz now says "Log in" (the verb) instead of "Sign in".
-- Re-creates the current definition from 20261019120000_organizations.sql unchanged apart from that message.
-- Same signature, so create or replace keeps its grants; they're restated for clarity.

create or replace function public.import_quiz(quiz_org_id uuid, quiz_title text, played_on date, quiz_questions jsonb)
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
    raise exception 'Log in to import questions.' using errcode = '28000';
  end if;
  if jsonb_typeof(quiz_questions) <> 'array'
     or jsonb_array_length(quiz_questions) not between 1 and 500 then
    raise exception 'An import needs 1 to 500 questions.' using errcode = '22023';
  end if;

  -- RLS rejects these inserts unless the caller is a member of quiz_org_id.
  insert into public.nights (org_id, owner_id, title, venue, night_date, status, imported)
  values (quiz_org_id, host, quiz_title, null, played_on, 'played', true)
  returning id into new_night_id;

  insert into public.questions
    (org_id, owner_id, night_id, round_id, position, type, text, body, options, answer,
     status, source, times_played, times_correct)
  select
    quiz_org_id,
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

revoke execute on function public.import_quiz(uuid, text, date, jsonb) from public, anon;
grant execute on function public.import_quiz(uuid, text, date, jsonb) to authenticated;
