# Plan 5 Addendum: Review Fixes and Improvements

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this addendum task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the confirmed Tasks 8/9 review findings and deferred minors before Plan 5 Task 10, so browser acceptance exercises the corrected behavior.

**Parent plan:** `docs/superpowers/plans/2026-10-14-plan-5-progress-and-content-health.md`; its Global Constraints, environment protocol, and review protocol apply unchanged.

**Spec:** `docs/superpowers/specs/2026-10-13-plan-5-progress-and-content-health-design.md`.

## Status on 2026-10-17

Tasks 1-7 are accepted with independent OCR review gates.
Tasks 8/9 are implemented through `a3b423b`; the October 17 OCR delegate review (range `311191a..a3b423b`) found them compliant with their task text, with the findings below.
Tasks 10/11 are not started.
A1-A3 were completed on 2026-10-17 as `6ba06a4`, `0a8c514`, and `4beabb4`, with controller reruns and OCR delegate receipts recorded in the SDD ledger.
The whole-branch drift check from `19521ea` found no unplanned product surface; every new route, page, migration, and module matches the parent plan's ownership map.

## Confirmed findings

F1 (Medium, API, Tasks 6/7): health issue and audio-file cursors resume by locating the exact anchor item, and `health-repo.ts` throws `invalid_cursor` when the anchor is gone.
Mnemonic text/review state and audio mappings change without changing the graph digest (`seeder/load.py` updates them under the same digest), so a repeat seed between two page requests turns a valid cursor into a permanent 400.
Progress paging already uses keyset comparison and is unaffected.

F2 (Medium, web, Tasks 8/9): a 400 for a cursor-bearing request (bookmarked, truncated, or tampered URL) renders a generic error whose Retry repeats the same failing request.
The spec requires request-failure retry and stale-cursor restart states; an invalid cursor needs the restart path, not an endless retry.

F3 (Low, web a11y): `aria-label` on plain `div` containers (`health-cards`, `health-views`, `map-tiers`) is ignored without a role.

Deferred minors carried from the SDD ledger: nested ternary in `progress-repo.ts` `compareStrings` (Tasks 4/5 review), and no array cap on `ProgressEdge.requiredSkills` (Task 1 review).

## Global constraints for this addendum

- No new dependencies, endpoints, migrations, or contract shape changes beyond the stated cap.
- Cursor envelope, scopes, 400/409 distinction, digest binding, and Task 1 response caps stay unchanged.
- Cursor keys remain one string for catalog, issue, and audio pages.
- Existing tests keep passing unchanged except where a test asserts the defective behavior.

### Task A1: Resume health pages by keyset, not anchor lookup

**Files:** Modify `apps/api/src/content-health/health-repo.ts`, `apps/api/test/content-health.test.ts`, and `apps/api/test/audio-health.test.ts`.

**Interfaces:** Unchanged exports. A health cursor key is the last item's sort key: the affected atom ID for the static categories (`audio`, `orphans`, `mnemonics`, which emit at most one issue per atom), and the diagnostic ID for `decompositions`. An audio-file cursor key is the last atom ID.

- [x] **Step 1:** Add `continues issue paging after the anchor issue resolves` and `continues file paging after the anchor atom leaves the audio set`.
  Page 60 unreviewed mnemonics with limit 50, mark the 50th reviewed under the same digest, then request the cursor page; assert 200, the remaining 10 items, and no duplicates.
  Do the same for audio by removing the anchor's pinyin or reading under the same digest.
- [x] **Step 2:** Run both focused files; require RED with 400 `invalid_cursor`.
- [x] **Step 3:** Sort static categories by atom ID and decompositions by ID, encode that sort key, and resume with the first item whose key compares greater, as `progress-repo.ts` does.
  Keep scope/digest validation and key-shape validation unchanged.
- [x] **Step 4:** Run content-health, audio-health, and progress-routes tests sequentially; require PASS.
- [x] **Step 5:** Commit as `fix(api): resume health pages after anchor changes`.

### Task A2: Offer restart for rejected cursors in the web client

**Files:** Modify `apps/web/src/pages/map.tsx`, `apps/web/src/pages/content-health.tsx`, `apps/web/test/map.test.tsx`, and `apps/web/test/content-health.test.tsx`.

**Interfaces:** Unchanged exports and URL parameters.

- [x] **Step 1:** Add tests named `restarts a rejected catalog cursor` and `restarts a rejected issue cursor`.
  Respond 400 `invalid_cursor` for a cursor-bearing request; assert the restart control appears, no Retry control repeats the same URL, and restart clears only that cursor.
  Assert a 400 without a cursor still shows the retryable error.
- [x] **Step 2:** Run the two focused files; require RED.
- [x] **Step 3:** Classify a 409, or a 400 for a request that carried a cursor, as the existing stale/restart state for catalog, focus, issue, and file loads.
  Keep the focus-direction probe for distinguishing affected relationship cursors.
- [x] **Step 4:** Run map, content-health, and app-session tests plus web typecheck; require PASS.
- [x] **Step 5:** Commit as `fix(web): restart rejected report cursors`.

### Task A3: Close accessibility and deferred minor findings

**Files:** Modify `apps/web/src/pages/content-health.tsx`, `apps/web/src/progress/neighborhood.tsx`, `apps/api/src/progress/progress-repo.ts`, `packages/contracts/src/progress.ts`, and `packages/contracts/test/progress.test.ts`.

- [x] **Step 1:** Add a contract assertion that `ProgressEdge.requiredSkills` rejects more than four skills.
- [x] **Step 2:** Run the contracts progress test; require RED.
- [x] **Step 3:** Add `role="group"` to the labeled container `div`s, replace the nested ternary in `compareStrings` with explicit branches, and cap `requiredSkills` at four.
- [x] **Step 4:** Run contracts, web, and progress-routes tests plus workspace typecheck; require PASS.
- [x] **Step 5:** Commit as `refactor: close Plan 5 accessibility and contract minors`.

### Then: parent plan Tasks 10 and 11

Execute parent Task 10 unchanged after A1-A3 are accepted; its browser cases must also cover invalid-cursor restart on Map and Health.
Execute parent Task 11 Steps 1-2 (final gates and whole-branch OCR review).
Task 11 Steps 3-5 migrate and reseed the installed main stack; confirm with Haga immediately before starting them.
