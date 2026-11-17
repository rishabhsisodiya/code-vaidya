# Code Vaidya

By Rirote Global. *Vaidya* (Sanskrit: healer). Watches the apps you built for clients and tells you what broke before the client calls.

- Scope and decisions: [docs/PLAN.md](docs/PLAN.md)
- Dedup rules: [docs/DEDUP.md](docs/DEDUP.md)
- UI reference: open [docs/prototype.html](docs/prototype.html) in a browser
- Current phase: [docs/phases/P0.md](docs/phases/P0.md)
- Rules for Claude Code: [CLAUDE.md](CLAUDE.md)

## Working with Claude Code
1. Open this folder in Claude Code.
2. First prompt for a phase:
   > Read CLAUDE.md, docs/PLAN.md and docs/phases/P0.md. Write a short plan for P0 (files, packages, scripts, tests) and wait for my approval before writing code.
3. Approve or adjust the plan, then let it build.
4. When the phase's "Done when" list passes: review, merge `phase/p0-scaffold` into `main`, and copy any change to `docs/PLAN.md` back to the claude.ai project ("Rirote Global" → `vaidya/docs/07-v1-plan.md`).
5. For the next phase, ask Claude (here or in claude.ai) to write `docs/phases/P1.md`, mark it `Status: active`, and mark P0 `Status: done`.
