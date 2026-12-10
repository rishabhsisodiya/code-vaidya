# Code Vaidya — v1 Plan

Status: **approved for P0** · 2026-11-17 · updated 2026-11-30 (systemd log source added to v1, decision 15) · updated 2026-12-06 (after-v1 product features, §13) · updated 2026-12-07 (AI provider setting, decision 17; security scan pipeline and possible P12; selling to agencies parked, §13) · updated 2026-12-09 (read-only MCP server added to v1 as P4b, decision 18; performance tracing planned after v1, §13 #19) · source of truth for scope. If a decision changes, update this file in the same commit.
UI reference: `docs/prototype.html` · Dedup rules: `docs/DEDUP.md`

## 1. What v1 is
One console where Rishabh (Rirote Global) sees every client app he built:
- **Registry:** client, GitHub repo, live URLs, server, and the processes to watch (PM2 process names or systemd unit names), last deploy
- **App status:** URL checks, response time, expected keyword, SSL and domain expiry
- **Issue inbox per project:** server errors (PM2 or systemd), browser errors, downtime and client reports, grouped so that one root cause is one issue
- **Logs (§9):** the log lines just before each error, a live tail of any PM2 process or systemd service, and a search of the last 24 h. All of it is read from the client server on demand, never copied wholesale into Code Vaidya
- **Client reports:** an in-app "Report a problem" button (page replay, screenshot, optional screen recording) or a private report link
- **Email alerts to Rishabh only**, through Resend, following the alert policy in §7
- **Logging checker:** scans each repo for missing or weak logging, scores it, and opens draft PRs that add only logging (§8)
- **On demand:** push an issue to GitHub; "AI: likely cause" button
- **MCP server (read-only):** Claude Code can ask Code Vaidya about projects, issues and logs while working in a client's repo (decision 18, phase P4b)

## 2. Not in v1 (needs a new decision before building)
Multi-tenant SaaS, billing, **AI bug-fix PRs** (logging PRs are in; see §8), **central log storage** (no shipping of all log lines; see §9), Redis, Telegram, WhatsApp and Slack, client-facing emails and weekly reports, log sources other than PM2 and systemd (Docker, plain files, syslog), GitHub comment commands (`/fix` etc.), PM2 Plus, **an observability SDK inside client apps** (NestJS Observe / Telescope style request, query and trace capture; parked 2026-12-06 because it puts Code Vaidya code inside client code; on 2026-12-09 agreed as an after-v1 feature, §13 #19), and the after-v1 features in §13 (except the security scan, #16, which may join v1 as P12; see §10).
**Built for Rishabh's own clients first (decided 2026-12-07).** Selling to other agencies is parked until v1 runs on his client apps; the ideas kept for then are in §13 #18.
Every table keeps a `workspace_id` (one fixed workspace for now) so multi-tenant can be added later without a rewrite.

## 3. Decisions
| # | Topic | Decision |
|---|---|---|
| 1 | Users | Single user (Rishabh). Log in with GitHub OAuth, restricted to one allowed GitHub ID (`OWNER_GITHUB_ID`) |
| 2 | Alerts | Email only, to Rishabh, through Resend from `alerts@riroteglobal.com`. **One email per problem, not per occurrence**: see §7 |
| 3 | Email budget | Resend free plan: 100 a day, 3,000 a month, 1 verified domain. The app counts its own sends; at 80 a day it switches to digest-only, and at 95 it sends one "cap reached" email |
| 4 | Recording | Default: rrweb page replay of the last 60 s (works on phones, no permission prompt, inputs masked). Optional: real screen recording through `getDisplayMedia`, which only works on computers and asks the user's permission first |
| 5 | GitHub | A GitHub App on Rishabh's account. Permissions: issues (write), metadata (read), contents (write) and pull requests (write); the last two are needed for the logging PRs. Push an issue on a button click; when that GitHub issue is closed, mark the Code Vaidya issue fixed |
| 6 | AI | Claude, on demand only, with a monthly cap in config, through the AI provider setting (decision 17). Used for "likely cause" and for writing log lines in the logging PRs |
| 7 | Stack | Node 22 LTS, TypeScript strict, npm workspaces monorepo, NestJS + Prisma + PostgreSQL 17, Next.js (App Router) dashboard, zod, Vitest |
| 8 | Queue | **Postgres only (pg-boss)**, no Redis. Low volume (about 6–10 apps); one less service to run. Revisit if ingestion grows |
| 9 | Files | Cloudflare R2 for replays, screenshots and videos (MinIO locally), uploaded directly from the browser through pre-signed URLs |
| 10 | Name | **Code Vaidya**. Logo: `< >` with a heartbeat line where the slash would be, in turmeric (`docs/brand/`) |
| 11 | Logging PRs | **Scan runs automatically; a PR opens only on click** (an auto-PR setting can come later). PRs are draft, one rule per PR, add logging only and never change control flow |
| 12 | Logs | **Read on demand from the client server through the agent; not stored centrally.** The agent keeps one outbound WebSocket to Code Vaidya (no inbound ports) and accepts only three commands: `tail`, `search`, `stop` |
| 13 | IDs and tables (P0) | **UUID v7** for every `id` (`@default(uuid(7)) @db.Uuid`): time-ordered, native Postgres type, no extra dependency. Every table has `workspace_id`, `created_at`, `updated_at` (append-only tables like `audit_log` skip `updated_at`), snake_case names through `@@map`/`@map`, timestamps as `timestamptz` in UTC |
| 14 | Versions (P0) | NestJS 12 (ESM only, so every package is ESM), Prisma 7 with the `prisma-client` generator and the `@prisma/adapter-pg` driver adapter (Prisma 7 has no built-in engine), TypeScript 6.0 (typescript-eslint does not support 7 yet), Next.js 16, zod 4, Vitest 5, pg-boss 12. pg-boss queue names allow only letters, digits, `_ - . /`, so jobs are named like `system.heartbeat` |
| 15 | Log sources | **PM2 and systemd (journald), both in v1.** Each watched process has `source: pm2 \| systemd`. The agent has one `LogSource` interface (`tail`, `search`, `health`, error stream) with `Pm2Source` and `JournaldSource`; everything after it (scrubbing, dedup, WebSocket, limits, dashboard) is shared. journald is read by spawning `journalctl` with fixed arguments and no shell, not through native bindings, so the agent stays pure JS. journald does not separate stdout from stderr, so systemd processes are filtered by **priority** (error, warning, all) instead of out/err; errors are found by content (stack traces, `Error:` lines) plus priority ≤ 3. Added 2026-11-30; first user is NimNim's `nimnim-server` |
| 16 | UI design | **Approved 2026-12-06; `docs/prototype.html` replaced.** Plain SaaS console with its own identity: (1) a client-first rail (clients, not features, are the navigation; each shows status, open count and a 24 h uptime strip; picking one scopes every view and hides project pickers); (2) one shared 24 h timeline on every view with outages, slow periods, errors, deploys and client reports as clickable marks; (3) answer-first headlines and a one-line story per issue. Warm paper + dark rail + turmeric, Bricolage Grotesque / Figtree / Geist Mono. No themed (medical) vocabulary. `apps/web` moves to these tokens when the next UI work starts |
| 17 | AI provider | **Decided 2026-12-07.** Every AI call goes through one interface chosen by `AI_PROVIDER`: **`claude-code` (default)**: the worker runs Rishabh's signed-in `claude` CLI headless (`claude -p`, JSON output), spawned with `shell: false`, fixed arguments, a timeout and **one job at a time**; when it works on a repo clone it gets **read-only tools only (Read, Grep, Glob)**, never edit, write or shell; cost is recorded as "plan" and the monthly cap counts runs. For Rishabh's own use only, locally and on his VPS. Reuse the CLI-calling pattern from TrialRun after checking it. **`anthropic`**: Claude API with a key; model per task in config (suggested Haiku 5.5 for likely cause and log text, Sonnet 5.5 for "deep analysis" and scans); tokens and cost recorded in `ai_analyses`. **`off`**: AI buttons shown disabled with the reason. Input is scrubbed (§11) before any provider sees it. When the plan's usage limit is hit, the job waits and the UI shows when it will retry. OpenAI or a local open model is not used in v1; either would be another `AI_PROVIDER` value and needs its own decision (new dependency) |
| 18 | MCP server | **Decided 2026-12-09.** Code Vaidya offers a **read-only** MCP server, built as phase P4b. Tools: list projects, list issues, get an issue with its context lines, search logs (through the agent, same limits and audit as the dashboard); slow endpoints and traces are added with §13 #19. It cannot change issues, open PRs or touch servers. Access is by a secret token that only Rishabh holds: stored hashed, revocable, every call audited. It makes no AI calls of its own; the AI is whatever client connects to it. Needs the official MCP TypeScript SDK (new runtime dependency, approved at the start of P4b) |

## 4. Infrastructure
- **Hosting:** Rishabh's VPS. Postgres runs in Docker; the API, worker and web app run under PM2; Nginx terminates TLS (Let's Encrypt). The scan and PR jobs run in throwaway Docker containers from P5.
- **Domain:** `codevaidya.riroteglobal.com` serves the dashboard, the `/v1` API, the agent WebSocket (`/agent`) and report links (`/r/<slug>`).
- **Repo:** `rishabhsisodiya/code-vaidya`, private. Commits are authored as Rishabh Sisodiya.

## 5. Architecture
```
Client server: codevaidya-agent (PM2 bus or journalctl -f)
   ├─ errors + 50 context lines ─► POST /v1/ingest/events ─┐
   └─ outbound WebSocket ◄──── tail / search / stop ───────┼─ API ◄── Dashboard "Logs" tab (owner only)
Client app: browser snippet (errors + report button) ─► POST /v1/ingest/* ─┤
Report link page ────────────────────────────────────► POST /v1/ingest/* ─┤
                                                                         ▼
                                       Postgres (upsert error_group, count++) ─► alert policy (§7) → email (Resend)
Checker job (every 2 min) ─► check_results ─► incidents ─► alert policy → email
Daily 9:00 IST job ─► digest email
Logging scan job (on push to main + weekly) ─► scan container ─► logging_findings + score
"Create logging PR" click ─► PR container: clone → AI writes log lines → lint/typecheck/test → diff guard → draft PR
Dashboard (Next.js) ─► API ─► "Push to GitHub" · "Ask AI" · "Create logging PR"
GitHub webhooks (issue closed, push to main, PR merged) ─► API
```
Dedup happens twice: in the agent and browser snippet (same fingerprint, sent at most once per 30 s, with a counter), and on the server (unique `project_id` + `fingerprint`, count increment). The fingerprint, normalise and scrub logic lives in `packages/shared` and is used by both. Details: `docs/DEDUP.md`.

## 6. Data model
| Table | Key fields |
|---|---|
| `workspaces` | one row for now |
| `projects` | name, client name, client contact, repo, branch, server label, watched processes (name + source `pm2`/`systemd`), notes, `report_slug`, keys (hashed) |
| `agents` | project, server label, agent version, processes seen (PM2 processes and systemd units), `connected` flag, last heartbeat, log health per source (PM2: logrotate installed, log folder size; systemd: journal persistent, journal disk usage vs `SystemMaxUse`, agent can read the journal) |
| `monitors` | project, URL, interval, expected status and keyword, slow threshold |
| `check_results` | monitor, ok, status code, ms, error; kept 30 days, then rolled up into daily uptime |
| `incidents` | monitor, kind (down, slow, flapping), started and ended, `last_alert_at`, `alert_count` |
| `cert_domain_status` | project, SSL expiry, domain expiry, last checked, `last_alert_at` |
| `error_groups` | project, fingerprint (unique per project), source (pm2/systemd/browser), title, count, first and last seen, status (new, seen, working, fixed, snoozed, ignored), `last_alert_at`, `alert_count`, hourly baseline, github issue number, deploy it started after |
| `events` | group, a sample of raw payloads (first 5, then 1 in 100), `context_lines` (up to 50 scrubbed lines before the error) |
| `log_sessions` | audit only: who, project, process, kind (tail/search), query, started and ended, lines sent. **No log content stored** |
| `client_reports` | project, reporter name, text, page URL, urgency, browser info, linked group, status |
| `attachments` | report, kind (replay, screenshot, video), R2 key, size, expires_at |
| `ai_analyses` | group or report, result text, tokens, cost |
| `logging_scans` | project, commit SHA, score 0–100, ran_at |
| `logging_findings` | scan, rule (L1–L10), file, line, severity, snippet, `fixable`, linked PR number, status (open, PR open, fixed, ignored) |
| `api_tokens` | name, token hash, last used, revoked at (MCP access, P4b) |
| `email_log` | type, subject, related group or incident, sent_at (for the daily cap and alert dedup) |
| `audit_log` | who, action, target, at |
| `app_meta` | key/value system facts per workspace, e.g. `worker.last_heartbeat` (P0) |

**Retention:** keep the latest 5 attachments per open issue (hard cap 90 days); delete them 14 days after the issue is fixed; manual delete at any time. Sampled events and context lines follow the same rule. Group counters and history are kept.

## 7. Alert policy: one email per problem, not per occurrence
**Rule:** an email goes out when something *changes state*, never for each repeat. Each alert type is idempotent: before sending, the worker checks `last_alert_at` on the group or incident.

Why: one error in a loop can fire 1,000 times an hour. That would use up the Resend free cap (100 a day) within minutes, block the next real alert, and train the owner to ignore alert emails.

| Situation | Email? |
|---|---|
| **New error group** (first time this fingerprint is seen) | Yes, once |
| Same error repeating | **No.** The count updates in the dashboard |
| **Spike:** the last hour has ≥ 10× the group's hourly baseline **and** ≥ 50 events | Yes. At most one spike email per group per 6 h |
| **Regression:** a group marked fixed occurs again | Yes, once, and the issue reopens |
| Still happening and not yet opened (status `new`) after 24 h | No separate email; listed at the top of the daily digest |
| Snoozed or ignored group | No (still counted) |
| **Site down** (2 failed checks in a row, about 2–4 min) | Yes, once |
| Still down after 1 h | One reminder. After that, nothing until recovery |
| **Back up** | Yes, with the downtime duration |
| **Flapping:** down/up more than 3 times in 30 min | One "flapping" email; further changes are merged into that incident until it stays stable for 30 min |
| Slow (over the threshold for 3 checks in a row) | Yes, once per incident |
| **Crash loop** (N restarts in M min: PM2 restart events, or systemd "restart counter is at N" / `NRestarts`) | Yes, once per loop |
| **Agent disconnected** for 10+ min | Yes, once; again when it reconnects |
| **Client report** | Yes, each one; at most 5 per hour per project link |
| SSL or domain expires within 14 days | Daily digest; a separate email at 3 days |
| PM2 log folder too large, or `pm2-logrotate` missing; journal not persistent, near `SystemMaxUse`, or not readable by the agent | Daily digest |
| New logging scan with a lower score | Daily digest only |
| Email cap: 80 sent today | Everything after that goes to the digest; one "cap reached" email at 95 |

Every email says why it was sent and when the owner will next hear about the same problem, e.g. "Repeats won't email you again. You'll hear again only on a 10× spike or if it comes back after being fixed."

## 8. Logging checker
**Why:** errors are only as useful as the logs around them. A log line with no stack and no context gives the owner, and the AI, little to work with.

### 8.1 Scan (static, no AI, no cost)
Runs in a throwaway container: shallow-clones the repo, parses JS/TS with `ts-morph`, never runs the app's code. It triggers on every push to the default branch (webhook) plus a weekly run. Output: findings plus a **logging score 0–100** per project, shown on the project page with a trend.

| Rule | Checks | Severity |
|---|---|---|
| L1 | A real logger is set up (pino, winston or Nest `Logger`), not only `console.*` | Medium |
| L2 | Process handlers for `unhandledRejection` and `uncaughtException` that log and then exit | High |
| L3 | A framework error boundary: Nest global exception filter, Express error middleware, Next.js `error.tsx` + `instrumentation.ts` `onRequestError` | High |
| L4 | Empty catches, or catches that swallow the error (`catch {}`, or `catch (e) { return null }` with no log and no rethrow) | High |
| L5 | Errors logged without the stack (`logger.error(e.message)` instead of passing `e`) | Medium |
| L6 | Request or correlation ID in the logs | Low |
| L7 | **Sensitive data logged:** `req.body`, headers, or fields like password, token, otp, card | High (reported only; never auto-fixed) |
| L8 | Log level set from env; no debug logging in production | Low |
| L9 | Outbound calls (axios/fetch/DB) whose failures aren't logged | Medium |
| L10 | Cron and queue jobs without error logging | Medium |

### 8.2 PR (on click)
- **One rule per PR, at most 15 files.** Branch `codevaidya/logging-<rule>-<date>`, opened as a **draft**.
- **Deterministic first:** L1, L2, L3 and L8 use templates per framework (Nest, Express, Next.js). AI only writes the message text for L4, L5, L9 and L10, so each log line says what failed and includes the useful local variables, never secrets.
- **Diff guard (hard rule):** the PR may only *add* logger calls, imports, and the logger and handler setup files, plus swap `console.error` for the logger. If the diff removes or changes any other line, e.g. control flow, return values or a rethrow, the PR is not opened and the finding is marked "needs a human".
- **Checks:** runs the repo's lint, typecheck and tests (whatever exists) in the container. If the repo has no tests, the PR says so plainly.
- **PR description:** the rule, why it matters, the file list, the score before and after, and a short manual checklist.
- **Container:** fresh per job, CPU, memory and time limits, network only to GitHub, the npm registry and the Anthropic API, a short-lived installation token. It never sees the app's `.env`.
- After a merge, the next scan marks the findings fixed and the score goes up.

## 9. Logs: read on demand from the client server
**Rule:** the client server is where the logs live. Code Vaidya reads them only when asked and stores nothing except the short context lines attached to errors.

| Feature | How it works | Stored centrally |
|---|---|---|
| **Lines before each error** | When the agent sends an error, it attaches the last 50 stdout and stderr lines of that process (from an in-memory ring buffer of about 200 lines per process). Shown on the issue page with the error line highlighted | Those lines only, with the sampled event |
| **Live tail** | Logs tab → pick a server and process → the API asks the agent over its WebSocket → lines stream to the browser until stop, tab close, 15 min or 5,000 lines. Filters: out, err, both (PM2) or priority error, warning, all (systemd); text filter. systemd: `journalctl -u <unit> -f -o json -n 0` | Nothing (audit row only) |
| **Search recent logs** | Text or regex plus a time range (max 24 h). PM2: the agent searches `~/.pm2/logs/*` (including rotated files). systemd: `journalctl -u <unit> --since … --until … -o json`, filtered in the agent (journald handles rotation). Either way it returns up to 500 matching lines, with 3 lines of context each | Nothing (audit row only) |
| **"Open logs at this time"** | A button on each issue opens a search around the error's timestamp (±2 min) on that process | Nothing |

### Agent connection
- The agent opens **one outbound WebSocket** to `wss://codevaidya.riroteglobal.com/agent`, authenticated with its secret key. It reconnects with backoff and sends a heartbeat every 30 s. No inbound ports or firewall changes on the client server.
- **Allowed commands: `tail`, `search`, `stop`. Nothing else.** The agent has no code path that runs shell commands, reads files outside the PM2 log folder, or changes PM2 or systemd state.
- **systemd reading:** the agent may start only `journalctl` (and `systemctl list-units` / `systemctl show -p NRestarts` for discovery and crash loops) with `spawn`, `shell: false` and an argument list it builds itself. The unit name must be in the project's watched list and match `^[A-Za-z0-9@._-]+\.service$`; user text (search queries) is never passed as an argument, it is matched in the agent. Never `start`, `stop`, `restart` or any other state-changing `systemctl` verb.
- **Permissions (systemd):** the agent's Linux user is added to the `systemd-journal` group; no root, no sudo.
- **Scrubbing happens on the client server**, before any line leaves it: bearer tokens, JWTs, `password=`, API-key patterns, emails and card-like numbers are masked. The same scrubber (from `packages/shared`) runs again on the server.
- **Limits:** one live tail per process at a time, 15 minutes or 5,000 lines per session, search over at most 24 h and 50 MB of files, at most 200 lines per second (extra lines are dropped and counted).
- **Health:** PM2: whether `pm2-logrotate` is installed and the size of the log folder. systemd: whether the journal is persistent (`/var/log/journal`), `journalctl --disk-usage` against `SystemMaxUse`, and whether the agent can read the unit's journal. Problems go to the daily digest.

## 10. Phases (each one is shippable; each needs approval before it starts)
| # | Phase | Done when | Size [guess] |
|---|---|---|---|
| P0 | **Scaffold:** monorepo, docker-compose (Postgres, MinIO), lint, typecheck, tests, CI, deploy to the VPS. See `docs/phases/P0.md` | `npm run check` passes; an empty dashboard is live at the domain | 1–2 days |
| P1 | **Registry + login:** GitHub OAuth for one user, project create and edit, keys, report slug | All apps are entered with their repos and URLs | 2 days |
| P2 | **App status + alert engine:** checker job, incidents (down, slow, flapping), SSL and domain expiry, Resend, the §7 policy for downtime, email cap guard, overview screen | One email when a site goes down, one when it's back | 3 days |
| P3 | **Issue core:** `packages/shared` fingerprinting and scrubber, ingest API, groups, inbox screen, issue detail, the §7 policy for errors (new, spike, regression) | Tests prove that 1,000 repeats make 1 group and 1 email, and that a 10× spike sends exactly one more | 3 days |
| P4 | **Agent + logs (PM2 and systemd):** `codevaidya-agent` CLI (init, `LogSource` interface with PM2 bus and journald sources, multi-line stack join, crash-loop collapse, offline buffer, context lines), WebSocket channel, live tail, search, "open logs at this time", `log_sessions` audit, agent health | A crash on a client server shows as one issue with its context lines; any process can be tailed and searched from the dashboard, for both a PM2 app and a systemd service (NimNim's `nimnim-server`) | 6–7 days |
| P4b | **MCP server (read-only, decision 18):** token create and revoke, MCP endpoint, tools for projects, issues, issue detail and log search, audit | Claude Code lists a client app's open issues and searches its logs with the token; a revoked token is refused | 1–2 days |
| P5 | **Logging scan:** GitHub App, scan container, rules L1–L10, score and findings on the project page | Every repo has a logging score and a findings list | 3 days |
| P6 | **Logging PRs:** templates per framework, AI log text, diff guard, checks, draft PR | One click opens a draft PR that only adds logging and passes the checks | 4–5 days |
| P7 | **Report link:** public page per project, uploads to R2, email on submit | A client can send a screenshot or video through the link | 2 days |
| P8 | **Browser snippet:** error capture, report button, rrweb replay, screenshot with draw and blur, optional screen recording, replay viewer | The in-app report with replay arrives as an issue | 4–5 days |
| P9 | **GitHub issues:** "Push to GitHub", webhook marks the issue fixed when the GitHub issue is closed | One click creates the GitHub issue with the stack trace and context lines | 1–2 days |
| P10 | **AI likely cause:** AI provider interface (decision 17: `claude-code`, `anthropic`, `off`), button, prompt with the context lines, stack trace and relevant repo files, monthly cap | Analysis appears on the issue in under a minute | 2 days |
| P11 | **Polish:** daily digest, retention cleanup, deploy tracking (agent reports git SHA), roll out to all client apps | Running on every client app for 2 weeks | 2–3 days |
| P12 | **Security scan (optional end of v1, decided after P11):** the §13 #16 pipeline (Semgrep, then AI review with Cloudflare `security-audit`; OSV-Scanner and gitleaks later), findings list, Fix → draft PR behind the fix guard. If not taken into v1, it stays the first after-v1 feature | One click scans a client repo and shows confirmed findings; one selected finding becomes a draft PR that passes the fix guard | 5–6 days |

## 11. Security and privacy
- Ingest keys are public (browser) or secret (agent); stored hashed, with an origin allowlist per project and rate and size limits
- **The agent is read-only by design:** only `tail`, `search`, `stop`; no shell, no file access outside the PM2 log folder, no PM2 or systemd control. The only processes it may start are `journalctl` and read-only `systemctl` queries, with fixed arguments and a validated unit name. Covered by tests that send every other command, unknown or invalid unit names, and shell metacharacters, and expect a refusal
- Log lines are scrubbed on the client server and again on the server; live tail and search content is never written to the database; every session is audited
- Only the owner's login can open logs. Log sessions time out after 15 minutes
- Report links use an unguessable slug, have a rate limit and a file size cap (video 50 MB), and can be rotated
- Replay masks all inputs by default; network bodies and headers are never captured; the server scrubs emails, tokens and card-like numbers before storing them or sending them to AI
- Error text, logs, client reports and repo code are untrusted. They go to the AI as data only. The AI's output is either text the owner reads, or a diff that must pass the diff guard and review
- With `AI_PROVIDER=claude-code` (decision 17) the CLI is started without a shell, with fixed arguments, and gets only read-only tools (Read, Grep, Glob); it never edits files, runs commands or pushes. Any code change still comes only from the PR worker, through the diff guard or fix guard. Covered by a test that checks the exact arguments
- The PR worker only pushes `codevaidya/*` branches and never pushes to a default branch; enforced in code and covered by a test
- The scan and PR containers never get the client app's secrets or `.env`
- GitHub webhook signatures are verified; secrets live only in env vars
- **MCP is read-only:** no tool writes data, opens a PR or changes a server. Requests need a valid token; what it returns is scrubbed, and log and report text is untrusted data that the connecting AI must not follow as instructions. Tests cover a missing and a revoked token, and that only the listed tools exist

## 12. Risks
- **Email gets missed** → Gmail filter on `alerts@riroteglobal.com`: mark important, with its own phone notification
- **Client servers without SSH access** → URL checks and the report link still work; no agent, so no logs
- **Logs contain client customer data** → scrubbing on the client server, no central storage, owner-only access, audit; mention log access in the client's maintenance agreement
- **Noisy processes flood the live tail** → 200 lines per second cap, a filter before streaming, err-only view (PM2) or error-priority view (systemd) as the default
- **systemd apps log everything at info priority** → error detection falls back to content (stack traces, `Error:`); the logging checker can suggest priority prefixes (`<3>`) or a logger that sets them
- **Repos without write access** → scan only; no PRs
- **Logging PRs that are too noisy** → one rule per PR, a 15-file cap, findings can be ignored
- **rrweb replay on heavy pages** → 60 s buffer cap, sampled mouse moves, can be switched off per project
- **Scope creep back to the SaaS version or central log storage** → anything in §2 needs a new decision first

## 13. After v1: product features (decided 2026-12-06, not scheduled)
These are agreed product directions, not v1 work. Each needs its own design (rules, data model, cost, phases) and approval before building.

| # | Feature | Decided so far | Still open |
|---|---|---|---|
| 16 | **Security scan of client code** | A product feature, not just an internal check. **Manual: runs only when a user clicks "Scan"**, from time to time; no schedule, no run on push. Runs on the client repo in the same throwaway scan container as §8, on Rishabh's VPS. The user picks which security skills to run from a list; first entry is Cloudflare's `security-audit` skill (MIT, installed only from the `cloudflare` owner), covering the OWASP Top 10 among others. More skills can be added later. **Findings are shown in the dashboard for review; nothing is fixed automatically. The user selects the issues to fix and clicks "Fix", choosing either one PR per issue or one PR that fixes all selected issues;** Code Vaidya opens draft PRs on `codevaidya/security-*` branches, with the repo's checks run first; the user reviews and merges. **Fix guard (hard rule, with tests):** a fix PR may change only the files its findings point to; no limit on the number of lines; it never touches dependencies (`package.json`, lockfiles), `.env` files or CI config, unless the finding is about exactly that (e.g. a package with a known vulnerability). If the fix needs any other file, the PR is not opened and the finding is marked "needs a human". **Pipeline (decided 2026-12-07):** (1) **Semgrep Community Edition** with pinned rule packs (OWASP Top 10, JavaScript/TypeScript, Node.js, secrets), baked into the scan image so no rules are downloaded at run time; (2) **AI review** through the AI provider (decision 17) with the Cloudflare `security-audit` skill and read-only tools: it confirms or rejects each tool finding with a reason, and checks what the tools cannot judge (routes, auth middleware, access checks such as one user reading another's data, DB queries, uploads), reading mainly flagged files plus auth and route files. **First version uses only these two (decided 2026-12-07).** Added later, each a one-line step in the same container: **OSV-Scanner** (Apache-2.0) for dependencies with known vulnerabilities, and **gitleaks** (MIT) for secrets in the code and git history. The tools run only inside the scan container, never in the Node app. **Findings** keep their source (`semgrep`, `ai`, or both; later also `osv`, `gitleaks`), rule, file:line, severity and confidence. Fingerprint = rule + file + normalised snippet, so a rescan updates findings instead of duplicating them and marks missing ones fixed; a dismissed finding keeps its reason and stays dismissed. **Timing:** may join v1 at the end as P12 (§10), decided after P11. **Licences:** Semgrep CE is LGPL-2.1, but the registry rules are under the Semgrep Rules License, which limits use in a competing paid service: fine for own use, check again before selling | Who curates the skill list (suggested: only reviewed skills, pinned to a version); when OSV-Scanner is added, it needs network to osv.dev (container allowlist) or its offline database; measured time and plan usage per scan |
| 17 | **Architecture diagram of the client platform** | Built with archify (Apache-2.0; keep its NOTICE) **once, at the beginning, when a client app is added**, so the platform is understood before anything else: apps, servers, processes, databases, outside services, drawn from the repo and the registry. It is a reference picture, not a findings view. **Issues and suggestions are a separate list** from the scans (security, logging, performance), specific to that client app. **"Redraw diagram" button** redraws it from the current repo and registry when the platform changes. **Proposed diagram from human input:** a suggestion (e.g. "pages load slowly → add Redis cache") is not drawn automatically; when a user picks it and adds their input, archify draws a proposed version of the diagram showing that change, kept separate from the current diagram. **Input:** the user can type their own changes (free text); Code Vaidya also offers ready suggestions based on the client app (e.g. cache, CDN, queue for slow work, read replica) so users who are not system-design experts get ideas. **Versions:** old diagrams and proposals are kept and can be shown side by side; the user deletes the old one once the new system is live. Visible to anyone logged in to Code Vaidya; no public share links | How ready suggestions are produced (fixed catalogue of patterns matched to signals, AI, or both) |
| 18 | **AI scan** | The onboarding diagram plus the issues-and-suggestions list come together as one "AI scan" product alongside the logging scan. **Positioning:** sold to agencies; "anyone can write code now, but system design is not everyone's cup of tea", so Code Vaidya gives them the architecture picture, the problems and the design suggestions. Hosted on Rishabh's VPS | Pricing and metering; selling to agencies means multiple users and workspaces, which v1 excludes (§2), so the single-user → multi-tenant move needs its own decision. **Parked 2026-12-07** until v1 runs on Rishabh's own client apps. Ideas kept for then: target small agencies (10–20 client apps each); one codebase, two packagings: hosted multi-tenant (default, updates on deploy) and a self-hosted edition (private Docker images, a signed licence file checked offline, updates through a registry token that stops when the licence expires); self-hosted installs call AI through Rishabh's hosted AI gateway by default so prompts and rules never ship, with bring-your-own key or open model as a pricier option; agent shipped as a signed, versioned binary or package that the server can tell to update; browser snippet served from Rishabh's CDN; raw check results kept 7 days and hourly summaries 30 days; paid Resend with a daily cap per workspace. A product for others must use the Claude API, not Rishabh's Claude Code plan |
| 19 | **Performance tracing** (own version of the NestJS Observe idea) | **Agreed 2026-12-09, for Rishabh's own client apps.** Opt-in per project, with an off switch. A small package in the client app (working name `@codevaidya/node`) built on **OpenTelemetry**, loaded before the app starts (`node --import @codevaidya/node/register`; Next.js through `instrumentation.ts`), with a key and URL in `.env`. It sends batches in the background; if Code Vaidya is down the client app carries on normally. Query values and request bodies are never sent. Node first (NestJS, Express, Fastify, Next.js server); the receiver stays language-neutral (OTLP) so Python, PHP and others can follow. **First version:** request rate, error rate and p50/p95 per endpoint, slow request breakdown down to the database query and outside calls, slow query list, cron and queue job runs. Postgres keeps per-minute totals, plus full traces only for slow and failed requests, about 7 days; no Redis. **Later, in this order:** time per NestJS service method (one line in `app.module.ts`), logs linked to the request, memory and event loop graphs, "why is this slow?" from AI, CPU profile on click. The profile lives in the package, never in the agent, whose commands stay `tail`, `search`, `stop`. Not planned: SLOs, custom metrics, LLM call tracking. **NestJS Observe's SDK and source are not reused:** its licence only allows sending to their service (or OTLP export) and forbids using the source for a competing collector. Rough size of the first version: 8–10 days [guess] | Which libraries each client app uses (database coverage depends on it); how the package is published; retention and size limits after measuring real traffic |

**Prototype (2026-12-07):** both are in `docs/prototype.html` as view tabs. In the UI the security scan (#16) is called **"AI scan"** and the diagram (#17) **"Architecture"** (this replaces the #18 meaning of "AI scan"; #18 stays parked). The first diagram for a project starts with **questions**: Code Vaidya reads the repo first and pre-fills what it found, then asks 9 questions (what the app does, who uses it, where it runs, database, outside services, background work, up to 3 flows that must never break, daily visitors, anything slow or fragile). The answers shape the diagram and the suggestions, and can be edited later; the old diagram stays until the redraw. If the repo can't be read (GitHub App missing), the questions still work and the diagram shows only what was answered.

Also decided 2026-12-06: Code Vaidya's own code gets a security audit (same skill, OWASP Top 10) at the end of each phase.
