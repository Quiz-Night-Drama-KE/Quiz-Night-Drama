-- Music questions: a YouTube clip the host plays from their own device, and teams name the song,
-- the artist, or both. The clip (video id, start, length) and answers live in questions.answer.
alter table public.questions drop constraint questions_type_check;
alter table public.questions
  add constraint questions_type_check check (type in ('button', 'checkbox', 'reorder', 'range', 'typeanswer', 'music', 'info'));
