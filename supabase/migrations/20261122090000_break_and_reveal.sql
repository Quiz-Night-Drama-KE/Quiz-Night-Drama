-- The break and the podium reveal.
-- After the last round the game moves to the final phase ("the break"). The host can then
-- reveal the podium one place at a time on the venue screen: 3 (2nd runner-up), 2 (1st
-- runner-up), 1 (the winner). Null means the break screen with no place revealed yet.
-- Grants and RLS are unchanged: hosts already update their own games.

alter table public.games
  add column reveal_step smallint check (reveal_step between 1 and 3);
