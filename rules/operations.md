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
- Rollback: redeploy the previous Vercel deployment (instant). Migrations are forward-only, so ship a new migration to undo one. Why: Vercel rollback does not touch the database.

## Open items
1. No uptime monitor or alert rules (Sentry alerts, a health check URL). Someone must be told when the site is down.
2. Backups: confirm the Supabase plan's backup and point-in-time-recovery level, and do a test restore once. Not documented.
3. Minor updates available: `@google/genai` 3.12.0, `@sentry/nextjs` 11.29.0, `@supabase/supabase-js` 2.121.0.
4. `public/llms.txt` and the sitemap use the Vercel address until `NEXT_PUBLIC_SITE_URL` and the llms.txt links move to the custom domain.
5. The Sentry DSN is committed in `instrumentation-client.ts` (a DSN is public by design); consider moving it to an env var.
6. `lastModified` in the sitemap is the request time, not the real change date.
7. The full-game e2e job only runs on `main`; a broken flow is found after merge.
