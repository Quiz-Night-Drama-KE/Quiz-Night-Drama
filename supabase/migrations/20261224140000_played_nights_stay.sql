-- Played nights (run in the app or imported) are the record of what happened: results, answers and
-- the questions venues have already heard. Members may delete only draft nights. Deletes that cascade
-- from removing an organization or account don't go through these policies, so they still clear everything.

drop policy "Members manage their organization's nights" on public.nights;

create policy "Members read their organization's nights"
  on public.nights for select to authenticated
  using (org_id in (select private.user_org_ids()));

create policy "Members add nights to their organization"
  on public.nights for insert to authenticated
  with check (org_id in (select private.user_org_ids()));

create policy "Members edit their organization's nights"
  on public.nights for update to authenticated
  using (org_id in (select private.user_org_ids()))
  with check (org_id in (select private.user_org_ids()));

create policy "Members delete their organization's draft nights"
  on public.nights for delete to authenticated
  using (org_id in (select private.user_org_ids()) and status = 'draft');
