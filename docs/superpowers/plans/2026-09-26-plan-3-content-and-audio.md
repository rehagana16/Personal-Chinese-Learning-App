# Plan 3 Content and Audio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the demonstration graph with a reproducible HSK 1-3 curriculum, local reference audio, and API support for listening practice.

**Architecture:** A one-shot Python 3.12 seeder reads pinned local source snapshots, builds and validates a deterministic atom graph, renders audio into a shared volume, and transactionally upserts content into PostgreSQL. Prisma migrations own the schema, while the seeder owns repeatable data loading. The API serves only database-declared media and schedules server-graded `hear` reps when audio exists.

**Tech Stack:** Python 3.12, unittest, psycopg 3, Piper, FFmpeg, TypeScript, Fastify, Prisma, PostgreSQL 16, Vitest, Docker Compose.

**Spec:** `docs/superpowers/specs/2026-09-18-chinese-atom-graph-design.md`.

## Global Constraints

- Keep one `Atom` and one `Composition` table for hanzi and pinyin; the existing mastery rule remains authoritative.
- The client submits an answer, never correctness. `say` stays unscheduled until the later browser drill plan.
- Keep sessions as persisted `Rep` rows and preserve existing review progress on a repeat seed.
- No seed-time network access except the explicitly documented first-time Piper voice download into a persistent `voice-cache` volume; verify the pinned model hash before synthesis. Vendored curriculum inputs and later synthesis work offline.
- Use the official HSK 3.0 examination syllabus linked from `https://www.chinesetest.cn/syllabus`, with PDF SHA-256 `ec74ce0439e837bbb15154be13e747ae798903b2fd3a331629df6c3b45504941`; its levels 1-3 contain 246, 125, and 284 distinct listed characters, or 655 total.
- Pin Make Me a Hanzi to commit `bddc96d41bef78427ed0e034e9f7e31d71fd1b92`; retain its dictionary LGPL-3-or-later and graphics Arphic notices.
- Pin the 2026-09-26 CC-CEDICT editor ZIP with SHA-256 `4f605f38a3d0c5fcdd2b980d3c799e37eee0150e7846d0cf09a8c412f1dcbd73`; retain CC BY-SA 4.0 attribution and do not script MDBG's release page.
- Current Piper is GPL-3.0-or-later and outputs WAV. Use `piper-tts[zh]==1.8.0`, convert to MP3 locally, and use `zh_CN-chaowen-medium` from Piper voices commit `c10ece1aade47bb51c153c893d14e5bf8e5b7117`. Verify ONNX SHA-256 `820d64ac16048fbcf38dd0823d37fab5f5e0c2bd71b01ca5a50f553fac19e746` and config SHA-256 `a6bb2caafa0645642f13cbf7e2f6fbbb16fded66e51109fc26d622f6472fa16f`. Its training-data and fine-tuning provenance is documented but not an unrestricted redistribution grant. Do not commit voice weights or generated audio.
- Keep host ports 5434 for PostgreSQL and 3000 for API. Never stop another project's containers.
- Do not stage the existing untracked `AGENTS.md`, secrets, or generated media.

## Review Focus

- An IDS decomposition containing `？`, unsupported operators, or a cycle must be reported and fall back to valid ordered strokes without making the character unreachable; if required graphics are also absent, fail the seed. Test in Task 3.
- Duplicate child occurrences must produce distinct ordered edges and distinct assembly tiles. Test in Tasks 3 and 11.
- A re-seed after any answered rep must preserve `ReviewState`, `Session`, and `Rep` rows; a changed content identity must fail before writes. Fixture replacement must lock affected users before its progress check, and an unstudiable changed source must replace stale content atomically. Test in Task 7.
- A missing or corrupt audio file must never yield a scheduled hearing rep or a successful media response. Test in Tasks 9 and 10.
- Malformed or tampered hearing answers must be graded against server truth and cannot report a verdict. Test in Task 10.

## File Map

- `seeder/vendor/` holds pinned source snapshots and their license notices; `seeder/data/hsk-1-3-characters.txt` holds the 655-character ordered extraction, not the whole exam PDF.
- `seeder/models.py`, `sources.py`, `hanzi.py`, `strokes.py`, `pinyin.py`, `validate.py`, `audio.py`, `load.py`, and `__main__.py` each own one pipeline stage; `seeder/test/` contains Python unittest coverage.
- `apps/api/prisma/` owns content metadata migration; `packages/contracts/` owns the shared content/media payload shapes.
- `apps/api/src/media/` serves verified audio; `packages/domain/` and `apps/api/src/session/` add hearing eligibility, prompts, and grading.
- `docker/seeder.Dockerfile` and `docker/compose.yml` run the one-shot seed profile; `README.md` and `docs/HANDOVER.md` describe actual operation.

### Task 1: Pin source snapshots and parse them

**Files:** Create `seeder/vendor/`, `seeder/data/hsk-1-3-characters.txt`, `seeder/SOURCES.md`, `seeder/models.py`, `seeder/sources.py`, `seeder/test/test_sources.py`.

**Interfaces:** Define `SourceData`, `SeedAtom`, `SeedEdge`, `SeedGraph`, `ContentManifest`, and `AudioManifest` as typed dataclasses in `seeder/models.py`; `AudioManifest` maps atom IDs to safe audio basenames. `load_sources(vendor_dir: Path, hsk_path: Path) -> SourceData` returns ordered HSK characters plus dictionary and graphics records keyed by one Unicode character, and a CC-CEDICT definition lookup. Reject hash mismatch, duplicate HSK entries, and malformed source records.

- [ ] Test source hashes, 655 unique ordered HSK characters, one known dictionary/graphics/definition join, and failure on malformed input.
- [ ] Run `python -m unittest discover -s seeder/test -p 'test_*.py' -v` and confirm the new tests fail.
- [ ] Vendor the pinned files with notices, extract the official ordered character lists, and implement `load_sources`.
- [ ] Run the same tests and confirm they pass; verify source SHA-256 values independently.
- [ ] Commit only Task 1 files with `feat(seed): pin curriculum sources`.

### Task 2: Parse IDS and select transitive hanzi components

**Files:** Create `seeder/hanzi.py`, `seeder/romanize.py`, `seeder/test/test_hanzi.py`; modify `seeder/models.py` to add `SeedGraph.diagnostics: tuple[str, ...] = ()`.

**Interfaces:** `build_hanzi(source: SourceData) -> SeedGraph` selects the 655 target characters, recursively pulls all usable IDS child characters, and assigns deterministic IDs (`character:uXXXX`, `component:uXXXX`). If a selected character is also used as a component, emit both role atoms; every IDS child edge targets a `component:*` atom, never a `character:*` atom. `numbered_pinyin(marked: str) -> str` in `seeder/romanize.py` converts source tone marks to numbered lowercase ASCII pinyin (`míng` -> `ming2`, `nǚ` -> `nv3`) for Atom.pinyin and Task 4. A nested IDS subtree without its own Unicode character uses a stable `component:ids:<digest>` node so each nested operator is preserved as `left-right`, `top-bottom`, or `enclosure`. `⿲` and `⿳` use three ordered slots; `⿻`, `？`, malformed IDS, and cycles produce diagnostics for Task 3's stroke fallback rather than edges that might lock a target forever.

- [ ] Test `明 -> 日 + 月` with 日 and 月 also selected as characters, prove the edges still target separate component atoms, nested and ternary decomposition, repeated child positions, unknown/overlay/cyclic IDS diagnostics, diacritic-to-numbered pinyin conversion, and deterministic output regardless of source record order.
- [ ] Run the focused Python test and confirm failure.
- [ ] Implement the parser and selection without using English or pinyin labels as stable IDs.
- [ ] Run the focused tests and confirm pass.
- [ ] Commit Task 2 files with `feat(seed): build transitive hanzi graph`.

### Task 3: Classify strokes and guarantee reachable fallbacks

**Files:** Create `seeder/strokes.py`, `seeder/test/test_strokes.py`; modify `seeder/models.py` for optional canonical stroke paths and medians on `SeedAtom`.

**Interfaces:** `classify_stroke(median: Sequence[Sequence[int | float]]) -> str` returns a named basic stroke or `unknown`; `attach_strokes(graph: SeedGraph, graphics: Mapping[str, GraphicsRecord]) -> SeedGraph` copies each available hanzi atom's SVG paths and medians into optional `SeedAtom` fields, and adds ordered `stroke-seq` edges to any hanzi atom with no usable IDS edges, including selected character and component roles for the same Unicode character. It appends diagnostics for unknown classification or unusable IDS. An unsupported IDS falls back to strokes, never to a self-edge. If a selected target or required component has neither usable IDS nor graphics, raise `SeedContentError` before emitting a root atom.

- [ ] Test horizontal, vertical, falling, dot, and turn samples; `？`, cycles, absent graphics, retained SVG paths/medians, and two identical strokes at different slot indices.
- [ ] Run focused tests and confirm failure.
- [ ] Implement the classifier and fallback. Keep canonical paths and medians for the later stroke canvas.
- [ ] Run focused tests and a 20-character golden graph fixture; inspect the unknown count.
- [ ] Commit Task 3 files with `feat(seed): classify and attach ordered strokes`.

### Task 4: Generate the pinyin graph

**Files:** Create `seeder/pinyin.py`, `seeder/test/test_pinyin.py`.

**Interfaces:** `build_pinyin(source: SourceData) -> SeedGraph` emits 21 phonetic initials plus a zero-initial atom, valid finals, five tones, and the distinct attested toned syllables in the pinned dictionary (a source probe found 1,236; `m2` is a syllabic nasal without a supported final and needs a diagnostic, not a fake composition). Use Task 2's `numbered_pinyin` for dictionary readings. `split_pinyin(numbered: str) -> PinyinParts` in `seeder/pinyin.py` returns graph initial/final/tone plus Piper voice initial/final tokens: orthographic `y`/`w` map to the zero-initial graph atom and underlying finals; `ju`, `qu`, `xu` and their `ue`/`uan`/`un` families map to `v`/`ve`/`van`/`vn` finals while retaining normal displayed spelling. The attested interjection `yo1` uses the exceptional zero-initial graph final `io` and Piper tokens `y`/`o`/`1`. A syllable has three ordered initial, final, and tone edges with `requiredSkills=['hear']`. IDs use displayed ASCII numbered pinyin such as `syllable:xiang3`; zero-initial syllables use the explicit zero-initial root. Validate all emitted voice tokens against the pinned Piper model's phoneme inventory in Task 8; never invent lexical tones from a Cartesian product.

- [ ] Test `xiang3`, zero-initial `ai3`/`ya1`/`wo3`/`yu2`, `ju4`/`xue2` umlaut families, neutral tone, invalid combinations, and deterministic unique IDs.
- [ ] Run focused tests and confirm failure.
- [ ] Implement finite pinyin spelling/splitting rules and tone rendering; derive attested tone variants from pinned dictionary pronunciations and reject malformed/nonstandard tokens with diagnostics.
- [ ] Run focused tests and assert a documented syllable count close to the design's 1,200.
- [ ] Commit Task 4 files with `feat(seed): generate pinyin prerequisites`.

### Task 5: Validate and emit a deterministic content manifest

**Files:** Create `seeder/validate.py`, `seeder/build.py`, `seeder/test/test_validate.py`; modify `seeder/models.py` and `seeder/sources.py` for a complete manifest and verified source hashes.

**Interfaces:** `validate_graph(graph: SeedGraph) -> None` rejects duplicate IDs/slots, dangling nodes, invalid kind/track/layout/skills, cross-track edges, self-edges, and cycles. `build_manifest(source: SourceData) -> ContentManifest` calls `build_hanzi`, `attach_strokes`, and `build_pinyin`; sorts and stores complete atom and edge tuples, diagnostics, and verified source hashes. Extend `ContentManifest` beyond the Task 1 count-only placeholder with `atoms`, `edges`, `diagnostics`, `source_hashes`, and `digest`; derive counts from the tuples. Carry actual verified hashes from `load_sources` in `SourceData`, with an empty default for synthetic unit sources. Hash a canonical UTF-8 JSON representation of sorted graph atoms and edges. Exclude diagnostics, audio filenames, and optional mnemonics from the graph digest so changing those metadata fields does not imply a changed learning graph or erase progress.

- [ ] Test every rejection class, a stable digest across reruns, and a complete path from each HSK target to a root.
- [ ] Run focused tests and confirm failure.
- [ ] Implement validation and deterministic JSON serialization; fail before any database or audio write.
- [ ] Run the full Python suite twice and compare output hashes.
- [ ] Commit Task 5 files with `feat(seed): validate deterministic curriculum`.

### Task 6: Add content metadata schema and shared contracts

**Files:** Modify `apps/api/prisma/schema.prisma`, `packages/contracts/src/atom.ts`, `packages/contracts/src/session.ts`, and the existing `apps/api/src/fixtures/fixture-graph.ts` and `load-fixture.ts` for backward-compatible fixture writes; create one Prisma migration and contract tests.

**Interfaces:** Atom stores nullable canonical stroke paths/medians and a nullable safe `audioBasename` (without `.mp3`); mnemonics carry `mnemonicReviewed=false` by default. A singleton `ContentVersion` row with ID 1 exists immediately after migration, has a nullable active graph digest before first seed, and stores verified source hashes. The migration enforces the singleton ID so the loader can lock a pre-existing row. Shared atom contracts validate stroke geometry and the safe basename. Add `repViewSchema.audioUrl` as optional nullable in this schema-only task to keep the existing API constructor type-safe; Task 9 derives it on the server for every rep and can make it required then. Session reps expose canonical stroke data through their atom. Client submission accepts no media path or correctness field.

- [ ] Write failing contract tests for valid content fields, invalid media filename/path, and backward-compatible fixture atoms.
- [ ] Run contract tests and confirm failure.
- [ ] Add the migration and strict Zod shape; keep existing records valid.
- [ ] Run `pnpm --filter @app/api exec prisma generate`, `pnpm typecheck`, and focused contract tests.
- [ ] Commit Task 6 files with `feat(content): store media and stroke metadata`.

### Task 7: Load content transactionally and idempotently

**Files:** Create `seeder/load.py`, `seeder/test/test_load.py` and API integration test as needed.

**Interfaces:** `load_manifest(connection, manifest: ContentManifest, audio: AudioManifest | None = None) -> LoadResult` locks the pre-existing singleton `ContentVersion` row, takes a `SHARE ROW EXCLUSIVE` lock on `User` to prevent a new user from appearing during replacement, then locks existing `User` rows in deterministic ID order before rechecking progress. This lock order allows in-flight per-user rep transactions to finish before the preflight and prevents a new-user study race. Before writes, reject an empty atom set, recompute and compare the manifest's graph digest, validate its graph, geometry and declared audio basenames, and reject audio references to unknown atom IDs. Reconcile atoms and edges in one transaction and preserve review/session rows on an identical rerun. The first replacement of the 11-atom demo fixture may discard only unstudied fixture rows and pending fixture sessions; if any fixture progress exists, fail with an explicit migration message. A changed digest may replace stale atoms and edges only when no content has study progress; otherwise fail before writes and clear old audio basenames and mnemonics for reused IDs before applying new metadata. An identical-digest rerun without audio or mnemonic input preserves those fields and progress; a changed mnemonic text resets `mnemonicReviewed=false`, while unchanged text retains its review status. An optional audio manifest may update basenames without resetting progress.

- [ ] Test first load, identical rerun, changed digest with and without progress, stale atom/audio/mnemonic removal, changed mnemonic review reset, empty manifest refusal, digest mismatch and unknown audio ID refusal, partial transaction rollback, a rep-commit race against fixture replacement, a new-user creation race, demo progress refusal, and preservation of answered reps and review states.
- [ ] Run focused tests and confirm failure.
- [ ] Implement batched SQL through psycopg 3 and record the active digest only after all upserts succeed.
- [ ] Run tests against `TEST_DATABASE_URL` only, then independently query row counts and preserved keys.
- [ ] Commit Task 7 files with `feat(seed): load curriculum without losing progress`.

### Task 8: Render local MP3 audio

**Files:** Create `seeder/audio.py`, `seeder/test/test_audio.py`, `seeder/VOICE.md`; modify `seeder/models.py` if audio metadata needs refinement.

**Interfaces:** `render_audio(manifest: ContentManifest, voice_path: Path, output_dir: Path) -> AudioManifest` loads Piper once and uses Task 4's `split_pinyin` voice tokens with Piper's phoneme-ID API for each numbered syllable and character reading. Do not pass `xiang3` or `xiǎng` as ordinary TTS text: Piper's Chinese text phonemizer does not treat those strings as an explicit toned syllable. Validate every token against the selected model's `phoneme_id_map`, render temporary WAV, convert via FFmpeg to MP3, verify nonempty output, and atomically publish safe filenames. Root initial/final/tone atoms reference a representative syllable clip. `AudioManifest` maps each audible atom ID to its published basename; Task 7's loader persists it after audio publication. Re-running skips verified clips and never writes generated audio or model weights into Git. The pinned voice download is cached in the Compose `voice-cache` volume after checksum verification.

Quality ruling (2026-09-27): repeated pinned-voice `ma2` renders have a falling measured F0 despite correct phoneme IDs, but Haga accepted the representative clip and chose to keep Chaowen for this plan. Render the full corpus and record the limitation; playable reference audio is the acceptance bar, not independently verified tone fidelity for every clip.

- [ ] Test filename safety, exact pinyin-to-phoneme splitting and tone ID mapping, deterministic exemplar choice, pinned model hash mismatch, missing/corrupt file re-render, and a fake synthesizer/converter failure leaving no partial MP3.
- [ ] Run focused tests and confirm failure.
- [ ] Implement the pipeline and record Chaowen's source commit, upstream model card, training-data provenance, fine-tuning caveat, and downloaded model hashes in `VOICE.md`.
- [ ] Render representative first, second, third, fourth, and neutral tones plus a polyphonic character with its chosen reading; inspect file metadata and listen or inspect pitch contours before bulk rendering; run focused tests.
- [ ] Commit Task 8 files with `feat(seed): render local reference audio`.

### Task 9: Serve only declared media

**Files:** Create `apps/api/src/media/routes.ts`, `apps/api/test/media-routes.test.ts`; modify `apps/api/src/app.ts`, `apps/api/src/session/session-service.ts`, `docker/api.Dockerfile`, `README.md`, and contracts if required.

**Interfaces:** `GET /media/:atomId` looks up a declared audio filename for an atom, streams an existing MP3 from `AUDIO_DIR`, and returns 404 for absent, corrupt, or undeclared files. Session views derive `audioUrl` for every rep as `/media/<encoded atom ID>` only when the file exists, and `null` otherwise; make the rep-view contract required nullable once the API supplies it.

Runtime decoder ruling (2026-09-27): a frame-boundary parser accepted an MP3 whose compressed payload FFmpeg could not decode. Haga approved adding FFmpeg to the API image. Task 9 must reject undecodable files with a bounded FFmpeg check shared by media routes and session availability; Task 12 verifies the rebuilt image.
Local development and API tests must document and supply an FFmpeg executable, either on PATH or through `FFMPEG_PATH`, so the new media tests run outside Docker too.

- [ ] Test an existing clip, missing clip, path traversal, unknown atom, correct content type, and no media URL for a fixture atom.
- [ ] Run focused API tests and confirm failure.
- [ ] Implement the route with basename validation; Task 12 wires the read-only Docker audio mount.
- [ ] Run focused API tests and `pnpm typecheck`.
- [ ] Commit Task 9 files with `feat(api): serve seeded reference audio`.

### Task 10: Schedule and grade hearing reps

**Files:** Modify `packages/domain/src/queue.ts`, `packages/domain/src/drill.ts`, `packages/domain/src/grading.ts`, `apps/api/src/graph/frontier-repo.ts`, `apps/api/src/graph/prompt-eligibility.ts`, `apps/api/src/session/prompt-builder.ts`, `apps/api/src/session/session-service.ts`, `apps/api/src/session/rep-service.ts`, session routes, `apps/api/src/stats/stats-service.ts`, and relevant contracts/tests.

**Interfaces:** Hanzi keeps the Plan 2 skills. Pinyin roots schedule only `hear`, and syllables schedule `hear` once all three parts are mastered at `hear` and media exists. Root listening uses a server-graded choice; syllable listening uses typed numbered pinyin from `Atom.pinyin`, never diacritic `Atom.form`. `say` stays unscheduled. A rep without audio is omitted from new and due queues; if a clip disappears after queue persistence, the rep becomes `skipped` on resume or submission inside the user-locked transaction and cannot receive a grade or mastery credit.

Validate hearing candidates in queue order only until the overdue cap or remaining new-pair budget is filled, continuing past unavailable clips.
Do not decode the full unlocked corpus inside the session transaction; a cold 1,235-clip runtime probe took 17.9 seconds against its 15-second timeout.

- [ ] Test kind/track skill mapping, no fixture audio yielding no hear reps, complete audio enabling root hear, mastered roots unlocking `syllable:xiang3`, missing audio before and after session creation skipping without mastery credit, numbered pinyin truth, and malicious verdict fields being ignored/rejected.
- [ ] Run focused domain and API tests and confirm failure.
- [ ] Implement server-derived prompts and grading with `verified` provenance for typed and choice hearing answers.
- [ ] Run focused tests, full `pnpm test`, and `pnpm typecheck`.
- [ ] Commit Task 10 files with `feat(session): enable verified listening practice`.

### Task 11: Optional mnemonic enrichment

**Files:** Create `seeder/mnemonics.py`, `seeder/test/test_mnemonics.py`, and an initial `seeder/__main__.py`; extend `seeder/models.py` and `seeder/build.py` for optional mnemonic metadata. Task 12 completes the CLI's full seed orchestration.

**Interfaces:** A seed-time optional JSON input maps atom IDs to mnemonics; every imported entry is `reviewed=false` and validated against the generated atom IDs. If `SeedAtom` gains a `mnemonic_reviewed` field, exclude it alongside mnemonic text from `graph_digest`; metadata changes must retain the same graph identity and user progress. No API key is stored or required for ordinary seeding; no mnemonic means a null field. The optional local LLM pass writes a reviewable JSON file before import, not directly to the database.

- [ ] Test absent input, unknown ID, duplicate ID, invalid text, and all imports remaining unreviewed.
- [ ] Run focused tests and confirm failure.
- [ ] Implement local import/export and optional generation command; keep generation disabled by default.
- [ ] Run focused tests and confirm no secrets or model output are tracked.
- [ ] Commit Task 11 files with `feat(seed): support reviewable mnemonics`.

### Task 12: One-shot container and end-to-end acceptance

**Files:** Create `docker/seeder.Dockerfile`; modify `docker/compose.yml`, `seeder/__main__.py`, `apps/api/src/server.ts`, `README.md`, `docs/HANDOVER.md`, and integration tests.

**Interfaces:** `docker compose -f docker/compose.yml --profile seed run --rm seeder` builds, validates, renders, then loads graph plus `AudioManifest`, and exits. The API and DB remain on their existing ports. The `voice-cache` volume persists the pinned model and the API mounts the generated audio volume read-only. The seeder is restart-safe and reports counts, diagnostics, content digest, and missing audio.

- [ ] Add an integration journey on a fresh test profile: only root listening atoms are offered; a valid server-graded hear answer advances mastery; the syllable remains locked until all three child mastery bars hold; after mastery, the syllable appears with playable audio. Assert repeated component edges remain distinct in an assembly prompt.
- [ ] Run the journey test before container acceptance and record its actual baseline; Task 10 may already make the fixture journey pass.
- [ ] Confirm a focused seed-entrypoint or fresh-learner regression fails before implementing its missing wiring; do not invent a red journey when existing behavior already satisfies it.
- [ ] Bootstrap the default learner on API startup without loading demo content, so sessions work after a fresh database seed as well as a fixture upgrade.
- [ ] Build the seeder image, run the one-shot seed against a disposable Compose database first, then the existing local database only after the fixture-progress preflight passes.
- [ ] Verify the full Python suite, `pnpm test`, `pnpm typecheck`, Compose config, API `/health`, media playback, idempotent second seed, and row-count/content-digest readback.
- [ ] Verify a cold session against the full corpus after all pinyin roots are mastered on a disposable test profile; session creation must finish within the transaction budget without scanning every unlocked clip.
- [ ] Update documentation with exact source/version/license facts and remaining Plan 4 frontend scope; commit Task 12 files with `feat(seed): run complete content pipeline in Compose`.

## Acceptance Criteria

1. All 655 official HSK 1-3 characters exist as deterministic atoms and every selected target has a finite path to prerequisite roots.
2. The generated graph passes validation and a repeat seed leaves atom, edge, review, session, and rep counts stable.
3. Mandarin MP3s for each generated syllable and selected character are playable from the API; missing files are not scheduled.
4. The API grades hearing answers against server truth, reports `verified` provenance, and unlocks a syllable only after child `hear` mastery.
5. Python tests, all workspace tests, typecheck, and a real Compose seed and API smoke test pass.
6. The branch receives independent task reviews and a final whole-branch review before integration is proposed.
