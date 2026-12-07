# Compositional Mandarin Learning App

A self-hosted Mandarin trainer with a curated beginner chapter and a prerequisite graph for ongoing study.
Hanzi strokes compose components, components compose characters, and pinyin initials, finals, and tones compose syllables.
In graph practice, an atom unlocks when the required skills for its parts are mastered.

One `Composition` edge table serves both tracks, which is why a single unlock rule gates
明 behind 日 and 月 and gates xiǎng behind x, iang and the third tone.

Design: `docs/superpowers/specs/2026-09-18-chinese-atom-graph-design.md`
Plans: `docs/superpowers/plans/`

## Requirements

Docker with a running daemon, Node 22.12 or newer, and pnpm 10 or newer (this repo was built
with Node 24 and pnpm 12 via corepack: `corepack enable pnpm`).

## Ports

The database publishes on host port **5434**, not the conventional 5432, because 5432 and
5433 were already taken by unrelated projects on the machine this was built on.
The container still listens on 5432 internally, so the api service reaches it at
`db:5432`.
Change the host port in `docker/compose.yml` and `.env` together if 5434 is inconvenient.

The API publishes on host port **3434** (avoiding host port 3000).
The browser app publishes on `http://127.0.0.1:5173`, with same-origin API and media proxies.
`APP_TIMEZONE` defines the study day for daily goals, streaks, and new-rep budgets.
The API defaults to UTC; set `APP_TIMEZONE` in your shell or pass `--env-file .env` to `docker compose` to forward the value from the root `.env` into the API container.
Compose does not automatically load the root `.env` when using `docker/compose.yml`.

## Setup

    cp .env.example .env
    pnpm install
    docker compose -f docker/compose.yml up -d db
    pnpm --filter @app/api migrate:dev

Load the full curriculum with the one-shot seeder below before studying.
For a small demo instead, run `pnpm --filter @app/api fixture` on an otherwise empty development database.
Do not load the demo fixture after the full seed.
If demo review state or answered reps exist, the full seeder refuses to replace the graph; use a fresh database for the full curriculum rather than deleting learner progress, unless you pass `--reset-progress` (see Curriculum order).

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

Either way the API answers on http://localhost:3434.
For local web development, run `pnpm --filter @app/web dev` in another terminal after starting the API.
For the packaged browser app, use the Docker stack and open `http://127.0.0.1:5173`.
The nginx server supports direct navigation to `/session`, `/lesson-session/:id`, and `/atom/:id`.

    curl -s localhost:3434/health
    curl -s "localhost:3434/atoms?status=unlocked"
    curl -s localhost:3434/atoms/character:ming

On the demo fixture, `status=unlocked` returns only the seven root atoms (three strokes, an initial, a final, two tones) and `character:ming` reports `unlocked: false` with its two parts listed.
Full-curriculum character IDs use Unicode-based names such as `character:u660e`.

For the full curriculum, build all three application images, start the stack, then run the one-shot seeder:

    docker compose -f docker/compose.yml build api web seeder
    docker compose -f docker/compose.yml up -d api web
    docker compose -f docker/compose.yml --profile seed run --rm seeder

The seed command validates pinned sources, builds the graph, downloads and verifies the Chaowen voice on first use, renders missing MP3s, and loads graph, audio mappings, and immutable writing references in one database transaction.
When upgrading existing Plan 3 content, rebuild `api web seeder`, start `api web`, and run the one-shot seeder before practicing.
The curriculum has 1,482 atoms (655 characters, 276 components, 24 strokes, 465 syllables, 22 initials, 35 finals, 5 tones), 4,056 edges, 1,182 audio mappings, and 24 writing references.
Its content digest is `f223ba2f747a6f1b884a3aa033aea670786a356f8668bdb5367260772ee37831`.
Each character has one main reading for drills and sound; the atom page also lists up to six other dictionary readings with their meanings, which are not drilled.
Repeat seeding preserves existing learner progress and rejects changed references under the same content digest.
Run it again after a restart to verify an unchanged seed; it reports atom, edge, clip and mapping counts, diagnostics, content digest, missing audio, and whether content changed.
The `voice-cache` and `generated-audio` volumes persist downloads and clips; the API mounts the audio volume read-only.
The initial voice download and full audio render can take several minutes.
An optional reviewed mnemonic JSON map can be imported explicitly with `docker compose -f docker/compose.yml --profile seed run --rm -v ./mnemonics.json:/mnemonics.json:ro seeder python -m seeder seed --mnemonics /mnemonics.json`.
Run that example from the repository root after creating `mnemonics.json` there.
No mnemonic generation runs during seeding.
The default learner is created at API startup without loading demo atoms.
For pinned source hashes, upstream versions, and licenses, see [seeder/SOURCES.md](seeder/SOURCES.md) and [seeder/VOICE.md](seeder/VOICE.md).

## First-numbers pilot

Today offers three subchapters for 一, 二, and 三 on the full seeded corpus.
Listen for their quantities, recognize the characters, then practice writing them from memory.
Each subchapter teaches its material before one group quiz with 6, 4, or 5 questions in order.
If an objective is missed, the subchapter saves the original result and offers supported practice followed by a fresh question for that objective.
Passing unlocks the next subchapter immediately, and the learner can pause at any saved step.

The same FSRS system schedules later review of the nine assessed sound, recognition, and handwriting pairs.
Corrections and closely repeated authored quiz answers are recorded without adding spaced-review ratings or mastery successes.
The graph still applies its original mastery gate to structural unlocks, and legacy practice retains its daily allowance and overdue cutoff.
An existing open session resumes in its original format before any new lesson can start.

The pilot uses migration `20261118010000_curated_lessons` and the existing corpus, audio mappings, and writing geometry.
An installed upgrade requires matching API and web builds and a verified backup before applying the additive migration.
The pilot requires Mandarin-speaker review of its generated audio and beginner-facing content before learner release.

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

    $env:FFMPEG_PATH = 'C:/tools/ffmpeg/bin/ffmpeg.exe'
    & $env:FFMPEG_PATH -version
    Get-Content .env | ForEach-Object {
      if ($_ -match '^(DATABASE_URL|TEST_DATABASE_URL)=(.*)$') {
        [Environment]::SetEnvironmentVariable($matches[1], $matches[2].Trim('"'), 'Process')
      }
    }

On Windows hosts with slow `localhost` database resolution, use `127.0.0.1` as the host in both exported URLs while retaining their distinct database names.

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

Browser verification uses Playwright 1.63.0 and a disposable Fastify/Vite harness on OS-assigned localhost ports.
Install its browser once with `pnpm --filter @app/web exec playwright install chromium`.
Export both database URLs and `FFMPEG_PATH`, ensure `uv` is available, and run the final gates sequentially:

    pnpm --filter @app/contracts test
    pnpm --filter @app/domain test
    pnpm --filter @app/scheduler test
    uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest discover -s seeder/test
    pnpm --filter @app/api test
    pnpm --filter @app/web test
    pnpm typecheck
    pnpm --filter @app/web build
    pnpm --filter @app/web exec playwright test
    docker compose -f docker/compose.yml config --quiet
    docker compose -f docker/compose.yml build web api seeder

The browser harness resets only the guarded test database, invokes the real pinned Python corpus loader, generates temporary playable audio, and closes its servers and database clients in teardown.
Never run Python loader, API, or Playwright database suites concurrently.
The browser suite uses one worker with desktop and 360-pixel mobile projects, including real touch gestures.
Failure screenshots and traces are written under `artifacts/plan-4/playwright`; named verification screenshots are under `artifacts/plan-4`.
The full-corpus API regression verifies all 53 references, genuine HTTP handwriting progression, repeat-seed progress preservation, and 16 distinct cold audio decodes under the existing 15-second transaction budget.
Its browser fixture uses synthetic playable audio for deterministic tests; the packaged smoke check separately verifies real generated pronunciation audio.
The current browser gate covers Chromium desktop and touch-enabled Chromium at 360 pixels; it does not certify physical iOS devices or other browser engines.
For read-only checks against an existing learner, use `/api/stats`, `/api/sessions/current/summary`, `/api/atoms/:id`, `/media/:id`, Today, and atom detail.
An empty learner's summary returns `404` with `no_open_session`.
Do not replay disposable study tests against the main database or visit `/sessions/current` as a read-only probe; that endpoint can update pending reps.
See [docs/HANDOVER.md](docs/HANDOVER.md) for dated verification evidence and local artifact paths.

## Layout

| Path | Purpose |
| --- | --- |
| `packages/contracts` | zod schemas shared by API and web |
| `packages/domain` | pure unlock and mastery logic, no I/O |
| `packages/scheduler` | FSRS scheduling and persisted review state |
| `apps/api` | Fastify + Prisma service |
| `apps/web` | React study client and disposable browser verification |
| `docker` | compose topology, API/seeder images, and nginx web image |
| `seeder` | pinned source validation, graph build, audio render, transactional load |

`packages/domain` holds the rule the whole product rests on: an atom is unlocked only when
every child edge has all its required skills mastered, where mastery means at least two
verified successes at an interval of a day or more.
It takes mastery as a plain lookup function, so it needs no database and no fixtures to
test.

## Studying

Open the browser app for Today, Start or Resume session, handwriting, recognition, hearing, assembly, and informational atom detail.
New material in browser sessions moves through learning, a worked example, unscored practice, and a quiz.
Stroke lessons show a real character and its meaning as context; previewing the character does not unlock it.
Missed quiz items return once later in the session, and FSRS schedules future reviews using correctness and optional effort.
Guided progress is saved between steps, and sessions created by older clients retain their existing behavior.
Handwriting is graded from submitted strokes on the server; typing the displayed form does not earn writing credit.
If an answer response is lost, the client checks the owned receipt before claiming success and retains the answer and effort for explicit retry when still pending.
Ending a session preserves answered progress; unanswered new offers still count toward that day's allowance.
The API examples below remain useful for integrations.

    curl -s -X POST localhost:3434/sessions    # start or resume a session
    curl -s localhost:3434/sessions/current    # resume after a reload
    curl -s localhost:3434/stats                # day, goal, streak, backlog

Each session persists its queue as rep rows, so a reload resumes the pending reps.
Replace the two values below with IDs returned by `POST /sessions`, then answer a rep with a JSON body:

    session_id='paste-session-id'
    rep_id='paste-rep-id'
    curl -s -X POST -H 'Content-Type: application/json' \
      -d '{"answer":{"kind":"text","text":"日"},"effort":"easy"}' \
      "http://localhost:3434/sessions/$session_id/reps/$rep_id"

Other answer shapes include `{"answer":{"kind":"choice","choiceId":"component:ri"}}` and `{"answer":{"kind":"assembly","slots":[{"slotIndex":0,"atomId":"component:ri"}]}}`.
The optional `effort` is `hard` or `easy` and affects the rating only when the server grades the answer correct.
The client cannot submit a correctness verdict.

When the sitting is finished, close it even if its pending queue is empty:

    session_id='paste-session-id'
    curl -s -X POST "http://localhost:3434/sessions/$session_id/complete"

Answering every rep alone leaves the session open, so another start would resume that empty queue.
After completion, `POST /sessions` builds the next queue subject to the daily offer quota and due dates.

Scheduling uses FSRS with fuzz disabled.
The daily goal is 40 answered reps, and the server offers at most 8 new atom-skill pairs per study day.
When 60 eligible schedulable reviews are overdue, new pairs pause until the backlog clears.
Locked targets and assembly reps with locked children do not count toward that backlog.
The study day follows `APP_TIMEZONE`.
Hanzi uses `recognize`, `write`, and `assemble` when graph prerequisites permit.
Pinyin uses server-graded `hear` when graph prerequisites and playable audio permit.
`say` remains unscheduled because browser speech recognition cannot verify tones.

## Curriculum order

The seeder teaches bottom-up and writes the order into `Atom.rank`, and the study queue offers new atom-skill pairs in that order.
Strokes and components come first, then characters that use them, so a fresh learner's first session is strokes only.
The first characters are 一 二 三 七 儿 元 八 人 大 天.
A pinyin syllable is introduced by the first-ranked character that uses it (stored as `introducedById`), and its pinyin pair waits until that character has review state; for example yi1 is introduced by 一.
Only syllables that some character uses are seeded.
The order is computed greedily, so a few common characters such as 口 (rank 158) and 日 (rank 163) come later than their frequency suggests.

Two reviewed data files carry the judgments that rules cannot make:

- `seeder/data/stroke-name-overrides.tsv` names strokes that the pinned cnchar data gets wrong or lacks.
- `seeder/data/gloss-overrides.tsv` fixes glosses and readings (236 rows, 11 of them reading overrides).

Both files are project data that Haga reviews.
Every row needs a reason, and rows are added only for residuals that the rules cannot handle.
They are not recorded in `source_hashes`; their effect is in the graph digest, so comment-only edits never block reseeding.

A changed graph cannot replace one that has learner progress.
To upgrade an installed stack across such a change, pass `--reset-progress` to the seeder.
It deletes the learner's review states, sessions, and reps inside the seed transaction and keeps the user row.
Snapshot the learner rows first, then rebuild `api web seeder`, start `api web`, and run the seeder with `--reset-progress`:

    docker compose -f docker/compose.yml --profile seed run --rm seeder python -m seeder seed --reset-progress

The image's default command is `python -m seeder seed`, so the flag needs the full command; verify the counts above afterward.

## Progress map and content health

`/map` shows structural progress: locked, unlocked, and mastered atoms, partial skill status, and which unlocked atoms still have unstarted skills ("New skills available").
Focusing an atom lists every prerequisite and dependent occurrence by slot, 24 per direction per page, with links to atom detail.
`/health` is a read-only review of missing or unsafe audio mappings, orphan atoms, unreviewed mnemonics, and seeder source diagnostics.
Source diagnostics appear only after a compatible seed has captured them; before that the page reports their totals as unknown rather than zero.
The audio file check inspects only the files on the current page and reports presence, not playback.
Both pages use GET requests only and never change learner progress; paged links that go stale after a content change offer an explicit restart.
The matching API endpoints are `GET /progress`, `GET /progress/:id`, `GET /content/health`, and `GET /content/health/audio`, paged with opaque cursors (at most 50 catalog, issue, or file items, and 24 relationship occurrences per direction).

When upgrading an installed Plan 4 stack, rebuild `api web seeder`, start `api web` (the API applies the additive diagnostics migration on startup), then run the one-shot seeder once to capture diagnostics.

## Cloud deployment

To access the app from a phone or tablet without keeping your PC running, deploy PostgreSQL on Neon, the Dockerized API on Render, and the web client on Vercel.
See [docs/DEPLOY.md](docs/DEPLOY.md) for the step-by-step setup covering Neon seeding, `AUDIO_ARCHIVE_URL` audio hydration, `APP_AUTH_PASSWORD` protection, and `vercel.json` rewrites.

## What is not here yet

Speech grading exists, but its results are `self_reported` and cannot unlock an atom because browser speech recognition does not reliably verify tones.
