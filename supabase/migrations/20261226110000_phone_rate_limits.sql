-- Rate limits for the phone-side functions anyone can call with just a team token.
-- Until now only the writes (answer, flag, check-in) were limited. Reading the game, reading the
-- check-in and leaving a game could be called without limit, directly through the database API.
-- This adds the shared pieces: a token format check, and a per-token counter kept in a private table.

-- Tokens the app issues are 64 hex characters. Anything that isn't plausibly a token is rejected
-- before it touches a table, so junk input costs nothing and writes no rows.
create function private.is_team_token(candidate text)
returns boolean
language sql
immutable
set search_path = ''
as $$ select coalesce(candidate ~ '^[A-Za-z0-9_-]{8,128}$', false) $$;

revoke all on function private.is_team_token(text) from public, anon, authenticated;

-- One row per (kind of call, hashed token). Only a hash of the token is stored, never the token.
create table private.phone_rate_limits (
  bucket text not null,
  key_hash text not null,
  window_start timestamptz not null default now(),
  hits integer not null default 0,
  primary key (bucket, key_hash)
);
create index phone_rate_limits_window_idx on private.phone_rate_limits (window_start);
-- Row level security on and no policies: nobody but the functions below can read or write it.
alter table private.phone_rate_limits enable row level security;
revoke all on table private.phone_rate_limits from public, anon, authenticated;

-- Counts one call in the current minute for this token and kind of call, and raises TNP12 past
-- the limit. Raising means the caller's call is refused, so it never fails open. A lock per key
-- stops parallel calls all reading the same count.
create function private.throttle_phone(call_bucket text, team_token text, max_per_minute integer)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  hashed text := private.hash_token(team_token);
  used integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(call_bucket || ':' || hashed, 0));
  insert into private.phone_rate_limits as r (bucket, key_hash, window_start, hits)
  values (call_bucket, hashed, now(), 1)
  on conflict (bucket, key_hash) do update
    set hits = case when r.window_start < now() - interval '1 minute' then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - interval '1 minute' then now() else r.window_start end
  returning hits into used;
  -- Tidy as we go (about 1 call in 100) so unknown tokens can't pile rows up between nightly clean-ups.
  if random() < 0.01 then
    delete from private.phone_rate_limits where window_start < now() - interval '1 hour';
  end if;
  if used > max_per_minute then
    raise exception 'Slow down a moment, then try again.' using errcode = 'TNP12';
  end if;
end;
$$;

revoke all on function private.throttle_phone(text, text, integer) from public, anon, authenticated;

-- The nightly clean-up also clears the new counters.
create or replace function private.close_stale_games()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Read the phase before closing: an update's returning clause only sees the new values.
  with stale as (
    select id, night_id, org_id, phase = 'final' as finished
    from public.games
    where phase <> 'closed' and updated_at < now() - interval '12 hours'
    for update
  ), closed as (
    update public.games g
    set phase = 'closed', closed_at = now()
    from stale
    where g.id = stale.id
    returning stale.night_id, stale.org_id, stale.finished
  )
  update public.nights n
  set status = case when closed.finished then 'played' else 'draft' end
  from closed
  where n.id = closed.night_id and n.org_id = closed.org_id;

  delete from private.team_throttle where window_start < now() - interval '1 day';
  delete from private.invitation_sends where sent_at < now() - interval '2 days';
  delete from private.phone_rate_limits where window_start < now() - interval '1 day';
end;
$$;
