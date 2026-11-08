# Curated First-Numbers Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task in the main thread, respecting the repository's sequential execution instruction.

**Goal:** Deliver three curated first-numbers subchapters with grouped teaching, 6/4/5-question quizzes, targeted corrective retries, immediate chapter progression, and later pair-specific review.

**Architecture:** Keep one persisted session/rep system and the existing per-item scheduler.
Add an immutable authored pilot catalog, lesson-level lifecycle state, and explicit lesson question views.
Treat passed lessons as narrowly scoped authorization for their taught review pairs, without modifying the graph's long-term mastery rule or marking untaught sound parts as mastered.

**Tech Stack:** Existing TypeScript ESM, Zod, Fastify, Prisma 5/PostgreSQL 16, React/React Router, Vitest, Playwright, and Node crypto.
No new runtime dependency or curriculum reseed is required.

**Spec:** `docs/superpowers/specs/2026-11-01-curated-subchapters-design.md` and `docs/superpowers/specs/2026-11-01-pilot-chapter-first-numbers.md`.

## Approval and scope

Haga approved the pilot content, complete-subchapter pacing with optional continuation, and a mandatory pronunciation review before release on 2026-11-03.
Pronunciation review is still pending, not satisfied by that approval.
This plan is not authorization to commit, push, merge, reset progress, migrate the installed database, or deploy.
The present task writes planning documents only.

## Global Constraints

- Preserve existing users, review states, answered reps, open sessions, graph content, and media mappings.
- New lesson progression never waits for the existing one-day mastery interval.
- Keep the existing two-success/one-day numerical mastery rule for its current purpose.
- Teach all of a subchapter's learning material before its scored group quiz.
- Use quiz sizes 6, 4, and 5 for subchapters 1.1, 1.2, and 1.3 respectively.
- Correct only missed objectives and require fresh unassisted responses after correction teaching.
- Do not start another corrective round automatically after failure.
- Supported practice writes no scheduler state or verified-success evidence.
- Server-authoritative grading, ownership checks, transactional writes, and request-retry protection apply to both session types.
- The eight-new-pair limit and sixty-overdue threshold remain legacy-session policies; neither blocks starting or finishing an authored subchapter.
- Lesson completion does not create mastery records for component, stroke, initial, final, or tone prerequisites that were not assessed.
- Use pinned geometry and existing generated references; speaking remains optional and unverified.
- Do not add pinyin typing, timed scoring, assembly assessment, curriculum editing UI, or more chapters.
- Scope new content to the three approved lessons and their nine target pairs.
- Use existing desktop and 360-pixel mobile patterns, keyboard access, visible focus, and reduced-motion support.
- Never run API, Python loader, and browser database suites concurrently or against the main learner database.
- Preserve all unrelated working-tree changes; do not stage or commit them.

## Review Focus

1. Two tabs start or advance the same lesson: create one active session and one correction round, never skip a learning step; Tasks 2-4 cover this.
2. A request succeeds but its response is lost: receipt reconciliation preserves exactly one answer and scheduler mutation; Tasks 4 and 6 cover this.
3. Audio or handwriting becomes unavailable during a lesson: retain the required objective and resume position, never skip it and award a pass; Tasks 3, 4, and 6 cover this.
4. A migrated learner already has an unfinished legacy session and nonempty history: resume it unchanged, then offer the pilot without fabricating prior passes; Tasks 2, 3, and 7 cover this.
5. A lesson passes before graph mastery: its exact taught pairs remain reviewable, while unrelated items and prerequisite skills stay gated; Task 5 covers this.

## Source baseline and execution preparation

Planning baseline: branch `feat/v2-0-curriculum-quality`, HEAD `2177774`, with existing uncommitted guided-learning changes.
Read the full working-tree versions of the specs, `AGENTS.md`, `CLAUDE.md`, and `docs/HANDOVER.md` before execution.
Do not create a clean checkout at HEAD and accidentally omit the existing guided migrations, stroke context, or guided-session behavior this plan extends.
At execution time establish an isolated, reproducible base that includes those explicitly enumerated prerequisite files while retaining the original dirty checkout.
Do not copy `.env`, installed media, database backups, unrelated artifacts, or other user changes into a branch commit.
The prerequisite guided changes need a scoped OCR review receipt before integration; recorded historical test passes are not a current review receipt.
Each task's checkpoint is verification, not an automatic commit.

The relevant APIs were inspected in current source: `lockUserForSession`, `submitRep`, `loadRepReceipt`, `loadSchedulerState`, `saveSchedulerState`, `applyRating`, `gradeAnswer`, and `resolveWritingPrompt`.
`node:crypto.randomInt` was checked in the installed runtime and is available for persisted option shuffling.
Migration generation and library types must be checked again when implementation starts; generated Prisma files must never be edited by hand.

## File ownership and interfaces

### Authored content and pure rules

- Create `apps/api/src/lesson/pilot.ts`: immutable chapter `first-numbers`, version 1, lesson IDs `first-numbers-1-1`, `first-numbers-1-2`, and `first-numbers-1-3`; exact teaching steps, quiz definitions, explanations, supported practice, and one review template per assessed pair.
- Create `packages/contracts/src/lesson.ts`: definition/view schemas and mutation payloads, with public views excluding expected answers.
- Create `packages/domain/src/lesson.ts`: pure objective-resolution and progression rules; no database or network calls.
- Extend existing package `src/index.ts` exports.

`LessonPhase = 'learn' | 'quiz' | 'correction-learn' | 'correction-quiz' | 'passed'`.
`LessonDefinition` has `id`, `version`, `chapterId`, `title`, `objective`, `prerequisiteLessonIds`, `learningSteps`, `quiz`, and a correction explanation/practice definition for each assessed objective.
Lesson 1.1 has no lesson prerequisite, 1.2 requires a passed 1.1, and 1.3 requires a passed 1.2.
`LessonPracticeInput = { expectedPhase: 'learn' | 'correction-learn'; stepId: string; answer: Answer }`.
`LessonPracticeResult = { correct: boolean; expected: string }` exposes feedback only after a supported-practice submission.
`LessonAdvanceInput = { expectedPhase: Exclude<LessonPhase, 'passed'>; stepId: string | null }` uses a real step ID in teaching and null at a quiz-round boundary.
`LessonQuestionDefinition` has `id`, `objectiveId`, `targetAtomId`, `skill`, `presentation`, `choiceIds`, and server-only `correctChoiceId` for choice questions.
Question IDs are globally qualified immutable strings such as `first-numbers-1-1@1/Q1`.
`presentation` is one of `audio-quantity`, `character-quantity`, `quantity-character`, `write-character`, or `audio-character`.
Quantity choices are authored IDs with a numeral or object-count representation; character choices refer only to the three taught forms.
Writing definitions carry no choice answer and resolve expected medians from the target atom on the server.

`LessonLearningStep` has `id`, `kind: 'teach' | 'example' | 'practice'`, `title`, authored text, target references, and a practice-question reference only for practice steps.
Keep learning steps explicit rather than building a generic lesson scripting language.
Each practice step must pass its server check before the learner can advance past that step.

`LessonAttempt = { questionId: string; objectiveId: string; round: number; correct: boolean }` is a pure projection of answered reps from one lesson session.
`unresolvedLessonObjectives(questions, attempts): readonly string[]` returns objectives missed in the initial quiz and not subsequently resolved by the latest required corrective attempt.
Any initial-quiz mistake for an objective requires correction even if a second initial-quiz question for the same objective was answered correctly.
Independent review attempts from other sessions do not change this lesson's passing decision.
`nextLessonPhase(phase, allQuestionsAnswered, unresolvedCount): LessonPhase` implements only round-boundary transitions, not side effects.

`LessonQuestionView` exposes presentation, question/rep identifiers, prompt, safe choices, applicable audio URL, and applicable writing settings, but no `correctChoiceId` or hearing-answer translation/pinyin before submission.
Reuse the existing validated `WritingPrompt` transport and writing surface rather than inventing a second handwriting format; recall mode must not render its reference strokes or guides before feedback.
The server grades the submitted stroke coordinates independently; existing reference geometry in public source or transport is not treated as secret proctoring data.
The media URL can identify a syllable as existing media routes do; this is not an anti-inspection or proctoring system.
`LessonSessionView` exposes `id`, `lessonId`, `version`, `phase`, `stepIndex`, `round`, current learning step or current question, answered/total counts, unresolved objective IDs, completion timestamp, and required-media/input availability.
`LessonCatalogView` exposes this single chapter, three lessons, objectives, and `locked | available | in-progress | passed` status.

### Persistence and services

- Extend `Session` with nullable `lessonId`, nullable `lessonVersion`, nullable `lessonPhase`, `lessonStep Int @default(0)`, `lessonPracticePassed Boolean @default(false)`, and `lessonRound Int @default(0)`.
- Extend `Rep` with nullable globally qualified `lessonQuestionId`, nullable `lessonRound`, and `lessonChoiceOrder String[] @default([])`.
- Add a unique constraint on `(sessionId, lessonQuestionId, lessonRound)` and an index supporting user lesson-completion lookup.
- Legacy rows keep null lesson fields, zero step/round, and empty option order.
- Reuse `Rep` answer history, receipt fields, atom/skill identity, and `ReviewState`; do not add a second scheduler or a separate answer-history system.
- Identify lesson completion by `lessonPhase='passed'` together with `completedAt`, not by `completedAt` alone.
- Independent review reps may have `lessonQuestionId` while their session has `lessonId=null`; this selects an authored review template, not chapter advancement.
- Persist shuffled option IDs once per rep using standard-library randomness; refresh and receipt recovery return the same order.

Create `apps/api/src/lesson/lesson-service.ts` for lesson lookup, start/resume, learning, practice, and round advancement.
Create `apps/api/src/lesson/question-view.ts` for safe question rendering and actual media/writing availability.
Create `apps/api/src/lesson/review-eligibility.ts` for exact pair grants and selecting existing authored review templates.
Create `apps/api/src/lesson/routes.ts` for request parsing and route registration.
Reuse session transaction locking and scheduler repository functions rather than invoking a second transaction from inside a lesson mutation.

### HTTP surface

- `GET /lessons` returns `LessonCatalogView` and performs no learner-state mutation.
- `POST /lessons/:lessonId/start` takes existing writing capability and returns or resumes `LessonSessionView`; a different active session gives `409 active_session` with its ID and kind.
- `GET /lesson-sessions/:id` returns the owned view without skipping pending reps or progressing steps.
- `POST /lesson-sessions/:id/practice` takes `{ expectedPhase, stepId, answer }`, checks the current supported practice, and never schedules it.
- `POST /lesson-sessions/:id/advance` takes `{ expectedPhase, stepId }`; during quiz round completion `stepId` is null and all required answers must already be stored.
- Reuse `POST /sessions/:id/reps/:repId` and `GET /sessions/:id/reps/:repId` for scored answers and receipts.
- Add optional `reviewOnly` to the legacy start request; when true its frontier is empty and it selects only due reviews, including exact eligible lesson pairs.
- Extend current-session summary with optional lesson identity for new clients; preserve the exact existing payload shape for legacy sessions.

All mutation payloads are strict Zod schemas and reject client correctness, rating, expected answers, or passing status.
Keep existing effort support only as an optional modifier to server-determined correct-answer ratings.
Use 400 for malformed answers, 404 for non-owned/missing sessions, and 409 for stale phase, unavailable prerequisites, wrong session kind, unanswered required reps, or missing required capability/media.
Errors must leave required lesson reps pending rather than marking them skipped.

### Web

- Create `apps/web/src/pages/lesson.tsx` and `apps/web/src/session/lesson-machine.ts` for grouped learning and persisted lesson lifecycle.
- Create `apps/web/src/drills/lesson-choice.tsx` for quantity and character choices with accessible radio semantics.
- Modify `today.tsx` to show the chapter path, lesson resume, and due-review action; do not retain two competing primary ways to start new material.
- Keep existing legacy-session resume and explicit legacy practice access for compatibility.
- Extend `session.tsx` only to render an authored lesson-choice review rep where present; reuse the current receipt/retry state machine.
- Reuse existing `writing.tsx`, media controls, shared page frame, styles, and API error utilities.
- Register `/lesson-session/:id` in `app.tsx`; headers during active lesson work follow existing session navigation safeguards.

## Task 1: Author the catalog and pin the pure progression contract

**Files:** Create `packages/contracts/src/lesson.ts`, `packages/contracts/test/lesson.test.ts`, `packages/domain/src/lesson.ts`, `packages/domain/test/lesson.test.ts`, `apps/api/src/lesson/pilot.ts`, and `apps/api/test/lesson-catalog.test.ts`; modify both package export files.

**Interfaces:** Produces the definitions/views and `unresolvedLessonObjectives` / `nextLessonPhase` specified above.
The catalog exports `pilotChapter` and `getLessonDefinition(lessonId: string, version: number): LessonDefinition | null`.
Keep all correct-answer definitions server-side and validate them before serving the catalog.

- [ ] Write failing contract and pure tests: `quiz_sizes_are_6_4_5`, `only_nine_target_pairs_are_assessed`, `no_scored_stroke_or_assembly_is_added`, `practice_cannot_pass_a_quiz`, `any_initial_mistake_requires_fresh_correction`, `later_reviews_do_not_reopen_a_passed_lesson`, and `phase_changes_do_not_depend_on_interval_days`.
- [ ] Assert the exact three lesson IDs, target character and syllable IDs, and prerequisite order from the approved syllabus.
- [ ] Run `pnpm --filter @app/contracts exec vitest run test/lesson.test.ts` and `pnpm --filter @app/domain exec vitest run test/lesson.test.ts`; confirm the new assertions fail before implementation.
- [ ] Implement the immutable catalog, strict public schemas, supported learning-step references, and pure objective/phase rules.
- [ ] Add an API catalog test using the pinned full-corpus fixture to prove each target, audio mapping, geometry reference, and authored answer choice resolves; do not invent missing content or rely on a seeded main database.
- [ ] Run the two focused commands and `pnpm --filter @app/api exec vitest run test/lesson-catalog.test.ts` sequentially against the guarded test database; require every named assertion to pass.

## Task 2: Add legacy-safe lesson persistence

**Files:** Modify `apps/api/prisma/schema.prisma`, generate one new migration under `apps/api/prisma/migrations/`, and create `apps/api/test/schema-lesson.test.ts`.
Do not manually edit generated Prisma client files.

**Interfaces:** Produces the Session/Rep fields and constraints listed in Persistence.
An owned session may be legacy or lesson-based; all session creation continues to use `lockUserForSession`.

- [ ] Write a failing migration test with an old-format open session, pending and answered reps, and nonempty review history.
- [ ] Assert exact preservation of old IDs, answer values, scheduler fields, content digest, ranks, and graph counts; only new defaults may differ.
- [ ] Test that legacy null question/round values do not conflict and that identical lesson question/round rows cannot be inserted twice into one session.
- [ ] Generate the additive migration using a disposable development database distinct from both the main learner and the guarded API test database, then generate the client with `pnpm --filter @app/api generate`.
- [ ] Apply migrations only to the guarded test database through the existing migrate command with an explicitly set test target; never run `migrate dev` against installed learner data.
- [ ] Run `pnpm --filter @app/api exec vitest run test/schema-lesson.test.ts` and record the before/after comparison.

## Task 3: Implement owned learning sessions and safe resume

**Files:** Create `apps/api/src/lesson/lesson-service.ts`, `question-view.ts`, `routes.ts`, and `apps/api/test/lesson-session.test.ts`; modify `app.ts`, `session/session-service.ts`, `session/routes.ts`, `session/rep-receipt.ts`, and `packages/contracts/src/session.ts`.

**Interfaces:** Consumes Task 1 definitions and Task 2 fields.
Produces `loadLessonCatalog(db: Db, userId: string): Promise<LessonCatalogView>`, `startLesson(db: Db, userId: string, lessonId: string, capabilities: SessionCapabilities, now: Date, audioDir?: string): Promise<LessonSessionView>`, `loadLessonSession(db: Db, userId: string, sessionId: string, audioDir?: string): Promise<LessonSessionView | null>`, and `checkLessonPractice(db: Db, userId: string, sessionId: string, input: LessonPracticeInput, audioDir?: string): Promise<LessonPracticeResult>`.
Task 4 completes `advanceLesson(db: Db, userId: string, sessionId: string, input: LessonAdvanceInput, now: Date, audioDir?: string): Promise<LessonSessionView>` for round boundaries.

- [ ] Write failing route/service tests for read-only catalog/view loads, non-owned IDs, concurrent same-lesson starts, different active sessions, existing legacy resume, and malformed mutation bodies.
- [ ] Test every learn/example/practice step: stale `stepId` does not skip a step, an incorrect practice answer cannot authorize advance, and practice creates zero answered reps or scheduler mutations.
- [ ] Test an unavailable required MP3 or writing capability during the lesson and after reload; assert no skipped objective and no pass.
- [ ] Implement catalog/start/view/practice and learning-step advance under the existing user row lock; create initial scored quiz reps only after the learning block completes.
- [ ] Persist the catalog version, current step, practice outcome, and rep option order; resolve immutable globally qualified question IDs rather than loading a newer definition into an older session.
- [ ] Prevent legacy current-session loading, per-rep guided/practice endpoints, and legacy completion from processing a lesson session; return the owned active-session identity instead of coercing its format.
- [ ] Preserve old summary payloads for old sessions and teach the updated summary schema to carry optional lesson identity.
- [ ] Run `pnpm --filter @app/api exec vitest run test/lesson-session.test.ts test/session-service.test.ts test/rep-receipt.test.ts` and `pnpm --filter @app/contracts test`; require both new behavior and legacy regressions to pass.

## Task 4: Unify scored submission, correction rounds, and passing

**Files:** Modify `packages/domain/src/grading.ts`, `packages/domain/test/grading.test.ts`, `apps/api/src/session/rep-service.ts`, lesson service/routes/views; create `apps/api/test/lesson-grading.test.ts` and `lesson-correction.test.ts`.

**Interfaces:** Extend `ExpectedAnswer` with optional `choiceId?: string`; existing recognition falls back to `atomId` when absent.
Keep the real target atom/skill as the scheduler identity even when a quantity choice is the correct answer.
Existing `submitRep` and receipt routes remain the scored transaction boundary for both session types.
Task 3's `advanceLesson` now handles completed quiz/correction rounds, creates only required correction reps, and records a pass atomically.

- [ ] Add a failing domain test proving quantity choice `n2` can be correct for target `syllable:er4` while old atom-ID recognition remains unchanged.
- [ ] Add failing API tests for all five lesson presentation types, exact target/skill scheduling, unknown choice IDs, wrong answer kind, forged correctness, out-of-order reps, supported-practice bypass, and cross-user requests.
- [ ] Add parallel-submit and lost-response tests: exactly one answered rep and one scheduler mutation, with the existing receipt sufficient to recover the outcome.
- [ ] Make lesson submissions validate their persisted phase, current question, catalog version, authored answer, real media, and exact permitted target pair before grading.
- [ ] Reuse `deriveRating`, `applyRating`, `loadSchedulerState`, `saveSchedulerState`, and the existing answered-rep/day-key write; factor only a shared scheduling helper if needed to avoid duplicating this transaction logic.
- [ ] Keep generic legacy media-skipping and its one-later-retry behavior confined to legacy reps; lesson failures stay pending when input/media is unavailable and are corrected at group boundaries.
- [ ] Implement quiz completion: all-correct passes immediately; otherwise build short explanation/practice steps for missed objectives, then one fresh correction question per unresolved objective.
- [ ] Keep a failed corrective round in a paused correction-teaching state until the learner explicitly advances again; do not automatically append an unbounded queue.
- [ ] Use unique question/round keys and the user lock to make concurrent correction creation and pass requests safe.
- [ ] On pass set `lessonPhase='passed'` and `completedAt` together; do not manufacture verified counts, change scheduler intervals, or set prerequisite mastery.
- [ ] Test that a later correct initial-quiz answer does not erase an earlier mistake for the same objective, that original wrong answers remain in history after successful correction, and that already-passed sessions cannot be reopened by old requests.
- [ ] Run `pnpm --filter @app/domain exec vitest run test/grading.test.ts test/lesson.test.ts`, then `pnpm --filter @app/api exec vitest run test/lesson-grading.test.ts test/lesson-correction.test.ts test/rep-service.test.ts test/guided-repeat.test.ts` sequentially.

## Task 5: Keep the taught pairs reviewable without broad unlocks

**Files:** Create `apps/api/src/lesson/review-eligibility.ts` and `apps/api/test/lesson-review.test.ts`; modify `session/session-service.ts`, `session/rep-service.ts`, `stats/stats-service.ts`, session contracts/views, and `apps/api/test/stats-service.test.ts`.

**Interfaces:** Export `loadLessonReviewTemplates(db: Tx, userId: string): Promise<ReadonlyMap<string, LessonQuestionDefinition>>` keyed by `${atomId}\u0000${skill}`, matching the existing daily-budget pair key convention.
Only exact objectives from this user's passed, version-resolved lessons enter that map.
Started but incomplete lessons do not grant independent review access, and pure content previews never grant it.
Review-only start returns the existing `SessionView`, with an optional `lessonQuestion: LessonQuestionView` on reps using an authored template.

- [ ] Write failing tests with passed hearing/recognition/writing lessons but deliberately unmet graph mastery; assert their due pairs appear and can be answered through supported question types.
- [ ] Assert zero grants to unassessed tones, initials, finals, strokes, assembly, unrelated characters, another user's lessons, or merely started lessons.
- [ ] Preserve media and input checks on every granted pair; a lesson grant bypasses only the relevant structural-mastery barrier, not validation or ownership.
- [ ] For due items with lesson templates, persist that template ID and return its lesson presentation rather than silently reverting syllable hearing to numbered-pinyin typing.
- [ ] Implement `reviewOnly` with no fresh frontier items; use existing due ordering, cap, interleaving, receipts, and scheduler writes.
- [ ] Extend rep submission to honor lesson review templates without invoking subchapter passing or an endless mandatory-correction flow; preserve the existing bounded in-session retry when that session requests guided retry behavior.
- [ ] Preserve the template ID and persisted choice order when making a bounded review retry; assign the next review rep round and retain the existing `retryOfId` guard so neither the unique question/round constraint nor the legacy retry builder loses the lesson presentation.
- [ ] Count these eligible due pairs consistently in Today stats and session selection.
- [ ] Exclude lesson-session introductions from the legacy daily offered-pair budget; keep the legacy eight-pair and sixty-overdue rules unchanged for legacy new material.
- [ ] Assert that all nine approved pilot pairs can be taught across same-day subchapters without exceeding or silently changing the separate legacy allowance.
- [ ] Assert a late wrong review does not remove a previous chapter pass, and a passed chapter does not imply the structural Map must report mastery.
- [ ] Run `pnpm --filter @app/api exec vitest run test/lesson-review.test.ts test/stats-service.test.ts test/session-capacity.test.ts test/teaching-order.test.ts` and `pnpm --filter @app/domain test` sequentially.

## Task 6: Build the chapter path and grouped learner experience

**Files:** Create `apps/web/src/pages/lesson.tsx`, `session/lesson-machine.ts`, `drills/lesson-choice.tsx`, `apps/web/test/lesson.test.tsx`, and `lesson-machine.test.ts`; modify `pages/today.tsx`, `pages/session.tsx`, `drills/drill.tsx`, `app.tsx`, `styles.css`, `test/today.test.tsx`, and `test/session.test.tsx`.

**Interfaces:** Consume only Task 1 public contracts and the HTTP surface above.
Keep generic answer receipts in the existing session runner; the lesson reducer owns learning-step and correction-round reconciliation without duplicating correctness logic.
Define `LessonClientState` as loading, ready with the last `LessonSessionView`, submitting, reconciling, or error; it never decides that a lesson passed locally.

- [ ] Write failing UI tests for chapter/lesson states, correct resume destination, no scored question before the group learning block finishes, optional continue after passing, and no forced next lesson.
- [ ] Test quantity choices with accessible labels, audio replay, writing from meaning without answer outlines, supported practice feedback, and the 6/4/5 group lengths.
- [ ] Test all-correct pass, targeted correction, another failed corrective attempt returning to practice, and preserved position after reload at every phase.
- [ ] Test a lost submission response using the existing receipt flow and a lost advance response using the authoritative lesson GET; never blindly resubmit a new step after a stale response.
- [ ] Implement Today as the single primary chapter entry, with a separate due-review action and clear compatibility resume for an existing legacy session.
- [ ] Show no legacy new-pair quota as a lesson allowance; retain it only with legacy practice information.
- [ ] Reuse the existing writing surface and real audio controls; return no success state when required input or media is missing.
- [ ] Explain chapter pass and later review without promising fluency, pronunciation verification, or mastery.
- [ ] Run `pnpm --filter @app/web exec vitest run test/lesson.test.tsx test/lesson-machine.test.ts test/today.test.tsx test/session.test.tsx` and `pnpm --filter @app/web build`.

## Task 7: Prove the real journey and document safe adoption

**Files:** Create `apps/web/e2e/lesson.spec.ts` and `apps/api/test/lesson-preservation.test.ts`; extend `apps/web/e2e/server.ts` / fixtures only where the real pinned corpus requires it; update `README.md` and `docs/HANDOVER.md` with actual results, not promised outcomes.
Keep artifacts under `artifacts/curated-first-numbers/`.

**Interfaces:** Exercises the complete HTTP/UI implementation from Tasks 1-6 against the disposable harness and a migrated `_test` database.
The main learner and installed graph are not test fixtures.

- [ ] Write an E2E journey for a completely new learner: all three learning blocks, each group quiz, one deliberate mistake, a corrective retry, and immediate same-day progression.
- [ ] Drive the handwriting surface with actual pointer input based on pinned geometry; do not submit synthetic correctness or write mastery records to reach later lessons.
- [ ] Verify first-round sizes 6/4/5, meaningful quantity/character choices, keyboard focus, touch input, overflow at 360 pixels, and desktop layout.
- [ ] Advance the injected clock after passing and prove due lesson pairs remain reviewable with their authored formats; verify normal review scheduling without revoking chapter completion.
- [ ] Preserve a nonempty legacy learner/session fixture through the migration and smoke journey; compare answer and scheduler history before/after, normalizing only expected new fields.
- [ ] Run focused browser cases serially: `pnpm --filter @app/web exec playwright test e2e/lesson.spec.ts`.
- [ ] Run README's full ordered gate: contracts, domain, scheduler, Python, API, web, typecheck, web build, all browser cases, Compose validation, and image builds.
- [ ] Obtain OCR review for the whole task-owned diff using a precise base/head or commit range; if no endpoint is configured, use OCR delegate preview and rules and record the independent-review limitation honestly.
- [ ] Obtain Mandarin-speaker review of the three generated references and beginner-facing language before learner release; browser MP3 decoding is not this review.
- [ ] Record actual verification, any failures, the exact migration, open legacy-session behavior, review eligibility policy, and the distinction between a passed lesson and structural mastery.

## Installed upgrade and rollback boundary

Do not upgrade the installed app as part of executing local development gates.
Before any separately authorized upgrade, take a hash-verified database backup and before snapshot, verify content counts/digest and nonempty progress, then compare after migration and post-smoke snapshots.
Do not reseed the graph, reset learner history, or restore a database merely to clear a stuck lesson.
Deploy matching API/web versions after additive migration; do not run an old backend against active lesson rows it cannot recognize.
Keep rollback data and previous code/image identifiers until the upgrade is verified.
If a new lesson must be withdrawn, preserve its persisted attempts and scheduler history; prefer a forward fix rather than dropping new columns or silently destroying lesson progress.
Installed deployment and any data restoration require their own explicit authorization.

## Self-review and coverage receipt

- Grouped learning, curated content, meaningful stroke context, and exact quiz lengths: Tasks 1, 3, and 6.
- Short required correction, persistent difficulty, and immediate progression: Tasks 1, 4, and 6.
- Distinct lesson pass versus long-term mastery and continued weak-item review: Tasks 4 and 5.
- Server correctness, receipt recovery, concurrency, stale steps, and safe failure behavior: Tasks 2-6.
- Existing sessions, nullable migration defaults, and learner history preservation: Tasks 2, 3, and 7.
- Whole-word hearing, no pinyin typing, no extra stroke/assembly pairs, and exact nine-pair scope: Tasks 1, 4-6.
- Legacy quota isolation and optional continuation: Tasks 5 and 6.
- Desktop/mobile, real source geometry, actual API/database integration, and release content review: Task 7.

The plan was checked against both approved specs and current source interfaces.
No product code, schema, installed runtime, or learner data was changed during planning, and implementation tests have not been run for this not-yet-built feature.
Execution remains sequential in the main thread unless Haga explicitly changes that instruction.
