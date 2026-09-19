# Compositional Mandarin Learning App

A self-hosted Mandarin trainer whose curriculum is a prerequisite graph rather than a
lesson list.
Hanzi strokes compose components, components compose characters; pinyin initials, finals
and tones compose syllables.
An atom stays locked until every one of its parts is mastered, so you build characters out
of pieces you already understand instead of memorizing whole forms.

One `Composition` edge table serves both tracks, which is why a single unlock rule gates
明 behind 日 and 月 and gates xiǎng behind x, iang and the third tone.

Design: `docs/superpowers/specs/2026-09-18-chinese-atom-graph-design.md`
Plans: `docs/superpowers/plans/`

## Requirements

Docker with a running daemon, Node 22 or newer, and pnpm 10 or newer (this repo was built
with Node 24 and pnpm 12 via corepack: `corepack enable pnpm`).

## Ports

The database publishes on host port **5434**, not the conventional 5432, because 5432 and
5433 were already taken by unrelated projects on the machine this was built on.
The container still listens on 5432 internally, so the api service reaches it at
`db:5432`.
Change the host port in `docker/compose.yml` and `.env` together if 5434 is inconvenient.

The API publishes on host port 3000.

## Setup

    cp .env.example .env
    pnpm install
    docker compose -f docker/compose.yml up -d db
    pnpm --filter @app/api migrate:dev
    pnpm --filter @app/api fixture

`pnpm install` may stop with `ERR_PNPM_IGNORED_BUILDS` if a dependency's build script has
not been approved.
`pnpm-workspace.yaml` already approves the ones this project needs; for anything new, run
`pnpm approve-builds <package> --all`.

## Run

Locally, with the database in Docker:

    set -a && . ./.env && set +a
    pnpm --filter @app/api dev

The whole stack in Docker:

    docker compose -f docker/compose.yml up -d --build

Either way the API answers on http://localhost:3000.

    curl -s localhost:3000/health
    curl -s "localhost:3000/atoms?status=unlocked"
    curl -s localhost:3000/atoms/character:ming

On a freshly loaded fixture, `status=unlocked` returns only the seven root atoms (three
strokes, an initial, a final, two tones) and `character:ming` reports `unlocked: false`
with its two parts listed.

## Test

The API tests need `TEST_DATABASE_URL` in the environment; vitest does not read `.env` on
its own.

    set -a && . ./.env && set +a
    pnpm test                         # every workspace
    pnpm typecheck

    pnpm --filter @app/domain test    # pure unlock logic, no database needed
    pnpm --filter @app/api test       # needs TEST_DATABASE_URL and a running database

Run a single test file:

    pnpm --filter @app/api exec vitest run test/routes.test.ts

The API suite TRUNCATEs every table before each test.
It refuses to run unless `TEST_DATABASE_URL` differs from `DATABASE_URL` and names a
database ending in `_test`, so a mistyped `.env` cannot wipe development data.

## Layout

| Path | Purpose |
| --- | --- |
| `packages/contracts` | zod schemas shared by API and web |
| `packages/domain` | pure unlock and mastery logic, no I/O |
| `apps/api` | Fastify + Prisma service |
| `docker` | compose topology and the API image |

`packages/domain` holds the rule the whole product rests on: an atom is unlocked only when
every child edge has all its required skills mastered, where mastery means at least two
verified successes at an interval of a day or more.
It takes mastery as a plain lookup function, so it needs no database and no fixtures to
test.

## What is not here yet

This is Plan 1 of five.
Scheduling (FSRS), session and queue building, answer grading, the Python seeder that
generates the real curriculum from open datasets, and the web client all follow in later
plans.
`ReviewState` carries the FSRS columns already so scheduling can be added without a
migration.
