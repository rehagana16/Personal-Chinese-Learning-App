# Plan 4: Web Client Design

Date: 2026-10-01
Status: Approved by Haga on 2026-10-01; implementation plan pending review.
Branch: `codex/plan-4-web-client`, from merged Plan 3 at `56aad16`.
Parent design: `2026-09-18-chinese-atom-graph-design.md`.

## Goal and scope

Make the existing seeded app usable through a local browser: Today, resumable practice, handwriting, assembly, hearing, and atom detail.
Implement `/`, `/session`, and `/atom/:id` in `apps/web` with React 19, Vite, strict TypeScript, shared Zod contracts, and a same-origin API proxy.
Keep `/map` and `/health` in Plan 5.
Keep `say` unscheduled, grading on the server, queues persisted as Rep rows, and existing mastery, offer budgets, and prerequisite rules intact.
Use English instructions with Chinese forms and numbered pinyin, matching the current curriculum.

## Approaches and recommendation

1. Build the complete practice client and add the small backend contracts it needs, including handwriting validation.
   This is recommended because it completes the approved Plan 4 scope and makes writing mastery correspond to submitted strokes.
2. Build a browser shell around the current typed-text writing drill.
   This is faster but fails the approved handwriting requirement and still grants writing mastery for typing a label.
3. Build the UI plus a handwriting-recognition library or service.
   This adds a larger dependency and operational surface when canonical paths and medians already support bounded tracing and recall.

Use the first approach with native pointer input and a pure geometric validator shared by browser and server.
Free-form character recognition, authentication, microphone drills, and goal customization remain outside this plan.

## Observed gaps and canonical geometry

The current `write` drill is `recall-text`, and its grader compares submitted text with the atom form.
All six seeded stroke roots have null geometry; their occurrence geometry is retained on their parent atoms.
A fresh rebuild from pinned sources reproduced digest `f795af16ef2d81e6861f01941cb51d4f412690194652d5ea9c7b3be8c860c255` and found 47 synthetic `component:ids:*` groups without geometry among 1,117 non-stroke hanzi atoms.
Those groups are prerequisites requiring writing mastery, so excluding their writes would permanently block descendants.
Do not invent a combined outline by scaling or concatenating independent child shapes and call it canonical handwriting.

For root strokes, resolve a deterministic parent/slot exemplar from the whole graph, independently on the server for prompting and grading.
The shared unnamed stroke is explicitly presented as one representative example; later composites are checked against their own geometry.

Make Me a Hanzi's per-stroke decomposition matches provide authentic, complete occurrences for all 47 synthetic groups.
Choose the lexicographically first valid owning character and group path, then extract matching outlines and medians in their original stroke order.
Require matching array lengths, non-null valid decomposition paths, and at least one stroke for every leaf in the group; reject incomplete occurrences rather than inferring their missing strokes.
Record source hashes, owning character, group path or stroke slot, and the active content digest with each derived reference.
Store these references in a separate writing-reference table populated by the seeder, so the existing Atom payloads and curriculum digest retain their meaning.
Store owner IDs and stroke indices rather than duplicating canonical geometry; the API resolves outlines and medians from the referenced existing owner atom.
Load the derived references transactionally, validate them independently, and preserve existing learner and answered-rep rows on repeat runs.
Under the content-version lock, compare active source hashes with the supplied hashes before first reference insertion or metadata updates; matching graph digests alone do not prove matching source provenance.
For a given content digest, references are immutable and carry a derivation version and independent reference fingerprint.
Repeat seeding verifies the existing fingerprint and refuses a changed owner, stroke selection, or derivation under the same content digest instead of silently changing an active prompt.
An intentional future derivation replacement requires a separate reviewed migration and pending-session policy; it is not an automatic repair in this plan.
Use the atom's own geometry for ordinary components and characters, and a validated matching reference for synthetic groups and stroke roots.
No prerequisite edge, mastery threshold, or existing progressed-content replacement guard changes.

## Interface and navigation

Use a quiet study-desk layout: warm off-white background, dark ink, restrained jade accents, generous writing space, and local system fonts.
Avoid runtime font/CDN requests and decorative dashboard panels.
Use consistent spacing, visible focus, adequate contrast, reduced-motion support, and controls at least 44 CSS pixels tall.
Support desktop and 360-pixel mobile widths without horizontal overflow.

Today shows the server's study day, rep-count goal ring, streak, due reviews, remaining new-pair allowance, and Start or Resume action.
Explain an empty queue without implying that the daily goal was met or that more new material is guaranteed.
Show up to three approaching unlocks with unmet prerequisites; these are previews with no manual practice action.
Fetch a bounded summary instead of downloading all curriculum stroke geometry for the home screen.
Use a new read-only current-session summary for the Resume action; opening Today must not skip audio reps, upgrade pending drills, or fetch full pending-rep geometry.

The session route presents one pending rep at a time in persisted position order.
Keep navigation within the drill until feedback, with a clearly labeled end-session action that preserves answered progress and warns about unanswered offers.
Atom detail shows the form, meaning, pinyin, parts and required mastery, mnemonic review status, what it builds into, and the latest 20 answered reps.
Locked detail is informational and never supplies a bypass for practice; there is no global search in Plan 4.

## Drills

Recognition displays the applicable target and available choices, accepting fewer than four choices when the pool is small.
Hearing keeps target form and pinyin hidden until feedback, uses user-initiated reference playback, and submits either the chosen ID or numbered pinyin exactly as the current server expects.
Do not claim that a correct typed answer proves pronunciation.

The writing surface uses SVG paths and Pointer Events, pointer capture, and inverse coordinate transforms for mouse, pen, and touch.
Stroke roots show the exemplar outline and direction cue; ordinary components and characters use recall mode without an outline.
Character recall prompts use meaning and pinyin where available, with an honest label fallback for missing metadata.
Provide undo and clear controls and distinguish local drawing guidance from the final server result.
Keep full composite geometry in a coordinate frame that includes the observed negative source y values; source medians are not clamped to a 0-to-1024 square.
The geometric validator checks count, ordered correspondence, direction, nondegenerate length, and path similarity after arc-length resampling.
Select and document tolerances against real straight, curved, hooked, reversed, jittered, and wrong-order samples before completing the grader task.

Assembly renders the existing horizontal, vertical, enclosure, stroke-sequence, and pinyin slot categories, including three-part rows or columns.
Treat repeated candidate IDs as separate tile occurrences.
Support both drag placement and click/select placement, with keyboard-accessible assignment and removal.
Submit only slot-to-atom assignments, never a correctness verdict.
The current schema collapses enclosure orientations to one category, so use honestly labeled Outer part and Inner part assignment slots with an equal-sized presentation rather than an invented fully surrounding shape.
Explain that the exact opening direction is unavailable in the current content metadata; other layouts retain their actual arrangement.

## Contracts and server authority

Add bounded sampled-stroke answers and resolved writing prompts to `packages/contracts`.
Reject non-finite coordinates, excessive stroke/point counts, malformed payloads, and text attempts to satisfy a new writing drill.
Reconstruct expected geometry server-side; client-supplied source IDs or geometry never determine truth.
Keep grading, FSRS updates, verified successes, and unlock recomputation in the existing serialized transaction.
Upgrade pending legacy write reps under the learner lock while preserving answered rows and review history.
Update the fixture with explicit test geometry and update obsolete typed-write assertions, without changing its mastery or graph rules.

Add bounded next-unlock summaries and additive atom-detail dependents/history contracts.
Add server-derived session counts for accurate progress after reload, including answered and skipped rows.
Continue using `POST /sessions/:id/reps/:repId` and the current `expected` result field; do not implement the older product spec's abbreviated endpoint or invented `correctAnswer` field.

## Durability, errors, and capability fallback

Disable duplicate submissions while a request is pending and retain the submitted answer until its outcome is reconciled.
On a lost response or `rep_answered`, read an authoritative owned-rep receipt through a new `GET /sessions/:id/reps/:repId` endpoint before refreshing the queue and stats.
The receipt reports pending, answered, or skipped, the session completion state, and any persisted correctness, rating, provenance, and answer time.
State that an answer was saved only when the receipt says answered; absence from the pending queue alone never proves success.
Distinguish skipped, closed-session, not-found, and unresolved network outcomes, and never fabricate unavailable expected-answer or unlock feedback.
If the receipt remains pending, retain the learner's input and offer an explicit retry; double-submit protection and the existing server conflict guard still prevent duplicate scheduling.
On `rep_locked` or `rep_skipped`, refresh the queue and explain the changed availability.
Complete an exhausted session explicitly and refresh Today; an empty pending queue is not evidence that the sitting was already closed.
Handle fetch failures, API startup, invalid response schemas, missing audio, and canceled pointer gestures with visible recovery actions.

When writing input is unavailable, permit recognize-only hanzi queues through a server-validated capability filter that can reduce available drills but never unlock material.
Retain playable hearing drills and accessible click-based assembly where supported.
Do not silently discard incompatible pending reps or count them as successful writes.
Offer continuation on a compatible device or explicit session ending, explaining that offered new pairs still consume today's quota.

## Runtime and verification

Add a web image served by nginx at `127.0.0.1:5173`, matching the approved development port.
Vite development and nginx production proxy `/api/*` to the API with the prefix removed, and `/media/*` without rewriting its atom URL.
Use SPA fallback for direct navigation, and bind unauthenticated services to localhost.
Port 5173 was unoccupied at discovery; recheck before launching, and ask if it becomes occupied.
Preserve the existing database, audio, and voice-cache volumes.
Before declaring the installed app usable, rebuild the changed seeder and run its progress-preserving metadata upgrade on the existing curriculum, verifying 53 writing references and unchanged curriculum digest and learner rows.
Plan the frontend dependencies and lockfile changes explicitly; stop for unexpected image-build dependency changes.

Run contract/domain regressions, serialized API tests on the guarded test database, web component tests, typecheck, and a production build.
Run Playwright against disposable learner data for session start/resume, all scheduled drill types, handwriting tampering, repeated assembly tiles, lost-response recovery, unavailable media, and completion.
Verify real desktop and mobile interaction, focus, overflow, and screenshots against the chosen layout.
Retain the `component:ri` HTTP journey's 30-day limit and report its trace if it fails.
Automate a separate full-corpus loader-to-HTTP journey using generated content and playable test audio, without writing test progress into the learner database.
Assess cold session/stat/media concurrency against the existing 15-second transaction budget before claiming browser readiness.
Record exact commands, results, screenshots, limitations, and cleanup in the Plan 4 ledger and handover.

## Discovery evidence

Controller source rebuild confirmed 1,117 non-stroke hanzi atoms, 47 missing geometries, six geometryless stroke roots, and the unchanged active content digest.
Controller decomposition-path audit independently confirmed 54 synthetic-group occurrences, 53 complete occurrences, coverage of all 47 groups, and zero unresolved groups.
See `seeder/hanzi.py` for nested group creation and enclosure categorization, `seeder/strokes.py` for occurrence geometry, and `packages/domain/src/grading.ts` for the existing typed-write behavior.
See `apps/api/src/session/session-service.ts` and `rep-service.ts` for pending-only resume and the duplicate-answer guard.
The React entry-point and Vite setup match their official [React](https://react.dev/reference/react-dom/client/createRoot) and [Vite](https://vite.dev/guide/) documentation; exact package versions and APIs must be verified before entering them in the implementation plan.

## Execution

After this design is approved, write the numbered implementation plan with exact files, complete task code, red/green commands, and acceptance mapping.
Use one fresh implementer per task and independent spec-first, then code-quality review per task or coherent pair.
Verify reviewer claims against actual files and command output, and correct the plan when execution disproves an assumption.
Work on the existing Plan 4 branch and retain the user's unrelated untracked files.
At completion, invoke the development-branch finishing skill and present integration choices; Plan 3's merge authorization does not automatically authorize merging Plan 4.
