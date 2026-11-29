# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A self-hosted, single-learner Mandarin trainer with one curated beginner chapter and a prerequisite graph for study and review.
Hanzi strokes compose components and components compose characters; pinyin initials, finals and tones compose syllables.
One `Composition` edge table serves both tracks, so one graph unlock rule gates both.
The curated first-numbers chapter has separate lesson progression and grants later review only for the exact pairs taught in passed subchapters.

Before feature work, read `docs/HANDOVER.md` (current dated status, newest section first), the relevant spec in `docs/superpowers/specs/`, and the numbered plan in `docs/superpowers/plans/`.
Active subagent-driven execution keeps a recovery ledger under `.superpowers/sdd/<plan>/progress.md`; verify its accepted-task lines against real commits before resuming.
Do not replay tasks the handover marks complete.

## Commands

Requirements: Node 22.12+, pnpm 10+ (built with pnpm 12 via corepack), Docker, FFmpeg for API media tests, and `uv` for seeder tests.

```sh
cp .env.example .env
pnpm install
docker compose -f docker/compose.yml up -d db       # Postgres on host port 5434, not 5432
pnpm --filter @app/api migrate:dev
pnpm --filter @app/api fixture                       # small demo graph; never load after the full seed

set -a && . ./.env && set +a                         # Vitest and tsx do not read .env
pnpm --filter @app/api dev                           # API on :3434
pnpm --filter @app/web dev                           # web on 127.0.0.1:5173
```

Full stack and full curriculum (1,482 atoms):

```sh
docker compose -f docker/compose.yml build api web seeder
docker compose -f docker/compose.yml up -d api web
docker compose -f docker/compose.yml --profile seed run --rm seeder
```

Tests and checks (no lint or formatter is configured):

```sh
pnpm test                                            # every workspace
pnpm typecheck
pnpm --filter @app/domain test                       # pure logic, no database
pnpm --filter @app/api exec vitest run test/routes.test.ts   # single file
pnpm --filter @app/api exec vitest run -t "name"             # single test by name
pnpm --filter @app/web build
pnpm --filter @app/web exec playwright install chromium      # once
pnpm --filter @app/web exec playwright test                  # desktop + 360px mobile Chromium
uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest discover -s seeder/test
```

The README "Test" section lists the full ordered release gate.

Test constraints:
- API tests TRUNCATE tables before each case. `apps/api/test/db-helper.ts` refuses to run unless `TEST_DATABASE_URL` differs from `DATABASE_URL` and names a database ending in `_test`. Keep that guard.
- Run the Python loader, API, and Playwright database suites sequentially, never concurrently. API and web Vitest both disable file parallelism on purpose.
- API tests need FFmpeg on `PATH` or `FFMPEG_PATH` set. On Windows, use `127.0.0.1` instead of `localhost` in both database URLs if resolution is slow.
- Playwright writes failure traces to `artifacts/plan-4/playwright`; the harness starts its own Fastify/Vite servers on OS-assigned ports against the test database.
- Never point disposable study tests at the main database. `GET /sessions/current` can update pending reps, so it is not a read-only probe; use `/stats`, `/sessions/current/summary`, `/atoms/:id`, or `/media/:id` instead.

## Architecture

pnpm workspace. Internal packages export TypeScript source directly (`main: ./src/index.ts`); there is no package build step.

- `packages/contracts` - Zod schemas for every API request and response, shared by API and web. Change the contract first when an endpoint shape changes.
- `packages/domain` - pure unlock, mastery, grading, queue, drill, and progress logic with no I/O. The core rule: an atom is unlocked only when every child edge has all its required skills mastered, where mastery means at least two verified successes at an interval of a day or more. Mastery is passed in as a lookup function, so domain tests need no database.
- `packages/scheduler` - FSRS (`ts-fsrs`, fuzz disabled) and the persisted review-state shape.
- `apps/api` - Fastify 5 + Prisma 5 on PostgreSQL. `src/app.ts` `buildApp(deps)` takes `db`, `userId`, an injectable `now` clock, and `audioDir`; tests build the app this way. Each feature folder (`graph`, `session`, `stats`, `media`, `progress`, `content-health`) pairs a `routes.ts` with repositories/services. `server.ts` bootstraps one default learner at startup.
- `apps/web` - React 19 + React Router 7 + Vite. The client calls `/api/*` and `/media/*`; the Vite dev proxy (and nginx in Docker) strips `/api` and forwards to the API, whose own routes are unprefixed. `src/session/session-machine.ts` drives study-session state and answer recovery.
- `seeder` - Python one-shot pipeline (`python -m seeder seed`): validates pinned sources, builds the graph manifest, downloads the voice, renders MP3s, and loads graph, audio mappings, writing references, and diagnostics in one transaction keyed by a content digest. Repeat seeding preserves learner progress and refuses to replace a graph that has demo progress. Sources and licenses: `seeder/SOURCES.md`, `seeder/VOICE.md`.
- `docker` - Compose topology (db, api, web/nginx, seeder profile) and images. Compose does not load the root `.env`; pass `--env-file .env` to forward values such as `APP_TIMEZONE`.

Invariants that span multiple files:
- Grading is server-authoritative. Clients submit answers (`text`, `choice`, `assembly`, or handwriting strokes) plus optional `effort`, never a correctness verdict. Handwriting is graded from submitted strokes on the server.
- A session persists its queue as `Rep` rows, so reloads resume.
- Legacy sessions close through `POST /sessions/:id/complete`; authored lessons pass by advancing a complete quiz or corrective round.
- Answer submission is receipt-checked so a lost response can be retried safely.
- The study day follows `APP_TIMEZONE` (default UTC) and has a 40-rep goal.
- Legacy practice offers at most eight new pairs per study day and pauses new offers at 60 eligible overdue reviews.
- Completing authored teaching and assessment does not spend the legacy allowance or require prior spaced mastery.
- Skills: hanzi use `recognize`, `write`, and `assemble`; pinyin uses `hear` when playable audio exists. `say` stays unscheduled and self-reported because browser speech recognition cannot verify tones, so it never unlocks an atom.
- Order: new atom-skill pairs are offered in seeded `Atom.rank` order, and a pinyin pair with `introducedById` waits until that character has review state. The seeder owns the order (`seeder/order.py`).
- Seeding: the seeder emits one atom per written form, no synthetic IDS nodes, named strokes from pinned cnchar data, and only syllables that characters use. Reseeding a changed graph that has progress requires `--reset-progress`.

## Conventions

- Strict TypeScript ESM, two-space indent, single quotes, semicolons, `.js` suffix on relative imports, kebab-case filenames.
- Tests live in each workspace's `test/*.test.ts(x)`; web E2E specs live in `apps/web/e2e`.
- Conventional Commits, e.g. `feat(api): add endpoint`. Commit, push, or merge only with Haga's authorization.
- New dependency build scripts must be approved in `pnpm-workspace.yaml` under `allowBuilds` (run `pnpm approve-builds <pkg> --all`; the interactive form needs a TTY).
- Keep host port 3000 free; ports 5432 and 5433 belong to other projects on this machine. Check occupied ports before changing configuration and never stop another project's containers.
- Dated verification logs and screenshots go under `artifacts/<plan>/`.
