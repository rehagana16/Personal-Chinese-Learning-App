# Plan 5: Progress Map and Content Health Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver an inspectable progress map and honest, read-only content-health pages without changing the learner's progress or study rules.

**Architecture:** The API projects server-owned progress into bounded catalog/neighborhood responses.
The seeder stores deterministic diagnostic metadata alongside ContentVersion; health combines that provenance with current content checks and page-local filesystem inspection.
React renders a focused relationship diagram and accessible lists using the existing client, contracts, theme, and session safeguards.

**Tech Stack:** Existing TypeScript ESM, Zod 3, Fastify 5, Prisma 5/PostgreSQL 16, Python 3.12/unittest, React 19, React Router 7, Vitest, Playwright Chromium, and nginx/Docker.

**Spec:** `docs/superpowers/specs/2026-10-13-plan-5-progress-and-content-health-design.md`.

## Global Constraints

- Grading, unlock decisions, mastery, scheduling, and session receipts remain server-authoritative.
- Session queues remain persisted Rep rows; no correctness field or manual-practice bypass is introduced.
- Hanzi schedules recognize/write/assemble where applicable; pinyin schedules hear, as implemented in Plan 3.
- `say` remains unscheduled and is excluded from map mastery requirements.
- The mastery bar remains two verified successes and an interval of at least one day.
- Catalog, health issues, and audio-required atom pages contain at most 50 entries.
- Each focused relationship direction contains at most 24 edge occurrences; the diagram has at most 49 unique nodes and 48 edges.
- Locked atoms are informational only; no free-text search or manual-practice action is added.
- Audio checks inspect at most 50 distinct files per page with at most four concurrent filesystem operations; presence does not prove playability.
- Keep local fonts, 44-pixel controls, visible focus, reduced-motion behavior, and narrow-screen layouts without document overflow.
- Preserve the 30-day `component:ri` gate and production timeouts.
- Ask Haga if a required host port is occupied or an image build requires dependency/lockfile changes; never stop unrelated containers.
- No new dependencies, generated-file hand edits, runtime content editor, repair endpoint, or bulk audio decoder.
- Work on `codex/plan-5-progress-and-content-health`, not master; preserve unrelated untracked files.

## Review Focus

1. A source glyph has both character and component roles: show every affected emitted role without duplicate warning records (Task 2).
2. Metadata survives table truncation: reset the singleton explicitly in guarded test fixtures so another corpus's warnings cannot leak (Task 3).
3. A cursor belongs to another focused atom or direction: reject it rather than quietly skipping requirements (Task 5).
4. A content refresh invalidates a cursor while the user changes filters: show a restart action and never replace the new view with an old response (Tasks 8 and 9).
5. Several health readers inspect shared audio concurrently: deduplicate per page and retain the aggregate four-operation limit, without claiming a corpus-wide audio verdict (Task 7).

## Environment and execution protocol

Read `docs/HANDOVER.md`, the approved product/Plan 5 designs, applicable AGENTS/CLAUDE instructions, project memory and linked notes, and all 11 tasks before implementation.
Use one fresh implementer per task and an independent reviewer, spec compliance first and code quality second; coherent adjacent tasks may share a review gate.
Paste each task verbatim, these global constraints, its dependency Interfaces, and the environment facts into implementer prompts; do not tell an implementer to read the plan instead.
Verify agent claims against actual diffs and command output, recording task commits, RED/PASS evidence, reviewer decisions, and controller verification in the SDD ledger.
Every code review uses OCR with the task's base/head and requirements; use `ocr delegate preview` and `ocr delegate rule <paths>` if no endpoint is configured, and review excluded tests directly.
Scope both delegate commands with `--from <task-base> --to <task-head> --background-file <task-brief-or-review-context>`; use `ocr review --audience agent` with the same range/background in configured full mode.
OCR 1.13.0 rejects background files over 8,000 characters; use the complete task brief when it fits, or a task-specific requirements excerpt below that limit, and give the reviewer the full spec as a separate input.
For final review, create a compact background excerpt of the binding acceptance requirements and retain the full spec/plan as separate reviewer inputs.
Do not begin the next dependent task with unresolved Important or Critical findings.

Windows uses PowerShell, Node 24.15.0, pnpm 12.4.2, and `uv` with Python 3.12 and pinned `psycopg[binary]==3.2.10`.
Use `C:/Program Files/Git/bin/bash.exe` if Bash is needed, not the WSL executable on PATH.
Export DATABASE_URL and TEST_DATABASE_URL privately from `.env`; Vitest does not load it.
Normalize exported database hosts to `127.0.0.1`, preserve distinct database names, and require the test name to end in `_test` before migration or destructive tests.
The API, Python loader, and browser suites reset that test database and must run sequentially.
FFmpeg was found at `C:/Users/LENOVO/AppData/Local/Temp/piper-pronunciation-spike/ffmpeg.exe`; verify it exists and runs before reuse.
The main project's loopback ports are web/API/Postgres 5173/3000/5434; verify ownership before reuse.
Docker was not running during October 14 planning; restart Docker Desktop with a hidden window at execution time if needed, then verify the existing stack and ports.
Browser tests use the existing guarded harness, OS-assigned ports, one worker, desktop 1280x900 and mobile 360x800, with unchanged 120-second fixture setup and 60-second test budgets.
Never call the main learner's mutating `/sessions/current` or submit practice during smoke verification.

The source-only planning baseline reproduces 2,422 atoms, 6,853 edges, digest `f795af16ef2d81e6861f01941cb51d4f412690194652d5ea9c7b3be8c860c255`, and 1,641 legacy diagnostic strings.
Those strings comprise 330 ordered stroke fallbacks, 1,040 unknown-stroke occurrences, 266 rejected-IDS fallbacks, four reading selections, and one rejected pinyin reading.
These are baseline observations, not a demand that structured record counts equal strings when roles are deduplicated.

## File ownership and interface map

- Contracts: new `packages/contracts/src/progress.ts` and `content-health.ts`, exported through `src/index.ts`; strict schemas and shared response types.
- Domain: new `packages/domain/src/progress.ts`, exported through `src/index.ts`; pure classification using existing graph/mastery rules.
- Seeder: `models.py`, `hanzi.py`, `pinyin.py`, `strokes.py`, `build.py`, new `diagnostics.py`, and `load.py`; structured provenance and atomic persistence.
- Database: `apps/api/prisma/schema.prisma` and one new additive migration; nullable `ContentVersion.diagnostics`.
- API: new `src/progress/{progress-repo,routes}.ts`, `src/content-health/{health-repo,audio-inspection,routes}.ts`, and `src/pagination.ts`; register routes in `src/app.ts`.
- Client: new `src/pages/{map,content-health}.tsx` and `src/progress/neighborhood.tsx`; extend `src/app.tsx` and `styles.css` without touching session navigation behavior.
- Verification: focused Vitest/unittest files, new `apps/web/e2e/progress-health.spec.ts`, corpus API regression, and existing guarded fixtures.

### Task 1: Define bounded progress and health contracts

**Files:** Create `packages/contracts/src/progress.ts`, `content-health.ts`, `test/progress.test.ts`, and `test/content-health.test.ts`; modify `src/index.ts`.

**Interfaces:** Export `ProgressState = 'locked' | 'unlocked' | 'mastered'`, `SkillProgress = { skill: Skill; started: boolean; mastered: boolean }`, and `ProgressAtom = { atom: AtomSummary; state: ProgressState; frontier: boolean }`.
Export `ProgressCounts = { total: number; locked: number; unlocked: number; mastered: number; frontier: number }`.
Export `ProgressPage = { digest: string | null; observedAt: string; counts: ProgressCounts; filteredCounts: ProgressCounts; items: ProgressAtom[]; nextCursor: string | null }`.
Export `ProgressEdge = { parentId: string; childId: string; slotIndex: number; layout: Layout; requiredSkills: Skill[]; satisfied: boolean }` and `ProgressNeighborhood = { digest; observedAt; focus: ProgressAtom; skills: SkillProgress[]; nodes: ProgressAtom[]; parts: { items: ProgressEdge[]; total: number; nextCursor: string | null }; builds: { items: ProgressEdge[]; total: number; nextCursor: string | null } }`.
Use the corresponding `progressPageSchema`, `progressNeighborhoodSchema`, `progressQuerySchema`, and `progressNeighborhoodQuerySchema` exports.
Export `ProgressQuery` and `ProgressNeighborhoodQuery` as their parsed query types.
Catalog queries use track `all|hanzi|pinyin`, state `all|locked|unlocked|mastered` (default unlocked), limit 1-50 (default 50), and optional cursor; neighborhoods use independent `partsCursor`/`buildsCursor` and a direction limit 1-24 (default 24).

Export `DiagnosticCode = 'ids-fallback' | 'stroke-fallback' | 'unknown-stroke' | 'multiple-readings' | 'unsupported-pinyin'`, `SeedDiagnostic = { id: string; code: DiagnosticCode; atomIds: string[]; subject: string; message: string }`, and `DiagnosticsSnapshot = { schemaVersion: 1; digest: string; sourceHashes: Record<string, string>; records: SeedDiagnostic[] }`.
Export `HealthCategory = 'audio' | 'orphans' | 'mnemonics' | 'decompositions'`, `HealthIssue = { id: string; code: string; atoms: AtomSummary[]; subject: string; message: string }`, and `HealthCount = { issues: number | null; affectedAtoms: number | null }`.
Export `ContentHealth = { digest; observedAt; diagnosticsCoverage: 'captured' | 'not-captured' | 'unavailable'; counts: Record<HealthCategory, HealthCount>; category: HealthCategory; items: HealthIssue[]; nextCursor: string | null }`.
Export `AudioInspectionStatus = 'unmapped' | 'unsafe-mapping' | 'missing' | 'invalid-file' | 'present-unverified' | 'inspection-unavailable'` and `AudioHealthPage = { digest; observedAt; items: { atom: AtomSummary; status: AudioInspectionStatus }[]; inspection: { distinctFiles: number; inspectedFiles: number; unavailableFiles: number }; nextCursor: string | null }`.
Use `diagnosticsSnapshotSchema`, `contentHealthSchema`, `audioHealthPageSchema`, `contentHealthQuerySchema` (category default audio), and `audioHealthQuerySchema`, with health limits 1-50/default 50.
Export `ContentHealthQuery` and `AudioHealthQuery` as their parsed query types.
All digest shorthand means `string | null`, observation time means ISO timestamp, and next cursors mean bounded strings or null.
Neighborhood nodes include the focus exactly once, with unique IDs; every returned edge endpoint resolves to that node list.

- [x] **Step 1:** Add schema tests named `bounds pages and edge occurrences`, `rejects unsafe queries`, and `distinguishes unknown diagnostic totals`.
  Assert rejection of 51 catalog/issues/audio items, 25 directional edges, 50 neighborhood nodes, unknown fields, fractional/nonpositive limits, and query limits above their cap.
  Assert null source totals remain null, `say` is not an applicable progress skill, and valid empty pages parse.
- [x] **Step 2:** Run `pnpm --filter @app/contracts exec vitest run test/progress.test.ts test/content-health.test.ts`; require RED from absent exports or invalid behavior.
- [x] **Step 3:** Implement strict schemas, inferred types, and query defaults; reuse AtomSummary/layout/skill schemas and narrow progress skills to the four schedulable skills.
  Limit cursors to 1,024 characters, diagnostic messages to 2,048, subjects to 512, atom IDs to 256, and each record's unique atom IDs to 64.
  Bound a stored snapshot to 20,000 records; use SHA-256 hex diagnostic IDs and reject duplicate IDs or mismatched counts where the schema can prove them.
  Source-hash keys and values remain nonempty strings of at most 256 characters, preserving accepted fixture metadata such as `{'test': 'source-hash'}`; only diagnostic IDs require SHA-256 format here.
- [x] **Step 4:** Run both focused files and contracts typecheck; require PASS with no existing contract regression.
- [x] **Step 5:** Commit only contract-owned paths as `feat(contracts): define bounded progress and health payloads`.

### Task 2: Preserve structured seed warnings through every producer

**Files:** Modify `seeder/{models,hanzi,pinyin,strokes,build}.py`; create `seeder/diagnostics.py` and `seeder/test/test_diagnostics.py`; extend producer tests.

**Interfaces:** Add frozen `SeedDiagnostic(code: str, atom_ids: tuple[str, ...], subject: str, message: str)` and append defaulted `structured_diagnostics: tuple[SeedDiagnostic, ...] = ()` to SeedGraph and ContentManifest, preserving positional callers and CLI string diagnostics.
Produce `diagnostics_snapshot(manifest: ContentManifest) -> dict` with Task 1's camelCase serialization, stable IDs, and validation.
Hash each diagnostic's canonical UTF-8 JSON tuple `[code, subject, sorted atom IDs, message]` with SHA-256; sort final records by ID and deduplicate identical IDs.

- [x] **Step 1:** Add `test_structured_diagnostics_preserve_roles_and_digest`: build the existing overlapping-role corpus and a controlled rejected-reading/unknown-stroke sample.
  Assert as code: `self.assertEqual(before.digest, after.digest)`, `self.assertEqual(snapshot['schemaVersion'], 1)`, and `self.assertEqual(len(ids), len(set(ids)))`.
  Assert both emitted role IDs are associated with the same source warning; rejected readings have no invented syllable ID.
- [x] **Step 2:** Run `uv run --python 3.12 python -m unittest seeder.test.test_diagnostics`; require RED from missing typed data.
- [x] **Step 3:** Emit all five codes at their existing producer branches, carry structured warnings through attach_strokes/build_manifest, and retain legacy CLI strings and existing graph geometry.
  Resolve Hanzi affected roles from final emitted atoms, not only the first visited role.
  Validate codes, field limits, emitted references, and a four-MiB UTF-8 snapshot limit before external writes; never truncate warnings silently.
- [x] **Step 4:** Run diagnostic, Hanzi, pinyin, stroke, and validation unittest modules; require PASS and the baseline full-corpus graph digest/counts unchanged.
- [x] **Step 5:** Commit producer-owned files as `feat(seeder): preserve structured content diagnostics`.

### Task 3: Store diagnostics atomically without changing learning history

**Files:** Modify `apps/api/prisma/schema.prisma`, `seeder/load.py`, `seeder/test/test_load.py`, `apps/api/test/{db-helper,schema-content}.ts`, and `apps/web/e2e/server.ts`; create `apps/api/prisma/migrations/20261014000000_content_diagnostics/migration.sql`.

**Interfaces:** Add nullable Prisma `ContentVersion.diagnostics Json?`; retain `load_manifest`'s signature and LoadResult.
Persist Task 2's snapshot in the existing ContentVersion update inside the seed transaction; absence on pre-migration rows is SQL NULL.
Guarded fixture resets explicitly clear diagnostics along with their graph metadata; do not make the production demo fixture rewrite version metadata.

- [x] **Step 1:** Extend loader tests with `test_diagnostics_capture_preserves_nonempty_history`, `test_failed_capture_rolls_back`, and `test_repeat_diagnostics_are_idempotent`.
  Assert `before[table] == after[table]` for User, ReviewState, Rep, Session, Atom geometry, and WritingReference during identical-content capture.
  Assert the old snapshot survives a triggered seed failure and source-hash/reference mismatches still reject before any write.
  Add an API fixture test proving a subsequent test cannot inherit the previous snapshot.
- [x] **Step 2:** Run focused tests against the distinct migrated `_test` database; require RED for the absent column/persistence.
- [x] **Step 3:** Author one additive `ALTER TABLE "ContentVersion" ADD COLUMN "diagnostics" JSONB;` migration, generate the client through `pnpm --filter @app/api generate`, and deploy migrations to the guarded test target with `pnpm --filter @app/api migrate`.
  Override DATABASE_URL to TEST_DATABASE_URL only for the migration command and restore the original main URL before any test suite; otherwise the API's equal-URL safety guard correctly refuses to run.
  Validate snapshot before transaction writes and preserve existing lock order, progress guards, source hashes, reference immutability, and learning digest.
  Extend only guarded API/Python/browser reset paths; never manually edit generated clients or existing migration files.
  Use `Prisma.DbNull` when clearing the nullable JSON column through Prisma, and SQL NULL in Python or guarded browser resets.
  The web workspace has no direct Prisma dependency; keep its guarded metadata reset as a fixed SQL statement instead of adding a dependency solely for a null sentinel.
- [x] **Step 4:** Run `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_load`, then `pnpm --filter @app/api exec vitest run test/schema-content.test.ts`; require PASS sequentially.
- [x] **Step 5:** Commit task-owned files as `feat(content): persist diagnostic provenance atomically`.

### Task 4: Classify progress with the existing mastery rules

**Files:** Create `packages/domain/src/progress.ts` and `test/progress.test.ts`; modify `src/index.ts`.

**Interfaces:** Export `ProgressReview = { atomId: string; skill: Skill; verifiedSuccesses: number; intervalDays: number }` and `classifyProgress(atoms: readonly AtomSummary[], graph: Graph, reviews: readonly ProgressReview[]): { atoms: readonly ProgressAtom[]; skillsByAtom: ReadonlyMap<string, readonly SkillProgress[]> }`.
This function consumes already owner-filtered reviews and Task 1 types; it performs no I/O.

- [x] **Step 1:** Add `classifies partial mastery and prerequisite relapse` with a root and a two-part whole.
  Assert `state === 'unlocked'` at one mastered root skill, `state === 'mastered'` only at both root skills, and `state === 'locked'` for a whole whose mastered reviews remain but a required child interval falls below one day.
  Assert pinyin mastery needs hear only, repeated slots remain requirements, and frontier is false after every applicable skill has a review row.
- [x] **Step 2:** Run `pnpm --filter @app/domain exec vitest run test/progress.test.ts`; require RED.
- [x] **Step 3:** Implement one indexed mastery/started lookup and reuse isUnlocked, skillsForAtom, and meetsMasteryBar; prioritize locked state, then all-skills mastery, then unlocked.
  Determine structural frontier from missing applicable review rows, never filesystem readiness or daily budgets.
- [x] **Step 4:** Run focused progress tests and the full domain suite; require PASS without changing existing graph/mastery functions.
- [x] **Step 5:** Commit domain paths as `feat(domain): classify structural learning progress`.

### Task 5: Serve owner-scoped paged progress and neighborhoods

**Files:** Create `apps/api/src/pagination.ts`, `src/progress/{progress-repo,routes}.ts`, and `test/progress-routes.test.ts`; modify `src/app.ts`.

**Interfaces:** Export `encodeCursor(scope: string, digest: string | null, key: readonly (string | number)[]): string` and `decodeCursor(value: string, scope: string, digest: string | null): readonly (string | number)[]`.
Use validated base64url JSON `{ version: 1, scope, digest, key }`; malformed/scope-mismatched keys yield 400 `invalid_cursor`, changed digest yields 409 `stale_cursor`.
Build scopes from JSON stringified tuples: `['progress', track, state]`, `['neighborhood', atomId, direction]`, `['health', category]`, or `['audio-health']`.
Validate endpoint-specific key shapes after decoding: one ID string for catalogs/audio/issues, or `(parentId, nonnegative integer slotIndex, childId)` for relationships.
Export `loadProgressPage(db: Db, userId: string, query: ProgressQuery, now: Date): Promise<ProgressPage>`, `loadProgressNeighborhood(db: Db, userId: string, atomId: string, query: ProgressNeighborhoodQuery, now: Date): Promise<ProgressNeighborhood | null>`, and `registerProgressRoutes(app: FastifyInstance, deps: AppDeps): void`.
Export ProgressQuery and ProgressNeighborhoodQuery as parsed Task 1 query types.

- [x] **Step 1:** Add route tests `isolates owners and bounds light projections`, `pages every repeated high-degree occurrence`, and `rejects cursors from another focus or direction`.
  Seed 60 catalog atoms and 60 dependent occurrences; assert response page sizes <=50/24, exact totals, no lost/duplicate occurrences across pages, and no strokePaths/mnemonic/history fields.
  Master only another user's prerequisites and assert the configured learner remains locked.
  Assert changing digest gives 409, changing focus/direction/filter gives 400, and unknown focus gives 404.
- [x] **Step 2:** Run `pnpm --filter @app/api exec vitest run test/progress-routes.test.ts`; require RED.
- [x] **Step 3:** Load selected atom summary fields, graph edges, ContentVersion, and owned review rows in a Prisma RepeatableRead transaction; pass its snapshot to Task 4.
  Page catalog by ID and relationships by `(parentId, slotIndex, childId)` using consistent code-unit ordering; bind neighborhood scope to focus and direction.
  Return only selected neighbor summaries, exact occurrence totals, and required-skill satisfaction; enforce strict query schemas and Task 1 response caps.
  Register GET `/progress` and `/progress/:id`, preserving existing routes.
- [x] **Step 4:** Run focused routes and API typecheck; require PASS and assert full learner snapshots unchanged by GETs.
- [x] **Step 5:** Commit API-owned paths as `feat(api): expose bounded progress map views`.

### Task 6: Report content health with truthful provenance

**Files:** Create `apps/api/src/content-health/{health-repo,routes}.ts` and `test/content-health.test.ts`; modify `src/app.ts`.

**Interfaces:** Export `requiresAudio(atom: Pick<AtomSummary, 'kind' | 'pinyin'>): boolean`, `loadContentHealth(db: Db, query: ContentHealthQuery, now: Date): Promise<ContentHealth>`, and `registerContentHealthRoutes(app: FastifyInstance, deps: AppDeps): void`.
Consume Task 1 contracts and Task 5 cursor helpers; export ContentHealthQuery from its parsed schema.

- [x] **Step 1:** Add `reports warnings without declaring unknown coverage clean` and `separates unique atoms from warning records`.
  Assert null snapshot => `not-captured`/null decomposition counts, unsupported schema or digest/hash mismatch => `unavailable`, matching empty snapshot => `captured`/zero.
  Assert blank mnemonics and isolated foundational roots produce no corresponding issue; a nonroot singleton and nonempty unreviewed mnemonic do.
  Assert every affected role links correctly, no emitted atom yields no fake link, and a 60-warning category pages in stable order.
- [x] **Step 2:** Run `pnpm --filter @app/api exec vitest run test/content-health.test.ts`; require RED.
- [x] **Step 3:** In one RepeatableRead snapshot project summary/mnemonic-review/audio fields, edges, and ContentVersion.
  Validate diagnostic metadata independently so unsupported provenance does not hide other category findings.
  Compare source hash objects by sorted keys, validate affected IDs against active atoms, and use all five diagnostic codes as labeled decomposition/classification or reading warnings.
  Compute separate record/unique-atom totals, stable category-scoped cursors, and `requiresAudio` for pinyin roots/syllables plus characters with a nonempty reading.
  Use static issue codes `missing-audio-mapping`, `unsafe-audio-mapping`, `orphan-atom`, and `unreviewed-mnemonic`; source issues retain DiagnosticCode.
  Give static issues deterministic IDs from category/code/atom ID and reuse stored diagnostic IDs for source issues.
  Register `/content/health`; retain `/health` liveness unchanged and omit raw metadata blobs from network responses.
- [x] **Step 4:** Run focused health/progress routes; require PASS, valid response contracts, and unchanged learner/mnemonic-review snapshots after reads.
- [x] **Step 5:** Commit owned paths as `feat(api): report content health with provenance coverage`.

### Task 7: Inspect bounded audio pages without spawning decoders

**Files:** Create `apps/api/src/content-health/audio-inspection.ts` and `test/audio-health.test.ts`; extend health routes/repository.

**Interfaces:** Export `inspectAudioPage(atoms: readonly { atom: AtomSummary; audioBasename: string | null }[], audioDir?: string): Promise<{ items: AudioHealthPage['items']; inspection: AudioHealthPage['inspection'] }>` and `loadAudioHealthPage(db: Db, query: AudioHealthQuery, now: Date, audioDir?: string): Promise<AudioHealthPage>`.
Consume requiresAudio, audioBasenameSchema, health cursors, and AppDeps.audioDir; inspect after completing the database snapshot.

- [x] **Step 1:** Add `deduplicates basenames and bounds concurrent readers` and `distinguishes absence from failed inspection`.
  Across concurrent requests instrument lstat and assert `maxActive <= 4`; within one page assert one lstat per shared safe basename and <=50 distinct files.
  Assert null/unsafe mappings, absent files, directories/symlinks, sizes 63/64/262144/262145, unavailable audioDir, and permission errors produce the exact Task 1 statuses.
  Assert no child process starts and no returned path/error text exposes the host root.
- [x] **Step 2:** Run `pnpm --filter @app/api exec vitest run test/audio-health.test.ts`; require RED.
- [x] **Step 3:** Implement validated basename-to-root path derivation, regular-file and 64..256-KiB checks, per-page deduplication, and a module-wide four-operation admission limit with release in finally.
  Classify OS inspection failures as unavailable rather than missing; present files remain `present-unverified`.
  Page required atoms in a RepeatableRead snapshot and register GET `/content/health/audio`; never load bytes or consume FFmpeg decode capacity for file presence.
- [x] **Step 4:** Run audio-health and existing media-route tests sequentially; require PASS and no decoder/security regression.
- [x] **Step 5:** Commit owned paths as `feat(api): inspect audio health in bounded pages`.

### Task 8: Build the map and preserve safe study navigation

**Files:** Create `apps/web/src/pages/map.tsx`, `src/progress/neighborhood.tsx`, and `test/map.test.tsx`; modify `src/app.tsx`, `styles.css`, and `test/app-session.test.tsx`.

**Interfaces:** Export `MapPage(): React.JSX.Element` and `ProgressNeighborhoodView({ neighborhood, onFocus }: { neighborhood: ProgressNeighborhood; onFocus: (atomId: string) => void }): React.JSX.Element`.
Consume apiGet and Task 1 contracts; URL parameters are `track`, `state`, `focus`, `cursor`, `partsCursor`, and `buildsCursor`.
Changing filters clears catalog cursor; changing focus clears both relationship cursors.

- [x] **Step 1:** Add `shows structural frontier and every required occurrence`, `keeps newer URL selection after stale response`, and `restarts stale pagination explicitly`.
  Assert the exact "New skills available" label, partial skill status, independent relationship paging, encoded atom-detail links, and no manual-practice button.
  Resolve an old request after changing focus/filter and assert the new selection remains; 409 shows restart, clearing only the affected cursors.
  Extend session-app tests to assert Map navigation cannot bypass unresolved input/outcome.
- [x] **Step 2:** Run `pnpm --filter @app/web exec vitest run test/map.test.tsx test/app-session.test.tsx`; require RED.
- [x] **Step 3:** Render counts, legend, track/state selects, bounded catalog, focus tiers with decorative SVG arrows, and a fully labeled HTML occurrence list.
  Use URL state/back-forward, abort plus stale-response guards, retry/restart controls, empty/error states, and 44-pixel focus controls; stack tiers at 360 pixels.
  Register `/map` and Today/Map navigation only outside `/session`; keep session branding inert.
- [x] **Step 4:** Run focused tests, web typecheck, and production build; require PASS with existing draft/receipt guards intact.
- [x] **Step 5:** Commit web-owned paths as `feat(web): add accessible focused progress map`.

### Task 9: Build content-health categories and file inspection

**Files:** Create `apps/web/src/pages/content-health.tsx` and `test/content-health.test.tsx`; modify `src/app.tsx` and `styles.css`.

**Interfaces:** Export `ContentHealthPage(): React.JSX.Element`; consume Task 1 health contracts and apiGet.
Use URL `category`, `cursor`, `view=issues|files`, and `audioCursor`; changing category/view resets its cursor and ignores obsolete responses.

- [x] **Step 1:** Add `does not paint unknown provenance healthy`, `reports only inspected audio page coverage`, and `recovers stale cursor without restoring old category`.
  Assert null totals show unknown/capture guidance, empty captured warnings show zero, and present audio reads "Present; playback not verified".
  Assert each file page displays its own inspected/unavailable counts, and no global missing-file total is invented.
  Assert reading-only warnings without an atom have no broken link; retry/superseded requests behave like the map.
- [x] **Step 2:** Run `pnpm --filter @app/web exec vitest run test/content-health.test.tsx`; require RED.
- [x] **Step 3:** Implement four category cards, diagnostic capture explanation, issue/detail links, separately paged file checks, and explicit loading/empty/unavailable/error/restart states.
  Register `/health` and Content health navigation outside practice; do not add repair, reseed, acknowledgement, or mnemonic-review controls.
- [x] **Step 4:** Run health/map/session-app tests and web typecheck; require PASS and all outbound report calls to be GETs.
- [x] **Step 5:** Commit web-owned paths as `feat(web): add read-only content health pages`.

### Task 10: Prove corpus paging, browser behavior, and read-only persistence

**Files:** Create `apps/api/test/progress-health-corpus.test.ts` and `apps/web/e2e/progress-health.spec.ts`; extend `e2e/fixtures.ts`/`server.ts` only as needed; strengthen `seeder/test/test_load.py` legacy diagnostic capture coverage; keep artifacts under `artifacts/plan-5/`.

**Interfaces:** Reuse startBrowserHarness, guardedTestUrl, browserUserId, localRuntime, and the real Python corpus loader.
Any fixture mutation for mnemonic/warning/error cases must restore content in finally so later cases cannot inherit it.
Reuse existing awaited cancellation/drain on long corpus work; no launcher timeout may abandon database work before reset.
When using `seeder.test.export_browser_fixture`, preserve distinct DATABASE_URL and TEST_DATABASE_URL in the child environment; the exporter validates that guard and passes its explicit test connection to the real loader.
Only a direct seeder CLI invocation that reads DATABASE_URL should override that variable to the already-validated test URL in its child environment; never change the parent process's main DATABASE_URL.

- [x] **Step 1:** Add corpus tests asserting `seen.size === 2422`, every catalog page <=50, every relationship direction <=24, and the paged union equals real Composition occurrences for a high-degree root.
  Snapshot User/ReviewState/Rep/Session before/after every new read endpoint and assert equality with nonempty history.
  Extend route pagination coverage with malformed base64/JSON, unsupported cursor versions, extra envelope fields, invalid endpoint key shapes, and overlong cursor values; preserve the existing 400/409 distinction.
  In the existing loader history-preservation case, explicitly set diagnostics to SQL NULL and assert it is null before the progressed before-snapshot, then capture and retain every full-row preservation assertion.
  Browser tests exercise direct URLs, back/forward focus, filters, repeated requirements, locked detail, category/file paging, request failure/retry, provenance unknown, and unchanged session navigation.
- [x] **Step 2:** Run the focused corpus and browser cases to demonstrate missing acceptance coverage or behavior; do not weaken already passing implementations merely to manufacture RED.
- [x] **Step 3:** Complete the disposable fixtures and named screenshots for desktop/mobile Map and Health.
  Measure `document.documentElement.scrollWidth <= innerWidth`, 44-pixel interactive targets, visible keyboard focus, status without color, and applied reduced-motion durations.
  Use accessible HTML relationship controls; verify SVG connectors are decorative and external network requests remain absent.
  Place synthetic missing/unavailable content only in the disposable harness; main learner tests remain read-only.
- [x] **Step 4:** Run `pnpm --filter @app/api exec vitest run test/progress-health-corpus.test.ts`, then `pnpm --filter @app/web exec playwright test e2e/progress-health.spec.ts --output ../../artifacts/plan-5/playwright`; require PASS sequentially under existing budgets.
  Inspect screenshots and actual persistence/HTTP assertions; passing source tests alone do not prove runtime acceptance.
- [x] **Step 5:** Commit task-owned tests/harness changes as `test: verify progress and health corpus journeys`.

### Task 11: Verify packaged upgrade and close Plan 5

**Files:** Modify `README.md`, `docs/HANDOVER.md`, and this plan for verified outcomes/corrections; packaging files only if a directly demonstrated defect requires a scoped fix.

**Interfaces:** Existing Compose services and seeder CLI remain unchanged; package new routes/pages and the additive migration in existing images.
Preserve local evidence with commands, exit codes, screenshots, snapshots, review records, and precise limitations.

- [x] **Step 1:** Run the final suites sequentially after privately exporting both database URLs and verified FFMPEG_PATH: `pnpm test`, pinned Python unittest discovery, `pnpm typecheck`, web production build, and the full Playwright suite with Plan 5 output override.
  Require all suites PASS, unchanged `component:ri`/cold-media gates, and no orphan process before the next destructive suite.
  Then run `docker compose -f docker/compose.yml config --quiet` and `docker compose -f docker/compose.yml build web api seeder`.
- [x] **Step 2:** Review the whole branch independently using OCR with base `19521ea` and actual current HEAD, spec first and quality second, including excluded tests and migrations.
  Verify findings against files/output, fix confirmed issues with regression proof, and repeat only affected gates before scoped re-review.
- [x] **Step 3:** Snapshot main learner rows, geometry/reference fingerprints, graph digest, and audio mappings before upgrading; verify port ownership and preserve existing volumes.
  Run `docker compose -f docker/compose.yml up -d api web`, then `docker compose -f docker/compose.yml --profile seed run --rm seeder` using its existing `python -m seeder seed` CMD and existing content/voice/audio caches to capture matching diagnostics.
  Ask Haga rather than changing dependencies, ports, graph guards, or the journey budget if a stop condition occurs.
- [x] **Step 4:** Through nginx, verify `/map`, `/health`, focused atom navigation, paged API responses, provenance capture, and real media on desktop/mobile.
  Block non-GET study traffic and `/api/sessions/current`; prove before/after learner snapshots and immutable reference/graph fingerprints exactly equal.
  Diagnostic metadata may change from null to captured; report that separately from learner preservation and do not claim a corpus-wide audio decode.
- [x] **Step 5:** Update README/handover with verified commands/results and any corrected plan assumptions, commit only task-owned documentation, and invoke superpowers:finishing-a-development-branch.
  Present integration choices; authorization to merge PR #3 does not authorize merging a later Plan 5 PR.

## Completion checklist

- [x] All 11 tasks accepted with controller-verified evidence and independent OCR review gates.
- [x] Map distinguishes locked/unlocked/mastered, shows applicable partial skills and structural frontier, and pages every required occurrence without heavy geometry payloads.
- [x] Health preserves all five warning sources, distinguishes unknown provenance from zero, and keeps issue counts separate from affected-atom counts.
- [x] Audio inspection is bounded, deduplicated, path-safe, truthful about coverage/playability, and does not start FFmpeg.
- [x] Navigation, URL races, accessibility, desktop/mobile screenshots, overflow, reduced motion, and existing session recovery pass browser verification.
- [x] Compatible capture, failed capture rollback, repeat seed, and read-only report requests preserve actual learning history and immutable references.
- [x] Final workspace/Python/browser/build/image gates and installed nginx smoke pass with unchanged mastery, graph, and time budgets.
- [x] Final whole-branch review has no unresolved Critical or Important findings; handover accurately identifies the next integration decision.
