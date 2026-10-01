# Design: Compositional Mandarin Learning App (v1)

Date: 2026-09-18
Status: Approved
Scope: v1 foundation tracks (pinyin sound atoms, hanzi stroke/component atoms)

## Problem

Learning Mandarin from wordlists forces rote memorization of wholes whose parts were never taught.
The learner wants the opposite: learn the smallest meaningful units first, then build larger units out of units already mastered, so retention comes from understanding structure plus spaced repetition rather than from bulk memorization.

Existing apps do not do this.
Duolingo teaches whole words with fixed lessons; Anki decks have no prerequisite structure; Skritter teaches strokes but not compositional gating.

## Goal

An interactive, self-hosted app where every item is unreachable until its parts are mastered, covering both foundational Mandarin domains:

- Pinyin: initials, finals, tones, then syllables assembled from them.
- Hanzi: strokes, components, then characters assembled from them.

Success criteria for v1:

1. A fresh profile can only be offered atoms with no unmastered parts (strokes, initials, finals, tones).
2. A character cannot appear in any drill until its components are mastered at the relevant skill.
3. Sessions are assembled automatically from recall history, not from hand-authored lesson lists.
4. Daily use is sustainable: one goal, one streak, and a backlog that cannot outgrow the learner.

## Decisions

| Decision | Choice | Reason |
| --- | --- | --- |
| v1 scope | Both foundation tracks on one shared engine | Proves the compositional model across two unlike domains, which is where architecture risk lives |
| Hosting | Self-hosted full stack via docker compose | Learner data stays on the local machine; Postgres is source of truth |
| Content source | Open datasets plus local TTS, LLM mnemonics baked in at seed time | Cheap, reproducible, offline, no runtime model calls and no runtime hallucination risk |
| Progression | Mastery-gated prerequisite graph plus auto-built session queue | Directly enforces "parts before wholes" instead of relying on lesson ordering |
| Hanzi drills | Assemble plus write, with recognize for review | Assembly is the drill that teaches structure; writing cements motor memory |
| Speaking | Browser SpeechRecognition grading, behind a pluggable interface | Learner's explicit choice; limitations recorded below and mitigated |
| Game layer | Daily goal, streak, progress map only | Enough pull to show up daily with no mechanic that punishes hard reps |
| Stack | TypeScript app plus one-shot Python seeder | Shared types across the core contract; Python only where the data and TTS tooling live |

## Domain Model

### Atoms

One `Atom` table for both tracks.
`kind` distinguishes node type, `track` is a tag used only for interleaving and display.

| kind | track | v1 count | example |
| --- | --- | --- | --- |
| `stroke` | hanzi | ~30 | heng, shu, pie, shuwangou |
| `component` | hanzi | ~250 | person radical, mouth, sun |
| `character` | hanzi | ~600 (HSK 1-3) | ming, ni, hao |
| `initial` | pinyin | 21 plus zero initial | zh, x, b |
| `final` | pinyin | ~37 | ang, iao, u-umlaut |
| `tone` | pinyin | 5 | rising (2nd) |
| `syllable` | pinyin | ~1200 toned | xiang3 = x + iang + tone3 |

Words and sentence patterns are future `kind` values and require no schema change.

### Compositions

One `Composition` edge table: `(parent_atom_id, child_atom_id, slot_index, layout, required_skills)`.

- Character to components carries the IDS layout operator from the dataset (left-right, top-bottom, enclosure, and so on).
- Component to strokes carries ordered stroke slots.
- Syllable to parts carries slots `initial`, `final`, `tone`.

This is the central design claim: a stroke composing a radical and an initial composing a syllable are the same relation.
One unlock engine, one queue builder, and one progress map therefore serve both tracks.

### Review state and mastery

`ReviewState` is keyed `(user_id, atom_id, skill)` where `skill` is one of `recognize`, `write`, `assemble`, `hear`, `say`.
It stores FSRS fields: `stability`, `difficulty`, `due_at`, `reps`, `lapses`, `last_grade`.

Mastery bar for an `(atom, skill)` pair: at least 2 successful recalls and a current scheduling interval of at least 1 day.

### Unlock rule

An atom is locked until every child in `Composition` has reached the mastery bar for the skills that child contributes.
Writing a character requires its components mastered at `write`; hearing a syllable requires its parts mastered at `hear`.

Locked atoms cannot appear in a session, cannot be reached by search, and cannot be started manually.
Unlock status is recomputed on rep commit, walking only the dependents of the affected atom.

`say` reps are recorded with `self_reported` provenance and are excluded from the mastery bar.
They never unlock a downstream atom.

## Scheduler and Session Engine

### Scheduler

FSRS via `ts-fsrs`, not SM-2.
FSRS models stability and difficulty separately, so easy atoms stop consuming reps while weak atoms return quickly, and it yields the interval value the unlock bar needs.

Each rep submits a grade of `again`, `hard`, `good`, or `easy`; FSRS returns the next `due_at`.

### Queue builder

Runs server-side at session start, in fixed order:

1. Overdue reviews, oldest `due_at` first, with a hard cap so a large backlog does not become an unfinishable session.
   Excess remains queued for later.
2. New atoms, up to a daily new-atom budget (default 8), drawn from the unlocked frontier and ordered shallowest-first so strokes and initials precede characters and syllables.
3. Interleaving pass that shuffles the result so consecutive reps differ in track and kind.
   Same-kind blocks let the learner pattern-match the answer format instead of the content.

### Backlog throttle

When overdue count exceeds a threshold, the new-atom budget drops to zero until the backlog clears.
This is a built-in rule rather than a setting, because an unchecked frontier outrunning memory is the standard failure mode for spaced-repetition apps.

### Daily goal and streak

Goal is rep-count based, default 40 reps.
Streak increments on goal completion, not on opening the app.

### Service boundaries

- `graph`: atoms, compositions, unlock recompute. No knowledge of time or scheduling.
- `scheduler`: FSRS and review state. No knowledge of drills.
- `session`: assembles queues, commits reps, emits unlock events, orchestrates the other two.
- `grading`: pluggable graders, one per answer shape.
- `stats`: streak, daily goal, retention rate, upcoming-review forecast.
- `media`: read-only serving of seeded audio.

Each is independently unit-testable; `graph` and `scheduler` need no database fixtures beyond a small in-memory graph.

## Drills and Grading

Each rep is an `(atom, skill)` pair mapped to a drill component:

| atom kind | skill | drill |
| --- | --- | --- |
| `stroke` | write | trace on canvas, order and direction enforced |
| `stroke` | recognize | name and shape match |
| `component` | write | stroke-by-stroke recall with no outline shown |
| `component` | recognize | meaning, plus "which of these characters contains it" |
| `character` | assemble | drag mastered components into IDS layout slots |
| `character` | write | full stroke quiz from a meaning plus pinyin prompt |
| `character` | recognize | character to meaning and pinyin, and the reverse |
| `initial`, `final` | hear | minimal-pair discrimination |
| `initial`, `final` | say | prompt, speak, ASR check |
| `tone` | hear | identify contour heard, then tone-pair drills |
| `syllable` | hear | audio to typed pinyin with tone number |
| `syllable` | say | pinyin shown, speak, ASR check |

### Assemble drill

Slots are rendered from the real `layout` operator, so a left-right character shows two side-by-side slots and a top-bottom character shows stacked slots.
Distractor components are drawn from visually similar atoms the learner already knows, which trains the discrimination that most often breaks beginners.

### Grading authority

Grading is server-authoritative.
Client-side checks exist for immediate feedback only and are never the sole guard.

- Write: the client posts the stroke sequence it accepted; the server re-validates it against canonical stroke data.
- Assemble, recognize, typed pinyin: the client posts the answer payload; the server compares it to truth.
  The client never posts a verdict.
- Say: the transcript originates in the browser and the server has no audio, so the result is unverifiable by construction.
  It is stored with `self_reported` provenance, weighted out of the mastery bar, and cannot unlock anything.

### SpeechGrader interface

One v1 implementation, `WebSpeechGrader`, using the browser SpeechRecognition API.

Known limitations, accepted by the learner:

- Chrome streams microphone audio to Google servers and requires network, which is the one exception to keeping data on the local machine.
- Firefox and Safari do not support the API.
- It grades segments, not tones, and will accept a wrong tone as correct.

Mitigations: grading sits behind the `SpeechGrader` interface so pitch-contour grading can replace it without touching drills; every `say` rep retains the learner's recording locally (IndexedDB, capped ring buffer) for self-comparison against the reference audio.

### Failure handling

- Missing audio file: rep is skipped and the atom is flagged in the content-health view.
- Microphone denied or API unsupported: the drill degrades to record-and-compare with self-grade and the session continues.
- Canvas unsupported: the track degrades to recognize-only.

## System Architecture

Four compose services, three long-running plus one on-demand:

```
web      React 19 + Vite + TypeScript    5173 in dev, nginx in prod
api      Fastify + TypeScript + Prisma   3000
db       Postgres 16                     5432, named volume
seeder   Python 3.12, one-shot           compose profile: seed
```

One shared volume, `audio/`, written by `seeder` and served read-only by `api`.

### Shared contract

A `packages/contracts` workspace holds zod schemas for every API payload.
The API validates requests against them and the client infers its types from the same schemas.
The atom graph and rep payloads are the core contract, so this removes the most expensive class of drift bug in the project.

### Repo layout

```
apps/web              React app
apps/api              Fastify: graph, scheduler, session, grading, stats, media
packages/contracts    zod schemas and shared types
seeder/               Python pipeline and vendored dataset licenses
docker/               compose files, Dockerfiles, nginx config
docs/                 specs and ADRs
```

### Frontend routes

- `/` today view: goal ring, streak, start session, what unlocks next
- `/session` rep runner, one drill per rep, no navigation out mid-rep
- `/map` progress map: mastered, unlocked, locked, with the current frontier highlighted
- `/atom/:id` atom detail: parts, what it builds into, mnemonic, rep history
- `/health` content health: missing audio, orphan atoms, unreviewed mnemonics, suspicious decompositions

### Session data flow

1. `POST /sessions` returns a queue with everything needed to render each rep (audio URLs, stroke data, distractors), so no mid-session round trip stalls the learner.
2. The client runs a rep and posts `POST /sessions/:id/reps` with the answer payload.
3. The server grades, updates `ReviewState` via FSRS, and recomputes unlock status for the affected atom's dependents only.
4. The response carries `correct`, `correctAnswer`, and `newlyUnlocked`; the client shows feedback and celebrates unlocks at session end.
5. `POST /sessions/:id/complete` commits streak and daily goal.

### Auth

None in v1.
Single user, bound to localhost in compose, no login screen.
A `user_id` column exists from the first migration with a default single row, so adding accounts later is a migration rather than a rewrite.

### Durability and concurrency

Each rep commit is a single transaction covering grade, review-state update, and unlock recompute.
A browser crash mid-session loses at most the current rep and never corrupts scheduling.
Session rows are resumable: reopening `/session` continues the existing queue instead of rebuilding it.

## Seed Pipeline

Run on demand: `docker compose --profile seed run seeder`.

1. Vendor datasets with their licenses: Make Me a Hanzi (stroke paths and IDS decomposition, Arphic Public License lineage), CC-CEDICT (definitions, CC BY-SA), HSK 3.0 word lists (ordering only).
2. Select the v1 character set (HSK 1-3, about 600 characters), then transitively pull in every component and stroke those characters require.
   The graph defines its own scope; no atom list is hand-maintained.
3. Generate the pinyin side programmatically from attested single-character readings already present in the pinned Make Me a Hanzi dictionary.
   Initial/final parsing follows finite pinyin spelling rules; no additional pronunciation dataset is needed, and lexical tone combinations are not invented by a Cartesian product.
4. Generate audio with Piper, a local neural TTS that synthesizes inside the container without a network connection.
   As of Plan 3, the maintained Piper runtime is GPL-3.0-or-later, and the available Mandarin voice models need separate provenance review; neither is assumed permissively licensed.
   Piper is chosen over edge-tts, which calls a Microsoft endpoint through an unofficial API and is the wrong dependency for a self-hosted, offline-capable box.
   Output is one mp3 per syllable and per character into the `audio/` volume.
5. Generate mnemonics in one offline LLM pass into `seed/mnemonics.json`, each entry flagged `reviewed: false` and listed in `/health` until reviewed.
   An API key is needed at seed time only.
   Skipping this step leaves mnemonic fields empty and the app still works.
6. Emit deterministic seed data with a stable content digest.
   Prisma migrations own schema changes; a transactional seed loader applies the generated data so re-running the same input is idempotent without duplicate atoms or loss of review history.

## Testing Strategy

- Unit (vitest): unlock logic and the FSRS wrapper against hand-built ten-atom graphs with no database.
  Every grader against correct, incorrect, and malformed payloads.
- Integration: API against an ephemeral Postgres, covering queue assembly, the backlog throttle, rep-commit transactionality, and session resumption.
- End-to-end (Playwright): the acceptance test for the core requirement.
  A fresh profile is offered only strokes, initials, finals, and tones; a target character is unreachable; after mastering its components the character appears in the assemble drill; a tampered client answer is rejected server-side.
- Seeder: golden-file test over a twenty-character sample, so a dataset refresh cannot silently reshape the graph.

## Out of Scope for v1

None of these require schema changes when added later:

- Words and multi-character vocabulary
- Grammar and sentence patterns
- Reading passages
- Free-draw handwriting recognition
- Pitch-contour tone grading
- Cloud sync and accounts
- Mobile PWA packaging

## Risks

1. Stroke taxonomy.
   Make Me a Hanzi provides stroke paths, not stroke type labels.
   Classifying paths into the roughly thirty named strokes requires a heuristic pass in the seeder and is the one piece of genuinely unknown work in v1.
   Fallback: strokes become ordered unnamed slots and the stroke track drills order and direction only.
2. Decomposition quality.
   IDS data contains single-component characters and historical decompositions that do not help a learner.
   The seeder flags suspicious nodes into `/health` for review rather than treating the data as clean.
3. Frontier outrunning memory.
   Mitigated by the backlog throttle.
4. Speech grading validity.
   Recorded above; contained by provenance weighting and the pluggable grader interface.
