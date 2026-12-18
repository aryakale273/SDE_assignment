# Architecture and design decisions

This document explains how Boomerang is put together and why. It is meant to be read alongside the code.

## High-level view

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages and components]
    Ctx[Contexts: Auth, Ledger, Toast]
    Http[api/http.js fetch wrapper]
    UI --> Ctx
    UI --> Http
  end

  subgraph Server[Node + Express]
    MW[helmet, cors, json, rate limit]
    Routes[routes/*]
    Val[validate: Zod]
    Auth[requireAuth: JWT]
    Ctrl[controllers/*]
    Svc[services/*: business rules]
    Err[errorHandler]
    MW --> Routes --> Auth --> Val --> Ctrl --> Svc
    Ctrl -. throws .-> Err
    Svc -. throws .-> Err
  end

  DB[(MongoDB: users, items, people, loans)]

  Http -- "JSON over /api" --> MW
  Svc --> DB
  Ctrl --> DB
```

## Folder structure

```
server/
  src/
    app.js              builds the Express app (used by server.js and by tests)
    server.js           connects to MongoDB and starts listening
    config/             env.js (reads and checks env vars), db.js (connect, sync indexes)
    models/             Mongoose schemas: User, Item, Person, Loan
    validators/         Zod schemas for every request body / query / params
    middleware/         auth.js (JWT), validate.js (Zod), errorHandler.js
    routes/             URL → middleware → controller wiring
    controllers/        read the request, call the model or service, send the response
    services/           loan.service.js (lending rules), person.service.js (stats aggregation)
    utils/              AppError, date helpers
  scripts/              seed.js, demo.js (in-memory MongoDB), seedData.js
  tests/                integration tests (Supertest + in-memory MongoDB)

client/
  src/
    api/                http.js (fetch wrapper, ApiError), index.js (one function per endpoint)
    context/            AuthContext, LedgerContext (refresh + lend dialog), ToastContext
    hooks/              useApi (load data and reload on refresh), useDocumentTitle
    components/         reusable UI: LoanCard, Stamp, dialogs, Field, Button, Layout…
    pages/              one file per route
    styles/             tokens.css (design tokens), global.css
    utils/              dates, validation, categories, plural

e2e/                    Playwright tests that drive the real app in Chrome
```

## Data model

```mermaid
erDiagram
  USER ||--o{ ITEM : owns
  USER ||--o{ PERSON : "lends to"
  USER ||--o{ LOAN : records
  ITEM ||--o{ LOAN : "is lent in"
  PERSON ||--o{ LOAN : borrows

  USER { string name string email string password_hash }
  ITEM { ObjectId owner string name string category string notes }
  PERSON { ObjectId owner string name string contact string notes }
  LOAN { ObjectId owner ObjectId item ObjectId person string status date lentAt date dueAt date returnedAt string returnCondition int extensions }
```

- **Loan is the centre.** An item is "lent out" when it has a loan with `status: 'active'`. Returning a loan sets `status: 'returned'` and keeps it as history. There is no `isLent` flag on Item, so the two can never disagree.
- **Every document has an `owner`.** Every query filters by `owner: req.user._id`. Asking for someone else's record gives `404`, not `403`, so you can't tell whether an id exists.
- **Overdue is calculated, not stored.** A stored `overdue` flag would need a background job to flip it at midnight. Instead it comes from `dueAt` and today's date: a Mongoose virtual (`isOverdue`) on the server and `daysUntil()` on the client.

### Indexes

| Collection | Index | Why |
| --- | --- | --- |
| users | `email` unique | one account per email |
| items | `{ owner, name }` unique, case-insensitive collation | no duplicate "Dune" and "dune" for the same user |
| people | `{ owner, name }` unique, case-insensitive collation | same, for people |
| loans | `{ item }` unique **where `status: 'active'`** (partial index) | the main business rule: an item can only be out once |
| loans | `{ owner, status, dueAt }` | the ledger query: "my active loans sorted by due date" |

## Request walkthrough: lending an item

1. The user fills in the Lend dialog. `validateLend()` checks the same rules as the server, so mistakes show up instantly without a request.
2. `loansApi.create()` → `request()` in `api/http.js` adds the `Authorization` header and sends `POST /api/loans`.
3. Express runs `helmet`, `cors`, `express.json`, then `requireAuth`, which verifies the JWT and loads `req.user`.
4. `validate(createLoanSchema)` parses the body with Zod. Strings are trimmed, `"2026-12-24"` becomes a `Date`, and exactly one of `personId` / `newPersonName` must be present. Invalid input stops here with a `400` that lists each field.
5. `loans.controller.createLoan` calls `loan.service.createLoan`, which:
   - loads the item **filtered by owner** (`404` if it isn't yours),
   - checks the dates (lent date not in the future, due date not before it),
   - checks the item isn't already out (`409`),
   - finds or creates the person,
   - creates the loan and populates `item` and `person` for the response.
6. If two requests pass the "already out" check at the same moment, the unique partial index rejects the second insert with MongoDB error `11000`. `errorHandler` turns that into a `409 "This item is already lent out."`. There's a test that fires three requests at once and expects exactly one `201`.
7. The client shows a toast and calls `refresh()` from `LedgerContext`. That bumps a version number, and every `useApi` hook on screen reloads its data.

## Key decisions and trade-offs

**Validation in two places.** Zod on the server is the source of truth: it protects the database whatever client is used. The client repeats the simple checks for instant feedback. Server errors come back with `details[].field`, which `ApiError.fieldErrors` maps onto the matching inputs, so even rules only the server knows (like a duplicate name) appear next to the right field.

**One error shape.** Controllers never build error responses by hand. They `throw AppError.notFound('Item')` and so on, and Express 5 sends both thrown errors and rejected promises to `errorHandler`. That handler also converts Mongoose `CastError` and `ValidationError`, duplicate-key errors and bad JSON into the same `{ error: { code, message, details } }` shape.

**Services only where there are rules.** Plain CRUD for items and people lives in controllers. Lending has real rules (dates, availability, find-or-create person, atomic return), so it lives in `loan.service.js`, where it is easy to read and test on its own.

**Atomic return.** `returnLoan` uses `findOneAndUpdate({ _id, owner, status: 'active' }, …)`. Two clicks on "Mark returned" can't both succeed, because once the first one runs the loan no longer matches `status: 'active'`.

**Stats in MongoDB.** `person.service.js` uses one aggregation (`$match` → `$lookup` loans → `$addFields` with `$filter`/`$size` → `$project`) to count active, overdue, returned and on-time loans per person, instead of loading every loan into Node. "On time" compares calendar days with `$dateTrunc`, so something returned late in the evening of the due day still counts as on time. (`$dateTrunc` needs MongoDB 5.0 or newer.)

**Item list: two queries joined in JavaScript.** `GET /items` loads the items and the user's active loans in two simple queries, then attaches each loan to its item with a `Map`. It's easy to follow and fast at personal scale. An aggregation with `$lookup` would be the next step for very large shelves.

**Dates as UTC calendar days.** The client sends `YYYY-MM-DD`, which JavaScript parses as UTC midnight. Comparing and formatting everything in UTC means "due 24 Dec" is the same day on the server and in the browser. The cost is described under Known limitations in the README.

**State management without a library.** The app has three pieces of shared state: the signed-in user (`AuthContext`), "data changed, please reload" plus the global Lend dialog (`LedgerContext`), and toasts (`ToastContext`). Everything else is local `useState` or comes from `useApi`. Redux or React Query would be more machinery than this app needs.

**Dialogs mount their form only while open.** `Dialog` renders its children only when `open` is true, so each form component (`ItemForm`, `LendForm`…) starts with fresh `useState` every time it opens. That avoids `useEffect` code to "reset the form when the dialog opens", which the React lint rules flag as an anti-pattern.

**Security basics.** bcrypt password hashing, `select: false` on the password field, JWT with expiry, the same error message for "no such user" and "wrong password", a rate limit on auth routes, `helmet` security headers, a CORS allow-list, a 100 kb JSON body limit, and regex-escaped search input.

## Design system

The visual language comes from the objects this problem is about: **library checkout cards and rubber stamps.**

- **Colour:** cool cardstock grey background (`#e7ecf1`), navy ink text (`#16223a`) and three stamp inks that always mean the same thing: blue `#2342c4` = out, red `#b8332a` = overdue or late, green `#1f7448` = returned on time. Amber marks "due within 3 days".
- **Type:** one family, Archivo, used at different widths. It is wide and heavy for headlines, normal for body text, and condensed for stamps.
- **Signature element:** the `Stamp` component, with a double border, a slight tilt and an SVG noise mask for an ink texture. When you mark something returned, a green RETURNED stamp lands on the card. That is the app's only decorative animation.
- **Structure:** loans are drawn as checkout cards with a punched hole and ruled rows. An item's history is a library book card with a red margin line and blank ruled lines. Lists are ledger-style tables, not stacks of cards.
- **Home screen:** instead of stat tiles, the headline is a sentence ("5 things are out with 4 people.") next to a strip with one block per item, coloured by where it is.
- **Accessibility:** labelled inputs with `aria-describedby` errors, a native `<dialog>` (focus trap, Esc to close), visible focus rings, a skip link, `aria-live` toasts, `prefers-reduced-motion` respected, and tables that stack on small screens.
