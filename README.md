# Quiz Night Drama

A host-led quiz night app. Hosts plan nights from their question history and AI help, then run the night from a phone: teams answer on their own phones, and a venue screen shows the questions and scores. It's multi-tenant from day one (every row has an `org_id`, protected by row-level security).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 with design tokens · shadcn on Base UI · Supabase (Postgres, Auth, Storage, Realtime, pg_cron) · Google Gemini (server only) · Sentry · Vitest · Playwright + axe

## Getting started

```bash
pnpm install
cp .env.example .env        # fill in Supabase and Gemini keys (see .env.example for every variable)
pnpm exec supabase db push --remote="$SUPABASE_DB_URL"   # apply migrations in supabase/migrations
pnpm dev                    # http://localhost:3000
```

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build && pnpm start` | Production build |
| `pnpm typecheck` | Type check |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit and component tests (Vitest) |
| `pnpm test:db` | Database tests (pgTAP) against a local Supabase (`pnpm exec supabase start`, needs Docker) |
| `pnpm test:e2e` | End-to-end and accessibility tests (Playwright + axe). `public-pages` needs nothing; `full-game` needs `E2E_HOST_EMAIL` / `E2E_HOST_PASSWORD`, a dedicated test host with its own organization. In CI it runs against the separate quiz-night-test Supabase project |

## Project structure

```text
app/                 routes: (auth), (app) host pages, (play) team phones, (screen) venue screen, (legal), api/
components/ui/       design-system components (shadcn on Base UI, restyled)
components/icons.tsx all icons (Phosphor)
features/<area>/     UI, hooks and server actions per feature
lib/<domain>/        pure logic and server helpers, with unit tests
styles/tokens/       design tokens
supabase/migrations/ schema, RLS policies, database functions, cron jobs
tests/e2e/           Playwright flows with axe checks
```

## Data protection

Results (team names, answers and scores) are kept for good. A daily database job clears only short-lived data: AI usage rows after 90 days and invitations 30 days after they expire. Owners and admins can delete their organization from Account settings. See `/privacy` and `/terms`; both are drafts pending legal review.

## Hosting

The app is hosted in two places:

| Where | What runs there |
| --- | --- |
| **Vercel** | The Next.js app: pages, server actions, `app/api/*` route handlers and `proxy.ts`. All server code in this repo runs as Vercel functions. |
| **Supabase (cloud project)** | Postgres with the RLS policies, Auth, Storage, Realtime, and the `pg_cron` jobs (such as the daily clean-up). Migrations are applied by CI. |
| **Google Gemini** | An external API, called only from server code on Vercel. |

### Before going to production

1. **Supabase project**: use the Pro plan, because free projects pause when inactive. Pick the same region as the Vercel functions (Vercel → Settings → Functions → Region), so queries don't add cross-region latency.
2. **Email**: the built-in Supabase mailer is rate-limited and for development only. Set up custom SMTP (for example Resend, Postmark or SES) in Supabase → Authentication → SMTP Settings, and upload the templates in `supabase/templates/`.
3. **Auth URLs**: in Supabase → Authentication → URL Configuration, set the production Site URL and add the redirect URLs, including `/auth/confirm`. Add the Google client ID and secret under Providers → Google.
4. **Vercel environment variables**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`. Never prefix the secret key or the Gemini key with `NEXT_PUBLIC_`.
5. **Sign-up protection** (Supabase → Authentication):
   - Attack Protection → choose Cloudflare Turnstile and paste the Turnstile **secret** key. Sign-in, sign-up, password reset and the password change in Account settings then need a valid check.
   - Providers → Email → confirm email on, minimum password length 8, password requirements "letters and digits" (matching the app's rules). The app checks new passwords against Have I Been Pwned itself (`lib/auth/leakedPassword.ts`), on any plan. On Supabase Pro, also turn on leaked-password protection there; the free plan doesn't have it.
6. **Security Advisor**: Supabase → Advisors → Security Advisor → Rerun linter after every production migration, and fix anything it lists as an error.
7. **Preview deployments**: point Preview at a separate staging Supabase project, not at production data.
8. **Deploy flow**: Vercel's git deploy is off for `main` (`vercel.json`); previews stay automatic. On every push to `main`, CI runs checks, then applies migrations (`migrate`), runs the full quiz night (`full-game`), and only then triggers the production deploy through a Vercel deploy hook (`deploy`). Migrations must stay compatible with the previous app version (expand, then contract); see `rules/operations.md`, which also covers backups and Sentry.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:

| Job | What it checks | When |
| --- | --- | --- |
| Type check, lint, unit tests, build | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` | Every PR and push |
| Dependency audit | `pnpm audit --prod --audit-level=high` fails on high or critical advisories | Every PR and push |
| Migrations and database tests | Applies every migration to a fresh local Supabase, then `pnpm test:db` (pgTAP, e.g. data retention) | Every PR and push |
| Public pages, accessibility, phone widths | Playwright + axe on sign-in, sign-up, join and legal pages, at desktop and 360px | Every PR and push |
| Full quiz night | A whole night with two team phones, as the test host, against the quiz-night-test Supabase project | Pushes to `main` and manual runs |
| Apply migrations to production | `supabase db push` over the Session pooler | Pushes to `main`, after the checks and database tests pass |
| Deploy production | Calls the Vercel deploy hook | Pushes to `main`, after migrations and the full quiz night pass |

Dependabot (`.github/dependabot.yml`) opens pull requests for security fixes and weekly updates, so they go through CI before merging.

### One-time setup on GitHub

1. **Secrets** (Settings → Secrets and variables → Actions → New repository secret):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
2. **Environment `e2e`** (Settings → Environments → New environment), with these secrets:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`: the **quiz-night-test** project's, never production's (human check off, Site URL `http://localhost:3000`)
   - `GEMINI_API_KEY`
   - `E2E_HOST_EMAIL`, `E2E_HOST_PASSWORD`: a **dedicated test account** that owns its **own test organization**, never a real host. The full-game test creates and deletes quiz nights in that account's organization.
   - Optionally add a required reviewer, so the full-game run waits for approval.
3. **Environment `production`**, with two secrets:
   - `SUPABASE_DB_URL`: production's Session pooler connection string (Connect → Session pooler), with the database password. GitHub's runners can't reach the direct IPv6 address.
   - `VERCEL_DEPLOY_HOOK_URL`: a deploy hook for the `main` branch (Vercel → Project Settings → Git → Deploy Hooks).
   - Add a required reviewer, so migrations and the deploy wait for approval.
4. **Branch protection** (Settings → Branches → Add rule for `main`):
   - Require a pull request before merging.
   - Require status checks to pass: the four jobs above that run on every PR (checks, audit, database, public pages).
   - Do not allow bypassing the rules.
5. **Dependabot alerts and security updates**: Settings → Code security → enable both.
6. **Vercel**: with the GitHub integration, every PR still gets a preview deployment. Production is deployed only by the CI `deploy` job; `vercel.json` turns off Vercel's automatic deploy of `main`.

Run the same checks locally before pushing: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
