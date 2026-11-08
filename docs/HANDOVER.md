# Handover

## Guided learning review and commit, syllabus redesign status (2026-11-08)

Haga asked to finish the leftover work in order: guided-learning review and commit, then the Plan 7 branch push and pull request, then the curated first-numbers pilot.
An OCR delegate review (`ocr delegate preview` and `ocr delegate rule`) of the guided-learning diff was performed by an agent that did not write it; artifacts and `.playwright-cli/` were excluded as non-code.
The API, migrations, and contracts had no High or Medium findings: the retry rep is guarded by the user lock, the pending-status check, and the unique `retryOfId`, and the phase advance is idempotent.
Three Medium web defects were fixed with failing-first tests: the learn step repeated a character whose label equals its form (the Plan 6 name-once rule), new Chinese text lacked `lang="zh"`, and focus fell to the page body after a guided step or the guided summary replaced the focused button.
The session heading now receives focus after a guided advance or the summary appears; unit tests and `study.spec.ts` assert it.
Gate on 2026-11-08: contracts 48, domain 88, scheduler 9, web 106, API 186, typecheck, web build, and Playwright 92 (desktop and 360-pixel mobile) all passed.
The first API and browser runs timed out in Python fixture loading: `psycopg` spent 130 of 152 seconds connecting to `localhost`, which resolves to `::1` first while Docker publishes the database only on `127.0.0.1`.
Switching both local `.env` database URLs to `127.0.0.1` reduced the corpus load from about 147 seconds to 5 seconds; `.env` is ignored and was not committed.
Haga then authorized pushing the branch, opening PR #7, reviewing it, and merging it.
An independent Opus subagent ran an OCR delegate review of `f7997f2..62b0865` (Task 16 and guided learning; earlier Plan 7 commits had their own reviews) and requested changes for one Medium defect.
A guided retry, answered after feedback revealed the expected answer, was scored like a fresh quiz, so a pair with one verified success could miss, pass its retry a minute later, and meet the mastery bar.
`e35bed5` keeps retries graded and recorded but stops them from changing FSRS state or verified successes, with a failing-first test; it also asserts that all 24 strokes in the real corpus have a meaningful character, closing the latent guided dead-end.
The scoped re-review of `e35bed5` approved; the gate at `e35bed5` was API 187, Playwright study 36, Python 127, and the earlier unchanged results above.
Deferred Low items: answered retries count toward the 40-rep daily goal and streak, and atom history lists a retry as verified evidence although it no longer counts.
Not done here: an OCR LLM review (no endpoint configured) and a fresh installed upgrade; the installed app still runs the guided build from before `eb06534` and `e35bed5`.

The syllabus redesign is designed but not implemented.
Specs: `docs/superpowers/specs/2026-11-01-curated-subchapters-design.md` and `docs/superpowers/specs/2026-11-01-pilot-chapter-first-numbers.md`, approved by Haga on 2026-11-03.
Plan: `docs/superpowers/plans/2026-11-03-curated-first-numbers-pilot.md`, seven tasks, none started; Mandarin-speaker pronunciation review is still required before release.
Explainers: `docs/explainers/curriculum-current-2026-11-01.html` and `docs/explainers/pilot-chapter-first-numbers-2026-11-01.html`.

## Guided learning installed upgrade (2026-10-30)

Haga authorized the installed upgrade, and the API and web were rebuilt from the uncommitted guided-learning work and restarted without reseeding.
The API applied the three additive guided-learning migrations, and the API and database reported healthy afterward.
A PostgreSQL custom-format backup and before, after, and post-smoke snapshots are retained under `artifacts/guided-learning/installed/`; the backup copy's SHA-256 matched the container copy and `pg_restore --list` succeeded.
After normalizing the newly added columns to their expected defaults, the before and after snapshots matched: one user, zero review states, one session, eight pending reps, 1,482 atoms, and 4,056 edges.
The post-smoke snapshot matched the after snapshot, and the installed frontend bundle contains the guided controls.
GET-only installed smoke passed Map, Health, and character detail on desktop and 360-pixel mobile.
The existing open session predates the feature and retains its earlier behavior; the guided flow appears when a new guided session is started.
The isolated mobile guided journey passed; the first desktop run timed out after five seconds while session creation was pending, and a desktop-only rerun passed in 20 seconds for the case.
The original desktop timeout trace is retained in `artifacts/guided-learning/installed/desktop-timeout/`; its exact slow phase is not established.
The previous running image IDs were recorded but are no longer available locally, so rolling back code requires rebuilding the earlier version rather than retagging those images.
Independent OCR review remains outstanding because no OCR LLM endpoint is configured; the changes remain uncommitted.

## Guided learning before installed upgrade (2026-10-30)

The uncommitted guided-learning work is on `feat/v2-0-curriculum-quality`; its design and implementation plan are `docs/superpowers/specs/2026-10-30-guided-learning-flow-design.md` and `docs/superpowers/plans/2026-10-30-guided-learning-flow.md`.
New browser sessions introduce material, show an example, check unscored practice, and quiz; stroke introductions use real character meanings and graph paths, and one retry is queued for each initially incorrect quiz item.
Guided completion shows introduced items and skills to practice again, while existing sessions and clients retain their earlier behavior.
At that stage, the three additive migrations had been applied only to `chinese_test`; the installed upgrade is recorded in the section above.
Workspace typecheck, web build, contracts 48, domain 88, scheduler 9, web 104, and API 186 tests passed; the final stroke-direction addition also passed its focused web test.
The full 92-case browser suite passed before the summary and final visual refinements; the affected four desktop and mobile session journeys passed again afterward.
One desktop rerun timed out while typecheck and build ran concurrently: its trace recorded session creation returning 201 after 4.75 seconds against a five-second visibility assertion, and the same four cases passed when rerun without that load.
Desktop and mobile learning screenshots are under `artifacts/guided-learning/`, and the mobile and desktop views were inspected.
OCR delegate preview and rules were used for a local review; an independent review remained outstanding.
An OCR LLM review could not run because no endpoint is configured.
No feature changes were committed or pushed.

## Plan 7 installed upgrade (2026-10-29)

Haga authorized the progress reset, and the installed stack was upgraded from commit `2177774` using `artifacts/plan-7/installed/upgrade.ps1`.
The pre-upgrade snapshot under `artifacts/plan-7/installed/20261029-213751/` contains one user, one review, one session, and eight reps; the post-upgrade snapshot contains one user and no reviews, sessions, or reps.
The seed reported `progressReset: true` and zero missing audio, and the installed API reports digest `f223ba2f747a6f1b884a3aa033aea670786a356f8668bdb5367260772ee37831`, 1,482 atoms, and 4,056 edges.
GET-only browser smoke passed Map, Health, and the other-reading display for 长 at desktop and 360-pixel mobile widths without overflow or blocked requests.
API and database health checks passed; the upgrade script was syntax-checked before execution, and logs and snapshots are retained in the same artifact directory.
The branch remains local; independent final review, push, pull request, and merge remain outstanding.

## Plan 7 v2-0 curriculum quality (2026-10-18)

Task 16 (commits `f37f162`, `53f3843`, `f58e9da`, then this docs commit) keeps one main reading per character for drills and sound and shows the other dictionary readings on the atom page.
The corpus digest is now `f223ba2f747a6f1b884a3aa033aea670786a356f8668bdb5367260772ee37831` with 1,482 atoms (465 syllables), 4,056 edges, 24 writing references, and 1,182 audio mappings; zi5 and diao4 dropped and zi3 joined, while tiao2 was already used by 条.
Other readings are every lowercase CC-CEDICT reading other than the main one that `split_pinyin` accepts and that has a non-skipped sense of its own (`reading_gloss` in `seeder/glosses.py`), sorted and capped at 6.
112 of 655 characters have other readings (132 items, at most 4 each), for example 长 zhǎng chief, 调 diào to transfer, 还 huán to pay back, 觉 jiào a nap, and 好 hào to be fond of.
They are stored in the nullable `Atom.otherReadings` JSONB column (migration `20261018010000_atom_other_readings`), dropped by `publicAtomFields`, and returned only by `GET /atoms/:id` as `otherReadings` (empty when NULL).
The atom page lists them as plain `form - meaning` text under an "Other readings" heading inside the Sound section, with no new interactive elements.
Drilling each reading as its own item is deferred to v2-2 (words).
The full gate passed at `f58e9da`: workspace tests (contracts 48, scheduler 9, domain 88, web 102, API 179), typecheck, web build, Python 127 tests, and Playwright 90 across desktop and 360-pixel mobile.

Plan 7 (`docs/superpowers/plans/2026-10-18-plan-7-curriculum-quality.md`, spec `docs/superpowers/specs/2026-10-18-v2-0-curriculum-quality-design.md`) runs on `feat/v2-0-curriculum-quality`; Tasks 1-12 are complete through `7300cd3` and Task 13 records the documentation.
The new corpus has digest `5c2a2777aaa0eeec2b06ccee2bec6a27306300d86ff6fab0dc5b1c2fb5382716`, 1,483 atoms (655 characters, 276 components, 24 strokes, 466 syllables, 22 initials, 35 finals, 5 tones), 4,059 edges, 24 writing references, and 1,183 audio mappings; it was 2,422 atoms and 6,853 edges.
The first characters are 一 二 三 七 儿 元 八 人 大 天, the first syllable is yi1 (rank 5, introduced by 一), and a fresh learner's first session is strokes only.
Each syllable is introduced by the first-ranked character that reads it, including a character first ranked as a part of another, so no sound trails its character by more than 4 ranks (马 and ma3 were 658 ranks apart).
Verification at `7300cd3`: seeder 117 tests OK (including test_load), API 176 OK, Playwright 86 OK (desktop and 360px), typecheck clean.
cnchar (MIT, pinned `b8397db3e08e88ebbf8acf92b5cbab1a7e4c1550`) qualified, so the 8-family fallback was not built; three `stroke-name-mismatch` diagnostics remain (冉, 罒, 辶).
The two override files are reviewed project data and are not recorded in `source_hashes`.
Review artifacts for Haga are `artifacts/plan-7/glosses.tsv` and `artifacts/plan-7/order-first-100.tsv`.
Readings decided by Haga: 调 tiao2 and 子 zi3 become main readings; 便 bian4 and 干 gan4 stay.
The greedy order puts 口 at rank 158 and 日 at 163, which is late.
Task 16 (added after Haga's artifact review) settles main readings and adds other readings; see the first paragraph of this section.
Open steps: Task 14 (full gate, OCR review, pull request) and Task 15, the installed upgrade with `--reset-progress`, which needs a learner snapshot first and Haga's authorization; neither is done and no pull request is open yet.

## Plan 6 v1 polish (2026-10-17)

Plan 5 merged into master as PR #4 (`5000744`) after Haga authorized an OCR review and merge; the v1 design's five routes are now implemented.
Haga then chose a small polish pass over starting a v2 feature; the plan is `docs/superpowers/plans/2026-10-17-plan-6-v1-polish.md` on `codex/plan-6-v1-polish`.
Task 1 (`6924409`) renders each atom name once: corpus characters store `label` equal to `form`, so pages no longer show names such as `一 一`.
Task 2 (`08a4ecb`) returns 400 `invalid_cursor` for an overlong cursor, closing the Plan 5 M2 inconsistency; mixed query failures still return `invalid_query`.
The per-digest graph cache was dropped with evidence: warm installed GETs for Map and Health took about 100-150 ms, the same order as `/api/stats`, and a cache would add staleness risk for null-digest demo and test graphs.
Controller OCR delegate review approved the range; evidence and logs are under `.superpowers/sdd/2026-10-17-plan-6-v1-polish/`.
Gates: `pnpm test` 408 PASS (API 174, web 93, domain 85, contracts 47, scheduler 9), typecheck, and web build passed.
The first full Playwright run had 82 passed and two desktop 5-second assertion timeouts in untouched Plan 4 specs (`recovery.spec.ts`, `study.spec.ts` session start) during a run three times slower than usual; both passed in isolation (52 PASS), and a clean full rerun passed 84/84.
That load sensitivity of the default 5-second expect timeout is pre-existing and recorded, not changed here.
Plan 6 merged into master as PR #5 (`c1f2118`) after Haga authorized the merge.
With Haga's confirmation, the installed stack was refreshed on October 17 by rebuilding `api web` at `c1f2118` and running `up -d api web`; no migration, reseed, or database container restart was involved.
The GET-only nginx smoke passed again on desktop and mobile (36 requests, none blocked or external), Map shows single names such as `a` and `ai`, and an overlong cursor returns `invalid_cursor` through nginx.
No learner snapshot was taken for this refresh because the agent classifier blocks main-database reads; the change touched no schema or data path.

## Plan 5 execution started (2026-10-14)

Haga authorized merging PR #3 and starting Plan 5.
PR #3 is merged into master as `19521ea223e0c9d60209e302e2bac5ec96930489`; the local master was fast-forwarded to that merge.
The post-merge `pnpm test` passed all 364 workspace tests, including the unchanged 30-day journey, with exit code 0.
Its log is `artifacts/plan-4/logs/oct13-postmerge-workspace.log`.
Current work is on `codex/plan-5-progress-and-content-health`, branched from merged master.
Haga directed continuation from the written design on October 14, and planning proceeded from `docs/superpowers/specs/2026-10-13-plan-5-progress-and-content-health-design.md`.
The implementation plan is `docs/superpowers/plans/2026-10-14-plan-5-progress-and-content-health.md`, with 11 tasks and explicit interfaces, review gates, and verification steps.
Haga approved the implementation plan, and subagent-driven execution has started.
The current recovery ledger is `.superpowers/sdd/2026-10-14-plan-5-progress-and-content-health/progress.md`; verify its accepted task lines against actual commits and outputs before resuming.
Task 1 is accepted through `8173405` after independent OCR review, two confirmed fixes, scoped re-review, and a fresh controller run of all 47 contract tests.
Tasks 2/3 are accepted through `977d3a8` after independent OCR review, a confirmed shared-glyph warning fix, scoped re-review, and 31 fresh controller tests.
Tasks 4/5 are accepted through `0487f21` after independent OCR review, 85 fresh domain tests, three fresh progress-route tests, and workspace typecheck.
Tasks 6/7 are accepted through `373525f` after independent OCR review, eight fresh controller health/audio tests, and a fresh API typecheck with exit code 0.
Tasks 8/9 are accepted through `a3b423b` after the October 17 controller OCR delegate review (`tasks-8-9-review.md` in the ledger).
That review found two Medium defects and minors, closed by the addendum `docs/superpowers/plans/2026-10-17-plan-5-review-fixes-and-improvements.md` (A1 `6ba06a4` keyset health cursors, A2 `0a8c514` restart for rejected cursors, A3 `4beabb4` accessibility and contract minors).
Task 10 is accepted through `eb6645a` (real-corpus paging, cursor rejection matrix, legacy-null loader history, 30 browser cases) plus `02ac676`, which fixed the 21-pixel relationship links its browser run exposed.
Task 11 Steps 1-2 ran on October 17: `pnpm test` 402 PASS (API 174, web 87, domain 85, contracts 47, scheduler 9), Python 90 PASS, typecheck, web build, full Playwright 82 PASS, Compose config, and all three image builds, logged in `task-11-logs/summary.txt`.
The whole-branch OCR review (`final-review/review.md`) found one Important clipped-focus-ring defect and minors; `8c9878e` fixed I1, M1, and M3 with RED/GREEN proof (progress-health spec 32 PASS, web 88 PASS, corpus PASS).
M2 is an accepted decision: an overlong cursor returns 400 `invalid_query` rather than `invalid_cursor`, and the client restarts on any cursor-bearing 400.
M4 (whole-graph load per request) is a deferred performance follow-up, proportionate for one local learner at 2,422 atoms.
Another deferred follow-up: pages render `form label` even when the label equals the form (for example `一 一`), a pre-Plan 5 pattern across Today, atom detail, Map, and Health.
Haga confirmed the installed upgrade on October 17 and ran `artifacts/plan-5/installed/upgrade.ps1` personally, because the agent permission classifier blocks main-database access.
The script snapshotted the main learner, rebuilt `web api seeder` at `8c9878e`, started `api web` (the API applied the diagnostics migration), and ran the one-shot seeder.
The seed reported `changed: false`, the unchanged `f795af16...` digest, 2,422 atoms, 6,853 edges, 1,954 audio mappings, 1,235 clips, and zero missing audio; diagnostics went from SQL NULL to 1,386 captured records.
The before and after main snapshots (learner rows plus Atom, Composition, and WritingReference row fingerprints, mappings, digest, and source hashes) are byte-identical; the main learner still has one user and no reviews, sessions, or reps.
The GET-only nginx smoke (`artifacts/plan-5/installed/nginx-smoke.mjs` and `nginx-smoke.json`) passed `/map`, `/map` focus on `character:u660e`, `/health`, and the audio file view on desktop and 360-pixel mobile with no alerts, overflow, or short targets; it blocked no requests because none were non-GET or `/api/sessions/current`, and made no external requests.
Through nginx, `/api/content/health` reports captured provenance with 1,386 decomposition issues over 336 atoms, the first audio page inspected 47 files (all present-unverified), and `/media/character:u660e` served real audio.
A post-smoke main snapshot taken by Haga is identical to the pre-upgrade snapshot.
The installed stack at `http://127.0.0.1:5173` now serves Plan 5.
The branch was pushed as PR #4; on October 17 Haga authorized an OCR review of the PR and a merge if it was clean.
The PR review covered the same 29 reviewable source files as the independent whole-branch review and scoped re-review; the only later changes were checkbox-only plan ticks, README, and this handover.
No dependency changes are authorized by this update.
`AGENTS.md` and the new `CLAUDE.md` are tracked since `4f6eca6`; older sections that call `AGENTS.md` untracked are historical.
Do not replay completed Plan 4 tasks or treat older pre-merge handover sections as current integration status.

Plan 5 adds the progress map and read-only content health pages.
The design addresses a verified data gap: seeder diagnostic strings are currently printed but not persisted.
It proposes additive diagnostic metadata, lightweight bounded map responses, and page-local audio file inspection without bulk decoding.
Source-only planning independently reproduced 2,422 atoms, 6,853 edges, the existing graph digest, and 1,641 legacy warnings across five producer categories.
The plan carries all five categories, including ordered stroke fallback and unknown stroke classification.
The existing learner, graph digest, writing references, grading, queues, and session recovery must remain preserved.
The installed Plan 4 frontend uses `http://127.0.0.1:5173`; the stack has not been rebuilt for this documentation-only step.
Docker was stopped during October 14 planning but was running again at execution setup, with healthy project API/database containers and the existing web container on the expected loopback ports.
The listeners were independently matched to Docker backend and this Compose project; no restart or main learner operation was needed for setup.
The runtime and sequential-test constraints in the sections below still apply.

## Plan 4 complete (2026-10-13)

All 12 Plan 4 tasks and the final consolidated fix wave are accepted on `codex/plan-4-web-client`, based on merged Plan 3 at `56aad16`.
Implementation commits end at `90435a0`; final whole-branch OCR review and its scoped fix re-review have no remaining Critical or Important findings.
The final current-head `pnpm test` passed 364 tests: contracts 41, domain 84, scheduler 9, API 156, and web 74.
Python verification passed 81 tests; 52 desktop/mobile Chromium cases passed across the 51-pass full run and the one setup-blocked case's focused rerun under the original budget.
That browser evidence is not a clean single 52-case run; the retained setup-timeout trace and unknown original slow phase remain disclosed below.
Typecheck, production web build, Compose configuration, all three image builds, and the final fixed-web image rebuild passed.
The final cold gate launched 16 real decoders with at most four active, completing concurrent session/stat/media work in 993 ms under the unchanged 15-second limit.
The full corpus reached all six stroke roots by simulated day 8, and the original 30-day `component:ri` journey passed.

The fixed frontend is installed at `http://127.0.0.1:5173`, with healthy API/database services on loopback ports 3000/5434.
Exactly 53 writing references remain installed.
The October 13 before/after main learner snapshots are exactly equal after image refresh and read-only nginx smoke; no learner practice was submitted by verification.
The installed-bundle probe separately confirms usable canonical fixture outlines, inert session branding, and retained answer/effort, with every API request intercepted locally.
Evidence is in `artifacts/plan-4/logs/oct13-controller-workspace.log`, `oct13-final-web-image.log`, `oct13-installed-web.log`, `oct13-installed-fix-probe.log`, and `oct13-main-before.json`/`oct13-main-after.json`.
Historical existing-volume ownership warnings are retained; the persistent caches were preserved rather than changing clean-bootstrap semantics merely to suppress warnings.

Controller reports, reviews, rulings, and the final ledger are archived locally under `artifacts/plan-4/sdd-review/`; the completed plan's scratch directory is removed after archival.
Do not resume the older scratch-ledger pointers in the historical sections below or replay completed tasks.
PR #3 was subsequently pushed and merged with Haga's authorization; see the current Plan 5 section above.
Plan 5 is in design: progress map and content health pages; `say` remains unscheduled.
Browser coverage remains Chromium desktop/emulated touch, with no certification for physical iOS, other engines, or assistive technology operation.
Unrelated untracked `AGENTS.md` and the historical pause handoff remain preserved.

## Final review fixes (2026-10-13)

Tasks 1-12 remain accepted; the final whole-branch review identified two integration defects and one coverage improvement, addressed in one scoped fix wave.
Stroke recognition now accepts resolved directly owned geometry as well as representative references, with distinct canonical/representative labels and unchanged server provenance.
Session branding is inert, and recovery cannot directly navigate away while retained input or answer outcome remains unresolved; explicit End/Finish confirmation remains available.
App-level regressions cover draft input, delayed responses, lost POST responses, failed receipts, exact retry payloads, and safe startup/closed/skipped returns.
The reduced-motion browser assertion now reads applied animation/transition durations; deleting the application rule fails that assertion even while the emulated browser preference remains enabled.

The October 12 RED run reproduced seven failures before product edits, and the October 13 default web command passed all 74 tests.
Web Vitest now serializes files because the unchanged 300-point writing test exceeded its five-second limit under concurrent files (5,453 ms), but passed alone in 364 ms and within the serial writing file in 404 ms.
The five-second timeout and all assertions remain unchanged; file concurrency on stronger hosts is the explicit tradeoff.
Web typecheck and production build passed; the controller owns the subsequent workspace gate and rebuilding the installed web image.
The full 52-case Chromium run produced 51 passes and one desktop harness setup timeout before the test body; the affected desktop lost-response case then passed with its original 120-second setup budget.
The successful rerun measured 39,504 ms for setup, including 24,174 ms for the synchronous Python fixture loader, and 6.3 seconds for the test body.
The earlier setup took 141,526 ms, but its trace did not record internal phases, so the precise slow phase is unproven; no harness budget or production request limit was changed.
The failed setup's one verified synthetic-audio directory was removed after confirming its 1,235 MP3-only contents and no owned loader process; the successful rerun cleaned itself up, leaving zero matching directories or test processes.
Evidence is in `artifacts/plan-4/logs/oct12-final-fix-*.log`, `oct13-final-fix-*.log`, the separately retained failure/success traces, and `oct13-final-fix-cleanup.json`.
The fix report and approved scoped re-review are archived under `artifacts/plan-4/sdd-review/`; subsequent controller verification and installed-web refresh are recorded in the completion section above.
No API, resolver, seeder, contracts, lockfile, graph, grading, or main learner data was changed by this wave.

## Current status (2026-10-11)

Plan 4 is implemented on `codex/plan-4-web-client`; Tasks 1-11 are accepted, and Task 12 implementation gates passed while independent task and whole-branch OCR reviews remain pending.
Resume from `.superpowers/sdd/2026-10-01-plan-4-web-client/progress.md`, which records the controller's acceptance decisions.
Task 12 adds the disposable Playwright harness, full-corpus loader-to-HTTP journey, cold decoder admission regression, and nginx packaging.
The real Chromium cancellation regression also required a narrow writing-canvas fix to release pointer capture when ending a session during a gesture.
The fixture idempotency regression now checks canonical geometry and compares complete Atom, Composition, and User rows before and after reload.
Do not restart or reinterpret accepted Tasks 1-11 from the historical handovers below.

### Installed application and preserved learner state

The main `chinese-atom-graph` project serves nginx on `127.0.0.1:5173`, API on `127.0.0.1:3000`, and PostgreSQL on `127.0.0.1:5434`.
The API and database were healthy and the expected loopback bindings were verified again on October 11 after restarting Docker Desktop.
The October 7 rebuilt API applied the additive writing-reference migration, and the real one-shot seeder installed exactly 53 references using the existing voice and audio volumes.
The seed reported unchanged content, with digest `f795af16ef2d81e6861f01941cb51d4f412690194652d5ea9c7b3be8c860c255`, 2,422 atoms, 6,853 edges, and 1,954 audio mappings.
`artifacts/plan-4/main-before.json` and `main-after.json` are exactly equal JSON after trimming the trailing newline.
The controller reverified the same exact snapshot after the October 11 Docker restart.
They include every review, rep, session, and user row, the answered count, content digest, and atom/edge/audio counts.
The main learner had zero reviews, reps, and sessions before the upgrade and still has zero afterward; progress preservation with nonempty history is separately exercised in the disposable repeat-seed regression.
Read-only nginx verification passed for Today, direct encoded atom navigation, API prefix stripping, and actual generated MP3 playback at desktop and mobile widths.
Fetching `/session` directly returned the SPA HTML; session interaction is verified only against the disposable harness because mounting the main session page can call the mutating current-session endpoint.
The main summary's `404 no_open_session` is the correct response for this empty learner.
The smoke script rejects non-GET API traffic and `/api/sessions/current`, and the post-smoke database snapshot was unchanged.
Its route, playback, overflow, target-size, keyboard-focus, screenshot, and external-request evidence is in `artifacts/plan-4/nginx-smoke.json` and `nginx-*.png`.

### Verification and continuation

Use the exact final-gate commands in README after exporting both database URLs and `FFMPEG_PATH`.
The verified host runtime is Node 24.15.0 and pnpm 12.4.2, with Python 3.12 and `psycopg[binary]==3.2.10` through `uv`.
On this Windows host, normalize the exported database host from `localhost` to `127.0.0.1` to avoid the known DNS delay.
The FFmpeg executable used for verification is `C:/Users/LENOVO/AppData/Local/Temp/piper-pronunciation-spike/ffmpeg.exe`; verify that temporary path still exists before reuse.
API, Python loader, and browser suites must remain sequential because each resets the guarded `_test` database.
Never run the browser fixtures against the main learner or use its current-session endpoint as a read-only probe.
October 7 gate logs remain in `artifacts/plan-4/logs/final-*.log`; later refresh logs use `oct10-final-*.log` and `oct11-final-*.log`, with explicit commands and exit codes in UTF-8.
October 10 passed contracts 41, domain 84, scheduler 9, Python 81, API 156, and web 63 tests.
October 11 passed all workspace typechecks, the focused lifecycle regression, production web build, all 50 desktop/mobile browser cases, Compose validation, and builds of web/API/seeder images.
The final full API cold gate recorded 16 distinct decodes, maximum four active, session 3,341 ms, stats 1,387 ms, maximum media 1,956 ms, and combined 3,369 ms, all below the unchanged 15-second budget.
The full-corpus journey reached all six stroke roots through real HTTP by simulated day 8 and preserved existing progress on repeat seed.
The earlier failed fixture assertion is retained in `final-api-before-fixture-correction.log`.
The controller recorded and verified the original capture failure in the execution ledger; later Playwright runs replaced its transient failure output, while focused green logs and the retained receipt trace remain available.
The first October 10 API run exceeded the full-corpus test's 120-second outer timeout, leaving async work that collided with the next test's reset; its output is preserved in `oct10-final-api-before-harness-correction.log`.
The corrected corpus test has a 300-second outer budget for the multi-day journey and Python loads, retains all 15-second request/transaction limits, and uses an awaited Vitest context hook to cancel and drain unfinished work before another reset.
`oct10-focused-fixed-drain.log` proves the lifecycle correction with an isolated real Vitest timeout probe: the timeout still fails, while the following test can start only after cleanup completes.
The Task 12 report records final counts, cold timings, cleanup, and the commit for independent review.
The October 10 timed-out corpus audio directory was removed after verifying its ownership and contents; `artifacts/plan-4/cleanup.json` records the removal.
After the October 11 browser run, no harness/test process or matching temporary audio/probe directory remained.

The client never submits correctness; grading, mastery, daily offer budgets, and FSRS rules remain server-owned.
`say` remains unscheduled, and the progress map and content health pages remain Plan 5 work.
The browser gate covers Chromium desktop and touch-enabled Chromium, not physical iOS devices or other browser engines.
The deterministic browser corpus uses a synthetic MP3; installed nginx smoke separately verifies the real pronunciation media.
Unrelated untracked `AGENTS.md` and `docs/handoffs/2026-09-27-plan-3-paused.md` remain untouched.
No push, merge, or destructive cleanup is authorized by the Task 12 completion step; the controller owns final independent review and integration choices.

## Current status (2026-10-01)

All 12 Plan 3 tasks are implemented, independently reviewed, and merged into `master` through PR #2 at `56aad16`.
On `codex/plan-3-content-and-audio`, the local database contains 2,422 atoms, 6,853 prerequisite edges, and 1,954 audio mappings to 1,235 persistent MP3s.
The content digest is `f795af16ef2d81e6861f01941cb51d4f412690194652d5ea9c7b3be8c860c255`.
The API on port 3000 serves `/health` and generated audio; its default learner is bootstrapped without demo content.
Controller verification passed 231 workspace tests, 67 Python tests, typecheck, Compose configuration, actual API MP3 decoding, and real first/repeat seeds with stable counts and progress.
After restarting the disposable API, a cold session selected eight hearing syllables from 1,235 eligible syllables in 1,526 ms, below the 15-second transaction budget.
Final whole-branch review found no Important or Critical issues; the disposable `plan3task12` project and its volumes were removed after verification.
Plan 4's web client, rep runner, stroke canvas, assembly drill, and browser E2E checks remain to be built.
Plan 4 should automate the full-corpus loader-to-HTTP journey and assess decoder admission limits before adding concurrent frontend media and stats requests.
Plan 4 discovery is on `codex/plan-4-web-client`; Haga approved `docs/superpowers/specs/2026-10-01-plan-4-web-client-design.md` on 2026-10-01.
Haga approved the independently reviewed 12-task Plan 4 implementation plan, `docs/superpowers/plans/2026-10-01-plan-4-web-client.md`, on 2026-10-01.
Plan 4 execution uses the selected subagent-driven workflow; resume from its plan-specific `.superpowers/sdd/2026-10-01-plan-4-web-client/progress.md` ledger.
Controller discovery confirmed six stroke roots with no direct geometry and 47 synthetic component groups without direct geometry.
An independent source audit and controller rerun found authentic complete Make Me a Hanzi occurrences for all 47 groups: 54 occurrences, 53 complete, zero unresolved groups.
The proposed design uses immutable source references without changing prerequisite edges, curriculum digest, or learner progress.
The 2026-09-27 pause handover is historical and remains local outside this commit.
The Plan 1 and Plan 2 sections below are historical snapshots.

## Current status (2026-09-26, supersedes the historical handover below)

Plan 2 is implemented and independently reviewed on `codex/plan-2-scheduling-and-sessions`.
The `e806f98` baseline passed 184 tests; the repeated-child assembly tile fix passes 188 tests (contracts 15, domain 58, scheduler 9, API 106) and typecheck.
API integration tests use a 30-second timeout because Docker/Postgres calls can exceed Vitest's 5-second default on this Windows host.
The HTTP journey offered `component:ri` on simulated day 10, and the existing `chinese-atom-graph` Docker API served sessions and stats.
Full product integration with seeded curriculum, audio, and the future web client is pending.
Use the branch's committed history, the canonical Plan 2 execution status, and fresh verification results before acting on the 2026-09-20 snapshot below.

Last updated: 2026-09-20, end of the session that built Plan 1 and wrote Plan 2.

## Read these first

1. **Project memory.** A fresh Claude Code session loads
   `~/.claude/projects/C--Users-LENOVO-Personal-Data-Project-Web-Haga-Personal-Chinese-Learning-App/memory/MEMORY.md`
   automatically. It links four notes: how Haga wants features built, why library APIs get
   verified before they go into a plan, this machine's Docker port collisions, and two
   environment quirks (pnpm 12 build approval, the GateGuard hook blocking `git --amend`).
   Read the linked files, not just the index.
2. **The spec** - `docs/superpowers/specs/2026-09-18-chinese-atom-graph-design.md`. The
   approved design for the whole product. Still accurate.
3. **The plans** - `docs/superpowers/plans/`. Plan 1 is executed and merged. Plan 2 is written
   and not started.
4. **`README.md`** for how to run, test and study against the API.

Memory notes reflect what was true when written. If one names a file, flag or command, check
it still exists before acting on it.

## Where the project stands

**Shipped and merged to `master`: Plan 1, the foundation and atom graph.** 15 commits,
38 tests passing, typecheck clean across three workspaces.

| Workspace | What it holds | Tests |
| --- | --- | --- |
| `packages/contracts` | zod schemas shared by API and web: atoms, compositions, skills, layouts, API payloads | 5 |
| `packages/domain` | the unlock rule and mastery bar. Pure - no database, no framework, no I/O | 15 |
| `apps/api` | Fastify + Prisma: graph repository, fixture loader, atom read endpoints | 18 |
| `docker/` | Postgres 16 and the API image, both running | - |

The product premise is working software: `GET /atoms/character:ming` returns 明 locked with
日 and 月 listed as its parts, and the identical code path returns xiǎng locked behind x and
iang. Nothing branches on "is this hanzi or pinyin" - one `Composition` edge table, one rule.

**Running state as of this handover:** `docker compose -f docker/compose.yml ps` shows
`chinese-atom-graph-db-1` (healthy, 127.0.0.1:5434) and `chinese-atom-graph-api-1`
(127.0.0.1:3000). The `chinese` database holds the 11-atom fixture.

## What is next

**Plan 2: Scheduling and Sessions** -
`docs/superpowers/plans/2026-09-19-plan-2-scheduling-and-sessions.md`. Written, committed, not
started. 18 TDD tasks, about 85 new tests. It adds:

- `packages/scheduler` - the only code that knows FSRS exists (`ts-fsrs` 5.4.2, API verified
  against the published `.d.ts`)
- the queue builder with its backlog throttle, and the graders, both pure, in `packages/domain`
- `Session` and `Rep` tables, plus three FSRS columns on `ReviewState`
- a rep-commit service that grades, reschedules and recomputes unlocks in one transaction
- `POST /sessions`, `GET /sessions/current`, `POST /sessions/:id/reps/:repId`,
  `POST /sessions/:id/complete`, `GET /stats`
- an acceptance test that studies through the real API until 日's strokes are mastered and
  `component:ri` becomes offerable

Three decisions are already settled inside that plan and should not be reopened without
reason: the client never reports correctness, the queue is persisted as rows rather than JSON,
and only `recognize`, `write` and `assemble` are scheduled. Hearing and speaking need the
Plan 3 audio, so **the pinyin track does not progress in Plan 2**.

After that: Plan 3 (Python seeder - datasets, stroke taxonomy, Piper audio, mnemonics),
Plan 4 (web client - rep runner, stroke canvas, assembly drill, Playwright), Plan 5 (progress
map and content health view). Only Plans 1 and 2 exist as documents; 3 to 5 are one-line
scopes in Plan 1's roadmap table.

## How to pick up Plan 2

The workflow Haga chose, and the one to repeat:

1. Read the plan document in full.
2. Invoke `superpowers:subagent-driven-development`.
3. One implementer subagent per task. Give it the task text verbatim, the surrounding context,
   and the environment facts below - never make it read the plan file.
4. An independent reviewer per task (or per coherent pair of tasks) doing spec compliance
   first, then code quality. Verify its claims; reviewers have been wrong here.
5. Work on a branch, not `master`. Merge when the plan's acceptance criteria pass.

## Environment facts every subagent needs

Paste these into implementer prompts. They are not guessable from the repo.

- Windows 11, Git Bash (POSIX). Node 24, pnpm 12.4.2 via corepack.
- **Postgres publishes on host port 5434, not 5432.** The container port is still 5432, so
  in-compose connection strings say `db:5432`. The API is on 3000.
- `.env` exists at the repo root and is gitignored. Tests need `TEST_DATABASE_URL` exported:
  `set -a && . ./.env && set +a && pnpm --filter @app/api test`. Vitest does not read `.env`.
- The API suite TRUNCATEs every table before each test and refuses to run unless
  `TEST_DATABASE_URL` differs from `DATABASE_URL` and names a `_test` database. That guard is
  proven, not just written.
- pnpm 12 fails installs over skipped dependency build scripts. Fix with
  `pnpm approve-builds <pkg> --all`; `--yes` needs a TTY that agent sessions lack.
- Never add a `Co-Authored-By` trailer or agent attribution to a commit. Haga's CLAUDE.md
  forbids it, and subagents add it unless told not to.
- Do not touch other projects' containers. Several unrelated ones run on this machine.

## Open items carried forward

Neither blocks Plan 2; both are recorded in Plan 2's tail so Plan 3 does not rediscover them.

- **Schema and contract can drift.** Postgres stores `layout`, `kind` and `track` as plain
  strings and `requiredSkills` as an unconstrained array, while the zod contracts restrict all
  four. Every service parses on read, so this is harmless while the typed fixture is the only
  writer. It becomes load-bearing in Plan 3, when the seeder writes generated edges: validate
  before insert, or add database-level constraints.
- **`compositionSchema` permits a self-referential edge.** An atom that is its own part would
  be permanently unreachable - it would require its own mastery to unlock and cannot be
  practised while locked. Plan 3's seeder validation should reject it.

## Known wart

Commit `fcf5c44` on `master` carries a `Co-Authored-By: Claude Sonnet 5` trailer, which
Haga's CLAUDE.md forbids. Removing it needs a history rewrite, and the GateGuard hook blocks
`git commit --amend` even after supplying the facts it asks for. It is cosmetic and already
merged. To clean it, run an interactive rebase yourself rather than through an agent.

Every later commit is clean; subagents were explicitly told not to add attribution.
