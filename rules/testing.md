# Testing rules

## What every change must test

- A new or changed behaviour gets a test in the same commit. *Why: untested behaviour is what the next change breaks.*
- A bug fix starts with a test that fails without it. *Why: it proves the fix and stops the bug returning.*
- A server action is tested signed out, with bad ids, on a database error and for organization or role scoping (`lib/testing/fakeSupabase.ts`). *Why: anyone can call an action with any arguments.*
- Scoring, phase transitions, exports and delete rules are tested at their edges, not only the happy path. *Why: a mistake there changes a night's winner or loses data.*

## Edge-case checklist

- Empty, one item, many, and ties. *Why: ranking and list code usually fails at these.*
- Limits and one past them (21 questions per round, `MAX_SELECT_ALL`, 100-character answers). *Why: off-by-one errors live on the boundary.*
- Accents, non-Latin and right-to-left text, emoji. *Why: an ASCII-only pattern once erased non-Latin answers.*
- CSV cells starting with `=`, `+`, `-`, `@`, tab or return. *Why: spreadsheets run them as formulas.*
- `null`, `undefined`, wrong types and oversized payloads. *Why: players can reach the database functions directly.*
- Dates across month, year and leap-day boundaries. *Why: quiz dates are built from local calendar parts.*

## Where tests live

- Next to the file they test, as `name.test.ts(x)`. *Why: a missing test is easy to see.*
- Database tests in `supabase/tests/*.test.sql`: `begin; select plan(n); … select * from finish(); rollback;`. *Why: they never change real data.*
- The full-game end-to-end test is in `tests/e2e`; keep edge cases in unit tests. *Why: it is slow and needs a real project.*

## Database changes

- A new table, policy, grant or `security definer` function gets a pgTAP test showing another organization and `anon` can't read or change its rows. *Why: row level security is the only wall between organizations, and a fake client can't prove it.*
- Keep `plan(n)` equal to the number of checks. *Why: a mismatch fails the run.*

## Before committing

- `npx tsc --noEmit`, `pnpm lint`, `npx vitest run`; database tests run in CI (`pnpm test:db`). *Why: each catches what the others miss.*
