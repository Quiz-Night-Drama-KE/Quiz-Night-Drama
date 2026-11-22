-- Leaving a game removes the team, so its name disappears from the venue screen and frees the name.
-- Teams can only leave before questions start (the phone hides Leave game after that),
-- so a team that has answered anything is never deleted.
create function public.leave_game(team_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me record;
begin
  select * into me from private.team_for_token(team_token);
  if not found then
    return;
  end if;
  delete from public.teams t
  using public.games g
  where t.id = me.team_id
    and g.id = t.game_id
    and g.phase = 'lobby'
    and not exists (select 1 from public.answers a where a.team_id = t.id);
end;
$$;

revoke execute on function public.leave_game(text) from public;
grant execute on function public.leave_game(text) to anon, authenticated;
