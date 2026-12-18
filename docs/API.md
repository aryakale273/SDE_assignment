# API reference

Base URL: `/api` (in development the Vite dev server proxies `/api` to `http://localhost:5000`).

All request and response bodies are JSON. Every route except `/health`, `/auth/register` and `/auth/login` needs a token:

```
Authorization: Bearer <token>
```

Dates are calendar days. Send them as `YYYY-MM-DD`; responses return ISO timestamps at UTC midnight (`2026-12-24T00:00:00.000Z`).

## Error format

Every error has the same shape, so the client handles them in one place:

```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Due date must be a date like 2026-01-31",
    "details": [{ "field": "dueAt", "message": "Due date must be a date like 2026-01-31" }]
  }
}
```

| Status | `code` | When |
| --- | --- | --- |
| 400 | `BAD_REQUEST` | Validation failed, invalid id, malformed JSON. `details` lists each field. |
| 401 | `UNAUTHORIZED` | Missing, invalid or expired token; wrong email or password. |
| 404 | `NOT_FOUND` / `ROUTE_NOT_FOUND` | The record doesn't exist **or belongs to another user**, or the route doesn't exist. |
| 409 | `CONFLICT` | Duplicate name or email, item already lent out, loan already returned, deleting something still in use. |
| 429 | `RATE_LIMITED` | Too many sign-in or sign-up attempts. |
| 500 | `INTERNAL_ERROR` | Unexpected server error (details are logged, not sent). |

## Health

| Method | Path | Response |
| --- | --- | --- |
| GET | `/health` | `{ "status": "ok", "database": "connected" }` |

## Auth

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| POST | `/auth/register` | `{ name, email, password }` | `201 { token, user }` |
| POST | `/auth/login` | `{ email, password }` | `200 { token, user }` |
| GET | `/auth/me` | | `200 { user }` |

Rules: name 2 to 60 characters, valid email (stored lowercase, unique), password 8 to 72 characters (72 is bcrypt's input limit). Passwords are hashed with bcrypt and never returned.

## Items

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/items` | `?q=&category=&status=available\|lent` | `{ items: [Item & { activeLoan }] }` |
| POST | `/items` | `{ name, category?, notes? }` | `201 { item }` |
| GET | `/items/:id` | | `{ item, loans }` (history, newest first) |
| PATCH | `/items/:id` | any of `{ name, category, notes }` | `{ item }` |
| DELETE | `/items/:id` | | `204`, or `409` if it is lent out |

`category` is one of `book, tool, game, electronics, kitchen, clothing, other`. Names are unique per user, ignoring case. Deleting an item also deletes its loan history.

## People

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/people` | | `{ people: [Person & { stats }] }` |
| POST | `/people` | `{ name, contact?, notes? }` | `201 { person }` |
| GET | `/people/:id` | | `{ person, loans }` |
| PATCH | `/people/:id` | any of `{ name, contact, notes }` | `{ person }` |
| DELETE | `/people/:id` | | `204`, or `409` if they still have something |

`stats` is calculated by an aggregation pipeline:

```json
{ "total": 4, "active": 2, "overdue": 1, "returned": 2, "returnedOnTime": 1, "reliability": 50 }
```

`reliability` is `returnedOnTime / returned` as a percentage, or `null` before anything has been returned.

## Loans

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/loans` | `?status=active\|returned\|overdue&personId=&itemId=` | `{ loans }` |
| GET | `/loans/summary` | | `{ counts, active, recentReturns }` for the home screen |
| POST | `/loans` | see below | `201 { loan }` |
| PATCH | `/loans/:id/return` | `{ condition?, returnNote? }` | `{ loan }` |
| PATCH | `/loans/:id/extend` | `{ dueAt }` | `{ loan }` |

**Create a loan**

```json
{
  "itemId": "6b24…",
  "personId": "6b24…",
  "lentAt": "2026-12-18",
  "dueAt": "2027-01-01",
  "note": "For the trip"
}
```

Send either `personId` or `newPersonName` (not both). With `newPersonName`, an existing person with that name (any case) is reused, otherwise one is created. `lentAt` defaults to today.

Rules:

- The item and person must belong to you (otherwise `404`).
- `lentAt` can't be in the future. `dueAt` can't be before `lentAt`. A past `lentAt` is allowed, so you can log something you lent last week.
- The item must not already be lent out (`409`). A unique partial index in MongoDB also enforces this, so two requests sent at the same moment can't both succeed.

**Return**: `condition` is one of `good` (default), `worn`, `damaged`, `lost`. Returning an already returned loan gives `409`.

**Extend**: the new `dueAt` must be later than the current one and not in the past. Each extension increments `extensions`.

**Loan object**

```json
{
  "_id": "…",
  "item": { "_id": "…", "name": "Dune", "category": "book" },
  "person": { "_id": "…", "name": "Aarav Mehta", "contact": "aarav@example.com" },
  "status": "active",
  "lentAt": "2026-11-18T00:00:00.000Z",
  "dueAt": "2026-12-12T00:00:00.000Z",
  "returnedAt": null,
  "returnCondition": null,
  "note": "",
  "returnNote": "",
  "extensions": 0,
  "isOverdue": true
}
```

`isOverdue` is a virtual field calculated from the dates. It is never stored, so it can't go out of date.
