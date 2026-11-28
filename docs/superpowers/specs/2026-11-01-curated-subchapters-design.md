# Curated chapters and grouped quizzes

Date: 2026-11-01.
Status: Pilot content and pacing approved on 2026-11-03.
Local implementation began on 2026-11-18 from merged PR #7.
Mandarin-speaker pronunciation review remains required before release.

## Approval recorded on 2026-11-03

Haga agreed to all three items in the preceding status report: the first-numbers pilot, complete-subchapter pacing with optional continuation instead of the legacy eight-new-pair limit, and Mandarin-speaker pronunciation review before release.
This approves the curriculum and pacing direction; it does not assert that pronunciation review has happened.
Long-term review eligibility and session/history compatibility are implementation decisions to make explicit in the plan.
This approval does not authorize a progress reset, installed database upgrade, deployment, commit, push, or merge.

## Intent

Give learning a meaningful chapter and subchapter structure.
Teach a small related group before assessing it, then allow immediate progression after the group and any necessary correction are completed.
Keep spaced repetition responsible for long-term retention.
This changes curriculum organization and progression, not only the timing of quiz screens.

## Adventure map follow-up (2026-11-18)

Today presents the first-numbers chapter as an illustrated trail with selectable stops for listening, recognition, and writing.
The current stop is selected on arrival, and selecting another stop previews its goal, quiz length, and unlock status.
An available stop starts the lesson, an active stop resumes its saved session, and a passed stop opens its saved result.
Inside a stop, the stage indicator reflects the current learning, practice, quiz, or corrective activity.
The existing catalog and session API remain the source of truth for unlocks, completion, and resume position.

## Agreed requirements

- Organize curriculum into curated chapters and subchapters.
- Give each subchapter a clear learning objective and a small meaningful group, initially around three to five new concepts.
- Present the group's teaching, examples, and supported practice before its scored quiz.
- Do not insert a scored quiz after every newly introduced stroke, component, character, or sound.
- Require a short corrective retry for quiz mistakes before advancement.
- Allow advancement immediately after the subchapter is passed, without waiting for a spaced-review mastery interval.
- Keep long-term item-and-skill mastery separate from subchapter completion.
- Continue later review of weak material without replaying the entire subchapter.

## Approaches

### Selected: Curated subchapters linked to existing content

Author learning objectives, concept groups, teaching order, and quiz objectives explicitly.
Reference existing atoms, readings, meanings, writing geometry, and composition relationships.
Use the existing graph to check that required parts have been covered, while preserving individual review records.
This provides control over pedagogical coherence and requires curriculum authoring.
Haga explicitly selected curated subchapters in the conversation.

### Alternative: Automatic batches from the current ranking

Group adjacent eligible items and delay assessment until the batch ends.
This reuses the current order but does not ensure that each group has a coherent learning objective.
It does not satisfy the selected requirement for curated subchapters.

## Learner journey

1. Open the next available subchapter and see its objective and contents.
2. Learn the related concepts in an intentional sequence.
3. See worked examples and attempt supported practice with immediate feedback.
4. Begin the group quiz after completing the learning portion.
5. Receive feedback on the group's quiz results.
6. Complete a short corrective retry when any quiz objective was missed.
7. Pass the subchapter and continue to the next eligible one immediately.
8. Encounter weak items again through subsequent review.

Supported practice can be interspersed with teaching.
The scored group quiz occurs after the group's learning portion.

## Two independent forms of progress

Subchapter progress records completion of the authored learning and assessment objectives.
Item-and-skill review state records long-term retention and continues to use server-authoritative grading and scheduling.
Passing a subchapter must not fabricate mastery, verified successes, or an elapsed review interval.
Later forgetting must not automatically revoke a previously completed subchapter.

## Correction behavior for the approved pilot

The approved pilot syllabus makes the agreed corrective-retry requirement concrete as follows.

- A fully correct group quiz passes without an unnecessary corrective round.
- A corrective round addresses only the missed quiz objectives.
- Show a brief explanation or worked example before the corrective attempt.
- Require a fresh unassisted response after the explanation; viewing the answer does not count as correction.
- Require every required quiz objective to be resolved before passing, rather than introducing an arbitrary percentage threshold.
- Keep rounds short, with one attempt per unresolved objective in each round.
- If an objective is still missed, return to focused supported practice and let the learner explicitly start another short correction round.
- Do not advance automatically while required objectives remain unresolved.
- Let the learner pause and resume without losing learning, quiz, or correction progress.
- Preserve the original mistakes in answer history even when correction succeeds.
- Retain future scheduled review after successful correction.

The number and variety of quiz questions must be authored against the subchapter's objective.
Three to five concepts does not mean three to five questions or three to five scheduled skill pairs.

## Proposed relationship to the prerequisite graph

Keep structural relationships for explaining how items are built and validating curriculum coverage.
For the lesson pathway, prerequisites taught earlier within the same subchapter or covered by a passed prerequisite subchapter can permit assessment of the dependent material.
Do not require their long-term spaced mastery before the learner can attempt the group's quiz or progress to the next eligible subchapter.
This is a proposed replacement for the current mastery-based offer gate on the lesson pathway, not a claim that current code already supports it.
The eligibility rules for independent review must be specified separately so a lesson pass does not leave its quiz items inaccessible to later review.

## Approved pilot chapter

The controlling syllabus is `2026-11-01-pilot-chapter-first-numbers.md`.
Chapter: Your first Chinese numbers, using the characters for one, two, and three.
Subchapter 1.1 teaches the three whole spoken numbers before six listening questions.
Subchapter 1.2 teaches recognition of their characters with horizontal-stroke context before four recognition questions.
Subchapter 1.3 teaches all three writing patterns before three writing and two mixed listening/reading questions.
The supporting horizontal stroke is taught in context, without a separate scored stroke-name quiz.
This supersedes the earlier writing-first illustrative example; the complete sound-part inventory is not a prerequisite for the beginner's whole-word listening tasks.

## Implementation baseline before the pilot

- `apps/api/src/session/session-service.ts:174` currently assigns a teaching phase per new atom-skill pair.
- `apps/api/src/session/rep-service.ts:119` currently appends one later retry per initially incorrect guided quiz rep.
- `packages/domain/src/mastery.ts` currently requires at least two verified successes and an interval of at least one day.
- `packages/domain/src/graph.ts` currently uses child-skill mastery as the structural unlock condition.
- `packages/domain/src/queue.ts` currently defines an eight-new-pair daily allowance and pauses new items at sixty eligible overdue reviews.
- Current persisted rep phases do not represent a shared subchapter learning block, group quiz completion, or the proposed corrective loop.

These boundaries need a coherent lesson pathway; merely relabeling existing sessions as subchapters will not deliver the agreed experience.

## Planning decisions and remaining release checks

1. Approved: the pilot in `2026-11-01-pilot-chapter-first-numbers.md`, including its three subchapters and 6/4/5 quiz structure.
2. Approved: finish whole authored subchapters and allow optional immediate continuation; retain the eight-new-skill-pair limit for legacy sessions.
3. Specify exact pair-scoped review eligibility after lesson completion, independently of spaced mastery.
4. Specify compatibility for current open sessions and existing learner history.
5. Pending before release: Mandarin-speaker review of generated pronunciation references.

Do not reset progress, reseed the installed graph, or change the installed application as part of this design discussion.

## Acceptance

- A learner encounters a coherent group of teaching material before any scored group quiz.
- Passing without mistakes immediately enables the next eligible subchapter.
- Mistakes trigger a short targeted corrective round and prevent advancement until resolved.
- Persistent difficulty returns the learner to focused practice without an automatic infinite retry loop.
- Reloading or pausing during learning, quiz, or correction preserves the correct position.
- Subchapter progression never depends on waiting a day for spaced mastery.
- Quiz and correction results remain server-authoritative and cannot be duplicated by request retry.
- Successful correction preserves the original answer history and subsequent review opportunities.
- Existing learner progress survives adoption of the new pathway.

## Evidence and scope

The current curriculum atlas is `docs/explainers/curriculum-current-2026-11-01.html`.
Its installed-content snapshot matches the source graph and remains a visualization of current behavior, not this proposal.
The earlier guided-learning design is `docs/superpowers/specs/2026-10-30-guided-learning-flow-design.md`.
The approved direction explicitly revises that earlier design's mastery-gated lesson progression requirement; implementation remains pending.
No application code, schema, runtime, or learner data was changed while recording this design.
