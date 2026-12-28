# Operations rules

Standing rules for errors, logging, SEO, dependencies and environment. Each has a one-line why.

## Error handling

- Server actions return `{ error: "friendly message" }` for expected failures and never throw them. Why: a thrown error shows the error page and loses the host's form state.
- Every route group keeps its own `error.tsx` (root, `(app)`, `(screen)`, `(play)`) built on `ErrorState`, plus `app/not-found.tsx` and `app/global-error.tsx`. Why: each audience (host, venue screen, team phone) needs different wording and a way back.
- Error pages say what is safe and what to do, and show the digest. Why: support can find the matching log line.
- Sentry reports errors on production only (`instrumentation*.ts`, `sentry.*.config.ts`); expected errors are filtered in `lib/monitoring`. Why: dev noise hides real incidents.

## Logging (no personal data)

- `console.error("What failed", error.code, error.message)` with a short context string. Why: searchable in Vercel logs.
- Never log emails, names, team names, PINs, answers, tokens or whole request bodies. Sentry keeps `dataCollection.userInfo` off and no session replay. Why: players are the public, many of them casual.

## SEO for public pages

- Public pages are listed in `PUBLIC_PATHS` (`lib/site/seo.ts`): `/`, `/login`, `/join`, `/privacy`, `/terms`. Each uses `publicPageMetadata` (title, canonical, Open Graph). Why: one list drives the sitemap, the metadata and the noindex rule.
- Every other path gets `X-Robots-Tag: noindex` from `proxy.ts`; `robots.ts` only blocks `/api/`. Why: a crawler must be able to read the noindex, and a Disallow list would advertise private paths.
- A new public page: add it to `PUBLIC_PATHS`, give it `publicPageMetadata`, and update `public/llms.txt`. Why: otherwise it is invisible or noindexed.
- Set `NEXT_PUBLIC_SITE_URL` when the custom domain goes live. Why: canonicals and the sitemap would still name the Vercel address.
- Public copy and structured data never link to a personal portfolio or show personal contact details. Why: this is the client's product.

## Dates and time

- Quiz nights are calendar dates (`YYYY-MM-DD`), shown at noon with `en-GB` so no timezone shifts the day. Why: a date must never move a day between server and phone.
- Anything that needs "today" on the server uses `todayInNairobi()` (`lib/nights/dates.ts`), never `toISOString()`. Why: Vercel runs in UTC, three hours behind Nairobi.

## Dependencies

- CI runs `pnpm audit --prod --audit-level=high`; run `pnpm audit --prod` and `pnpm outdated --prod` before each release. Why: moderate advisories do not fail CI.
- Apply patch and minor bumps through Dependabot or lockfile-only updates; majors need their own change and a full test run. Why: small steps are easy to roll back.
- No new dependency without a reason written in the commit. Why: each one is attack surface and bundle weight.

## Environment variables

- `.env.example` lists every name, never values; update it in the same commit that reads a new variable. Why: a missing variable otherwise fails only in production.
- `NEXT_PUBLIC_*` values are public. Secrets (`SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `SENTRY_AUTH_TOKEN`, `SUPABASE_DB_URL`) live only in Vercel and GitHub environments. Why: the browser bundle exposes anything with that prefix.

## CI and releases

- Every job has a timeout, installs with `--frozen-lockfile` and caches pnpm; migrations run only from `main` through the `production` environment. Why: a stuck job or a surprise lockfile change should fail fast.
- Vercel's git deploy is off for `main` (`vercel.json`). Production deploys only from the CI `deploy` job (Vercel deploy hook in the `production` environment secret `VERCEL_DEPLOY_HOOK_URL`), after `migrate` and `full-game` pass. Previews stay automatic. Why: Vercel used to ship new code on push while migrations ran later, and the app queried columns that did not exist yet.
- Migrations must be backwards compatible with the previous app version: expand, then contract. Add columns, tables and functions in one release; stop using the old ones in the next; drop them in a third. Never rename or drop something the live code still reads. Why: migrations land just before the new code, and a rollback runs old code on the new schema.
- Rollback: redeploy the previous Vercel deployment (instant). Migrations are forward-only, so ship a new migration to undo one. Why: Vercel rollback does not touch the database.

## Backups and restore (Supabase)

- Plan: Free has no backups. Pro keeps daily backups for 7 days. Point-in-time recovery (PITR) is a paid add-on (restore to any second, 7 days or more); turn it on for production, because the product's promise is to keep nights data. Confirm the current plan in Dashboard → Database → Backups.
- Backups cover the database (including Auth users). They do not cover Storage files or project settings (Auth config, SMTP, Turnstile); keep those listed in the README. Why: a restore must be repeatable by someone who was not there.
- Restore in place: Database → Backups → pick a daily backup or a PITR time → Restore. The project is down while it runs and anything after that time is lost.
- Restore to a new project (safer, and the drill): create a project in the same region, restore the backup into it (Supabase's "Restore to a new project" in Backups, or `pg_dump` from the old and `psql` into the new), re-apply settings, then point `NEXT_PUBLIC_SUPABASE_URL`, the keys and `SUPABASE_DB_URL` at it in Vercel and GitHub, and redeploy.
- Monthly drill: restore the latest backup to a throwaway project, check row counts for `nights`, `rounds`, `questions` and `results` against production, sign in, open a played night, then delete the project. Write the date and result in the operations log. Why: an untested backup is a hope.
- Never run a destructive migration without a fresh backup (or PITR timestamp) noted in the pull request.
- Keep the `slide-images` Storage bucket, with `logo-white-v2.png` and `wordmark.png` at the bucket root: the auth email templates in `supabase/templates/` load the first, emails already sent load the second, and backups don't cover Storage. The bucket's name is from the removed info slides; the comment in `20261227100000_remove_info_slides.sql` saying it goes later is out of date. Why: deleting it breaks the logo in every sign-up, invite and reset email.

## Sentry

- Release tracking: each deploy sets a release from the commit SHA (`VERCEL_GIT_COMMIT_SHA`; the deploy-hook build still has it), so an issue shows the release that introduced it. Check Sentry → Releases after the first hook deploy.
- Source maps: `SENTRY_AUTH_TOKEN` in Vercel (Production and Preview) uploads them at build; a stack trace pointing at minified code means the token is missing or expired.
- Alerts: at least (1) a new issue in production, (2) an issue regressing, (3) error count spiking, all to the owner's email. Add an uptime monitor on the home page. Why: otherwise nobody is told.
- Triage weekly: resolve with the fixing commit, or ignore with a reason. Errors from before a fix deploys (schema mismatch) resolve themselves.

## Open items

1. No uptime monitor or alert rules (Sentry alerts, a health check URL). Someone must be told when the site is down.
2. Backups: confirm the Supabase plan level, enable PITR, and run the first restore drill (see above).
3. Minor updates available: `@google/genai` 3.12.0, `@sentry/nextjs` 11.29.0, `@supabase/supabase-js` 2.121.0.
4. `public/llms.txt` and the sitemap use the Vercel address until `NEXT_PUBLIC_SITE_URL` and the llms.txt links move to the custom domain.
5. The Sentry DSN is committed in `instrumentation-client.ts` (a DSN is public by design); consider moving it to an env var.
6. `lastModified` in the sitemap is the request time, not the real change date.
7. The full-game e2e job only runs on `main`; a broken flow is found after merge.
