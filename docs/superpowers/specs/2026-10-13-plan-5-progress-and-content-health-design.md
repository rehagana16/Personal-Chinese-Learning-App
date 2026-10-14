# Plan 5: Progress Map and Content Health

## Status and intent

Haga directed continuation from the written design on October 14, 2026; the next stage is implementation planning.
This design is based on the approved September 18 product design and the merged Plan 4 client.
PR #3 was merged into master as `19521ea` on October 13, 2026.
Implementation will use `codex/plan-5-progress-and-content-health`, branched from that merge.

The learner needs to see what is mastered, what is unlocked, and which prerequisites still block a target.
The maintainer needs honest, inspectable content warnings without changing learning progress.
Plan 5 delivers `/map` and `/health`, retaining the existing study flow and quiet study-desk visual style.

## Approach

Use a focused prerequisite diagram, a paged atom catalog, and a read-only health report.
Native SVG connectors and ordinary HTML controls avoid another graph dependency.
A whole-corpus force graph would expose thousands of nodes, increase layout and mobile costs, and make individual prerequisite requirements harder to read.
A list-only page would be simpler but would not communicate the graph structure requested by the product design.

## Boundaries and existing decisions

- Grading, unlock decisions, mastery, scheduling, and session receipts remain server-authoritative.
- Session queues remain persisted Rep rows; no correctness field or manual-practice bypass is introduced.
- Hanzi schedules recognize/write/assemble where applicable; pinyin schedules hear, as implemented in Plan 3.
- `say` remains unscheduled and is excluded from map mastery requirements.
- The mastery bar remains two verified successes and an interval of at least one day.
- Locked atoms may be inspected through the map and existing informational atom detail, but are not searchable or startable.
- These pages do not create sessions, call the mutating current-session endpoint, grade reps, or update review state.
- There is no runtime mnemonic generation, editor, warning dismissal, content repair, or new service.

## Progress semantics and API

Add shared Zod request/response contracts and API projections that omit stroke geometry, full mnemonics, rep history, and filesystem paths.
Use the existing domain functions for prerequisite unlocks, `skillsForAtom`, and `meetsMasteryBar`.
Use only the configured learner's ReviewState rows.

States are exclusive: an atom is locked when its prerequisites are unmet; otherwise it is mastered when every applicable scheduled skill meets the mastery bar; otherwise it is unlocked.
Consequently a lapsed prerequisite can make a previously studied whole locked again.
Missing media or unsupported writing geometry does not make structural progress disappear; capability and mastery are different facts.
Expose applicable skills with started/mastered flags in the focused response so partial mastery is explainable.
Highlight the structural frontier when an unlocked atom has at least one applicable skill with no review row.
Label it "New skills available" and explain that daily limits, backlog, and usable media still govern actual session offers.
Do not call this badge a promise that the atom will appear in the next session.

`GET /progress` returns global and filter-matched counts, the active content digest, observation time, and at most 50 atom summaries with progress state and frontier flags.
Support track and state filters, deterministic ID ordering, and forward pagination; do not add free-text search.
The default catalog begins with unlocked atoms; all and locked filters permit informational browsing.
Counts distinguish the three exclusive states and report frontier separately.

`GET /progress/:id` returns the focused atom, its skill state, and independent pages of prerequisite and dependent edge occurrences.
Each direction returns at most 24 occurrences, giving at most 49 unique diagram nodes and 48 edges per response.
Return total occurrence counts and separate next cursors; do not silently omit high-degree neighbors.
Edges retain parent/child IDs, slot index, layout, required skills, and whether the learner satisfies that occurrence.
Repeated slots remain distinct in the response and accessible requirement list even when a diagram groups their connectors.
Arrows run from prerequisite to whole.
Return 404 for an unknown focus and 400 for invalid filters, limits, or cursors.
Bind validated, bounded cursors to their endpoint, filters, and active content digest; return 409 when a graph change invalidates a cursor.
Progress is a live observation, not a frozen multi-page learner snapshot.
Read the graph, metadata, and owned review rows from one consistent database snapshot per response.

## Map interaction and presentation

Add Today, Map, and Content health navigation outside practice only.
Keep all navigation absent or inert inside `/session`, preserving the accepted draft and answer-recovery safeguards.
The map starts with counts, state legend, filters, and a catalog; selecting an atom shows its focused prerequisites and dependents.
Persist focus and filters in the URL, support back/forward navigation, and provide an explicit atom-detail link.
Use deterministic three-tier placement rather than physics, animation, or a global zoom/pan canvas.
The same labeled relationship list is always available to keyboard and screen-reader users; decorative connectors are hidden from assistive technology.
Status text and symbols accompany color.
On narrow screens, stack the tiers and controls without document overflow; page high-degree relationships through explicit controls.
Provide loading, empty/filter-empty, invalid focus, request failure/retry, and stale-cursor restart states.
Abort or disregard superseded requests so an older response cannot replace a newer selection.

## Health provenance and persistence

The current seeder prints diagnostic strings but does not store them.
Stored graph edges alone cannot recover the original rejected IDS expression or establish that a stroke fallback occurred.
Add a nullable diagnostics JSON snapshot to ContentVersion through an additive migration.
This is content metadata, not a session queue.
Existing installations retain null until a successful compatible seed records diagnostics; null means "Seeder diagnostics not captured", not zero warnings.

Produce structured diagnostics at their source alongside the existing CLI strings.
Each record has a stable code, affected atom IDs where available, source subject, and a human-readable message.
Record IDS fallback, multiple-reading selection, and unsupported pinyin readings as distinct codes.
Also preserve ordered stroke fallback and unknown stroke classification warnings emitted by `attach_strokes`.
These describe decomposition/classification review needs while retaining the valid graph and canonical geometry.
Rejected readings need not reference a syllable atom that was never emitted; show their source subject without a broken atom link.
Associate a Hanzi warning with every emitted character/component role affected by the same source glyph.
Do not parse English CLI messages at API request time.

The snapshot includes schema version, graph digest, source hashes, and deterministic sorted/deduplicated records.
Validate its shape and references before writing, and write it in the same seed transaction as ContentVersion.
Preserve existing source-hash, progressed-graph, lock-order, and immutable writing-reference guards.
Metadata capture on an unchanged graph must preserve review, rep, session, atom geometry, and writing-reference fingerprints.
Repeated identical seeds must not duplicate warnings; a successful compatible seed replaces its diagnostic snapshot atomically.
Diagnostics do not participate in the learning graph digest.
If provenance does not match the active digest/source hashes or its schema is unsupported, expose diagnostic coverage as unavailable.

## Health categories and API

Keep the existing API `GET /health` database liveness endpoint unchanged.
The browser page `/health` uses new `GET /content/health` and `GET /content/health/audio` endpoints.
Both are read-only and return bounded shared-contract payloads with observation time, digest, and explicit coverage information.

`GET /content/health` returns category counts and at most 50 deterministically ordered issues for a selected category, with forward pagination.
The categories are:

- Audio mappings: missing or unsafe mappings for initial/final/tone/syllable atoms and character atoms with a pinyin reading.
  Hanzi strokes and components are not required to have audio.
- Orphan atoms: atoms with no incoming or outgoing composition occurrence, excluding foundational stroke/initial/final/tone roots.
  This is a review warning, not proof that an otherwise valid curriculum item must be deleted.
- Unreviewed mnemonics: nonempty mnemonic text with `mnemonicReviewed: false`.
  Empty or whitespace-only text is absent content, not an unreviewed mnemonic.
- Source diagnostics: persisted IDS fallback warnings under suspicious decompositions, plus separately labeled reading-selection and rejected-pinyin warnings.
  A valid fallback graph does not mean its original decomposition was reviewed.

Report unique affected-atom counts separately from diagnostic-record counts where a source warning has multiple roles or no emitted atom.
Missing seeder provenance makes source-diagnostic totals unknown while other categories remain inspectable.

`GET /content/health/audio` pages through at most 50 audio-required atoms, including unmapped atoms, in ID order.
For mapped atoms on that page, validate basenames and inspect at most 50 distinct files with at most four concurrent filesystem operations.
Derive paths only from the configured audio root and validated basenames, reusing the existing naming and regular-file/size policies.
Reject symlinks and nonregular files; distinguish absent files, invalid files, and failed/unconfigured inspection.
Never return absolute host paths or raw filesystem error messages.
Deduplicate shared basenames within the page while preserving every affected atom in the result.
File checks run after the database read snapshot, not inside an open database transaction.
Report page-local inspection counts and the next cursor; do not pretend they are a full-corpus missing-file total.
No endpoint starts a corpus-wide FFmpeg pass or claims file presence proves playability.
Label a present file "Present; playback not verified"; ordinary user-initiated playback continues through the existing media endpoint and decoder admission limit.

## Health interaction and failure states

Show four category cards with plain explanations, paged findings, atom-detail links where available, and a dedicated audio file-check view.
Display diagnostic capture status and explain how a compatible seed refreshes provenance.
Provide empty, loading, inspection-unavailable, error/retry, and stale-cursor states without converting unknown coverage into a green healthy result.
Fetching or retrying a report cannot reseed, acknowledge a warning, or alter a mnemonic review flag.
Keep local fonts, 44-pixel controls, visible focus, reduced-motion behavior, and the established mobile/desktop spacing.

## Verification and acceptance

- Domain tests cover mastery boundaries, partial skills, prerequisite relapse, repeated slots, owner isolation, and structural frontier semantics.
- Contract/API tests cover lightweight payloads, filters, deterministic bounds, high-degree pagination, invalid/stale cursors, missing focus, and digest-consistent provenance.
- Seeder tests cover typed warnings, duplicate-role association, rejected readings, null-to-captured metadata, same-graph idempotency, rollback, progress preservation, and unchanged graph/reference guards.
- Health tests cover legitimate roots, isolated nonroots, blank mnemonics, missing/unsafe mappings, shared basenames, missing/symlink/invalid files, inspection failures, and truthful partial coverage.
- Browser tests cover desktop and narrow mobile navigation, map focus and history, edge requirements, health paging/retry, keyboard access, non-color status cues, reduced motion, overflow, and preservation of session recovery behavior.
- A full-corpus disposable runtime proves all 2,422 atoms remain browsable through bounded pages and high-degree neighborhoods are not silently truncated.
- Before/after database snapshots prove read-only map/health requests preserve learner state and compatible diagnostic capture preserves nonempty learning history.
- Run workspace tests/typecheck, Python tests, production web build, affected Chromium journeys, Compose validation, and affected image builds sequentially where suites reset the test database.
- Preserve the 30-day `component:ri` gate and production timeouts; report actual progress and ask Haga if the journey cannot reach the target.
- Ask Haga if a required host port is occupied or an image build requires dependency/lockfile changes; do not stop unrelated containers or silently change these constraints.

Acceptance requires both pages to work against the seeded installed stack, bounded responses and rendering, honest coverage labels, unchanged learner data, and independently verified task and final reviews.
After design approval, write the numbered implementation plan; obtain plan approval and execution-method selection before product implementation.
