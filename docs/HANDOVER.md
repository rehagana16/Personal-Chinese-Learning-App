# Handover

## Current status (2026-10-01)

All 12 Plan 3 tasks are implemented, independently reviewed, and merged into `master` through PR #2 at `56aad16`.
On `codex/plan-3-content-and-audio`, the local database contains 2,422 atoms, 6,853 prerequisite edges, and 1,954 audio mappings to 1,235 persistent MP3s.
The content digest is `f795af16ef2d81e6861f01941cb51d4f412690194652d5ea9c7b3be8c860c255`.
The API on port 3000 serves `/health` and generated audio; its default learner is bootstrapped without demo content.
Controller verification passed 231 workspace tests, 67 Python tests, typecheck, Compose configuration, actual API MP3 decoding, and real first/repeat seeds with stable counts and progress.
After restarting the disposable API, a cold session selected eight hearing syllables from 1,235 eligible syllables in 1,526 ms, below the 15-second transaction budget.
Final whole-branch review found no Important or Critical issues; the disposable `plan3task12` project and its volumes were removed after verification.
Plan 4's web client, rep runner, stroke canvas, assembly drill, and browser E2E checks remain to be built.
Plan 4 should automate the full-corpus loader-to-HTTP journey and assess decoder admission limits before adding concurrent frontend media and stats requests.
Plan 4 discovery is on `codex/plan-4-web-client`; Haga approved `docs/superpowers/specs/2026-10-01-plan-4-web-client-design.md` on 2026-10-01.
Haga approved the independently reviewed 12-task Plan 4 implementation plan, `docs/superpowers/plans/2026-10-01-plan-4-web-client.md`, on 2026-10-01.
Plan 4 execution uses the selected subagent-driven workflow; resume from its plan-specific `.superpowers/sdd/2026-10-01-plan-4-web-client/progress.md` ledger.
Controller discovery confirmed six stroke roots with no direct geometry and 47 synthetic component groups without direct geometry.
An independent source audit and controller rerun found authentic complete Make Me a Hanzi occurrences for all 47 groups: 54 occurrences, 53 complete, zero unresolved groups.
The proposed design uses immutable source references without changing prerequisite edges, curriculum digest, or learner progress.
The 2026-09-27 pause handover is historical and remains local outside this commit.
The Plan 1 and Plan 2 sections below are historical snapshots.

## Current status (2026-09-26, supersedes the historical handover below)

Plan 2 is implemented and independently reviewed on `codex/plan-2-scheduling-and-sessions`.
The `e806f98` baseline passed 184 tests; the repeated-child assembly tile fix passes 188 tests (contracts 15, domain 58, scheduler 9, API 106) and typecheck.
API integration tests use a 30-second timeout because Docker/Postgres calls can exceed Vitest's 5-second default on this Windows host.
The HTTP journey offered `component:ri` on simulated day 10, and the existing `chinese-atom-graph` Docker API served sessions and stats.
Full product integration with seeded curriculum, audio, and the future web client is pending.
Use the branch's committed history, the canonical Plan 2 execution status, and fresh verification results before acting on the 2026-09-20 snapshot below.

Last updated: 2026-09-20, end of the session that built Plan 1 and wrote Plan 2.

## Read these first

1. **Project memory.** A fresh Claude Code session loads
   `~/.claude/projects/C--Users-LENOVO-Personal-Data-Project-Web-Haga-Personal-Chinese-Learning-App/memory/MEMORY.md`
   automatically. It links four notes: how Haga wants features built, why library APIs get
   verified before they go into a plan, this machine's Docker port collisions, and two
   environment quirks (pnpm 12 build approval, the GateGuard hook blocking `git --amend`).
   Read the linked files, not just the index.
2. **The spec** - `docs/superpowers/specs/2026-09-18-chinese-atom-graph-design.md`. The
   approved design for the whole product. Still accurate.
3. **The plans** - `docs/superpowers/plans/`. Plan 1 is executed and merged. Plan 2 is written
   and not started.
4. **`README.md`** for how to run, test and study against the API.

Memory notes reflect what was true when written. If one names a file, flag or command, check
it still exists before acting on it.

## Where the project stands

**Shipped and merged to `master`: Plan 1, the foundation and atom graph.** 15 commits,
38 tests passing, typecheck clean across three workspaces.

| Workspace | What it holds | Tests |
| --- | --- | --- |
| `packages/contracts` | zod schemas shared by API and web: atoms, compositions, skills, layouts, API payloads | 5 |
| `packages/domain` | the unlock rule and mastery bar. Pure - no database, no framework, no I/O | 15 |
| `apps/api` | Fastify + Prisma: graph repository, fixture loader, atom read endpoints | 18 |
| `docker/` | Postgres 16 and the API image, both running | - |

The product premise is working software: `GET /atoms/character:ming` returns 明 locked with
日 and 月 listed as its parts, and the identical code path returns xiǎng locked behind x and
iang. Nothing branches on "is this hanzi or pinyin" - one `Composition` edge table, one rule.

**Running state as of this handover:** `docker compose -f docker/compose.yml ps` shows
`chinese-atom-graph-db-1` (healthy, 127.0.0.1:5434) and `chinese-atom-graph-api-1`
(127.0.0.1:3000). The `chinese` database holds the 11-atom fixture.

## What is next

**Plan 2: Scheduling and Sessions** -
`docs/superpowers/plans/2026-09-19-plan-2-scheduling-and-sessions.md`. Written, committed, not
started. 18 TDD tasks, about 85 new tests. It adds:

- `packages/scheduler` - the only code that knows FSRS exists (`ts-fsrs` 5.4.2, API verified
  against the published `.d.ts`)
- the queue builder with its backlog throttle, and the graders, both pure, in `packages/domain`
- `Session` and `Rep` tables, plus three FSRS columns on `ReviewState`
- a rep-commit service that grades, reschedules and recomputes unlocks in one transaction
- `POST /sessions`, `GET /sessions/current`, `POST /sessions/:id/reps/:repId`,
  `POST /sessions/:id/complete`, `GET /stats`
- an acceptance test that studies through the real API until 日's strokes are mastered and
  `component:ri` becomes offerable

Three decisions are already settled inside that plan and should not be reopened without
reason: the client never reports correctness, the queue is persisted as rows rather than JSON,
and only `recognize`, `write` and `assemble` are scheduled. Hearing and speaking need the
Plan 3 audio, so **the pinyin track does not progress in Plan 2**.

After that: Plan 3 (Python seeder - datasets, stroke taxonomy, Piper audio, mnemonics),
Plan 4 (web client - rep runner, stroke canvas, assembly drill, Playwright), Plan 5 (progress
map and content health view). Only Plans 1 and 2 exist as documents; 3 to 5 are one-line
scopes in Plan 1's roadmap table.

## How to pick up Plan 2

The workflow Haga chose, and the one to repeat:

1. Read the plan document in full.
2. Invoke `superpowers:subagent-driven-development`.
3. One implementer subagent per task. Give it the task text verbatim, the surrounding context,
   and the environment facts below - never make it read the plan file.
4. An independent reviewer per task (or per coherent pair of tasks) doing spec compliance
   first, then code quality. Verify its claims; reviewers have been wrong here.
5. Work on a branch, not `master`. Merge when the plan's acceptance criteria pass.

## Environment facts every subagent needs

Paste these into implementer prompts. They are not guessable from the repo.

- Windows 11, Git Bash (POSIX). Node 24, pnpm 12.4.2 via corepack.
- **Postgres publishes on host port 5434, not 5432.** The container port is still 5432, so
  in-compose connection strings say `db:5432`. The API is on 3000.
- `.env` exists at the repo root and is gitignored. Tests need `TEST_DATABASE_URL` exported:
  `set -a && . ./.env && set +a && pnpm --filter @app/api test`. Vitest does not read `.env`.
- The API suite TRUNCATEs every table before each test and refuses to run unless
  `TEST_DATABASE_URL` differs from `DATABASE_URL` and names a `_test` database. That guard is
  proven, not just written.
- pnpm 12 fails installs over skipped dependency build scripts. Fix with
  `pnpm approve-builds <pkg> --all`; `--yes` needs a TTY that agent sessions lack.
- Never add a `Co-Authored-By` trailer or agent attribution to a commit. Haga's CLAUDE.md
  forbids it, and subagents add it unless told not to.
- Do not touch other projects' containers. Several unrelated ones run on this machine.

## Open items carried forward

Neither blocks Plan 2; both are recorded in Plan 2's tail so Plan 3 does not rediscover them.

- **Schema and contract can drift.** Postgres stores `layout`, `kind` and `track` as plain
  strings and `requiredSkills` as an unconstrained array, while the zod contracts restrict all
  four. Every service parses on read, so this is harmless while the typed fixture is the only
  writer. It becomes load-bearing in Plan 3, when the seeder writes generated edges: validate
  before insert, or add database-level constraints.
- **`compositionSchema` permits a self-referential edge.** An atom that is its own part would
  be permanently unreachable - it would require its own mastery to unlock and cannot be
  practised while locked. Plan 3's seeder validation should reject it.

## Known wart

Commit `fcf5c44` on `master` carries a `Co-Authored-By: Claude Sonnet 5` trailer, which
Haga's CLAUDE.md forbids. Removing it needs a history rewrite, and the GateGuard hook blocks
`git commit --amend` even after supplying the facts it asks for. It is cosmetic and already
merged. To clean it, run an interactive rebase yourself rather than through an agent.

Every later commit is clean; subagents were explicitly told not to add attribution.
