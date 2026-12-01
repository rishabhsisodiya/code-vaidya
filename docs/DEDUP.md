# Dedup: one root cause, one issue, one email

The same error can fire thousands of times: in a loop, in a crash-restart cycle under PM2, or on every page view. Without control, each one would create an issue and an email, flood the dashboard and use up the Resend cap.

**Rule:** *one root cause → one error group → one issue → one alert* (re-alerts only per PLAN.md §7).

All logic below lives once in `packages/shared` and is used by the agent, the browser snippet and the API. It must be pure and fully unit-tested.

## 1. Normalise
Before fingerprinting, replace variable parts of the message with placeholders:

| Pattern | Placeholder |
|---|---|
| UUIDs | `<uuid>` |
| Hex IDs and hashes (8+ hex chars), Mongo ObjectIds | `<hex>` |
| Emails | `<email>` |
| URLs: keep scheme, host and path shape; numeric or ID path segments become `<id>`; drop the query string | e.g. `https://api.x.in/orders/<id>` |
| ISO dates and timestamps | `<ts>` |
| IP addresses | `<ip>` |
| Numbers (including `5012ms`, `8812`) | `<n>` |
| Quoted strings longer than 20 characters | `<str>` |

Example: `DB timeout after 5012ms on order 8812` → `DB timeout after <n>ms on order <n>`.

## 2. Fingerprint
`fingerprint = sha256(source + "|" + errorType + "|" + normalisedMessage + "|" + topFrames)`, shortened to 16 hex characters.
- `source`: `pm2`, `systemd`, `browser`, `crash_loop`
- `errorType`: e.g. `TypeError`; `LogLine` for log lines without a stack
- `topFrames`: the top 3 **in-app** stack frames as `file:function`. **No line or column numbers**, which change on every deploy. Skip frames from `node_modules`, `node:internal`, bundler runtime and browser extensions. Strip hashes from bundle file names (`main.3f9a1c.js` → `main.js`).
- Log lines with no stack: fingerprint the normalised line only.
- A client can pass an explicit fingerprint to override this.

## 3. Throttle at the source (agent and browser snippet)
- The same fingerprint is sent at most **once per 30 s**; repeats in between only increase a local counter, which is sent with the next batch as `count`.
- Events go out in batches (every 5 s or 50 events), gzipped.
- **Crash loop:** if PM2 restarts the same process (or systemd restarts the same unit) 5+ times in 5 min, send **one** `crash_loop` event with the restart count, not one event per restart.
- The agent buffers to disk when offline (cap 10 MB, oldest dropped first).

## 4. Server side (Postgres, no Redis)
- `error_groups` has a unique index on (`project_id`, `fingerprint`). Ingest is one upsert: `count = count + :count`, `last_seen = now()`.
- Store full events only as a sample: the first 5 per group, then 1 in 100 (`events` table).
- **Per-project rate limit:** at most 600 events a minute per key; above that, return `429` and drop. One broken app can't overload the system.
- **Payload limits:** 256 KB per batch, 100 events per batch, 16 KB per message, 50 context lines.
- Ingest must not do slow work inline: validate (zod) → upsert → enqueue an `alert:evaluate` job (pg-boss, singleton key = group id) only when the group is new, crosses a spike threshold, or regresses.

## 5. Group lifecycle
```
new ──(opened in dashboard)──► seen ──► working ──► fixed
  │                                                   │
  │                                     occurs again ─┘─► regression: back to new, one email
  └──► snoozed (until a date) / ignored: counted silently, never alerted
```
- **Hourly baseline:** a rolling average of events per hour over the last 7 days, updated by a worker job every hour. The spike check uses it (PLAN.md §7).
- **Regression:** a `fixed` group that gets a new event goes back to `new`, gets a `regression` flag, and sends one email.

## 6. Filters (dropped before grouping)
- Browser: errors whose top frame is from a browser extension (`chrome-extension://`, `moz-extension://`), cross-origin `Script error.` with no stack, known bot user agents, and events from origins not on the project's allowlist.
- Agent: lines from PM2 itself, or systemd's own unit messages (`Started …`, `Stopping …`), that aren't errors; lines matching a project's ignore patterns.

## 7. Tests that must exist (P3)
- 1,000 identical events → 1 group with count 1,000 → 1 email
- The same error with different IDs, numbers and timestamps → the same fingerprint
- The same error after a deploy (line numbers and bundle hashes changed) → the same fingerprint
- A different top in-app frame → a different fingerprint
- A spike at 10× baseline and ≥ 50/h → exactly one extra email; a second spike within 6 h → none
- A fixed group that occurs again → reopens, one email
- A snoozed group → counted, no email
