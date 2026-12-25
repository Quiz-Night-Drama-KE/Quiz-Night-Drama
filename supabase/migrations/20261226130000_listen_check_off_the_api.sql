-- The realtime check for game channels moves out of the public schema, so Supabase's REST API no longer
-- publishes it and nobody can call it directly. The realtime policy keeps working: it holds the function by
-- reference, not by name, and phones (anon) can still run it while realtime checks a subscription.
create schema realtime_checks;
revoke all on schema realtime_checks from public;
grant usage on schema realtime_checks to anon, authenticated;

alter function public.can_listen_to_game(text) set schema realtime_checks;
