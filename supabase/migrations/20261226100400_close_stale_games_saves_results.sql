-- The nightly clean-up now saves a finished game's results the same way, instead of only marking the
-- night played. A game left unfinished sends its live night back to drafts.
create or replace function private.close_stale_games()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  stale record;
begin
  for stale in
    select id, night_id, org_id, phase
    from public.games
    where phase <> 'closed' and updated_at < now() - interval '12 hours'
  loop
    if stale.phase = 'final' then
      perform private.record_game_results(stale.id);
    else
      update public.games set phase = 'closed', closed_at = now() where id = stale.id;
      update public.nights set status = 'draft' where id = stale.night_id and org_id = stale.org_id and status = 'live';
    end if;
  end loop;

  delete from private.team_throttle where window_start < now() - interval '1 day';
  delete from private.invitation_sends where sent_at < now() - interval '2 days';
  -- Added by the phone rate limits migration, which may run before or after this one's branch merges.
  if to_regclass('private.phone_rate_limits') is not null then
    execute 'delete from private.phone_rate_limits where window_start < now() - interval ''1 hour''';
  end if;
end;
$$;
