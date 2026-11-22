-- Questions are now sorted into 8 broad categories instead of free-form topics, which had drifted into
-- near-duplicates ("Kenyan History", "Kenyan Politics"). Imported questions on any other topic lose it, so
-- the app's background sorting (it runs on its own when untagged questions exist) files them again.
-- Questions written into a night's rounds keep their round's topic.
update public.questions q
set topic = null
from public.nights n
where n.id = q.night_id
  and n.imported
  and q.topic is not null
  and q.topic not in ('History & Politics', 'Geography', 'Entertainment', 'Sports', 'Science & Tech', 'Food & Drink', 'Language', 'Business');
