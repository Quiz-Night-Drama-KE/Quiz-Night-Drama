# Privacy and security rules

## Legal pages

- Adding or removing a third party: update the providers table in `app/(legal)/privacy/page.tsx`. Why: the Data Protection Act requires us to say who receives data.
- Adding a cookie, localStorage, sessionStorage or cache key: list it in `app/(legal)/cookies/page.tsx`. Why: the page claims to be complete.
- Adding a stored personal field or sending new data to the AI: update "What we collect" or "AI features". Why: collection must be declared.
- Adding a table with personal data: decide its retention, delete it in a migration job if time-limited, and add it to the retention table. Why: data is kept only as long as stated.
- A non-essential cookie or analytics tool needs consent before it loads, and a policy change. Why: today there is no banner because nothing needs one.
- Change the "Last updated" date with any change in substance. Why: readers rely on it.
- Keep unknown client details as `[bracketed placeholders]`; never invent them. Why: these pages are legal statements.

## Security

- Secrets are read only in `server-only` modules, never in `NEXT_PUBLIC_*`. Why: public variables ship to every browser.
- Every server action and route handler checks the signed-in person and their organization; RLS is the second line. Why: actions are public endpoints.
- A new anon-callable RPC needs a token or PIN check and a rate limit. Why: it can be called directly, bypassing the app.
- A new external origin is added narrowly to the CSP in `lib/http/securityHeaders.ts`. Why: the CSP is the guard against injected content.
- Sentry keeps `userInfo`, request bodies and session replay off. Why: the Privacy Policy says screens aren't recorded.
