# Code structure rules

## Size

- Split a component over ~200 lines and any other file over ~250, along natural seams (sub-components, hooks, pure helpers). *Why: a file that fits on a few screens can be reviewed and changed safely.*
- Generated files (`lib/database.types.ts`), static copy pages and test files are exempt. *Why: splitting them adds navigation without making anything clearer.*

## Where things go

- `features/<domain>/` holds one product area; past ~15 files, group into area subfolders by what a file is part of, never `components/`, `hooks/` or `utils/`. *Why: a change to one screen then stays in one folder.*
- Files shared by a whole feature (`queries.ts`, `types.ts`, `schema.ts`) stay at its root; tests sit beside the file they test. *Why: you find them without searching.*
- Components are PascalCase, other files camelCase, `components/ui` kebab-case. *Why: the name says what a file is.*
- `lib/` never imports from `features/` or `app/`, and features never import each other in cycles. *Why: shared logic stays reusable and testable.*

## Dead and duplicate code

- Delete unused exports, files and parameters, including ones only a test still uses. *Why: dead code is read, maintained and, for server actions, callable by anyone.*
- `features/landing/host/HostLandingPage.tsx` is unused on purpose, for when the app is sold to other hosts. Leave it. *Why: the next cleanup would delete it.*
- Search `lib/` and `components/ui` before writing a helper. Shared ones include `lib/format/plural`, `lib/format/pin` and `formatDay`/`toIsoDate` in `lib/nights/dates`. *Why: copies drift apart.*

## When to extract

- Move something to `lib/` or `components/` when a second feature needs it, not before. *Why: one caller doesn't show what the abstraction should be.*
- Keep look-alikes apart when they behave differently (venue and phone confetti). *Why: a shared version full of flags is harder than two small ones.*

## Comments

- Don't write comments in TypeScript. Say it with a name, a type or a test. *Why: comments go stale, nobody reads them, and they make a shortcut look justified.*
- The one exception is a fact from outside this codebase (a browser, library or service quirk) that a name or test can't carry: one line, starting `// fact:`. *Why: without it, someone simplifies the code and the bug returns.*
- Never use a comment, a rule file or a lint exemption to justify a quick fix. Fix it, or tell the project owner. *Why: a written excuse spreads.*
- Lint enforces this: other comments and inline `eslint-disable` fail. Exemptions live in `eslint.config.mjs`, and adding one needs the project owner's approval. *Why: one short list can be reviewed.*

## Timers

- No new `setTimeout` or `setInterval` outside the files listed in `eslint.config.mjs`; adding one needs the project owner's approval. *Why: scattered timers slow the app and hide ordering bugs.*
