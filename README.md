# Quiz Night Drama

A host-led pub quiz app. Hosts plan nights from their question history and AI help, then run the night from a phone: teams answer on their own phones, and a venue screen shows the questions and scores. It's multi-tenant from day one (every row has an `org_id`, protected by row-level security).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 with design tokens · shadcn on Base UI · Supabase (Postgres, Auth, Storage, Realtime, pg_cron) · OpenAI (server only) · Vitest · Playwright + axe

## Getting started

```bash
pnpm install
cp .env.example .env        # fill in Supabase and OpenAI keys
pnpm supabase db push       # apply migrations in supabase/migrations
pnpm dev                    # http://localhost:3000
```

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build && pnpm start` | Production build |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit and component tests (Vitest) |
| `pnpm exec playwright test` | End-to-end and accessibility tests (needs `E2E_HOST_EMAIL` / `E2E_HOST_PASSWORD`) |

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

Team names and answers are deleted 90 days after a night closes (a daily database job). Owners and admins can delete their organization from Account settings. See `/privacy` and `/terms`; both are drafts pending legal review.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:

| Job | What it checks | When |
| --- | --- | --- |
| Type check, lint, unit tests, build | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` | Every PR and push |
| Dependency audit | `pnpm audit --prod --audit-level=high` fails on high or critical advisories | Every PR and push |
| Migrations and database tests | Applies every migration to a fresh local Supabase, then `pnpm test:db` (pgTAP, e.g. data retention) | Every PR and push |
| Public pages, accessibility, phone widths | Playwright + axe on sign-in, sign-up, join and legal pages, at desktop and 360px | Every PR and push |
| Full quiz night | A whole night with two team phones, as the test host | Pushes to `main` and manual runs |

Dependabot (`.github/dependabot.yml`) opens pull requests for security fixes and weekly updates, so they go through CI before merging.

### One-time setup on GitHub

1. **Secrets** (Settings → Secrets and variables → Actions → New repository secret):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
2. **Environment `e2e`** (Settings → Environments → New environment), with these secrets:
   - `SUPABASE_SECRET_KEY`, `OPENAI_API_KEY`
   - `E2E_HOST_EMAIL`, `E2E_HOST_PASSWORD`: a **dedicated test account** that owns its **own test organization**, never a real host. The full-game test creates and deletes quiz nights in that account's organization.
   - Optionally add a required reviewer, so the full-game run waits for approval.
3. **Branch protection** (Settings → Branches → Add rule for `main`):
   - Require a pull request before merging.
   - Require status checks to pass: the four jobs above that run on every PR.
   - Do not allow bypassing the rules.
4. **Dependabot alerts and security updates**: Settings → Code security → enable both.
5. **Vercel**: with the GitHub integration, every PR gets a preview deployment; enable "Wait for checks" so production only deploys from `main` after CI passes.

Run the same checks locally before pushing: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
