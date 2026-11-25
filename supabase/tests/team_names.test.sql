-- Team names: capitals, spaces and punctuation don't make a different name.
-- Runs in a transaction that is rolled back, so it never changes real data.
-- Paste into the Supabase SQL Editor: "Success. No rows returned" = every check passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

select is(private.team_name_key('Brainiacs'), 'brainiacs', 'a plain name');
select is(private.team_name_key(' Brain iacs! '), 'brainiacs', 'spaces and punctuation are ignored');
select is(private.team_name_key('The Titans'), private.team_name_key('the-titans'), 'capitalization and punctuation do not change the key');
select is(private.team_name_key('!!!'), '', 'a name with no letters or numbers has an empty key, which join_game refuses');

select * from finish(true);
rollback;
