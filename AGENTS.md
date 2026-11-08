# Repository Guidelines

## Project Structure & Module Organization

This pnpm workspace implements a Mandarin prerequisite graph.
- `apps/api/src/`: Fastify routes, repositories, services, and fixtures.
- `apps/api/prisma/`: PostgreSQL schema and migrations.
- `apps/web/`: React study client; `e2e/` holds the Playwright harness and specs.
- `packages/contracts/src/`: shared Zod schemas.
- `packages/domain/src/`: pure graph, mastery, grading, and queue logic; keep database and network I/O outside.
- `packages/scheduler/src/`: FSRS scheduling and persisted review state.
- `seeder/`: Python pipeline for pinned sources, graph build, audio render, and transactional load.
- Workspace `test/` directories: Vitest tests; `seeder/test/`: Python unittest tests.
- `docker/`: Compose, API, seeder, and nginx web images, and database initialization.
- `docs/superpowers/`: specifications and implementation plans.
- `artifacts/<plan>/`: dated verification logs, screenshots, and Playwright traces.

`CLAUDE.md` summarizes architecture and cross-file invariants.

Cross-file invariants beyond CLAUDE.md's summary:
- Order: new atom-skill pairs are offered in seeded `Atom.rank` order, and a pinyin pair with `introducedById` waits until that character has review state. The seeder owns the order (`seeder/order.py`).
- Seeding: the seeder emits one atom per written form, no synthetic IDS nodes, named strokes from pinned cnchar data, and only syllables that characters use. Reseeding a changed graph that has progress requires `--reset-progress`.

## Build, Test, and Development Commands

Use Node.js 22.12+, pnpm 10+, and Docker; copy `.env.example` to `.env`.
- `pnpm install`: install dependencies.
- `docker compose -f docker/compose.yml up -d db`: start PostgreSQL on host port 5434.
- `pnpm --filter @app/api migrate:dev`: apply development migrations.
- `pnpm --filter @app/api fixture`: load demo atoms into an empty development database; never load after the full seed.
- `pnpm --filter @app/api dev`: run the API with watching on port 3000.
- `pnpm --filter @app/web dev`: run the web client on `http://127.0.0.1:5173`, proxying `/api` and `/media` to the API.
- `docker compose -f docker/compose.yml up -d --build`: build and run the stack.
- `docker compose -f docker/compose.yml --profile seed run --rm seeder`: load the full curriculum after building `api web seeder`.
- `pnpm test` / `pnpm typecheck`: test/check all workspaces.
- `pnpm --filter @app/web build`: typecheck and build the web client.

Export required environment values before local execution; Vitest and the API do not load `.env`.
Compose does not load the root `.env`; pass `--env-file .env` to forward values such as `APP_TIMEZONE`.
Dependency build approvals live in `pnpm-workspace.yaml` under `allowBuilds`.
Check occupied ports before changing configuration; never stop another project's containers.

## Coding Style & Naming Conventions

Use strict TypeScript ESM, two-space indentation, single quotes, semicolons, and `.js` relative imports.
Use camelCase functions, PascalCase types, and kebab-case filenames.
No formatter or lint script is configured.

## Testing Guidelines

Name Vitest tests `test/*.test.ts` or `test/*.test.tsx`; add regressions for behavior changes.
Example: `pnpm --filter @app/api exec vitest run test/routes.test.ts`.
API tests truncate tables and require a migrated `TEST_DATABASE_URL` distinct from `DATABASE_URL`, with a database name ending in `_test`.
API media tests need FFmpeg on `PATH` or `FFMPEG_PATH`.
Browser tests: `pnpm --filter @app/web exec playwright install chromium` once, then `pnpm --filter @app/web exec playwright test` (desktop and 360-pixel mobile Chromium).
Seeder tests: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest discover -s seeder/test`.
The README "Test" section lists the full ordered gate.
Never run the Python loader, API, or Playwright database suites concurrently.
Never replay disposable study tests against the main database; `GET /sessions/current` can update pending reps and is not a read-only probe.
Preserve database guards and disabled file parallelism.
No numerical coverage threshold is configured.

## Planning & Agent Context

Read `docs/HANDOVER.md`, the relevant spec and plan, and applicable shared `~/.claude/CLAUDE.md` instructions.
Claude project memory is indexed at `~/.claude/projects/C--Users-LENOVO-Personal-Data-Project-Web-Haga-Personal-Chinese-Learning-App/memory/MEMORY.md`; read linked notes and verify dated claims.
For features, follow spec, numbered plan, implementation, and independent review; use subagents when current instructions permit.
Verify library APIs before planning, correct inaccurate plans, and independently check reviewer claims.

## Commit & Pull Request Guidelines

Follow history's Conventional Commits, e.g. `feat(api): add endpoint`.
Preserve unrelated changes; obtain authorization before committing, pushing, or merging.
Never add agent co-authorship, commit secrets, or manually edit generated files or `CHANGELOG.md`.
PRs should link issues/plans, explain behavior and migration impacts, and report verification results.
