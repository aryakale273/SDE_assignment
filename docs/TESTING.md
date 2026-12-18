# Testing

Boomerang is tested at three levels. All of them run without installing MongoDB: the API tests and the end-to-end tests start a throwaway in-memory MongoDB through `mongodb-memory-server`.

| Level | Tool | Where | Count | Command |
| --- | --- | --- | --- | --- |
| API integration | Vitest + Supertest + in-memory MongoDB | `server/tests` | 30 tests | `npm test --prefix server` |
| Frontend unit and component | Vitest + Testing Library (jsdom) | `client/src/**/*.test.*` | 17 tests | `npm test --prefix client` |
| End-to-end | Playwright (Chromium) | `e2e/tests` | 7 tests | `npm run test:e2e` |

GitHub Actions (`.github/workflows/ci.yml`) runs all three, plus lint and a production build, on every push and pull request.

## What is covered

### API (`server/tests`)

- **Auth:** registration hashes the password and never returns it; field-level validation errors; duplicate email gives `409`; login with right and wrong passwords; protected routes reject missing or invalid tokens; malformed JSON and unknown routes return JSON errors.
- **Items:** create, list, update, delete; input validation (empty name, unknown category, bad id); case-insensitive duplicate names; search, category and lent/available filters; regex characters in search are treated as plain text; an item that is out can't be deleted, and deleting removes its history; **users can't see or change each other's data**.
- **Lending:** lend to an existing or new person (reusing a person with the same name in any case); can't lend an item that is already out; **three simultaneous lend requests give exactly one `201` and two `409`s** (proves the unique partial index); date validation (format, impossible dates like 30 Feb, future lent date, due before lent); a past loan logged after its due date is overdue; a loan due today is not overdue yet; returning works once, then `409`; extend only moves forward and only for active loans; cross-user access is blocked; the summary counts are correct.
- **People:** CRUD and validation; stats and reliability checked against a hand-worked case (4 loans: 1 on time, 1 late, 1 overdue, 1 out → reliability 50%); reliability is `null` with no returns; can't delete someone who still has your things.
- **Date rules:** UTC day truncation, the overdue boundary, adding days across month ends.

### Frontend (`client/src`)

- `utils/dates.test.js`: days until due, plain-language due labels, colour tone, month boundaries, year display, "returned on the due day counts as on time".
- `utils/validation.test.js`: lend form rules (including "someone new" needs a name) and registration rules.
- `components/LoanCard.test.jsx`: renders item, borrower, note and links; overdue styling; hides the borrower row on the person page.
- `components/LendDialog.test.jsx` (with `fetch` mocked): shows errors and sends nothing when the form is empty; sends `newPersonName` (not `personId`) for someone new and shows the success toast; shows the server's `409` message.

### End-to-end (`e2e/tests`)

- Signed-out visitors are redirected to sign in.
- Register → sign out → wrong password shows an error → sign in.
- Registration form validation.
- **Full lending cycle:** add an item → lend it from the shelf to someone new with the "1 week" quick pick → the ledger says "1 thing is out with 1 person." → extend by 2 weeks (due in 21 days) → mark returned as "worn" → "Everything is home." → the item's history shows the condition → the People page shows 100% on time.
- The lend form blocks a due date before the lent date.
- An item that is out can't be deleted (the API's `409` message is shown in the dialog).
- Shelf filters (status in the URL, search).

## Manual checks

These were checked in Chrome at 1280 px and 390 px wide (some with a short Playwright script, since they don't belong in the regular test suite):

- [x] The demo account loads with overdue, due-soon and returned examples.
- [x] Lend dialog: item and person preselected when opened from an item or person page; the "Someone new…" field appears; quick due-date buttons; Esc and backdrop click close it.
- [x] "Mark returned" plays the stamp animation once, then the card leaves the list.
- [x] Item delete and person remove are blocked while something is out, with a clear message.
- [x] Refreshing a deep link (`/shelf/:id`) works in dev and in the single-server production build.
- [x] An expired or invalid token in `localStorage` signs the user out instead of showing broken pages.
- [x] With the API unreachable, the app shows "Can’t reach the server…" with a Try again button and keeps the saved session.
- [x] Keyboard only: skip link, visible focus, dialogs trap focus, radio cards are reachable.
- [x] No console errors on any screen; the Helmet CSP allows the built app and Google Fonts.

## Bugs found and fixed during development

| # | Symptom | Cause | Fix |
| --- | --- | --- | --- |
| 1 | Number column headers on People and "Recently back" were left-aligned while their values were right-aligned. | CSS specificity: `.table th { text-align: left }` (class + element) beat `.num { text-align: right }` (class only). | Qualified the helpers as `.table .num` and `.table .right` (`RuledTable.module.css`). |
| 2 | Small stamps such as "On time" were hard to read. | The SVG noise mask that fakes ink texture removed too many pixels at small sizes. | Softened the noise curve and turned the mask off for the small size (`Stamp.module.css`). |
| 3 | On a phone the header wrapped onto three rows. | The logo, "Lend something" and "Sign out" didn't fit in 390 px. | Smaller logo and a shorter "Lend" label on narrow screens. The accessible name stays "Lend something". |
| 4 | Lint warning: `setState` called inside `useEffect` in four dialogs. | Each dialog reset its form in an effect when it opened, which causes an extra render. | Split each dialog into a shell and a form that mounts only while open, so `useState` starts fresh. Same change made `useApi` work out `loading` instead of setting it in an effect. |
| 5 | E2E test couldn't find the "Due back" input. | Two elements had similar accessible names: the date input "Due back" and the quick-pick group "Due back in". Screen-reader users would hear the same confusion. | Renamed the group to "Quick due dates". |
| 6 | Repeated E2E runs against one demo server could start failing with `429`. | The auth rate limit (20 per 15 minutes) counted every test sign-up. | Made the limit configurable (`AUTH_RATE_LIMIT`). Demo mode raises it; the default stays strict. |
| 7 | Deprecation warning at startup from `express-rate-limit`. | Used the deprecated default import. | Switched to `import { rateLimit }`. |
| 8 | Extra gap above the first loan group on the home screen. | `.group:first-of-type` never matched, because the hero is also a `<section>`. | Replaced it with `.group + .group` spacing. |
| 9 | A short server outage signed users out and lost their session. | On startup `AuthContext` called `signOut` when `/auth/me` failed for **any** reason, including a network error. | Only a `401` signs the user out. Other failures show a "Can’t reach the server" screen with Try again (`status: 'unreachable'`). |

## Validating API responses by hand

With `npm run demo` running:

```bash
# health
curl -s localhost:5000/api/health

# sign in and keep the token
TOKEN=$(curl -s -X POST localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@boomerang.app","password":"boomerang123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

# home screen summary
curl -s localhost:5000/api/loans/summary -H "Authorization: Bearer $TOKEN" | head -c 400

# validation error
curl -s -X POST localhost:5000/api/items -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"name":"","category":"spaceship"}'
```
