# Plan 4 Web Client Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task with one fresh implementer and independent spec-first, then code-quality review.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** All 12 tasks and final review fixes accepted on 2026-10-13; verification complete, integration choice pending.

Final proof: 364 workspace tests, 81 Python tests, and 52 browser cases across full/focused runs, plus typecheck, builds, installed nginx smoke, 53 writing references, and exact learner snapshot preservation.
The full browser run had one setup timeout before the test body; that case passed a focused rerun under the unchanged budget, with both traces retained.
See `docs/HANDOVER.md` for exact commands, evidence, limitations, and the final review disposition.

**Goal:** Deliver a local, resumable browser learning experience whose handwriting, progress, and recovery decisions remain server-authoritative.

**Architecture:** Extend the existing contracts, pure domain grader, transactional seeder, and serialized session services before building three React routes.
Canonical handwriting references select existing owner geometry without changing the curriculum digest.
A small explicit session state machine reconciles ambiguous writes through owned receipts; Vite and nginx provide same-origin API and media access.

**Tech Stack:** Strict TypeScript ESM, React 19, Vite, React Router, Zod 3, Vitest, Playwright, Fastify 5, Prisma 5, PostgreSQL 16, and the existing Python seeder.

**Spec:** `docs/superpowers/specs/2026-10-01-plan-4-web-client-design.md`.

## Global Constraints

- Work on `codex/plan-4-web-client`, based on merged Plan 3 at `56aad16`.
- Read `docs/HANDOVER.md`, the linked design, repository guidance, and applicable shared instructions before execution.
- Preserve unrelated untracked `AGENTS.md` and the historical pause handover.
- Use Windows PowerShell, Node `24.15.0` (web floor 22.12+), and pnpm `12.4.2`; verify their actual versions before running commands.
- Preserve the API at `127.0.0.1:3000`, PostgreSQL at `127.0.0.1:5434`, and web at `127.0.0.1:5173`.
- Recheck needed ports and stop if an unrelated process occupies one; never stop another project's containers or silently change ports.
- Export `DATABASE_URL` and distinct `TEST_DATABASE_URL` explicitly; every destructive test target must have a database name ending in `_test`.
- Run Python loader, API, and browser database suites sequentially; never run their truncations concurrently.
- Use `uv run --python 3.12 --with psycopg[binary]==3.2.10 python` for seeder tests and `C:/Users/LENOVO/AppData/Local/Temp/piper-pronunciation-spike/ffmpeg.exe` for local playable audio generation.
- If a tool requires Git Bash, use `C:/Program Files/Git/bin/bash.exe`; PowerShell remains the default shell.
- Preserve existing database, generated-audio, and voice-cache volumes, content replacement guards, prerequisite edges, mastery thresholds, FSRS behavior, and offered-pair budgets.
- Keep `say` unscheduled and `/map` and `/health` browser pages in Plan 5.
- Use English instructions with Chinese forms and numbered pinyin, local system fonts, and no runtime external services after seeding.
- Use warm off-white, dark ink, restrained jade, visible focus, reduced-motion support, 44 CSS pixel controls, and no horizontal overflow at 360 pixels.
- Use two-space TypeScript indentation, single quotes, semicolons, `.js` relative imports, and ASCII prose with one sentence per physical Markdown line.
- Do not manually edit generated files or `CHANGELOG.md`, add co-authors, or install unplanned dependencies to work around image or lockfile errors.
- Commit commands below are execution checkpoints and require the user's standing authorization to commit; otherwise leave the reviewed changes uncommitted and record that fact.
- Never extend or weaken the `component:ri` HTTP journey's 30-day limit; stop and report its trace on failure.

## Review Focus

- A POST can commit and lose its response; Task 6 and Task 9 prove only an answered owned receipt permits saved-answer feedback.
- A source match can omit one repeated IDS leaf while still containing strokes; Task 2 proves completeness per leaf path, not unique character label.
- Resizing, pointer cancellation, and a negative source y coordinate can distort handwriting; Task 10 proves inverse transforms and cancellation preserve completed input.
- A low-capability client can reconnect to an incompatible persisted queue; Task 5 and Task 9 prove no pending rep is silently removed and no offer budget is refunded.
- Repeated assembly tiles and hidden hearing labels can fail keyboard or assistive technology users; Task 11 tests occurrence identity, accessible assignment, and pre-feedback concealment.

## Execution and evidence protocol

Paste each complete task below verbatim into its implementer's prompt, together with Global Constraints, Review Focus, the design, and the relevant preceding Interfaces blocks.
Do not paraphrase away assertions, signatures, or stop conditions.
Each implementer owns only the files listed in that task and must preserve other agents' changes.
Run one implementer at a time, then a fresh independent task reviewer who checks spec compliance first and code quality second; verify material claims against files and rerun the relevant check after fixes.
Use Astra for reference derivation, grading calibration, migration, and final review; bounded UI implementation is suitable for Sol under the project's advisory routing policy.
Resolve the execution workspace with the skill's `scripts/sdd-workspace PLAN_FILE`, then use `.superpowers/sdd/2026-10-01-plan-4-web-client/progress.md` and its task brief/review packages.
The ledger's first line is `# SDD ledger - plan: docs/superpowers/plans/2026-10-01-plan-4-web-client.md`; preserve sibling SDD workspaces and never substitute a flat shared ledger.
Record task status, changed files, commands, results, review findings, fixes, and commit or uncommitted state there; do not create a duplicate committed execution-status ledger.
The ledger is controller-owned and excluded from implementer file ownership; place the final durable summary in `docs/HANDOVER.md`.
Do not begin implementation until the user has reviewed this plan and authorized execution.

Test snippets below are the required assertions inside named tests; locally declared fixtures and harnesses belong in the listed test file unless a shared helper is explicitly listed.
Every red command must fail on the new behavior, not a missing environment variable, unavailable database, or unrelated dependency failure.
Commands are separate PowerShell invocations; stop after any nonzero exit rather than allowing later commands to mask it.

## File responsibilities

| Area | Responsibility |
| --- | --- |
| `packages/contracts/src/writing.ts` | Bounded stroke answers and resolved writing prompt vocabulary. |
| `seeder/writing_references.py` | Deterministic complete source occurrences and reference fingerprints. |
| `apps/api/src/session/writing-reference-repo.ts` | Resolve canonical own or referenced geometry inside a transaction. |
| `packages/domain/src/writing.ts` | Pure ordered, directed stroke similarity. |
| `apps/api/src/session/rep-receipt.ts` | Owned persisted outcomes without invented feedback. |
| `apps/api/src/graph/study-summary.ts` | Bounded lightweight unlock and detail data. |
| `apps/web/src/api.ts` | Typed same-origin fetch and response validation. |
| `apps/web/src/session/session-machine.ts` | Submission, reconciliation, retry, and completion transitions. |
| `apps/web/src/drills/` | Accessible rendering and input without authority over correctness. |
| `apps/web/e2e/` | Disposable real HTTP and browser verification. |

### Task 1: Define bounded writing, receipt, summary, and session contracts

**Files:** Modify `packages/contracts/src/session.ts`, `packages/contracts/src/api.ts`, `packages/contracts/src/atom.ts`, `packages/contracts/src/index.ts`, and `packages/contracts/test/session.test.ts`; create `packages/contracts/src/writing.ts` and `packages/contracts/test/web-contracts.test.ts`.

**Interfaces:** Export `Point = [number, number]`, `SampledStrokes = Point[][]`, `WritingPrompt`, `RepReceipt`, `SessionCounts`, `SessionCapabilities`, `CurrentSessionSummary`, `AtomSummary`, `NextUnlocks`, and `AtomHistoryEntry` as Zod-inferred types.
Export corresponding camel-case schemas, including `writingPromptSchema`, `repReceiptSchema`, `startSessionSchema`, `currentSessionSummarySchema`, and `nextUnlocksSchema`.
`WritingPrompt` is `{ mode: 'trace' | 'recall'; paths: string[]; medians: SampledStrokes; viewBox: [number, number, number, number]; representative: boolean }`.
`RepView.writing` is nullable and required; `SessionView.counts` is `{ total: number; answered: number; skipped: number; pending: number; unavailable: number }`.
`pending` counts all stored pending rows; `unavailable` counts pending rows omitted from the view because their current prerequisites prevent prompting.
Require `total = answered + skipped + pending` and `pending = reps.length + unavailable`; incompatible device capability does not hide persisted reps.
`RepReceipt` is `{ sessionId: string; repId: string; status: 'pending' | 'answered' | 'skipped'; correct: boolean | null; rating: Rating | null; provenance: Provenance | null; answeredAt: string | null; sessionCompletedAt: string | null }`.
`CurrentSessionSummary` is `{ id: string; pendingReps: number }`, with a nonnegative integer pending count and no rep payloads.
`SessionCapabilities` is `{ writing: boolean }`; `startSessionSchema` accepts `{ capabilities?: SessionCapabilities }`, defaults omitted writing capability to true, and rejects unknown capability keys.
`AtomSummary` selects `id`, `kind`, `track`, `form`, `label`, `meaning`, and `pinyin` from Atom and excludes geometry and audio metadata.
`NextUnlocks` is `{ items: { atom: AtomSummary; unmet: { atom: AtomSummary; skills: Skill[] }[] }[] }`, with at most three items.
`AtomHistoryEntry` is `{ repId: string; skill: Skill; correct: boolean; rating: Rating; provenance: Provenance; answeredAt: string }`; add `dependents: AtomSummary[]` and `history: AtomHistoryEntry[]` with maximum 20 history rows to `AtomDetail`.

- [ ] **Step 1: Write `accepts_negative_y_and_rejects_unbounded_or_untrusted_strokes` and receipt consistency tests.**

```ts
expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[33, -80], [997, 867]]] }).success).toBe(true);
expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[0, NaN], [1, 2]]] }).success).toBe(false);
expect(answerSchema.safeParse({ kind: 'strokes', strokes: Array(33).fill([[0, 0], [1, 1]]) }).success).toBe(false);
expect(answerSchema.safeParse({ kind: 'strokes', strokes: [Array(257).fill([0, 0])] }).success).toBe(false);
expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[0, 0], [1, 1]]], correct: true }).success).toBe(false);
expect(repReceiptSchema.safeParse({ ...pendingReceipt, correct: true }).success).toBe(false);
expect(sessionViewSchema.safeParse({ ...session, counts: { total: 3, answered: 1, skipped: 1, pending: 1, unavailable: 0 } }).success).toBe(true);
```

- [ ] **Step 2: Run `pnpm --filter @app/contracts exec vitest run test/web-contracts.test.ts`; expect missing-contract or assertion failures.**
- [ ] **Step 3: Add `write-strokes` to Drill and a strict `kind: 'strokes'` answer member.**
Require 1-32 strokes, 2-256 points per stroke, finite coordinates in [-4096, 4096], and no client geometry/source/verdict fields.
Export the existing `strokePathSchema` from `atom.ts` and reuse it in `writing.ts`, without duplicating its grammar.
Update existing session contract fixtures with required `writing: null` and valid counts.
Use that existing safe SVG path grammar for prompt paths and require matching nonempty path/median counts, finite positive viewBox width/height, and count sums equal to total.
Pending/skipped receipts require null correctness, rating, provenance, and answer time; answered receipts require all four stored values.
Do not remove legacy `recall-text`, which hearing still needs.
- [ ] **Step 4: Run `pnpm --filter @app/contracts test` and `pnpm --filter @app/contracts typecheck`; expect PASS including existing session fixtures.**
- [ ] **Step 5: Commit only these files with `git add packages/contracts/src packages/contracts/test/web-contracts.test.ts packages/contracts/test/session.test.ts` after checking the staged diff, then `git commit -m "feat(contracts): define browser study and handwriting contracts"`.**

### Task 2: Derive complete immutable writing references from pinned sources

**Files:** Create `seeder/writing_references.py` and `seeder/test/test_writing_references.py`; modify `seeder/models.py` to add the frozen writing-reference record and `seeder/hanzi.py` only to expose reusable IDS parsing and nested-ID functions without changing their behavior.

**Interfaces:** Add frozen `WritingReference(atom_id: str, owner_atom_id: str, stroke_indices: tuple[int, ...], decomposition_path: tuple[int, ...], content_digest: str, source_hashes: dict[str, str], derivation_version: int, reference_fingerprint: str)`.
Produce `build_writing_references(manifest: ContentManifest, source: SourceData) -> tuple[WritingReference, ...]` and `validate_writing_references(manifest: ContentManifest, references: tuple[WritingReference, ...]) -> None`.
Expose `parse_ids(expression: str) -> IDSNode` and `nested_id(expression: str) -> str`; update existing internal uses and tests to retain the identical graph.
Consume `ContentManifest`, `SourceData`, `IDSNode`, and existing owner geometry; do not add references to `ContentManifest` or `graph_digest`.

- [ ] **Step 1: Write corpus and malformed-occurrence tests.**

```python
self.assertEqual(manifest.digest, 'f795af16ef2d81e6861f01941cb51d4f412690194652d5ea9c7b3be8c860c255')
self.assertEqual(len(references), 53)
self.assertEqual(sum(ref.atom_id.startswith('component:ids:') for ref in references), 47)
self.assertEqual(sum(ref.atom_id.startswith('stroke:') for ref in references), 6)
self.assertEqual(references, build_writing_references(manifest, reversed_source))
with self.assertRaises(SeedContentError):
    build_writing_references(incomplete_manifest, incomplete_source)
```

Use a repeated-leaf fixture where only one of two same-character leaves has matches; assert rejection even though the unique character set is covered.
Test null matches, invalid child paths, array-length mismatch, duplicate indices, altered source hash, and an owner whose geometry is missing.

- [ ] **Step 2: Run `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_writing_references`; expect missing implementation failures.**
- [ ] **Step 3: Implement the derivation algorithm exactly.**
Visit dictionary owners represented by atoms with own geometry, parse their IDS trees, and enumerate nested group paths whose `nested_id(node.expression)` is a geometryless manifest atom.
Validate every non-null match by traversing the full owner's IDS tree to a leaf; reject invalid paths rather than truncating them.
For each candidate group, select original stroke indices whose match starts with that group's path, require at least one selected stroke for every descendant leaf path, and preserve ascending index order.
For each stroke root, enumerate existing `stroke-seq` edges into that root and select the corresponding owning atom's slot geometry.
Sort complete candidates by owner form, owner ID, then numeric decomposition path and stroke indices; select the first per geometryless target.
Raise `SeedContentError` if any required target has no complete candidate; do not fabricate shapes or exclude prerequisites.
Set derivation version 1 and SHA256 the UTF-8 canonical JSON of all reference fields except the fingerprint itself, using sorted keys and compact separators with `allow_nan=False`.
Validate both direct and referenced geometry independently, including finite coordinates, nonempty valid paths, matching counts, valid unique ascending indices, existing target/owner IDs, matching digest/source hashes, and a recomputed fingerprint.
- [ ] **Step 4: Run the focused command, then `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_hanzi seeder.test.test_strokes`; expect PASS and unchanged digest.**
- [ ] **Step 5: Stage exactly the four listed files and run `git commit -m "feat(seeder): derive complete canonical writing references"`.**

### Task 3: Persist and resolve references without changing learner history

**Files:** Modify `apps/api/prisma/schema.prisma`, `seeder/load.py`, `seeder/__main__.py`, `seeder/test/test_load.py`, and `seeder/test/test_main.py`; create `apps/api/src/session/writing-reference-repo.ts` and `apps/api/test/writing-reference-repo.test.ts`; generate a Prisma migration named `writing_references` under `apps/api/prisma/migrations/`.

**Interfaces:** Add Prisma `WritingReference` keyed by `atomId`, with `ownerAtomId`, `strokeIndices Int[]`, `decompositionPath Int[]`, `contentDigest`, `sourceHashes Json`, `derivationVersion Int`, and `referenceFingerprint`.
Use named Atom relations for target and owner with restrictive deletion; add an owner index and explicit loader deletion of obsolete references only inside an already-authorized no-progress content replacement.
Extend `load_manifest(connection, manifest, audio=None, *, writing_references: tuple[WritingReference, ...] = ()) -> LoadResult`.
Produce `resolveWritingPrompt(tx: Tx, atom: Atom): Promise<WritingPrompt | null>`; own geometry wins, otherwise require a validated reference whose digest and hashes match active `ContentVersion`.

- [ ] **Step 1: Write repeat-load, rollback, and resolution assertions.**

```python
self.assertEqual(self.scalar('SELECT count(*) FROM "WritingReference"'), 53)
self.assertEqual(before_review_rows, after_review_rows)
self.assertEqual(before_answered_rows, after_answered_rows)
with self.assertRaises(SeedContentError):
    load_manifest(connection, manifest, writing_references=changed_owner_references)
self.assertEqual(before_reference_rows, read_reference_rows(connection))
```

```ts
expect(rootPrompt?.representative).toBe(true);
expect(componentPrompt?.mode).toBe('recall');
expect(componentPrompt?.medians).toEqual(ownerMedians.filter((_, i) => selectedIndices.includes(i)));
expect(componentPrompt?.viewBox[1]).toBeLessThan(0);
const [minX, minY, width, height] = componentPrompt!.viewBox;
for (const [x, y] of [[33, 80], [33, -800]]) {
  expect(x).toBeGreaterThanOrEqual(minX);
  expect(x).toBeLessThanOrEqual(minX + width);
  expect(y).toBeGreaterThanOrEqual(minY);
  expect(y).toBeLessThanOrEqual(minY + height);
}
await expect(resolveWritingPrompt(tx, atomWithStaleReference)).rejects.toThrow();
```

- [ ] **Step 2: Run the new API test before schema generation and the focused loader tests; expect new-model/reference failures.**
- [ ] **Step 3: Generate the migration with `pnpm --filter @app/api exec prisma migrate dev --name writing_references --create-only` against a disposable development database, inspect it, then deploy it to the guarded test database and regenerate Prisma.**
Do not reset a learner database or manually edit generated Prisma client files.
Validate references before the transaction and independently before insertion, under the existing ContentVersion and User locks.
Under the existing ContentVersion lock, select both `activeGraphDigest` and `sourceHashes`; for an unchanged graph digest, compare the active hashes to the incoming manifest and reference hashes before first missing-reference insertion or any atom/audio/version metadata update.
Reject same-digest/different-source hashes even when no references exist yet; the graph digest excludes these hashes, so a matching digest does not authorize their replacement.
Fresh initial content remains allowed only through the existing baseline/content-replacement guard.
For unchanged content with matching active source hashes, allow the first insertion of missing references but compare existing full reference fields and fingerprints before any upsert; refuse a changed or removed reference, including a new derivation version.
Rollback atom/audio/reference changes together on any mismatch.
Add a loader regression with an existing matching graph digest, changed manifest/reference source hashes, and zero stored references; assert rejection and byte-equivalent atom/audio/version/reference/review/answered/session snapshots after rollback.
Make the CLI derive references before audio rendering and pass them to the loader.
Resolver trace mode applies only to stroke roots; return recall mode for synthetic groups and normal hanzi.
Compute source-space bounds covering at least x [-32, 1056] and y [-112, 1056], extending by 32 around more extreme median points.
`WritingPrompt.viewBox` is display-space `[minX, -maxY, maxX - minX, maxY - minY]` for geometry rendered inside `g transform="scale(1,-1)"`; paths and medians remain source-space.
Test that source points `[33, -80]` and `[33, 800]` display at `[33, 80]` and `[33, -800]`, both inside the returned display viewBox.
Never clamp source geometry to [0, 1024].
- [ ] **Step 4: Run `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_load seeder.test.test_main`, then `pnpm --filter @app/api exec vitest run test/writing-reference-repo.test.ts`; expect PASS sequentially.**
- [ ] **Step 5: Stage only listed files plus the generated migration and run `git commit -m "feat(api): persist immutable writing references"`.**

### Task 4: Grade sampled handwriting with measured geometric tolerances

**Files:** Create `packages/domain/src/writing.ts`, `packages/domain/test/writing.test.ts`, and `packages/domain/test/fixtures/writing-calibration.json`; modify `packages/domain/src/grading.ts`, `packages/domain/src/drill.ts`, `packages/domain/src/index.ts`, and their existing tests; create `docs/superpowers/plans/2026-10-01-writing-calibration.md`.

**Interfaces:** Produce `resampleStroke(points: readonly Point[], count: number): Point[]` and `gradeWriting(expected: readonly (readonly Point[])[], actual: readonly (readonly Point[])[]): boolean`.
Extend `ExpectedAnswer` with optional `strokeMedians: readonly (readonly Point[])[]` and retain `gradeAnswer(expected: ExpectedAnswer, answer: Answer): GradeOutcome`.
Map write skill to `write-strokes` in `drillFor`; hearing mappings remain unchanged.

- [ ] **Step 1: Write named tests for straight, curved, hooked, jittered, reversed, wrong-order, missing, duplicate, and degenerate strokes.**

```ts
expect(gradeWriting(hook, hook)).toBe(true);
expect(gradeWriting(hook, jitter(hook, 8))).toBe(true);
expect(gradeWriting(hook, hook.map(points => [...points].reverse()))).toBe(false);
expect(gradeWriting(twoStrokes, [...twoStrokes].reverse())).toBe(false);
expect(gradeWriting(hook, [[[10, 10], [10, 10]]])).toBe(false);
expect(gradeAnswer({ drill: 'write-strokes', atomId: 'x', form: 'x', strokeMedians: hook }, { kind: 'text', text: 'x' }).correct).toBe(false);
```

Use deterministic jitter and curated real medians from the pinned source, including y=-80 and long hook segments; record owner IDs and stroke indices with the calibration fixture.

- [ ] **Step 2: Run `pnpm --filter @app/domain exec vitest run test/writing.test.ts`; expect missing grader failures.**
- [ ] **Step 3: Implement arc-length resampling and whole-glyph normalization.**
Remove adjacent duplicate points, compute segment lengths and cumulative distances, and interpolate 32 equally spaced distances including both endpoints.
Reject strokes of length under 4 source units and reject mismatched counts before resampling.
Normalize both expected and actual using the expected whole-glyph bounds and scale `max(width, height, 128)`; do not normalize each stroke independently or translate/rotate actual strokes to fit.
For each ordered stroke, require actual/reference path-length ratio in [0.55, 1.8], start and end errors at most 0.16, mean ordered point error at most 0.10, and maximum ordered point error at most 0.22 in normalized units.
For a reference with endpoint separation over 0.08, require positive endpoint-direction dot product; for loops/near-loops, use ordered point error to enforce traversal direction.
These are initial calibration values, not validated accuracy claims.
Run the real sample matrix and adjust the constants only with recorded accept/reject evidence; canonical, 8-unit jitter, reversed, wrong-order, straightened hooks, and missing-stroke classifications must all remain correct.
If thresholds cannot separate those cases, diagnose the failing geometry and correct the bounded algorithm or calibration under TDD, then rerun the unchanged acceptance families.
Do not grant text/self-reported writing credit or weaken rejection families; request a user decision only if the correction changes approved product scope.
- [ ] **Step 4: Run the focused test and `pnpm --filter @app/domain test`; expect PASS and a calibration document listing final constants, samples, classifications, and limitations.**
- [ ] **Step 5: Stage only listed files and run `git commit -m "feat(domain): validate directed ordered handwriting"`.**

### Task 5: Integrate authoritative writing and capability-aware session selection

**Files:** Modify `apps/api/src/session/session-service.ts`, `apps/api/src/session/rep-service.ts`, `apps/api/src/session/routes.ts`, `apps/api/src/fixtures/fixture-graph.ts`, `apps/api/test/session-service.test.ts`, `apps/api/test/rep-service.test.ts`, `apps/api/test/session-capacity.test.ts`, `apps/api/test/journey.test.ts`, and existing typed-write assertions in API tests.

**Interfaces:** Extend `startSession(db: Db, userId: string, now: Date, audioDir?: string, capabilities?: SessionCapabilities): Promise<SessionView>`.
Keep `currentSession` and `submitRep` signatures unchanged; consume Task 3's resolver and Task 4's grader.
Produce `RepView.writing` on every rep, resolving it for write drills and stroke-root recognition, and using null elsewhere, and server-derived `SessionView.counts` over all persisted rep rows.

- [ ] **Step 1: Write session authority and capability regression tests.**

```ts
expect(noWriting.reps.some(rep => rep.skill === 'write')).toBe(false);
expect(noWriting.reps.length).toBe(expectedEligibleCount);
expect(resumed.reps.map(rep => rep.id)).toContain(existingWriteRepId);
expect(resumed.counts).toEqual({ total: 3, answered: 1, skipped: 1, pending: 1, unavailable: 0 });
expect(textOutcome.correct).toBe(false);
expect(afterText.verifiedSuccesses).toBe(beforeText.verifiedSuccesses);
expect(validStrokeOutcome.provenance).toBe('verified');
expect(answeredLegacyRepAfter).toEqual(answeredLegacyRepBefore);
```

Include direct POST of a stale typed answer before any resume call, concurrent duplicate submissions, malformed source-ID injection, and a valid answer for a locked target.

- [ ] **Step 2: Run `pnpm --filter @app/api exec vitest run test/session-service.test.ts test/rep-service.test.ts test/session-capacity.test.ts`; expect missing writing/count/capability behavior.**
- [ ] **Step 3: Apply the capability filter before overdue/new limits, media selection, and offer creation.**
Validate POST `/sessions` body with `startSessionSchema`; an absent body means full supported capabilities.
Only reduce write candidates when writing=false; do not widen eligible sets or remove hearing/click assembly.
Resume an existing queue unchanged by client capability and retain its incompatible reps for explicit ending or another device.
Inside the user lock, upgrade pending write rows with legacy drill to `write-strokes` before view construction and before grading a directly submitted old rep.
Compute unavailable from the pending rows filtered by current prerequisite eligibility, preserve those rows, and keep the two Task 1 count invariants.
Never touch answered rows or historical review states.
Resolve expected medians again inside submission's transaction; a client prompt or submitted owner never authorizes geometry.
Treat a valid but wrong answer kind as incorrect with no verified increment; schema-invalid payloads return 400 without scheduling.
Add explicit matching paths/medians to the small fixture without changing IDs, edges, mastery thresholds, or budgets.
Update the journey's write answers to strokes while preserving its original 30-day maximum.
- [ ] **Step 4: Run the focused suite, then `pnpm --filter @app/api exec vitest run test/journey.test.ts test/seeded-journey.test.ts`; expect PASS and `component:ri` offered within 30 simulated days.**
- [ ] **Step 5: Stage the inspected task diff and run `git commit -m "feat(api): enforce canonical writing in persisted sessions"`.**

### Task 6: Add owned receipts and bounded study summaries

**Files:** Create `apps/api/src/session/rep-receipt.ts`, `apps/api/src/graph/study-summary.ts`, `apps/api/test/rep-receipt.test.ts`, and `apps/api/test/study-summary.test.ts`; modify `apps/api/src/session/routes.ts` and `apps/api/src/graph/routes.ts`.

**Interfaces:** Produce `loadRepReceipt(db: Db, userId: string, sessionId: string, repId: string): Promise<RepReceipt | null>`, `loadCurrentSessionSummary(db: Db, userId: string): Promise<CurrentSessionSummary | null>` in `rep-receipt.ts`, and `loadNextUnlocks(db: Db, userId: string): Promise<NextUnlocks>`.
Add GET `/sessions/current/summary`, returning the latest owned open session ID and raw pending count or 404 `no_open_session`.
Add GET `/sessions/:id/reps/:repId`, returning 404 `rep_not_found` for missing or foreign-owned reps, and GET `/study/next-unlocks`.
Extend existing GET `/atoms/:id` with `dependents` and latest 20 owned answered history rows; retain existing parts/unlocked fields.

- [ ] **Step 1: Write ownership, persisted-outcome, boundedness, and tie-order tests.**

```ts
expect(foreign.statusCode).toBe(404);
expect(answered.json()).toMatchObject({ status: 'answered', correct: true, rating: 'good' });
expect(answered.json()).not.toHaveProperty('expected');
expect(answered.json()).not.toHaveProperty('newlyUnlocked');
expect(skipped.json()).toMatchObject({ status: 'skipped', correct: null, answeredAt: null });
expect(summary.items.length).toBeLessThanOrEqual(3);
expect(JSON.stringify(summary)).not.toContain('strokeMedians');
expect(detail.history).toHaveLength(20);
expect(detail.history.every(row => ownedRepIds.has(row.repId))).toBe(true);
expect(summarySession.json()).toEqual({ id: openSessionId, pendingReps: 2 });
expect(repsAfterSummary).toEqual(repsBeforeSummary);
expect(summaryAudioChecks).toBe(0);
expect(JSON.stringify(summarySession.json())).not.toContain('strokeMedians');
```

- [ ] **Step 2: Run `pnpm --filter @app/api exec vitest run test/rep-receipt.test.ts test/study-summary.test.ts`; expect absent endpoint/service failures.**
- [ ] **Step 3: Read receipts through a single ownership-filtered query and parse the schema before returning.**
Receipts remain readable after session completion and do not mutate anything.
Current-session summary uses a direct ownership-filtered query with the raw pending relation count, without invoking `currentSession`, prompt resolution, media checks, or rep upgrades/skips.
Its regression snapshots all Rep rows around GET for a session containing unavailable hearing audio and a pending legacy write; both remain byte-equivalent.
For unlock previews, consider locked atoms with prerequisites, compute each unmet `(childId, skill)` against existing mastery, rank by unmet pair count then atom ID, and take three.
Return unmet children in child ID order with deduplicated skills and no geometry.
For detail, find direct parent atoms through `Composition.childId`, deduplicate and sort by ID; history filters status=answered and session.userId and sorts answeredAt descending then ID descending before `take: 20`.
- [ ] **Step 4: Run the focused command and `pnpm --filter @app/api typecheck`; expect PASS.**
- [ ] **Step 5: Stage only listed files and run `git commit -m "feat(api): expose owned receipts and study summaries"`.**

### Task 7: Build the typed web shell and same-origin transport

**Files:** Create `apps/web/package.json`, `apps/web/index.html`, `apps/web/tsconfig.json`, `apps/web/vite.config.ts`, `apps/web/vitest.config.ts`, `apps/web/src/main.tsx`, `apps/web/src/app.tsx`, `apps/web/src/styles.css`, `apps/web/src/api.ts`, `apps/web/test/setup.ts`, and `apps/web/test/api.test.ts`; allow package-manager-generated `pnpm-lock.yaml` changes only.

**Interfaces:** Produce `apiGet<T>(path: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>, signal?: AbortSignal): Promise<T>`, `apiPost<T>(path: string, body: unknown, schema: z.ZodType<T, z.ZodTypeDef, unknown>): Promise<T>`, and `ApiError extends Error` with `status: number | null` and `code: string`.
Allow unknown schema input while preserving parsed output T, because existing shared schemas supply defaults and have different input and output types.
Consume shared response schemas and export `App(): React.JSX.Element` with BrowserRouter routes `/`, `/session`, `/atom/:id`, and an honest not-found fallback.

- [ ] **Step 1: Add the package and test harness, then write `rejects_invalid_response_and_preserves_api_error_code`.**

```ts
await expect(apiGet('/stats', statsSchema)).rejects.toMatchObject({ code: 'invalid_response' });
await expect(apiPost('/sessions/s/reps/r', submission, repResultSchema)).rejects.toMatchObject({ status: 409, code: 'rep_answered' });
expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/stats');
```

Pin React/react-dom `19.3.0`, corresponding types `19.3.0`, Vite `7.3.6`, plugin-react `5.2.0`, react-router `7.18.4`, testing-library/react `16.3.3`, dom `10.4.2`, user-event `14.6.7`, `@testing-library/jest-dom` `7.0.1`, and jsdom `26.1.0`.
Import `@testing-library/jest-dom/vitest` in `test/setup.ts`; its verified 7.0.1 export supports Vitest >=0.32 and testing-library/dom >=10 <11, matching this package.
Include web dev dependency `@types/node: ^22.7.0`, matching the existing API declaration range, for Vite configuration and the Node test harness.
Use existing workspace Zod and TypeScript conventions; keep root and existing package Vitest 2.1 unchanged.
Pin web Vitest `3.2.4`; registry verification on 2026-10-01 confirmed its Vite dependency accepts `^5.0.0 || ^6.0.0 || ^7.0.0-0`.
The verified plugin-react 5.2.0 peer supports Vite 7, and its Node floor is 20.19 or 22.12; this plan uses Node 24.15.0 and keeps jsdom at 26.1.0.
Packed declarations were checked for Vite defineConfig/server proxy/strictPort and React Router BrowserRouter/Routes/useNavigate exports.
Generate the lockfile using pnpm, never by hand.

- [ ] **Step 2: Run `pnpm --filter @app/web exec vitest run test/api.test.ts`; expect missing transport failures after the harness runs.**
- [ ] **Step 3: Implement fetch with `/api` prefix, JSON schema validation, abort support for reads, and structured failures for network, HTTP, and invalid bodies.**
Use `createRoot` from `react-dom/client` and BrowserRouter/Routes/Route from `react-router`; do not add SSR, a query framework, or global state dependency.
Vite uses host `127.0.0.1`, port 5173, `strictPort: true`, `/api` proxy to port 3000 with prefix stripped, and `/media` proxy without rewriting.
Keep Vitest config independent from Vite's React plugin config if their declaration graphs differ.
Create CSS tokens for off-white, ink, jade, spacing, focus, 44px controls, and reduced motion.
Use scripts `dev`, `build` (`tsc --noEmit` followed by `vite build`), `typecheck`, and `test` (`vitest run`).
- [ ] **Step 4: Run the focused test, `pnpm --filter @app/web typecheck`, and `pnpm --filter @app/web build`; expect PASS.**
- [ ] **Step 5: Stage `apps/web` and the generated lockfile after inspecting dependency scope; run `git commit -m "feat(web): add typed local study shell"`.**

### Task 8: Implement Today and informational atom detail

**Files:** Create `apps/web/src/pages/today.tsx`, `apps/web/src/pages/atom-detail.tsx`, `apps/web/test/today.test.tsx`, and `apps/web/test/atom-detail.test.tsx`; modify `apps/web/src/app.tsx` and `apps/web/src/styles.css`.

**Interfaces:** Produce `TodayPage(): React.JSX.Element` and `AtomDetailPage(): React.JSX.Element`.
Consume GET stats/current-session summary/next-unlocks and atom detail contracts via Task 7 transport.

- [ ] **Step 1: Write bounded loading, empty-state, retry, and locked-detail tests.**

```ts
expect(screen.getByText('2026-10-01')).toBeVisible();
expect(screen.getByRole('button', { name: 'Resume session' })).toBeVisible();
expect(requestedPaths).not.toContain('/api/atoms');
expect(requestedPaths).toContain('/api/sessions/current/summary');
expect(requestedPaths).not.toContain('/api/sessions/current');
expect(screen.getByText('No practice is available right now.')).toBeVisible();
expect(screen.queryByRole('button', { name: /practice this atom/i })).toBeNull();
expect(screen.getByText('Mnemonic not reviewed')).toBeVisible();
```

- [ ] **Step 2: Run `pnpm --filter @app/web exec vitest run test/today.test.tsx test/atom-detail.test.tsx`; expect missing page failures.**
- [ ] **Step 3: Render Today with server day, goal ring plus text, streak, due count, new allowance, previews, and Start/Resume.**
Today uses only `/sessions/current/summary` to choose Start/Resume; it never loads the full queue or triggers session repair on page load.
Treat only 404 `no_open_session` as no session; other failures display Retry.
Start POST passes detected writing capability, disables duplicate starts, and navigates to `/session` after success.
Use real returned goalMet for goal copy; a zero queue never implies goal met or guaranteed new material.
Detail displays meaning, pinyin, parts/mastery, mnemonic review label, dependents, and latest history, with links only to informational atom pages.
Cancel obsolete read requests on route changes and prevent a slower old atom response replacing the current atom.
- [ ] **Step 4: Run the focused command and `pnpm --filter @app/web typecheck`; expect PASS.**
- [ ] **Step 5: Stage only listed files and run `git commit -m "feat(web): show today and atom learning context"`.**

### Task 9: Implement durable session and recovery state transitions

**Files:** Create `apps/web/src/session/session-machine.ts`, `apps/web/src/pages/session.tsx`, `apps/web/test/session-machine.test.ts`, and `apps/web/test/session.test.tsx`; modify `apps/web/src/app.tsx` and `apps/web/src/styles.css`.

**Interfaces:** Export `SessionState` with phases `loading`, `answering`, `submitting`, `reconciling`, `feedback`, `retry`, `blocked`, `empty`, `completing`, and `error`.
State retains `session: SessionView | null`, `rep: RepView | null`, `submission: SubmitRep | null`, `result: RepResult | null`, `receipt: RepReceipt | null`, and `message: string | null`.
Export `SessionEvent` as the following exact discriminated union; completion uses the existing `{ status: 'completed' }` response parsed by a local Zod object.

```ts
type SessionEvent =
  | { type: 'loaded'; session: SessionView }
  | { type: 'load-failed'; message: string }
  | { type: 'input'; submission: SubmitRep }
  | { type: 'submit' }
  | { type: 'submitted'; result: RepResult }
  | { type: 'submit-failed'; code: string }
  | { type: 'receipt'; receipt: RepReceipt }
  | { type: 'receipt-failed'; message: string }
  | { type: 'retry' }
  | { type: 'next' }
  | { type: 'complete' }
  | { type: 'completed' }
  | { type: 'complete-failed'; message: string };
```
Produce `reduceSession(state: SessionState, event: SessionEvent): SessionState` and `SessionPage(): React.JSX.Element`; side effects stay in the page, not the reducer.

- [ ] **Step 1: Write lost-response, pending-retry, skipped, closed, and duplicate-click tests.**

```ts
expect(savedState.phase).toBe('feedback');
expect(savedState.receipt?.status).toBe('answered');
expect(savedState.result).toBeNull();
expect(pendingState.phase).toBe('retry');
expect(pendingState.submission).toEqual(originalSubmission);
expect(skippedState.message).not.toContain('saved');
expect(postCalls).toHaveLength(1);
expect(completeCalls).toHaveLength(1);
```

Test pre-submit Hard/Easy payloads and omitted default effort, and assert feedback offers no resubmission to alter a saved rating.
Test a pending receipt for a closed session, a foreign/missing rep, a failed receipt request, a disappearing queue item without an answered receipt, and incompatible persisted writing with writing unavailable.

- [ ] **Step 2: Run `pnpm --filter @app/web exec vitest run test/session-machine.test.ts test/session.test.tsx`; expect missing transition/page failures.**
- [ ] **Step 3: Implement explicit recovery without automatic POST retry.**
Before POST, provide an optional effort choice: Default (omit `effort`, producing Good for a correct answer), Hard (`hard`), or Easy (`easy`).
Bind this choice into the retained SubmitRep payload; incorrect answers still use server-derived Again.
After POST, display the stored rating without allowing a second POST to change effort or reschedule the answered rep.
Keep the active rep until feedback is acknowledged; disable submit/next during in-flight work and retain input until authoritative reconciliation.
Keep shell branding inert on the session route, with explicit End/Finish confirmation as the ordinary exit.
Do not expose a direct recovery return while retained input or submission outcome remains unresolved; allow safe return for startup/no-session failures and authoritative skipped, answered, or closed outcomes.
Exercise the real App header with draft input, delayed POST, lost response, and failed receipt recovery; preserve the exact answer and effort for explicit retry.
After a network failure or `rep_answered`, GET the owned receipt before refreshing current session/stats.
An answered receipt yields saved-result feedback using only its persisted values and a message that detailed expected/unlock feedback is unavailable; pending permits explicit retry only if the session remains open.
Skipped, closed, missing, and unresolved receipt states have distinct visible explanations and recovery actions.
On `rep_locked` or `rep_skipped`, refresh the queue and show changed availability without a saved claim.
When visible reps are empty, distinguish `counts.pending === 0` from hidden pending items with `counts.unavailable > 0`; explain unavailable prerequisites without claiming all reps were answered.
Show an explicit Finish session action that POSTs completion before navigation to Today; do not assume the session is already closed.
End session confirmation states: `Answered progress is saved. Unanswered new pairs still count toward today's allowance.`
For unsupported writing, offer continuation on a compatible device or explicit ending; do not remove the rep or post a fabricated answer.
Use returned counts for progress after reload, not queue length subtracted from goal.
- [ ] **Step 4: Run the focused command and `pnpm --filter @app/web typecheck`; expect PASS.**
- [ ] **Step 5: Stage only listed files and run `git commit -m "feat(web): reconcile durable practice submissions"`.**

### Task 10: Implement native SVG handwriting input

**Files:** Create `apps/web/src/drills/writing.tsx`, `apps/web/src/drills/stroke-input.ts`, and `apps/web/test/writing.test.tsx`; modify `apps/web/src/pages/session.tsx`, `apps/web/src/styles.css`, and `apps/web/package.json`; allow package-manager-generated `pnpm-lock.yaml` changes only.

**Interfaces:** Produce `WritingDrill(props: { rep: RepView; disabled: boolean; value: SampledStrokes; onChange: (value: SampledStrokes) => void }): React.JSX.Element` and `clientPoint(svg: SVGGraphicsElement, clientX: number, clientY: number): Point | null`.
Consume `WritingPrompt.viewBox` as display-space, use an inner `scale(1,-1)` SVG group for source-space geometry, and transform client coordinates through that group's inverse screen CTM back into source-space.
Do not flip or clamp the returned source point a second time.
Produce only a strokes answer; local guidance never replaces server grading.

- [ ] **Step 1: Write coordinate, cancellation, undo, and recall-visibility tests.**

```ts
expect(clientPoint(group, clientX, clientY)).toEqual([33, -80]);
expect(onChange.mock.lastCall?.[0]).toEqual(completedBeforeCancelledGesture);
expect(screen.getByRole('button', { name: 'Undo stroke' })).toBeEnabled();
expect(screen.queryByTestId('canonical-outlines')).toBeNull();
expect(screen.getByText('Representative stroke example')).toBeVisible();
```

Test pointer capture loss, a second simultaneous pointer, resize between strokes, disabled submission state, and stroke/point limits without silent malformed submissions.

- [ ] **Step 2: Run `pnpm --filter @app/web exec vitest run test/writing.test.tsx`; expect absent input behavior.**
- [ ] **Step 3: Implement single-primary-pointer drawing with capture and `touch-action: none` only on the writing surface.**
Collect points in source space, discard only the active incomplete stroke on cancel/lost capture, and keep completed strokes across request failures.
At pointerup, arc-length-resample oversized captures to 256 points, preserve endpoints, and reject degenerate taps with visible guidance.
Reuse the existing pure `resampleStroke` export from `@app/domain` through a `workspace:*` dependency rather than duplicating its algorithm in the client.
Stop accepting a 33rd stroke and explain Clear or Undo; never clamp canonical coordinates.
Trace roots show safe SVG paths and first-to-last direction cues; unknown roots explicitly say representative example.
Recall components/characters show meaning and pinyin, falling back to the honest atom label when missing, and hide outlines until feedback.
Provide Undo/Clear with accessible names and disabled states, and retain a centered square workspace at narrow widths.
- [ ] **Step 4: Run the focused test and `pnpm --filter @app/web typecheck`; expect PASS; reserve real CTM/touch verification for Task 12.**
- [ ] **Step 5: Stage only listed files and run `git commit -m "feat(web): add pointer-based handwriting practice"`.**

### Task 11: Complete accessible recognition, hearing, and assembly drills

**Files:** Create `apps/web/src/drills/recognition.tsx`, `apps/web/src/drills/hearing.tsx`, `apps/web/src/drills/assembly.tsx`, `apps/web/src/drills/drill.tsx`, and `apps/web/test/drills.test.tsx`; modify `apps/web/src/pages/session.tsx` and `apps/web/src/styles.css`.

**Interfaces:** Produce `DrillInput(props: { rep: RepView; disabled: boolean; answer: Answer | null; onAnswer: (answer: Answer) => void; feedback: boolean; onDrawingChange?: (drawing: boolean) => void }): React.JSX.Element`.
Recognition, Hearing, and Assembly components accept the same props; Writing is adapted to Task 10's stroke value interface.
Forward the optional writing-gesture callback to preserve Task 10's Submit guard while a stroke is incomplete.
Assembly local tile keys are `${rep.id}:${candidateIndex}`, and assignments map slotIndex to tile key until submission converts them to atom IDs.

- [ ] **Step 1: Write small-pool, hearing concealment, repeated-tile, and layout tests.**

```ts
expect(screen.getAllByRole('radio')).toHaveLength(2);
expect(screen.queryByText(/^Reference:/)).toBeNull();
expect(screen.queryByRole('heading', { name: target.form })).toBeNull();
expect(audioPlay).not.toHaveBeenCalled();
expect(submitted).toEqual({ kind: 'assembly', slots: [{ slotIndex: 0, atomId: repeatedId }, { slotIndex: 1, atomId: repeatedId }] });
expect(screen.getByText('Outer part')).toBeVisible();
expect(screen.getByText('Inner part')).toBeVisible();
```

Test accessible text and labels as well as visible text so hearing does not reveal the answer through aria-label/title.
Multiple-choice option labels may contain the target form among the unmarked alternatives; conceal target-specific headings, reference text, and metadata instead of hiding the answer choices.
Use real initial/final labels in concealment tests and assert that nothing identifies the correct option before feedback.
Test keyboard select/assign/remove, drag replacement, three-part rows/columns, stroke-seq and pinyin slots, missing audio, and playback rejection.

- [ ] **Step 2: Run `pnpm --filter @app/web exec vitest run test/drills.test.tsx`; expect missing drill behavior.**
- [ ] **Step 3: Render the server's actual choice count and preserve answer payload semantics.
Stroke-root recognition renders its resolved outline, accepting both directly owned canonical geometry and validated representative references, so an unnamed root is learnable as a shape; do not substitute the literal form `unknown` as the only target.
Label directly owned geometry as canonical and referenced geometry as a representative example, retaining the resolver's provenance flag and rejecting genuinely missing geometry.
Cover the documented demo fixture's three directly owned stroke roots through the web dispatcher, and leave ordinary recognition semantics unchanged.**
Hearing requires deliberate Play reference action, hides target form/pinyin until feedback, and sends choice ID for non-syllables or exact typed numbered pinyin for syllables.
Never describe typed correctness as verified pronunciation.
Assembly supports click/keyboard placement as the universal input and drag as an enhancement, with each occurrence consumed at most once and removable from a slot.
Render left-right and top-bottom with their actual slot counts, stroke-seq in ordered slots, and initial/final/tone with labels.
Enclosure uses equal-size Outer part and Inner part slots and copy `The opening direction is not available in this content.`
Do not draw an invented fully surrounding enclosure.
Dispatch drills exhaustively by skill/drill, report an unsupported combination visibly, and keep pre-submit effort selection and post-submit correctness/rating feedback in the session page.
- [ ] **Step 4: Run the focused command and `pnpm --filter @app/web test`; expect PASS.**
- [ ] **Step 5: Stage only listed files and run `git commit -m "feat(web): add accessible listening and assembly drills"`.**

### Task 12: Package and prove complete local browser journeys

**Files:** Create `docker/web.Dockerfile`, `docker/nginx.conf`, `apps/web/playwright.config.ts`, `apps/web/e2e/server.ts`, `apps/web/e2e/fixtures.ts`, `apps/web/e2e/study.spec.ts`, `apps/web/e2e/recovery.spec.ts`, `apps/api/test/full-corpus-journey.test.ts`, and `seeder/test/export_browser_fixture.py`; modify `docker/compose.yml`, `docker/api.Dockerfile`, `apps/web/package.json`, `apps/web/vitest.config.ts`, `apps/web/tsconfig.json`, `README.md`, `docs/HANDOVER.md`, and package-manager-generated `pnpm-lock.yaml` if needed.

**Interfaces:** `apps/web/e2e/server.ts` is the test-only server entry point; export no production endpoint for test resets or clocks.
Browser harness starts `buildApp({ db, userId, now, audioDir })` with `db` constructed exclusively from validated `TEST_DATABASE_URL`, generates disposable audio, and listens with `{ host: '127.0.0.1', port: 0 }`.
Start Vite with `createServer({ appType: 'spa', server: { middlewareMode: true, hmr: false, proxy: { ... } } })`, overriding its API/media targets with the assigned disposable API address.
Wrap `vite.middlewares` in Node `createServer`, then call that HTTP server's `listen(0, '127.0.0.1')`; do not call Vite listen with port 0, which falls back to 5173 in this version.
Read the assigned API address and the Node HTTP server's address after listen; expose them only to the test harness fixtures and use the assigned web URL for Playwright baseURL.
Teardown closes the Node HTTP server, Vite middleware instance, Fastify instance, and test database client.
Never adopt or stop the existing Docker API on 3000; OS-assigned test ports are intentional and do not change approved production/development ports.
The Python helper command `python -m seeder.test.export_browser_fixture --audio-dir <absolute-temp-dir>` validates distinct `_test` database targeting, builds pinned content and writing references, generates one valid local MP3 reused through deterministic test basenames, and invokes the real transactional loader.
Its stdout JSON contains only `{ digest, atoms, references, audioMappings, audioDir }`; it never accepts a learner-database fallback.
Export `startBrowserHarness(): Promise<{ apiUrl: string; webUrl: string; close(): Promise<void> }>` from the test-only server module; a worker-scoped Playwright fixture in `apps/web/e2e/fixtures.ts` starts it and overrides `baseURL` with `webUrl`.
Do not use fixed-port Playwright webServer entries or reuse an existing server; close both assigned servers in fixture teardown.
Playwright uses one worker and no fully parallel mode, with projects `desktop` (1280x900) and `mobile` (360x800, touch enabled).

- [ ] **Step 1: Add Playwright `1.63.0` as an explicit web dev dependency and write failing browser and full-corpus tests.**

```ts
await expect(page.getByRole('button', { name: 'Resume session' })).toBeVisible();
await expect(page.getByText('Answer saved')).toBeVisible();
expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
expect(await db.rep.count({ where: { id: repId, status: 'answered' } })).toBe(1);
expect(await db.reviewState.findUniqueOrThrow({ where: reviewKey })).toMatchObject({ reps: 1 });
expect(fullCorpusReferenceCount).toBe(53);
expect(coldElapsedMs).toBeLessThan(15_000);
```

Use named scenarios for start/resume/reload, every scheduled drill, actual SVG pointer strokes, repeated-tile click and keyboard assignment, negative-coordinate transformation, and completion.
The test runner may directly reset only its guarded database between tests; seed prerequisite states in that disposable browser fixture to make each drill reachable, while the separate 30-day and full-corpus journeys retain their actual progression rules.
For lost response, let the real POST complete server-side then abort its browser response; assert receipt recovery and no duplicate review.
For unresolved/pending recovery, prevent the POST reaching the API and verify input survives until explicit retry.
Cover skipped audio, closed sessions, unavailable media/play rejection, wrong-order/reversed/tampered handwriting, API startup failure, invalid JSON schema, narrow overflow, focus, reduced motion, and persisted incompatible writing.

- [ ] **Step 2: Run `pnpm --filter @app/web exec playwright test` against the guarded harness and `pnpm --filter @app/api exec vitest run test/full-corpus-journey.test.ts` sequentially; expect new scenario/setup failures before implementation.**
- [ ] **Step 3: Implement production packaging and disposable harnesses.**
The web image builds with the pinned package manager and frozen lockfile, copies the Vite output into nginx, and binds Compose `127.0.0.1:5173:80`.
nginx uses `location /api/ { proxy_pass http://api:3000/; }`, `location /media/ { proxy_pass http://api:3000/media/; }`, and `try_files $uri $uri/ /index.html` for browser routes.
Preserve existing volumes and API image dependencies; explicitly include the web package manifest in Docker workspace installation inputs if the expanded lockfile requires it.
Stop on an unexpected dependency, lockfile, or image workaround instead of installing around it.
Run direct navigation to `/session` and an encoded `/atom/:id` against nginx, not only Vite.
Harness seeds only its disposable database and cleans temporary audio/processes in finally blocks; never truncate or reset the learner database.
Limit Vitest discovery to `test/**/*.test.ts` and `test/**/*.test.tsx`, keeping Playwright's database scenarios out of parallel component runs.
Include `e2e` and `playwright.config.ts` in the web TypeScript check so the new harness is checked rather than only transpiled by Playwright.
The full-corpus test invokes the real Python build/reference/loader path, verifies exact digest/counts, starts Fastify HTTP, creates a fresh disposable learner, and submits genuine canonical strokes through the answer endpoint.
Assert all 47 synthetic groups resolve usable recall prompts and six roots resolve representative trace prompts; use resolver-level coverage for locked groups and HTTP for naturally available reps rather than unlocking them by bypass.
Before browser concurrency runs, add a cold admission regression that exceeds the existing four decoder slots and observes queue wait time, then measures simultaneous cold session, stats, and media requests after restarting the disposable API.
Use distinct playable audio bytes for at least 16 files in this regression, because the ordinary single-clip corpus fixture shares a content-hash decode cache and cannot demonstrate saturation.
Require each completion and the serialized transaction to remain below 15 seconds.
If a bounded admission correction becomes necessary, first add a failing saturation test and extend this task with the reviewed minimal change to `apps/api/src/media/routes.ts` and its tests.
Temporary decoder overload must be retryable (for example 503), not classified as unusable audio and not mutate hearing reps to skipped; assert persisted status remains pending after transient overload.
Do not preemptively change decoder policy if the measured gate passes.
If decoder concurrency violates the gate, collect timings and active-decoder evidence, reproduce the specific admission failure, and implement the smallest bounded root-cause correction under TDD before rerunning concurrency and browser gates.
Correct the plan when evidence disproves an assumption; do not raise transaction timeouts, weaken latency assertions, or park the frontend because of an ordinary bounded decoder fix.
Ask for a decision only if a correction requires an unapproved dependency, changed scope, or another named user stop gate.
- [ ] **Step 4: Run final checks sequentially with explicit environment values and record exact output.**

```powershell
$env:FFMPEG_PATH = 'C:/Users/LENOVO/AppData/Local/Temp/piper-pronunciation-spike/ffmpeg.exe'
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
```

Before each database suite confirm no other suite is active and its database guard passes.
Run web component files serially with `fileParallelism: false` in Vitest configuration, preserving the existing five-second timeout and assertions.
The October 12 Windows run timed out the unchanged 300-point writing regression at 5,453 ms under concurrent files; it passed in 364 ms alone, the complete writing file passed in 404 ms in the serial suite, and the October 13 default command passed all 74 tests after serialization.
This trades file-level concurrency on faster hosts for a reliable default gate on the supported Windows environment.
Inspect desktop/mobile screenshots, target sizes, focus order, no overflow, actual canvas interactions, audio playback, and end-session wording; store screenshots and traces under `artifacts/plan-4/` without committing bulky generated assets.
The browser regression confirmed that ending a session during an active SVG gesture leaves pointer capture held.
Extend Task 12 ownership to `apps/web/src/drills/writing.tsx` and its focused tests for the smallest capture cleanup fix; clear the active gesture before releasing capture on cancellation, including disabled and invalid-coordinate paths.
The final API suite also exposed an obsolete null-geometry assertion in `apps/api/test/load-fixture.test.ts` after Task 5 installed canonical fixture strokes.
Extend Task 12 ownership to that test, assert the intended geometry, and compare actual rows before and after the repeat load to retain the idempotency guarantee.
The October 10 run exposed a separate harness defect: the full-corpus test exceeded its 120-second outer timeout, and its unfinished work collided with the following test's database reset.
Allow a 300-second outer full-corpus test budget for the multi-day journey and Python loads, while retaining the 15-second HTTP/transaction assertions and original 30-day progression limits.
Extend Task 12 to `apps/api/test/draining-work.ts` and its `draining-work.test.ts` regression if a shared helper is needed; use the installed Vitest test context's awaited `onTestFinished` hook to abort and drain original work and concurrent requests before the next destructive reset.
Add focused cancellation/drain regression evidence and preserve the failing run; do not impose a subprocess timeout that can leave a Python loader child running after its launcher exits.
After disposable repeat-seed/progress-preservation tests pass, snapshot the main project database's review rows, answered reps, session rows/counts, graph digest, and atom/edge/audio-mapping counts before the metadata upgrade.
After confirming 5173 is free and the existing API belongs to this project, run `docker compose -f docker/compose.yml up -d api web` and wait for health/readiness; API startup applies the reviewed additive migration.
Run `docker compose -f docker/compose.yml --profile seed run --rm seeder` using the rebuilt seeder image and existing warm voice/audio caches before browser smoke checks.
This planned metadata upgrade must install exactly 53 WritingReference rows while preserving the snapshot's learner rows, session state, graph digest, and atom/edge/audio counts; stop and investigate any unexpected difference.
Do not claim the main app is usable with zero references merely because disposable fixtures pass.
The one-shot seeder is the authorized metadata upgrade, not a destructive QA reset; never POST practice answers or start sessions against the main learner during verification.
Use read-only `/api/stats`, `/api/sessions/current/summary`, `/api/atoms/:id`, `/media/:id`, Today, and direct atom navigation for real nginx smoke evidence and screenshots; avoid `/sessions/current`, which can upgrade or skip pending rows.
Use disposable browser tests for session mutations; do not replay them against the main Docker learner.
Verify Vite and nginx API prefix stripping/media paths independently and confirm no runtime remote font/CDN/model calls.
Do not call browser readiness complete unless the real full-corpus loader-to-HTTP and cold concurrency gates pass.
- [ ] **Step 5: Update README, handover, and controller ledger with exact commands, counts, timing evidence, artifact paths, limitations, and cleanup, then stage task-owned files and run `git commit -m "test(web): verify local browser study end to end"`.**
Run whole-branch independent review after all task gates, address verified findings, invoke `superpowers:finishing-a-development-branch`, and present integration choices without assuming merge authorization.

## Acceptance mapping and final stop gates

| Acceptance | Owning tasks and proof |
| --- | --- |
| Bounded authoritative handwriting with no text credit | 1, 4, 5; schema/grader/transaction regressions. |
| All 47 synthetic groups and six roots use authentic immutable geometry | 2, 3, 12; pinned corpus coverage, changed-reference rollback, HTTP plus resolver proof. |
| Existing graph digest, mastery, history, and daily offers preserved | 2, 3, 5; digest equality, repeat-loader snapshots, capability/budget and 30-day regressions. |
| Bounded Today and useful informational detail | 6, 8; no full-geometry home fetch, three previews, 20 owned history rows. |
| Durable saved-answer recovery and accurate reload progress | 1, 6, 9, 12; receipts, status counts, real committed/lost response. |
| Native handwriting, all layouts, hearing concealment, keyboard access | 10, 11, 12; component assertions plus desktop/mobile real interaction. |
| Local same-origin production runtime | 7, 12; Vite/nginx proxy and direct-navigation checks. |
| No QA mutation of learner progress or destructive-suite collision | 3, 12; guarded targets, serialized runs, progress-preserving metadata upgrade, cleanup evidence. |
| Cold HTTP/media work fits current transaction budget | 12; measured simultaneous requests below 15 seconds. |

Stop for occupied required production/development ports, unexpected build/dependency workarounds, a changed same-digest reference, or failure of the unchanged 30-day `component:ri` journey.
Calibration and cold-concurrency failures require bounded diagnosis, TDD correction, and revalidation of the original acceptance criteria; only escalate when the fix requires a genuine user decision or named stop gate.
Record the exact failing command and evidence before asking for a decision; do not convert a failure into a weaker acceptance test.
This document is ready for implementation-plan review, not evidence that implementation or verification has run.

## Final review fix evidence (2026-10-13)

The scoped final review wave corrected Tasks 9 and 11 as clarified above, without reopening accepted Tasks 1-12.
The October 12 regression-first run failed seven targeted checks before implementation; the October 13 default web command passed 74 tests after the measured Vitest serialization correction.
Web typecheck and production build passed, and the reduced-motion mutation probe proved the new computed-style assertion fails when the application's media rule is removed.
The 52-case browser run passed 51 cases; the remaining desktop lost-response case timed out during fixture setup before any behavioral assertion and passed on a focused rerun with the original setup budget.
The successful setup took 39,504 ms, including a 24,174 ms synchronous fixture loader, while the earlier setup trace recorded 141,526 ms without enough internal timing to identify its slow phase.
Preserved logs, both traces, screenshots, and verified temporary-directory cleanup are under `artifacts/plan-4/`; exact commands and dispositions are in the local final-fix report.
The controller still owns scoped independent review, workspace verification, installed-web refresh, and integration choices.
