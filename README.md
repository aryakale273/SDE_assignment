# Boomerang

**A lending ledger for the things you lend to friends.** Keep track of what you lent, who has it, when it's due back and who actually returns things on time.

![Boomerang demo: lending an item, marking another returned, and viewing its history](docs/screenshots/demo.gif)

Built with **MongoDB, Express, React and Node.js** for the Frigga Cloud Software Developer Intern assessment.

---

## Contents

- [The problem](#the-problem)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [AI development experience](#ai-development-experience)
- [Known limitations](#known-limitations)
- [Project structure](#project-structure)

## The problem

Most people have lent a book, a drill or a board game and then forgotten who has it. Weeks later the item is gone, and asking around feels awkward because you aren't even sure who borrowed it.

Boomerang is a small personal ledger for that:

- **Your shelf:** the things you own and might lend.
- **Loans:** who borrowed what, when, and when it's due back.
- **People:** everyone you lend to, with an on-time return rate, so you know who to chase and who you can trust with the good camera.

## Features

**Core workflows**

| Workflow | What happens |
| --- | --- |
| Sign up / sign in | Account with a hashed password and a JWT session. Each user only ever sees their own data. |
| Add to your shelf | Name, category (book, tool, game, …) and notes. Duplicate names are blocked, ignoring case. |
| Lend something | Pick an item that's on the shelf, pick a person or type a new name, set the due date (with 1 week, 2 weeks or 1 month shortcuts) and add a note. |
| See what's out | The home screen sums it up in one sentence ("5 things are out with 4 people. 2 overdue, 2 due back this week.") and groups loans into **Overdue**, **Due in the next 7 days** and **Out for longer**. |
| Extend | Push a due date later (only forwards, never into the past). |
| Mark returned | Record the condition it came back in (good, worn, damaged, lost) and an optional note. A green RETURNED stamp lands on the card. |
| History | Each item has a "lending card" listing every borrower, with dates and late returns marked. Each person shows what they have now and what they've returned. |
| Reliability | Each person's on-time return rate, calculated with a MongoDB aggregation pipeline. |

**Rules the app enforces** (on the server, and repeated on the client for instant feedback)

- An item can't be lent while it's already out. This is guaranteed by a **unique partial index** in MongoDB, so it holds even for simultaneous requests.
- The lent date can't be in the future, and the due date can't be before the lent date.
- A loan can only be returned once. Only active loans can be extended.
- An item that's lent out can't be deleted, and a person who still has your things can't be removed.
- "Overdue" is worked out from the dates, never stored, so it can't go stale.

**Quality details:** Shelf search and filters live in the URL (shareable, and they survive a refresh). Errors explain what went wrong and how to fix it. Every screen has an empty state that offers the next step. Layouts are responsive down to phone width. Keyboard and screen-reader support: labelled fields, native `<dialog>`, a skip link and visible focus. Reduced motion is respected.

## Tech stack

| Layer | Technology | Why |
| --- | --- | --- |
| Database | **MongoDB** with **Mongoose 8** | Schemas, validation, indexes (including partial and case-insensitive unique indexes) and aggregation pipelines |
| API | **Node.js 20**, **Express 5** | Express 5 sends errors from async handlers to the error middleware automatically |
| Validation | **Zod** | One schema per request: parses, trims, converts types and reports errors per field |
| Auth | **JWT** (`jsonwebtoken`), **bcryptjs** | Stateless sessions, hashed passwords |
| Security | `helmet`, `cors` allow-list, `express-rate-limit` | Security headers, allowed origins, protection against password guessing |
| Frontend | **React 19**, **React Router 7**, **Vite** | Function components and hooks, URL-driven state, fast dev server |
| Styling | CSS Modules and design tokens (no UI kit) | A custom visual language, with component-scoped class names |
| Tests | **Vitest**, **Supertest**, **mongodb-memory-server**, **Testing Library**, **Playwright** | API, component and end-to-end tests, none of which need a MongoDB install |
| Tooling | oxlint (React and accessibility rules), GitHub Actions CI | Lint, tests and build on every push |

## Architecture

```mermaid
flowchart LR
  A[React app<br/>pages, components, contexts] -- "fetch /api/* + JWT" --> B
  subgraph B[Express API]
    direction TB
    R[routes] --> M[requireAuth<br/>validate Zod] --> C[controllers] --> S[services<br/>lending rules, stats]
    E[central error handler]
  end
  S --> D[(MongoDB<br/>users, items, people, loans)]
  C --> D
```

- **Backend layers:** `routes` (URL wiring) → `middleware` (auth, validation) → `controllers` (HTTP in and out) → `services` (business rules) → `models` (Mongoose). Errors are thrown as `AppError` and turned into one JSON shape by a single error handler.
- **Data model:** `User`, `Item`, `Person` and `Loan`. A **Loan** links an item and a person. Its `status` (`active` or `returned`) decides whether the item is out.
- **Frontend:** `api/` (fetch wrapper and endpoint functions), `context/` (auth, a shared "refresh" signal, toasts), `hooks/useApi` (data loading), `components/` and `pages/`.

Full details, the data model diagram, a step-by-step walkthrough of one request and the design decisions are in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**. Every endpoint is documented in **[docs/API.md](docs/API.md)**.

## Getting started

### Prerequisites

- **Node.js 20+** and npm
- **MongoDB 5.0+** (local or a free MongoDB Atlas cluster). *Optional:* the demo mode below doesn't need it.

### 1. Install

```bash
git clone <this-repo-url> boomerang
cd boomerang
npm run install:all      # installs root, server, client and e2e dependencies
```

### 2a. Quick demo (no MongoDB needed)

```bash
npm run demo
```

This starts the API on **http://localhost:5000** with an in-memory MongoDB and sample data, and the React app on **http://localhost:5173**. On the sign-in page, click **"Fill in the demo account"** or use:

```
Email:    demo@boomerang.app
Password: boomerang123
```

The demo data is relative to today, so there are always overdue, due-soon and returned examples. Nothing is saved when you stop it (Ctrl+C).

### 2b. Run with your own MongoDB

```bash
cp server/.env.example server/.env
# edit server/.env: set MONGO_URI (local or Atlas) and a long random JWT_SECRET

npm run seed             # optional: create the demo account with sample data
npm run dev              # API on :5000 (auto-restarts) + React on :5173
```

Environment variables (`server/.env`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGO_URI` | none (required) | MongoDB connection string |
| `JWT_SECRET` | none (required) | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `PORT` | `5000` | API port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origins (comma-separated) |
| `AUTH_RATE_LIMIT` | `20` | Sign-in / sign-up attempts per IP per 15 minutes |
| `CLIENT_DIST` | empty | Path to `client/dist` so the API also serves the React build |

### 3. Production build (single server)

```bash
npm run build                                    # builds client/dist
CLIENT_DIST=$PWD/client/dist NODE_ENV=production npm start
```

Express serves the API under `/api` and the React app for every other path, so a refresh on a deep link like `/shelf/123` still works.

### All scripts (from the repo root)

| Script | What it does |
| --- | --- |
| `npm run install:all` | Install every package |
| `npm run demo` | API with in-memory MongoDB and sample data, plus the React dev server |
| `npm run dev` | API (nodemon, uses `server/.env`) plus the React dev server |
| `npm run seed` | Recreate the demo account in the database in `MONGO_URI` |
| `npm test` | API and frontend tests |
| `npm run test:e2e` | Playwright browser tests (starts the servers itself) |
| `npm run lint` | Lint the frontend |
| `npm run build` / `npm start` | Production build / start the API |

## Testing

| Level | Tools | Tests |
| --- | --- | --- |
| API integration | Vitest, Supertest, in-memory MongoDB | **30**: auth, items, people, lending rules, a concurrency test, data isolation between users |
| Frontend unit and component | Vitest, Testing Library | **17**: date and validation helpers, LoanCard, Lend dialog (with mocked API) |
| End-to-end | Playwright (Chromium) | **7**: sign-up/sign-in, the full lend → extend → return → history cycle, validation, filters |

```bash
npm test                 # API + frontend
npm run test:e2e         # browser tests (first time: npm run install-browser --prefix e2e)
```

CI runs all of it on every push ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

**[docs/TESTING.md](docs/TESTING.md)** lists what each test covers, the manual checks, and **the bugs found and fixed during development** (with causes).

## Screenshots

| Home (ledger) | Shelf |
| --- | --- |
| ![Ledger](docs/screenshots/ledger.png) | ![Shelf](docs/screenshots/shelf.png) |
| **Item and its lending card** | **People and on-time rate** |
| ![Item](docs/screenshots/item.png) | ![People](docs/screenshots/people.png) |
| **Lend dialog with validation** | **Sign in** |
| ![Lend dialog](docs/screenshots/lend-validation.png) | ![Sign in](docs/screenshots/login.png) |

<p align="center"><img src="docs/screenshots/mobile.png" alt="Mobile layout" width="300"></p>

### Design notes

The visual language comes from the objects this problem is about: **library checkout cards and rubber stamps**. Loans are drawn as checkout cards with a punched hole and ruled lines. Due status is a tilted ink stamp whose colour always means the same thing: blue = out, amber = due soon, red = overdue or late, green = returned. An item's history is a library book card. The home screen leads with a plain sentence and a one-block-per-item strip instead of generic stat tiles. One typeface (Archivo) is used at different widths, and the only decorative animation is the stamp landing when something is returned. Details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#design-system).

## AI development experience

An AI coding assistant (**Code0, Claude Code**, Anthropic) was used during development, for planning, scaffolding, debugging and writing tests. Every change was checked by running the code: the automated tests, the API by hand with `curl`, and the UI through screenshots at desktop and phone widths. The five activities where it mattered most:

### 1. Designing the data model and the "one active loan per item" rule

- **How the AI helped:** compared storing an `isLent` flag on Item with deriving it from Loan. Suggested a **unique partial index** (`{ item: 1 }` where `status: 'active'`) so MongoDB itself rejects a second active loan, instead of relying only on a check in code that two simultaneous requests could both pass.
- **Verified:** wrote a test that sends three lend requests for the same item at the same time and checks the results are exactly `[201, 409, 409]` and that only one active loan exists in the database (`server/tests/loans.test.js`). Also checked that the duplicate-key error (`11000`) is turned into a readable `409` message rather than a `500`.
- **Outcome:** the main business rule is enforced by the database, and the app needs no separate "lent" flag that could get out of sync.

### 2. Building validation and consistent error handling for the API

- **How the AI helped:** set up Zod schemas per route, a `validate()` middleware that stores parsed values on `req.valid`, and one error handler that converts Mongoose `CastError` / `ValidationError`, duplicate keys and malformed JSON into a single `{ error: { code, message, details } }` shape.
- **Verified:** tests for invalid ids, impossible dates (`2026-02-30`), wrong date formats, an unknown category, empty bodies, malformed JSON and unknown routes, each checking the status code and message. Then checked by hand with `curl` against the running demo server.
- **Outcome:** controllers only handle the success path. The frontend maps `details[].field` straight onto the matching form inputs.

### 3. Writing the reliability aggregation pipeline

- **How the AI helped:** drafted the `$lookup` + `$filter` / `$size` pipeline that counts active, overdue, returned and on-time loans per person. It also pointed out that comparing raw timestamps would mark something returned on the evening of its due date as late, which `$dateTrunc` to the day avoids.
- **Verified:** worked out a case by hand (4 loans: on time, late, overdue, still out → 50%) and turned it into a test. Also checked the numbers shown for every seeded person against the seed data.
- **Outcome:** stats are calculated in the database in one query, with a clear definition of "on time".

### 4. Debugging UI problems found through screenshot review

- **How the AI helped:** reviewed headless-browser screenshots at 1360 px and 390 px and traced each problem to its cause. Misaligned table headers came from CSS specificity (`.table th` beating `.num`). Unreadable small stamps came from an SVG noise mask that was too strong. The header wrapped onto three rows on phones.
- **Verified:** took new screenshots after each fix and compared them. The fixes are recorded as bugs 1 to 3 in [docs/TESTING.md](docs/TESTING.md#bugs-found-and-fixed-during-development).
- **Outcome:** aligned tables, legible stamps and a one-row mobile header.

### 5. Testing workflows end-to-end and fixing what they exposed

- **How the AI helped:** wrote Playwright tests for the full lending cycle and a script for edge cases. These found two real issues: a session-handling bug, where a temporary network failure signed users out because any failed `/auth/me` call cleared the token, and an ambiguous accessible name ("Due back" vs "Due back in") that confused both the test and screen readers.
- **Verified:** simulated the API going down in the browser and confirmed the session is kept and a "Can't reach the server / Try again" screen appears. The full E2E suite (7 tests) passes, as do the 17 frontend and 30 API tests.
- **Outcome:** `AuthContext` now signs out only on a `401`. The quick-pick group is labelled "Quick due dates".

**Takeaway:** the assistant was most useful for comparing design options and for spotting problems in screenshots and test failures. Every suggestion was only accepted after a test or a visual check confirmed it.

## Known limitations

- **Dates are UTC calendar days.** Due dates are stored as UTC midnight and compared by UTC day, so the client and server always agree. For users far from UTC, "due today" may switch a few hours before or after local midnight.
- **Token in `localStorage`.** Simple and works across tabs, but readable by any script that manages to run on the page (XSS). An httpOnly cookie with CSRF protection would be safer. There are no refresh tokens, and signing out is client-side only (tokens expire after `JWT_EXPIRES_IN`).
- **No reminders.** Boomerang shows what's overdue but doesn't email or message anyone yet. A scheduled job that sends due-date reminders is the natural next feature.
- **Deleting removes history.** Deleting an item or person also deletes their loan history (there is no soft delete or undo).
- **No pagination.** Lists load in full, which is fine for a personal shelf but would need pagination for thousands of items.
- **No transactions.** Creating a loan with a new person is two writes. The unique indexes prevent inconsistent data, but a failure between the writes can leave a new person with no loan.
- **Fonts come from Google Fonts.** Offline, the app falls back to system fonts.
- **Demo mode is temporary.** `npm run demo` uses an in-memory database that is wiped on restart.

## Project structure

```
boomerang/
├── server/                 Express + MongoDB API
│   ├── src/
│   │   ├── app.js          Express app (exported for tests)
│   │   ├── server.js       entry point: connect DB, listen
│   │   ├── config/         env + database connection
│   │   ├── models/         User, Item, Person, Loan
│   │   ├── validators/     Zod schemas
│   │   ├── middleware/     auth, validate, errorHandler
│   │   ├── routes/         URL wiring
│   │   ├── controllers/    request → response
│   │   ├── services/       lending rules, people stats
│   │   └── utils/          AppError, dates
│   ├── scripts/            seed, demo (in-memory MongoDB)
│   └── tests/              API integration tests
├── client/                 React app (Vite)
│   └── src/
│       ├── api/            fetch wrapper + endpoints
│       ├── context/        Auth, Ledger (refresh + lend dialog), Toast
│       ├── hooks/          useApi, useDocumentTitle
│       ├── components/     LoanCard, Stamp, dialogs, Field, Layout, …
│       ├── pages/          Ledger, Shelf, Item, People, Person, Login, Register
│       ├── styles/         design tokens + global styles
│       └── utils/          dates, validation, categories
├── e2e/                    Playwright end-to-end tests
├── docs/                   architecture, API, testing, screenshots
└── .github/workflows/      CI
```

## License

[MIT](LICENSE)
