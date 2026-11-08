# Guided Learning Flow Implementation Plan

**Goal:** Teach new curriculum items in meaningful, guided steps before quizzing them and repeating missed quiz items.

**Architecture:** Extend persisted session reps with guided-phase state and bounded retries, while preserving server-authoritative grading and FSRS scheduling.
Derive stroke context from verified graph paths to meaningful characters and expose it as a preview, not an unlocked quiz target.
The web client renders the persisted phases and reuses existing drill and recovery machinery.

**Tech stack:** TypeScript, Fastify, Prisma, PostgreSQL, React, Zod, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-10-30-guided-learning-flow-design.md`.

## Global constraints

- Preserve existing learner progress, graph, curriculum order, daily budget, mastery and FSRS rules.
- Teaching and assisted practice cannot grade, schedule, or unlock content.
- Keep session transitions and quiz grading transactional, user-scoped, resumable, and idempotent.
- Use real character meanings and graph paths for stroke examples; do not ascribe character meaning to every instance of the stroke.
- Never run disposable database suites concurrently or against the main database.
- Commit, push, merge, and installed deployment require explicit authorization.

## Review focus

- A refresh or lost response during each guided phase restores a safe state without grading twice.
- An existing open session and previously scheduled reviews remain usable after migration.
- An indirect stroke example exposes its real component path and never makes its locked character quiz eligible.
- Repeated failures cannot create an infinite queue, inflate new-item budgets, or discard future due review.
- Unsupported media, writing capability, empty examples, and narrow mobile layouts receive accessible fallbacks.

## Task 1: Verify meaningful stroke examples

**Files:** `apps/api/src/session/`, `apps/api/test/`, `packages/contracts/src/session.ts`.

- [ ] Add a failing graph-backed test for direct and indirect paths from stroke to meaningful character, deterministic earliest-ranked selection, cycles, and missing examples.
- [ ] Implement a bounded, deterministic graph traversal that returns the character and the actual path, using existing graph data and no fabricated content.
- [ ] Include the validated preview in new stroke rep views without changing unlock eligibility.
- [ ] Run focused API tests and verify all 24 seeded strokes have meaningful examples.

## Task 2: Persist guided phases

**Files:** `apps/api/prisma/schema.prisma`, new Prisma migration, `packages/contracts/src/session.ts`, `apps/api/src/session/`, `apps/api/test/`.

- [ ] Add failing tests for first introduction, example, assisted practice, quiz transition, resume, duplicate transition, ownership, and old pending reps.
- [ ] Add backward-compatible persisted phase data for new reps and an authorized, idempotent transition endpoint.
- [ ] Keep phase transitions separate from answer submission, grading, mastery, and FSRS state.
- [ ] Apply the migration only to the guarded test database; verify existing review and session rows survive.

## Task 3: Repeat incorrect quiz answers safely

**Files:** `apps/api/src/session/rep-service.ts`, `apps/api/src/session/session-service.ts`, `apps/api/src/stats/`, `apps/api/test/`, `packages/contracts/src/session.ts`.

- [ ] Add failing tests for incorrect answers, repeat placement after other pending items, one bounded repeat per source rep, early session end, retries after lost responses, and concurrent submissions.
- [ ] Create the repeat transactionally with the original graded answer, preserving server grading and future FSRS scheduling.
- [ ] Ensure repeat reps are not counted as new offers and cannot recursively create more repeats.
- [ ] Verify persisted queue and counts remain consistent after restart and completion.

## Task 4: Guided learning interface

**Files:** `apps/web/src/pages/session.tsx`, `apps/web/src/session/`, `apps/web/src/drills/`, `apps/web/src/styles.css`, `apps/web/test/`.

- [ ] Add failing tests for introduction, meaningful stroke context, worked example, assisted practice, quiz, feedback, retry, and resume.
- [ ] Render short, accessible steps using existing prompt and writing data, with an explicit distinction between stroke name and character meaning.
- [ ] Allow unsupported media and writing to degrade honestly; avoid revealing answers during the independent quiz.
- [ ] Preserve loss-of-response reconciliation and guard retained input during navigation.

## Task 5: Journey and release verification

**Files:** `apps/web/e2e/`, relevant test fixtures and documentation.

- [ ] Add a disposable-database browser journey covering a meaningful stroke, example, guided practice, failed quiz, later repeat, and reload at each phase.
- [ ] Verify keyboard access, 360-pixel mobile, desktop, reduced motion, and no overflow.
- [ ] Run focused tests, workspace tests, typecheck, web build, Python suite if affected, and browser tests sequentially.
- [ ] Perform OCR review, inspect excluded test changes directly, document exact results and unresolved risks, and preserve unrelated worktree changes.
