begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000e1a1', 'played-stay@example.com', '{"organization_name":"Played Stay"}');

insert into public.nights (id, org_id, owner_id, title, venue, night_date, status, imported)
select v.id::uuid, m.org_id, m.user_id, v.title, 'Boardroom', v.night_date::date, v.status, v.imported
from public.organization_members m, (values
  ('00000000-0000-4000-8000-00000000e1b1', 'Draft', 'draft', false, '2026-03-02'),
  ('00000000-0000-4000-8000-00000000e1b2', 'Played', 'played', false, '2026-03-09'),
  ('00000000-0000-4000-8000-00000000e1b3', 'Imported', 'played', true, '2026-03-16')
) as v(id, title, status, imported, night_date)
where m.user_id = '00000000-0000-4000-8000-00000000e1a1';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000e1a1","role":"authenticated"}';

delete from public.nights where id in ('00000000-0000-4000-8000-00000000e1b1', '00000000-0000-4000-8000-00000000e1b2', '00000000-0000-4000-8000-00000000e1b3');

select is((select count(*)::int from public.nights where id = '00000000-0000-4000-8000-00000000e1b1'), 0, 'a member can delete a draft night');
select is((select count(*)::int from public.nights where id = '00000000-0000-4000-8000-00000000e1b2'), 1, 'a played night stays');
select is((select count(*)::int from public.nights where id = '00000000-0000-4000-8000-00000000e1b3'), 1, 'an imported night stays');

update public.nights set title = 'Played, renamed' where id = '00000000-0000-4000-8000-00000000e1b2';
select is((select title from public.nights where id = '00000000-0000-4000-8000-00000000e1b2'), 'Played, renamed', 'members can still edit a played night');

select * from finish();
rollback;
