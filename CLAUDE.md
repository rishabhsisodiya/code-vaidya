# Code Vaidya — rules for Claude Code

Code Vaidya is a console for one agency owner (Rishabh Sisodiya, Rirote Global). It shows every client app he built: status, grouped errors, logs, client bug reports and email alerts, and runs a logging checker that opens draft PRs.

**Read first, every session:** `docs/PLAN.md` (scope, decisions, data model, alert policy), then the current phase file in `docs/phases/`. `docs/DEDUP.md` has the fingerprinting rules. `docs/prototype.html` is the UI reference (open it in a browser).

## Hard rules
1. **Commits:** author is `Rishabh Sisodiya <rishabh.sisodiya4@gmail.com>`. No `Co-Authored-By`, no "Generated with Claude" and no other Claude attribution in commits or PR descriptions.
2. **One phase at a time.** Work only on the phase in `docs/phases/` that is marked `Status: active`. When its "Done when" list passes, stop and report. Don't start the next phase without approval.
3. **Plan first.** At the start of a phase, write a short plan (files, schema changes, tests) and wait for approval before coding.
4. **Scope:** anything in PLAN.md §2 (not in v1) needs a new decision. Ask; don't build it. That includes multi-tenant features, billing, AI bug-fix PRs, Redis, central log storage, Slack, Telegram and WhatsApp.
5. **Stack is fixed:** Node 22 LTS, TypeScript (strict), npm workspaces, NestJS, Prisma, PostgreSQL 17, pg-boss, Next.js (App Router), zod, Vitest, Resend, Cloudflare R2 (MinIO locally). **Ask before adding any other runtime dependency.**
6. **`npm run check`** (lint, typecheck, test) must pass before every commit. Every new behaviour gets a test.
7. **Safety rules that always come with tests:**
   - The agent is read-only: it accepts only `tail`, `search`, `stop`. No shell execution, no file access outside the PM2 log folder, no PM2 or systemd control. For systemd it may start only `journalctl` and read-only `systemctl` queries, via `spawn` with `shell: false`, fixed arguments and a unit name validated against the project's list (PLAN.md §9).
   - The PR worker pushes only to `codevaidya/*` branches, never to a default branch.
   - Logging PRs pass the diff guard (PLAN.md §8.2): additions of logging only.
   - Repeats of a known error never send an email (PLAN.md §7).
   - Secrets are scrubbed before log lines or events leave a client server, and again on the server.
8. **Secrets:** never commit `.env` files or keys. Add new variables to `.env.example` with a comment.
9. **Single user:** auth allows one GitHub user ID (`OWNER_GITHUB_ID`). Every table still carries `workspace_id` (one fixed workspace for now).
10. **Keep the docs true:** if a decision changes during a phase, update `docs/PLAN.md` in the same commit and say so in the report.

## Conventions
- Shared logic (zod schemas, fingerprinting, normalising, scrubbing) lives once in `packages/shared` and is imported everywhere.
- API routes are versioned under `/v1`. Validate every input with zod.
- Times are stored in UTC and shown in Asia/Kolkata in the UI and emails.
- Branch per phase: `phase/p0-scaffold`, `phase/p1-registry`, …
- UI follows `docs/prototype.html` (design approved 2026-12-06, see PLAN.md decision 16): client-first dark rail, view tabs, the shared 24 h timeline on every view, answer-first headlines, plain SaaS words (no themed vocabulary). Warm paper surfaces, turmeric brand (`#B4560F` light / `#E8873F` dark), light and dark themes. Bricolage Grotesque headings, Figtree body, Geist Mono for code, IDs, times and numbers. Tokens are listed at the top of the prototype's CSS and on its Design system page. Logo files are in `docs/brand/`.

## Report at the end of a phase
What was built, how to try it, test results, any change to PLAN.md, and open questions.
