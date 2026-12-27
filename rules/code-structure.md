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
- Note the reason in a file's doc comment when something is kept unused on purpose (as `HostLandingPage` does). *Why: the next cleanup leaves it alone.*
- Search `lib/` and `components/ui` before writing a helper. Shared ones include `lib/format/plural`, `lib/format/pin` and `formatDay`/`toIsoDate` in `lib/nights/dates`. *Why: copies drift apart.*

## When to extract

- Move something to `lib/` or `components/` when a second feature needs it, not before. *Why: one caller doesn't show what the abstraction should be.*
- Keep look-alikes apart when they behave differently (venue and phone confetti). *Why: a shared version full of flags is harder than two small ones.*

## Comments

- Use `/** */` to explain why or intent; don't restate the code. *Why: restatements go stale and mislead.*
- Update or remove a comment in the same change that makes it wrong. *Why: a wrong comment is worse than none.*
