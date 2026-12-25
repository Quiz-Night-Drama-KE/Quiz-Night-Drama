# Architectural rules

Keep these unless the decision is deliberately changed and recorded in [`../system-design.md`](../system-design.md).

## Data and access

- Every tenant table has `org_id`, RLS and composite foreign keys that include it. *One missed policy must not expose another organization.*
- Queries also filter by `host.orgId`. *RLS allows every organization a person belongs to.*
- Players get no table access; they act through token-checked `security definer` functions with an empty `search_path`. *Players are anonymous.*
- A new anonymous function needs an entry in `api_exposure.test.sql`. *Public reach is a deliberate choice.*
- Join, rejoin and AI allowance functions stay server-only. *Browsers could dodge or drain the limits.*
- Never write a secret key or team token where a browser can read or set it. *They are the whole credential.*

## Records

- Only draft nights can be deleted. *Played and imported nights are the record of results and of what venues have heard.*
- Lock a live night in the database. *The running game reads those rows.*
- One night per venue per date in an organization. *A second one is a mistake, and repeat tracking keys on the venue.*
- Reusing a question makes a copy with `copied_from`. *Past nights must not change under an edit.*
- Removing a question from a plan keeps approved originals in the library. *Work is not lost by rearranging.*

## Live game

- Change phase only through `advanceGame`, with a conditional update. *Double clicks and second tabs happen.*
- Realtime messages carry no data; broadcast from the database. *Access checks stay in the refetch, and no browser is relied on.*
- Keep polling as a backup. *Venue Wi-Fi drops.*
- Send a phone only what has been revealed. *Anything sent can be read.*
- Keep `pointsFor` and `private.answer_points` in step. *Screens and database must agree on scores.*

## AI

- Server only, schema-validated, claimed against limits before sending. *Cost and safety.*
- AI proposes; the host approves. *A wrong answer in the room cannot be taken back.*

## Code and delivery

- `lib/` never imports from `features/` or `app/`; features have no import cycles. *Domain logic stays testable and movable.*
- Never edit an applied migration; add one. *Production has already run it.*
- Migrations work with both the previous and new app. *CI and Vercel deploy separately.*
- Apply new migrations to the test project by hand. *CI only applies them to production.*
- Change retention or data collection together with the privacy policy. *The policy must stay true.*
- Call the place a "venue" and the event a "quiz night" in copy, prompts and emails. *The client's wording.*
