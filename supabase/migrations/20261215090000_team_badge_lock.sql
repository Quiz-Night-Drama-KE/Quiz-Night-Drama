-- Two teams joining the same game at the same instant could both pick the same unused avatar and
-- colour, because neither saw the other's row yet. The badge trigger now takes a lock for that game
-- first, so joins to one game pick their badges one after another. Other games aren't held up.
create or replace function private.assign_team_badge()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  pick record;
begin
  if new.avatar is not null and new.colour is not null then
    return new;
  end if;
  -- Held until the join commits; each statement below then sees teams that joined just before.
  perform pg_advisory_xact_lock(hashtextextended('team_badge:' || new.game_id::text, 0));
  -- Prefer an avatar no team has yet, then a colour no team has, then any unused pair.
  select a.n as avatar, c.n as colour into pick
  from generate_series(0, 14) a(n)
  cross join generate_series(0, 7) c(n)
  where not exists (select 1 from public.teams t where t.game_id = new.game_id and t.avatar = a.n and t.colour = c.n)
  order by (select count(*) from public.teams t where t.game_id = new.game_id and t.avatar = a.n),
           (select count(*) from public.teams t where t.game_id = new.game_id and t.colour = c.n),
           random()
  limit 1;
  new.avatar := coalesce(pick.avatar, floor(random() * 15)::smallint);
  new.colour := coalesce(pick.colour, floor(random() * 8)::smallint);
  return new;
end;
$$;
