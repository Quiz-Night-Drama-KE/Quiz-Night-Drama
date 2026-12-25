-- Results are kept for good: the app is the venue's record of every quiz night, so team names, answers
-- and scores no longer go 90 days after a night closes. Only short-lived data is cleared:
--   - failed PIN attempts after a day (as before)
--   - rejection feedback for the AI after 2 years (as before)
--   - AI usage rows (public.ai_usage) after 90 days. The limits only look back 24 hours.
--   - invitations (public.invitations) nobody accepted, 30 days after they expired. They stop
--     working at expiry; sending limits are counted in private.invitation_sends, so this frees nothing.

create or replace function private.purge_expired_data()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.rejections where created_at < now() - interval '2 years';
  delete from private.pin_attempts where created_at < now() - interval '1 day';
  delete from public.ai_usage where created_at < now() - interval '90 days';
  delete from public.invitations where expires_at < now() - interval '30 days';
end;
$$;

revoke all on function private.purge_expired_data() from public, anon, authenticated;
