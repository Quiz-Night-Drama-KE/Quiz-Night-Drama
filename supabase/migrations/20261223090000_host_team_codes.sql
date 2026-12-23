-- A host can look up a team's rejoin code, to read out to a team whose phone died mid-game,
-- and swap it for a new one if the code got around. The column stays unreadable to the API:
-- only these functions hand it out, and only to members of the game's organization.

create function public.host_team_code(target_team_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  found_team public.teams;
begin
  select t.* into found_team from public.teams t
  join public.games g on g.id = t.game_id
  where t.id = target_team_id and g.phase not in ('closed', 'final');
  if not found or not exists (
    select 1 from public.organization_members m
    where m.org_id = found_team.org_id and m.user_id = auth.uid()
  ) then
    return null;
  end if;
  return found_team.rejoin_code;
end;
$$;

-- The old code stops working; the team's current phone keeps playing (its token is untouched).
create function public.host_new_team_code(target_team_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_team public.teams;
  code text;
begin
  select t.* into found_team from public.teams t
  join public.games g on g.id = t.game_id
  where t.id = target_team_id and g.phase not in ('closed', 'final')
  for update of t;
  if not found or not exists (
    select 1 from public.organization_members m
    where m.org_id = found_team.org_id and m.user_id = auth.uid()
  ) then
    return null;
  end if;
  loop
    code := private.new_rejoin_code();
    exit when code <> coalesce(found_team.rejoin_code, '')
      and not exists (select 1 from public.teams t where t.game_id = found_team.game_id and t.rejoin_code = code);
  end loop;
  update public.teams set rejoin_code = code where id = found_team.id;
  return code;
end;
$$;

revoke execute on function public.host_team_code(uuid) from public, anon;
revoke execute on function public.host_new_team_code(uuid) from public, anon;
grant execute on function public.host_team_code(uuid) to authenticated;
grant execute on function public.host_new_team_code(uuid) to authenticated;
