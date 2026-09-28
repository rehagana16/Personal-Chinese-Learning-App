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
`APP_TIMEZONE` defines the study day for daily goals, streaks, and new-rep budgets.
The API defaults to UTC; set `APP_TIMEZONE` in your shell or pass `--env-file .env` to `docker compose` to forward the value from the root `.env` into the API container.
Compose does not automatically load the root `.env` when using `docker/compose.yml`.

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
The API media decoder and media tests also need FFmpeg on the host when tests run outside
Docker.
Install FFmpeg with your platform's package manager and make `ffmpeg` available on `PATH`, or
set `FFMPEG_PATH` to its absolute executable path.
Verify either setup with `ffmpeg -version` or by running the executable referenced by
`FFMPEG_PATH`.

PowerShell example:

    $env:FFMPEG_PATH = 'C:\\tools\\ffmpeg\\bin\\ffmpeg.exe'
    & $env:FFMPEG_PATH -version

POSIX shell example:

    export FFMPEG_PATH=/path/to/ffmpeg
    "$FFMPEG_PATH" -version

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
| `packages/scheduler` | FSRS scheduling and persisted review state |
| `apps/api` | Fastify + Prisma service |
| `docker` | compose topology and the API image |

`packages/domain` holds the rule the whole product rests on: an atom is unlocked only when
every child edge has all its required skills mastered, where mastery means at least two
verified successes at an interval of a day or more.
It takes mastery as a plain lookup function, so it needs no database and no fixtures to
test.

## Studying

    curl -s -X POST localhost:3000/sessions    # start or resume a session
    curl -s localhost:3000/sessions/current    # resume after a reload
    curl -s localhost:3000/stats                # day, goal, streak, backlog

Each session persists its queue as rep rows, so a reload resumes the pending reps.
Replace the two values below with IDs returned by `POST /sessions`, then answer a rep with a JSON body:

    session_id='paste-session-id'
    rep_id='paste-rep-id'
    curl -s -X POST -H 'Content-Type: application/json' \
      -d '{"answer":{"kind":"text","text":"日"},"effort":"easy"}' \
      "http://localhost:3000/sessions/$session_id/reps/$rep_id"

Other answer shapes include `{"answer":{"kind":"choice","choiceId":"component:ri"}}` and `{"answer":{"kind":"assembly","slots":[{"slotIndex":0,"atomId":"component:ri"}]}}`.
The optional `effort` is `hard` or `easy` and affects the rating only when the server grades the answer correct.
The client cannot submit a correctness verdict.

When the sitting is finished, close it even if its pending queue is empty:

    session_id='paste-session-id'
    curl -s -X POST "http://localhost:3000/sessions/$session_id/complete"

Answering every rep alone leaves the session open, so another start would resume that empty queue.
After completion, `POST /sessions` builds the next queue subject to the daily offer quota and due dates.

Scheduling uses FSRS with fuzz disabled.
The daily goal is 40 answered reps, and the server offers at most 8 new atom-skill pairs per study day.
When 60 eligible schedulable reviews are overdue, new pairs pause until the backlog clears.
Locked targets and assembly reps with locked children do not count toward that backlog.
The study day follows `APP_TIMEZONE`.
Only `recognize`, `write`, and `assemble` enter the queue.

## What is not here yet

Plans 3 to 5 will add the real curriculum from open datasets and Piper audio, the web client with its stroke canvas and assembly drill, and the progress map.
Hearing and speaking drills await seeded audio, so the pinyin track cannot progress past its root atoms until Plan 3.
Speech grading exists, but its results are `self_reported` and cannot unlock an atom because
browser speech recognition does not reliably verify tones.
