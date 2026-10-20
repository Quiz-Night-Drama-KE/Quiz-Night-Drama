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
