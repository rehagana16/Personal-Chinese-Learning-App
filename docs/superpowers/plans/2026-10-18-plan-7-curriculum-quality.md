# Plan 7: v2-0 Curriculum Quality Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the alphabetical, partly unnamed, duplicated curriculum with a bottom-up teaching order, named strokes, one atom per written form, correct glosses, and only the syllables the characters use.

**Architecture:** All content changes happen in the Python seeder, which already builds the whole graph in one deterministic manifest.
The seeder adds a `rank` (teaching order) and an `introducedBy` (the character that introduces a sound) to every atom; a migration stores them, and the API queue sorts new items by rank and holds sounds back until their character has started.
The unlock rule, mastery, grading, skills, and FSRS do not change.

**Tech Stack:** Python 3.12 seeder (`unittest`, psycopg 3), PostgreSQL via Prisma 5 migrations, TypeScript domain/API (Vitest, Fastify 5), React 19 web (Vitest, Playwright).

**Spec:** `docs/superpowers/specs/2026-10-18-v2-0-curriculum-quality-design.md`.

---

## Verified facts (2026-10-18)

- cnchar (`github.com/theajack/cnchar`) is MIT licensed (`LICENSE`, "Copyright (c) 2017 - present theajack").
  Pinned commit: `b8397db3e08e88ebbf8acf92b5cbab1a7e4c1550`.
  Files and SHA-256 at that commit:
  - `src/cnchar/plugin/order/dict/stroke-order-jian.json`: `412e3beb587aa5e8b423655226b956eaef0496e8c06e486d7584b2f3e1dbcdcc` (6,939 characters, one letter per stroke).
  - `src/cnchar/plugin/order/dict/stroke-table.json`: `3d8faaf8feb76e4e13c3a335a6a3b370a5b1ce0b817c548442852f2090642e4f` (26 letters `a`-`z`, each with `shape` and `name`).
  - `LICENSE`: `d1bd3660226adebd251dcdd72972f7d254564247d6c5ec6b336532c09f496160`.
- Against the current graph: of 1,070 real hanzi forms, 71 are missing from cnchar (radical variants such as 氵 扌 艹); every covered form has the same stroke count as Make Me a Hanzi (0 mismatches).
- Only the 330 terminal forms (no usable IDS) need stroke names; 54 of them are missing from cnchar.
  Deriving names from host characters through Make Me a Hanzi `matches` resolves all but 無 (no host with a matching count) and 氺 (a 2-2 tie); both get committed overrides.
- Where the current geometry classifier names a stroke, it agrees with cnchar except 3 slots, which become `stroke-name-mismatch` diagnostics.
- A reading-matched CC-CEDICT gloss rule leaves 0 weak HSK glosses, but some chosen senses are uncommon (for example 后 "empress", 只 zhī "grain that has begun to ripen"); the override file fixes those and a full review artifact covers the rest.
- 467 distinct readings are used by HSK 1-3 characters; 938 distinct hanzi forms exist; 5 non-character components have no meaning source (⺈ ⺊ ⺌ ⺍ 龶).
- The spec's fallback to 8 geometry families is not needed, because the dataset qualified; Task 13 records this in the spec.

## Global constraints

- Never point tests or scripts at the main database; API, Python loader, and Playwright suites share the guarded `_test` database and run sequentially.
- Test environment in PowerShell from the repo root: `. ./.superpowers/sdd/2026-10-14-plan-5-progress-and-content-health/load-test-env.ps1; $ErrorActionPreference = 'Continue'`.
- Seeder unit tests without a database: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.<module> -v`.
  Seeder tests that touch PostgreSQL (`test_load`) need the test environment above.
- No new npm or Python dependencies.
- No change to the unlock rule, mastery, grading, skills, FSRS, session receipts, or the published API response shapes.
- Keep 44-pixel targets, visible focus, `lang="zh"` on Chinese text, and no 360-pixel overflow.
- Conventional Commits with no co-author trailer; commit only on the feature branch; push, merge, and the installed upgrade need Haga's authorization.
- Content-pinned assertions (digest, atom, edge, reference, and audio counts) in `seeder/test/test_load.py`, `apps/api/test/full-corpus-journey.test.ts`, and `apps/api/test/progress-health-corpus.test.ts` are expected to fail from Task 3 until Task 12 repins them.
  Every other test must pass at each task's commit.

## File map

| File | Responsibility |
|---|---|
| `seeder/vendor/cnchar-*.json`, `seeder/vendor/CNCHAR_LICENSE` | Pinned stroke names (new) |
| `seeder/data/stroke-name-overrides.tsv`, `seeder/data/gloss-overrides.tsv` | Reviewed residual fixes (new) |
| `seeder/models.py` | `CedictEntry`, `GlossOverride`, new `SourceData` and `SeedAtom` fields |
| `seeder/sources.py` | Load and validate cnchar data and override files |
| `seeder/strokes.py` | Name strokes, fold one-stroke components into strokes |
| `seeder/hanzi.py` | One atom per form, flattened IDS, readings and glosses |
| `seeder/glosses.py` | Reading-matched gloss rule (new) |
| `seeder/pinyin.py` | Keep only used syllables and their parts |
| `seeder/order.py` | Teaching order: `rank` and `introduced_by` (new) |
| `seeder/validate.py`, `seeder/build.py` | Validate and wire the new stages |
| `seeder/load.py`, `seeder/__main__.py` | Store rank and introducer; `--reset-progress` |
| `seeder/test/curriculum_report.py` | Review artifacts for glosses and order (new) |
| `apps/api/prisma/schema.prisma`, new migration | `Atom.rank`, `Atom.introducedById` |
| `apps/api/src/atom-row.ts` | Strip internal columns before contract parsing (new) |
| `packages/domain/src/queue.ts` | `orderNewItems`: rank order, sounds after characters |
| `apps/api/src/graph/frontier-repo.ts`, `apps/api/src/session/session-service.ts` | Use rank and introducer |
| `apps/web/src/sound-button.tsx`, `apps/web/src/pages/atom-detail.tsx`, `apps/web/src/drills/recognition.tsx`, `apps/web/src/drills/assembly.tsx` | Sound links and mixed-layout labels |

---

### Task 0: Branch and ledger

- [ ] **Step 1: Create the feature branch from the roadmap branch**

Run: `git switch docs/v2-roadmap; git switch -c feat/v2-0-curriculum-quality`
Expected: `Switched to a new branch 'feat/v2-0-curriculum-quality'`.

- [ ] **Step 2: Create the recovery ledger**

Create `.superpowers/sdd/2026-10-18-plan-7-curriculum-quality/progress.md` with:

```markdown
# Plan 7 progress

Plan: docs/superpowers/plans/2026-10-18-plan-7-curriculum-quality.md
Branch: feat/v2-0-curriculum-quality

| Task | Status | Commit | Review |
|---|---|---|---|
```

The `.superpowers` directory is untracked working state; do not commit it.

---

### Task 1: Pinned stroke names and override sources

**Files:**
- Create: `seeder/vendor/cnchar-stroke-order-jian.json`, `seeder/vendor/cnchar-stroke-table.json`, `seeder/vendor/CNCHAR_LICENSE`
- Create: `seeder/data/stroke-name-overrides.tsv`, `seeder/data/gloss-overrides.tsv`
- Modify: `seeder/models.py`, `seeder/sources.py`, `seeder/hanzi.py:87-89`, `seeder/SOURCES.md`
- Test: `seeder/test/test_curriculum_sources.py` (new), `seeder/test/test_sources.py`

- [ ] **Step 1: Vendor the pinned cnchar files and check their hashes**

```bash
base=https://raw.githubusercontent.com/theajack/cnchar/b8397db3e08e88ebbf8acf92b5cbab1a7e4c1550
curl -sf -o seeder/vendor/cnchar-stroke-order-jian.json $base/src/cnchar/plugin/order/dict/stroke-order-jian.json
curl -sf -o seeder/vendor/cnchar-stroke-table.json $base/src/cnchar/plugin/order/dict/stroke-table.json
curl -sf -o seeder/vendor/CNCHAR_LICENSE $base/LICENSE
sha256sum seeder/vendor/cnchar-stroke-order-jian.json seeder/vendor/cnchar-stroke-table.json seeder/vendor/CNCHAR_LICENSE
```

Expected hashes: the three values under Verified facts.
Stop if any hash differs.

- [ ] **Step 2: Create empty override files**

`seeder/data/stroke-name-overrides.tsv`:

```text
# form<TAB>cnchar stroke letters<TAB>reason
```

`seeder/data/gloss-overrides.tsv`:

```text
# character<TAB>numbered reading or -<TAB>gloss or -<TAB>reason
```

- [ ] **Step 3: Write the failing tests**

Create `seeder/test/test_curriculum_sources.py`:

```python
import tempfile
import unittest
from pathlib import Path

from seeder.models import GlossOverride
from seeder.sources import _gloss_overrides, _stroke_overrides, load_sources


ROOT = Path(__file__).resolve().parents[1]


class CurriculumSourceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = load_sources(ROOT / 'vendor', ROOT / 'data' / 'hsk-1-3-characters.txt')

    def test_pinned_cnchar_stroke_data(self):
        self.assertEqual(self.source.stroke_orders['马'], 'czj')
        self.assertEqual(self.source.stroke_table['r'], ('𠃌', '横折钩'))
        self.assertEqual(len(self.source.stroke_table), 26)
        for name in ('cnchar-stroke-order-jian.json', 'cnchar-stroke-table.json',
                     'stroke-name-overrides.tsv', 'gloss-overrides.tsv'):
            self.assertIn(name, self.source.source_hashes)

    def test_cedict_entries_keep_their_readings(self):
        entries = self.source.definitions['三']
        self.assertTrue(any(entry.pinyin == 'san1' and entry.glosses[0] == 'three' for entry in entries))
        self.assertTrue(any(entry.pinyin == 'San1' for entry in entries))

    def test_override_files_reject_malformed_rows(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'overrides.tsv'
            path.write_text('無\tsjj\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed'):
                _stroke_overrides(path, {'s', 'j'})
            path.write_text('無\tsjx\treason\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed'):
                _stroke_overrides(path, {'s', 'j'})
            path.write_text('只\tzhi\t-\treason\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed'):
                _gloss_overrides(path)
            path.write_text('只\t-\t-\treason\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed'):
                _gloss_overrides(path)
            path.write_text('# comment\n只\tzhi3\t-\tHSK sense\n', encoding='utf-8')
            self.assertEqual(_gloss_overrides(path), {'只': GlossOverride('zhi3', None, 'HSK sense')})


if __name__ == '__main__':
    unittest.main()
```

- [ ] **Step 4: Run them and confirm they fail**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_curriculum_sources -v`
Expected: FAIL with `ImportError: cannot import name 'GlossOverride'`.

- [ ] **Step 5: Add the models**

In `seeder/models.py`, add after `GraphicsRecord`:

```python
@dataclass(frozen=True)
class CedictEntry:
    pinyin: str
    glosses: tuple[str, ...]


@dataclass(frozen=True)
class GlossOverride:
    reading: str | None
    gloss: str | None
    reason: str
```

Replace `SourceData` with:

```python
@dataclass(frozen=True)
class SourceData:
    hsk_characters: tuple[str, ...]
    hsk_levels: dict[str, int]
    dictionary: dict[str, DictionaryRecord]
    graphics: dict[str, GraphicsRecord]
    definitions: dict[str, tuple[CedictEntry, ...]]
    source_hashes: dict[str, str] = field(default_factory=dict)
    stroke_orders: dict[str, str] = field(default_factory=dict)
    stroke_table: dict[str, tuple[str, str]] = field(default_factory=dict)
    stroke_overrides: dict[str, str] = field(default_factory=dict)
    gloss_overrides: dict[str, GlossOverride] = field(default_factory=dict)
```

- [ ] **Step 6: Load and validate the new sources**

In `seeder/sources.py`, change the models import to `from seeder.models import CedictEntry, DictionaryRecord, GlossOverride, GraphicsRecord, SourceData`, and extend `SOURCE_HASHES`:

```python
SOURCE_HASHES = {
    'dictionary.txt': '744bb05d5b0742e9ee35c37791f94d56a173349b3367569e7ca11e510364d203',
    'graphics.txt': 'a28c478b5178e98f67f510b2d52fde08a69dc664654ef43498253b9b764d46ee',
    'cedict.zip': '4f605f38a3d0c5fcdd2b980d3c799e37eee0150e7846d0cf09a8c412f1dcbd73',
    'cnchar-stroke-order-jian.json': '412e3beb587aa5e8b423655226b956eaef0496e8c06e486d7584b2f3e1dbcdcc',
    'cnchar-stroke-table.json': '3d8faaf8feb76e4e13c3a335a6a3b370a5b1ce0b817c548442852f2090642e4f',
}
OVERRIDE_FILES = ('stroke-name-overrides.tsv', 'gloss-overrides.tsv')
```

Replace `_definitions` so every entry keeps its reading:

```python
def _definitions(path: Path) -> dict[str, tuple[CedictEntry, ...]]:
    definitions: dict[str, list[CedictEntry]] = {}
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        if names != ['cedict_ts.u8']:
            raise ValueError(f'Malformed CC-CEDICT ZIP members: {names}')
        lines = archive.read(names[0]).decode('utf-8-sig').splitlines()
    for line_number, line in enumerate(lines, 1):
        if not line or line.startswith('#'):
            continue
        match = CEDICT_LINE.fullmatch(line)
        if match is None:
            raise ValueError(f'Malformed CC-CEDICT record at line {line_number}')
        traditional, simplified, pinyin, glosses = match.groups()
        entry = CedictEntry(pinyin, tuple(glosses.split('/')))
        if len(simplified) == 1:
            definitions.setdefault(simplified, []).append(entry)
        if len(traditional) == 1 and traditional != simplified:
            definitions.setdefault(traditional, []).append(entry)
    return {character: tuple(entries) for character, entries in definitions.items()}
```

Add these loaders above `load_sources`:

```python
def _stroke_table(path: Path) -> dict[str, tuple[str, str]]:
    raw = json.loads(path.read_text(encoding='utf-8'))
    if not isinstance(raw, dict) or not raw:
        raise ValueError('Malformed cnchar stroke table')
    table = {}
    for letter, item in raw.items():
        if (not re.fullmatch(r'[a-z]', letter) or not isinstance(item, dict)
                or not all(isinstance(item.get(key), str) and item[key] for key in ('shape', 'name'))):
            raise ValueError(f'Malformed cnchar stroke table entry {letter!r}')
        table[letter] = (item['shape'], item['name'])
    return table


def _stroke_orders(path: Path, letters: set[str]) -> dict[str, str]:
    raw = json.loads(path.read_text(encoding='utf-8'))
    if not isinstance(raw, dict) or not raw:
        raise ValueError('Malformed cnchar stroke orders')
    for character, sequence in raw.items():
        if (not isinstance(character, str) or len(character) != 1 or not isinstance(sequence, str)
                or not sequence or any(letter not in letters for letter in sequence)):
            raise ValueError(f'Malformed cnchar stroke order for {character!r}')
    return dict(raw)


def _rows(path: Path, columns: int) -> list[list[str]]:
    rows = []
    for line_number, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        if not line or line.startswith('#'):
            continue
        parts = line.split('\t')
        if len(parts) != columns or any(not part or part != part.strip() for part in parts):
            raise ValueError(f'Malformed {path.name} row at line {line_number}')
        rows.append(parts)
    return rows


def _stroke_overrides(path: Path, letters: set[str]) -> dict[str, str]:
    overrides: dict[str, str] = {}
    for form, sequence, _reason in _rows(path, 3):
        if len(form) != 1 or form in overrides or any(letter not in letters for letter in sequence):
            raise ValueError(f'Malformed stroke-name override for {form!r}')
        overrides[form] = sequence
    return overrides


def _gloss_overrides(path: Path) -> dict[str, GlossOverride]:
    overrides: dict[str, GlossOverride] = {}
    for character, reading, gloss, reason in _rows(path, 4):
        if (len(character) != 1 or character in overrides
                or (reading != '-' and not re.fullmatch(r'[a-z]+[1-5]', reading))
                or (reading == '-' and gloss == '-')):
            raise ValueError(f'Malformed gloss override for {character!r}')
        overrides[character] = GlossOverride(None if reading == '-' else reading,
                                             None if gloss == '-' else gloss, reason)
    return overrides
```

Replace the end of `load_sources` (everything after `definitions = ...`) with:

```python
    table = _stroke_table(vendor_dir / 'cnchar-stroke-table.json')
    orders = _stroke_orders(vendor_dir / 'cnchar-stroke-order-jian.json', set(table))
    data_dir = hsk_path.parent
    for name in OVERRIDE_FILES:
        source_hashes[name] = hashlib.sha256((data_dir / name).read_bytes()).hexdigest()
    return SourceData(characters, levels, dictionary, graphics, definitions, source_hashes,
                      orders, table, _stroke_overrides(data_dir / 'stroke-name-overrides.tsv', set(table)),
                      _gloss_overrides(data_dir / 'gloss-overrides.tsv'))
```

- [ ] **Step 7: Keep the current gloss behavior until Task 5**

In `seeder/hanzi.py`, replace `meaning = next(iter(source.definitions.get(character, ())), None)` with:

```python
        meaning = next((gloss for entry in source.definitions.get(character, ())
                        for gloss in entry.glosses), None)
```

Run `grep -rn "definitions" seeder --include=*.py` and apply the same change to any other reader of `source.definitions`.

- [ ] **Step 8: Update the pinned-hash test and SOURCES**

In `seeder/test/test_sources.py`, update `test_pinned_source_hashes` so the expected hash map also contains the two cnchar files and the two override files (use the values printed by `load_sources(...).source_hashes`).

In `seeder/SOURCES.md`, add a table row:

```markdown
| `vendor/cnchar-stroke-order-jian.json`, `vendor/cnchar-stroke-table.json` | [cnchar](https://github.com/theajack/cnchar/tree/b8397db3e08e88ebbf8acf92b5cbab1a7e4c1550), commit `b8397db3e08e88ebbf8acf92b5cbab1a7e4c1550`, `src/cnchar/plugin/order/dict/` | `412e3beb587aa5e8b423655226b956eaef0496e8c06e486d7584b2f3e1dbcdcc`, `3d8faaf8feb76e4e13c3a335a6a3b370a5b1ce0b817c548442852f2090642e4f` | MIT; see `vendor/CNCHAR_LICENSE`. |
```

Add one sentence below the table: "`data/stroke-name-overrides.tsv` and `data/gloss-overrides.tsv` are reviewed project data; each row states its reason, and their hashes are recorded in the content version."

- [ ] **Step 9: Run the seeder unit tests**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_curriculum_sources seeder.test.test_sources seeder.test.test_hanzi seeder.test.test_strokes seeder.test.test_validate -v`
Expected: PASS.
The graph digest must not change in this task: `build_manifest(load_sources(...)).digest` must still be `f795af16ef2d81e6861f01941cb51d4f412690194652d5ea9c7b3be8c860c255`.

- [ ] **Step 10: Commit**

```bash
git add seeder/vendor/cnchar-stroke-order-jian.json seeder/vendor/cnchar-stroke-table.json seeder/vendor/CNCHAR_LICENSE seeder/data/stroke-name-overrides.tsv seeder/data/gloss-overrides.tsv seeder/models.py seeder/sources.py seeder/hanzi.py seeder/SOURCES.md seeder/test/test_curriculum_sources.py seeder/test/test_sources.py
git commit -m "feat(seeder): pin cnchar stroke names and override sources"
```

---

### Task 2: Diagnostic codes for curriculum quality

**Files:**
- Modify: `seeder/diagnostics.py:9-12`, `packages/contracts/src/content-health.ts:14-16`
- Test: `seeder/test/test_diagnostics.py`, `apps/api/test/content-health.test.ts`

- [ ] **Step 1: Write the failing seeder test**

Add to `seeder/test/test_diagnostics.py` (import `ContentManifest`, `SeedAtom`, `SeedDiagnostic`, `SeedGraph` from `seeder.models`, `graph_digest` from `seeder.build`, and `diagnostics_snapshot` from `seeder.diagnostics` where not already imported):

```python
    def test_curriculum_quality_codes_are_accepted(self):
        atoms = (SeedAtom('character:one', 'character', 'hanzi', '一', '一'),)
        digest = graph_digest(SeedGraph(atoms, ()))
        for code in ('weak-gloss', 'stroke-name-mismatch'):
            manifest = ContentManifest({}, atoms, (), (), digest,
                                       (SeedDiagnostic(code, ('character:one',), '一', f'{code} example'),))
            self.assertEqual(diagnostics_snapshot(manifest)['records'][0]['code'], code)
```

- [ ] **Step 2: Write the failing contract test**

In `apps/api/test/content-health.test.ts`, inside `links every emitted role and counts distinct affected atoms`, append two records to `records`:

```ts
      { id: diagnosticId('f'), code: 'weak-gloss', atomIds: ['character:one'],
        subject: 'one', message: 'Weak gloss' },
      { id: diagnosticId('9'), code: 'stroke-name-mismatch', atomIds: ['component:one'],
        subject: 'one', message: 'Stroke name mismatch' },
```

and change `{ issues: 5, affectedAtoms: 2 }` to `{ issues: 7, affectedAtoms: 2 }`.

- [ ] **Step 3: Run both and confirm they fail**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_diagnostics -v`
Expected: FAIL with `Invalid diagnostic code: 'weak-gloss'`.
Run (test environment loaded): `pnpm --filter @app/api exec vitest run test/content-health.test.ts`
Expected: FAIL (the snapshot no longer parses).

- [ ] **Step 4: Add the codes**

`seeder/diagnostics.py`:

```python
CODES = frozenset({
    'ids-fallback', 'stroke-fallback', 'unknown-stroke',
    'multiple-readings', 'unsupported-pinyin',
    'stroke-name-mismatch', 'weak-gloss',
})
```

`packages/contracts/src/content-health.ts`:

```ts
export const diagnosticCodeSchema = z.enum([
  'ids-fallback', 'stroke-fallback', 'unknown-stroke', 'multiple-readings', 'unsupported-pinyin',
  'stroke-name-mismatch', 'weak-gloss',
]);
```

`unknown-stroke` stays accepted so a stored v1 snapshot still parses until the reseed replaces it.

- [ ] **Step 5: Run both tests and the typecheck**

Run the two commands from Step 3, then `pnpm typecheck`.
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add seeder/diagnostics.py seeder/test/test_diagnostics.py packages/contracts/src/content-health.ts apps/api/test/content-health.test.ts
git commit -m "feat(contracts): add curriculum quality diagnostic codes"
```

---

### Task 3: Named strokes

**Files:**
- Modify: `seeder/strokes.py` (rewrite `attach_strokes`, keep `classify_stroke` and `_straight_direction`), `seeder/build.py:39`
- Add rows to: `seeder/data/stroke-name-overrides.tsv`
- Test: `seeder/test/test_strokes.py`

- [ ] **Step 1: Write the failing tests**

Replace the imports and helpers at the top of `seeder/test/test_strokes.py` with:

```python
import unittest
from dataclasses import replace
from pathlib import Path

from seeder.hanzi import build_hanzi
from seeder.models import DictionaryRecord, GraphicsRecord, SeedContentError
from seeder.sources import load_sources
from seeder.strokes import STROKE_ATOMS, attach_strokes, classify_stroke, derived_stroke_letters, stroke_letters
from seeder.test.test_hanzi import source_for


TABLE = {'j': ('一', '横'), 'f': ('丨', '竖'), 's': ('丿', '撇'), 'l': ('㇏', '捺'),
         'k': ('丶', '点'), 'i': ('㇀', '提')}
HORIZONTAL = ((0, 500), (1000, 500))
VERTICAL = ((500, 900), (500, 100))
LEFT_FALLING = ((500, 900), (100, 100))
RIGHT_FALLING = ((500, 600), (900, 100))


def glyph(character, *medians):
    return GraphicsRecord(character, ('M 0 0 L 400 0',) * len(medians), tuple(medians))


def stroke_source(targets, decompositions, graphics, orders, overrides=None, records=None):
    source = source_for(targets, decompositions)
    dictionary = {**source.dictionary, **(records or {})}
    return replace(source, dictionary=dictionary, graphics=graphics, stroke_orders=orders,
                   stroke_table=TABLE, stroke_overrides=overrides or {})
```

Keep `test_basic_geometry`.
Delete `test_shared_glyph_stroke_warnings_cover_both_roles_and_each_slot`, `test_unknown_preserves_slots_without_extra_learning_roots`, and `test_twenty_character_golden_graph`, which assert unnamed strokes.
Adapt the remaining tests that call `attach_strokes(graph, graphics)` to build a `stroke_source` with matching `orders`, and drop their `unknown-stroke` assertions.
Add:

```python
class NamedStrokeTests(unittest.TestCase):
    def test_terminal_strokes_are_named_from_cnchar(self):
        source = stroke_source(('十',), {'十': '十'}, {'十': glyph('十', HORIZONTAL, VERTICAL)}, {'十': 'jf'})
        graph = attach_strokes(build_hanzi(source), source)
        edges = [(e.child_id, e.slot_index) for e in graph.edges if e.parent_id == 'character:u5341']
        self.assertEqual(edges, [('stroke:horizontal', 0), ('stroke:vertical', 1)])
        horizontal = next(atom for atom in graph.atoms if atom.id == 'stroke:horizontal')
        self.assertEqual((horizontal.form, horizontal.label, horizontal.meaning), ('一', '横', 'horizontal'))
        self.assertNotIn('stroke:unknown', {atom.id for atom in graph.atoms})

    def test_missing_component_names_come_from_host_matches(self):
        host = DictionaryRecord('江', '⿰氵工', ('jiāng',), None, None, ((0,), (0,), (0,), (1,), (1,), (1,)))
        source = stroke_source(('江',), {'氵': '氵', '工': '工'},
                               {'氵': glyph('氵', HORIZONTAL, HORIZONTAL, HORIZONTAL)},
                               {'江': 'kkijfj', '工': 'jfj'}, records={'江': host})
        self.assertEqual(derived_stroke_letters(source), {'氵': 'kki'})

    def test_tied_host_votes_need_an_override(self):
        first = DictionaryRecord('江', '⿰氵工', (), None, None, ((0,), (0,), (0,), (1,), (1,), (1,)))
        second = DictionaryRecord('汁', '⿰氵十', (), None, None, ((0,), (0,), (0,), (1,), (1,)))
        source = stroke_source(('氵',), {'氵': '氵'}, {'氵': glyph('氵', HORIZONTAL, HORIZONTAL, HORIZONTAL)},
                               {'江': 'kkijfj', '汁': 'kkfjf', '工': 'jfj', '十': 'jf'},
                               records={'江': first, '汁': second})
        self.assertEqual(derived_stroke_letters(source), {})
        with self.assertRaisesRegex(SeedContentError, 'stroke-name override'):
            attach_strokes(build_hanzi(source), source)
        fixed = replace(source, stroke_overrides={'氵': 'kki'})
        graph = attach_strokes(build_hanzi(fixed), fixed)
        self.assertEqual([e.child_id for e in graph.edges if e.parent_id == 'character:u6c35'],
                         ['stroke:dot', 'stroke:dot', 'stroke:rising'])

    def test_stroke_count_must_match_geometry(self):
        source = stroke_source(('十',), {'十': '十'}, {'十': glyph('十', HORIZONTAL, VERTICAL)}, {'十': 'j'})
        with self.assertRaisesRegex(SeedContentError, '1 stroke names for 2 strokes'):
            attach_strokes(build_hanzi(source), source)

    def test_geometry_disagreement_is_a_diagnostic(self):
        source = stroke_source(('十',), {'十': '十'}, {'十': glyph('十', HORIZONTAL, VERTICAL)}, {'十': 'ff'})
        graph = attach_strokes(build_hanzi(source), source)
        mismatches = [d for d in graph.structured_diagnostics if d.code == 'stroke-name-mismatch']
        self.assertEqual(len(mismatches), 1)
        self.assertEqual(mismatches[0].atom_ids, ('character:u5341', 'stroke:vertical'))

    def test_one_stroke_component_folds_into_its_stroke(self):
        source = stroke_source(('个',), {'个': '⿱人丨', '人': '人', '丨': '丨'},
                               {'个': glyph('个', LEFT_FALLING, RIGHT_FALLING, VERTICAL),
                                '人': glyph('人', LEFT_FALLING, RIGHT_FALLING), '丨': glyph('丨', VERTICAL)},
                               {'个': 'slf', '人': 'sl', '丨': 'f'})
        graph = attach_strokes(build_hanzi(source), source)
        self.assertNotIn('component:u4e28', {atom.id for atom in graph.atoms})
        self.assertEqual([e.child_id for e in graph.edges if e.parent_id == 'character:u4e2a'],
                         ['component:u4eba', 'stroke:vertical'])


class PinnedStrokeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[1]
        cls.source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        cls.graph = attach_strokes(build_hanzi(cls.source), cls.source)

    def test_golden_stroke_names(self):
        derived = derived_stroke_letters(self.source)
        expected = {'一': 'j', '人': 'sl', '口': 'fcj', '女': 'msj', '马': 'czj', '小': 'gsk',
                    '水': 'gesl', '七': 'ju', '扌': 'jgi', '艹': 'jff', '宀': 'kde',
                    '無': 'sjjffffjkkkk', '氺': 'gkisk'}
        for form, letters in expected.items():
            self.assertEqual(stroke_letters(self.source, form, derived), letters, form)

    def test_every_stroke_is_named(self):
        stroke_ids = {atom.id for atom in self.graph.atoms if atom.kind == 'stroke'}
        self.assertNotIn('stroke:unknown', stroke_ids)
        self.assertTrue(stroke_ids <= {f'stroke:{suffix}' for suffix, _, _ in STROKE_ATOMS.values()})
        self.assertGreaterEqual(len(stroke_ids), 20)
        mismatches = [d for d in self.graph.structured_diagnostics if d.code == 'stroke-name-mismatch']
        self.assertLessEqual(len(mismatches), 5)
```

`character:u6c35` is 氵, `character:u5341` is 十, `character:u4e2a` is 个, `component:u4eba` is 人, `component:u4e28` is 丨.
Until Task 4, `build_hanzi` still emits both roles for a form, so a synthetic target such as 十 also gets a `component:` twin; the assertions above filter by the `character:` parent and stay valid after Task 4.

- [ ] **Step 2: Run and confirm failure**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_strokes -v`
Expected: FAIL with `ImportError: cannot import name 'STROKE_ATOMS'`.

- [ ] **Step 3: Add the two stroke-name overrides**

Append to `seeder/data/stroke-name-overrides.tsv` (tab-separated):

```text
無	sjjffffjkkkk	Make Me a Hanzi draws 無 inside 舞 without 灬; cnchar 舞 gives the top eight strokes and 灬 adds four dots
氺	gkisk	Host characters split two to two on the last stroke; the standard 氺 (as in 泰) ends with 点
```

- [ ] **Step 4: Rewrite `attach_strokes`**

In `seeder/strokes.py`, replace the module docstring, the imports, and `attach_strokes` (keep `classify_stroke` and `_straight_direction` unchanged) with:

```python
"""Name every terminal stroke from pinned cnchar data, cross-checked by geometry."""

from collections import Counter, defaultdict
from collections.abc import Sequence
from dataclasses import replace
from math import hypot, isfinite

from seeder.hanzi import InvalidIDS, parse_ids
from seeder.models import SeedAtom, SeedContentError, SeedDiagnostic, SeedEdge, SeedGraph, SourceData


# cnchar letter -> (stable atom ID suffix, pinned cnchar name, English meaning).
STROKE_ATOMS: dict[str, tuple[str, str, str]] = {
    'j': ('horizontal', '横', 'horizontal'),
    'f': ('vertical', '竖', 'vertical'),
    's': ('left-falling', '撇', 'left-falling'),
    'l': ('right-falling', '捺', 'right-falling'),
    'k': ('dot', '点', 'dot'),
    'd': ('dot-variant', '点2', 'dot (variant)'),
    'i': ('rising', '提', 'rising'),
    'c': ('horizontal-turn', '横折', 'horizontal turn'),
    'e': ('horizontal-left-falling-or-hook', '横撇|横钩', 'horizontal left-falling or horizontal hook'),
    'r': ('horizontal-turn-hook', '横折钩', 'horizontal turn hook'),
    'o': ('horizontal-slant-hook', '横斜钩', 'horizontal slant hook'),
    'p': ('horizontal-turn-rising', '横折提', 'horizontal turn rising'),
    'v': ('horizontal-turn-turn-or-bend', '横折折|横折弯', 'horizontal turn turn or horizontal turn bend'),
    'q': ('horizontal-turn-turn-turn', '横折折折', 'horizontal turn turn turn'),
    'a': ('horizontal-turn-turn-left-falling', '横折折撇', 'horizontal turn turn left-falling'),
    'w': ('horizontal-turn-turn-turn-hook-or-left-falling-bend-hook', '横折折折钩|横撇弯钩',
          'horizontal turn turn turn hook or horizontal left-falling bend hook'),
    'g': ('vertical-hook', '竖钩', 'vertical hook'),
    'h': ('vertical-rising', '竖提', 'vertical rising'),
    'b': ('vertical-bend', '竖弯', 'vertical bend'),
    'u': ('vertical-bend-hook', '竖弯钩', 'vertical bend hook'),
    'x': ('vertical-turn-left-falling-or-turn', '竖折撇|竖折折', 'vertical turn left-falling or vertical turn turn'),
    'z': ('vertical-turn-turn-hook', '竖折折钩', 'vertical turn turn hook'),
    'n': ('left-falling-turn', '撇折', 'left-falling turn'),
    'm': ('left-falling-dot', '撇点', 'left-falling dot'),
    't': ('bend-hook', '弯钩', 'bend hook'),
    'y': ('slant-or-lying-hook', '斜钩|卧钩', 'slant hook or lying hook'),
}
# Letters whose shape has a direct family in classify_stroke; others are never cross-checked.
GEOMETRY_FAMILY = {'j': 'horizontal', 'f': 'vertical', 's': 'left-falling',
                   'l': 'right-falling', 'k': 'dot', 'c': 'horizontal-turn'}
```

Keep `classify_stroke` and `_straight_direction`, then add:

```python
def _leaf_paths(node, path=()):
    if node.operator is None:
        yield path, node.expression
    for index, child in enumerate(node.children):
        yield from _leaf_paths(child, (*path, index))


def derived_stroke_letters(source: SourceData) -> dict[str, str]:
    """Name forms cnchar lacks from the matched strokes of host characters; ties stay unresolved."""
    votes: dict[str, Counter] = defaultdict(Counter)
    for _host, record in sorted(source.dictionary.items()):
        letters = source.stroke_orders.get(record.character)
        if letters is None or len(letters) != len(record.matches):
            continue
        try:
            tree = parse_ids(record.decomposition)
        except InvalidIDS:
            continue
        for path, leaf in _leaf_paths(tree):
            if not path or leaf in source.stroke_orders or leaf not in source.graphics:
                continue
            indices = [index for index, match in enumerate(record.matches)
                       if match is not None and match[:len(path)] == path]
            if len(indices) == len(source.graphics[leaf].medians):
                votes[leaf][''.join(letters[index] for index in indices)] += 1
    derived = {}
    for leaf, counter in votes.items():
        ranked = counter.most_common(2)
        if len(ranked) == 1 or ranked[0][1] > ranked[1][1]:
            derived[leaf] = ranked[0][0]
    return derived


def stroke_letters(source: SourceData, form: str, derived: dict[str, str]) -> str:
    letters = source.stroke_overrides.get(form) or source.stroke_orders.get(form) or derived.get(form)
    if letters is None:
        raise SeedContentError(f'{form}: no stroke names; add a stroke-name override')
    return letters


def _stroke_atom(source: SourceData, letter: str) -> SeedAtom:
    if letter not in STROKE_ATOMS:
        raise SeedContentError(f'Unknown cnchar stroke letter {letter!r}')
    suffix, name, meaning = STROKE_ATOMS[letter]
    shape, pinned_name = source.stroke_table.get(letter, ('', ''))
    if pinned_name != name or not shape:
        raise SeedContentError(f'cnchar stroke {letter!r} is {pinned_name!r}, expected {name!r}')
    label = '点 (variant)' if letter == 'd' else name.replace('|', ' / ')
    return SeedAtom(f'stroke:{suffix}', 'stroke', 'hanzi', shape.replace('|', ' / '), label, meaning=meaning)


def attach_strokes(graph: SeedGraph, source: SourceData) -> SeedGraph:
    """Attach geometry, name terminal strokes, and fold one-stroke components into their stroke.

    A component that is a single stroke (such as 丨) is the same thing to learn as the
    stroke itself, so its parents link to the stroke atom and the component is dropped.
    """
    atoms = {atom.id: atom for atom in graph.atoms}
    edges = list(graph.edges)
    parents = {edge.parent_id for edge in edges}
    diagnostics = set(graph.diagnostics)
    structured = set(graph.structured_diagnostics)
    derived = derived_stroke_letters(source)
    alias: dict[str, str] = {}
    fallback_roles: dict[str, set[str]] = {}
    for atom in graph.atoms:
        if atom.track != 'hanzi' or atom.kind == 'stroke':
            continue
        record = source.graphics.get(atom.form)
        if record is not None:
            if not record.strokes or len(record.strokes) != len(record.medians):
                raise SeedContentError(f'{atom.id}: invalid stroke geometry')
            atoms[atom.id] = replace(atom, stroke_paths=record.strokes, stroke_medians=record.medians)
        if atom.id in parents:
            continue
        if record is None:
            raise SeedContentError(f'{atom.id}: neither usable IDS nor graphics')
        letters = stroke_letters(source, atom.form, derived)
        if len(letters) != len(record.medians):
            raise SeedContentError(f'{atom.id}: {len(letters)} stroke names for {len(record.medians)} strokes')
        strokes = [_stroke_atom(source, letter) for letter in letters]
        for stroke in strokes:
            atoms.setdefault(stroke.id, stroke)
        if atom.kind == 'component' and len(strokes) == 1:
            alias[atom.id] = strokes[0].id
            continue
        message = f'{atom.id}: no usable IDS; ordered stroke fallback'
        diagnostics.add(message)
        fallback_roles.setdefault(atom.form, set()).add(atom.id)
        for slot, (letter, stroke, median) in enumerate(zip(letters, strokes, record.medians)):
            edges.append(SeedEdge(atom.id, stroke.id, slot, 'stroke-seq', ('recognize', 'write')))
            geometry = classify_stroke(median)
            if geometry != 'unknown' and GEOMETRY_FAMILY.get(letter) != geometry:
                message = f'{atom.id}: stroke {slot} is {stroke.label} in cnchar but looks {geometry}'
                diagnostics.add(message)
                structured.add(SeedDiagnostic('stroke-name-mismatch', (atom.id, stroke.id), atom.form, message))
    for component_id in alias:
        del atoms[component_id]
    edges = [replace(edge, child_id=alias.get(edge.child_id, edge.child_id)) for edge in edges]
    structured = {replace(item, atom_ids=tuple(sorted({alias.get(atom_id, atom_id) for atom_id in item.atom_ids})))
                  for item in structured}
    for form, roles in fallback_roles.items():
        structured.add(SeedDiagnostic('stroke-fallback', tuple(sorted(roles)), form,
                                      f'{form}: no usable IDS; ordered stroke fallback'))
    return SeedGraph(tuple(atoms[key] for key in sorted(atoms)),
                     tuple(sorted(edges, key=lambda edge: (edge.parent_id, edge.slot_index))),
                     tuple(sorted(diagnostics)),
                     tuple(sorted(structured, key=lambda item: (item.code, item.subject,
                                                                item.atom_ids, item.message))))
```

- [ ] **Step 5: Wire the new signature**

In `seeder/build.py`, change `hanzi = attach_strokes(build_hanzi(source), source.graphics)` to `hanzi = attach_strokes(build_hanzi(source), source)`.
Run `grep -rn "attach_strokes(" seeder` and update every other caller to pass the `SourceData`.

- [ ] **Step 6: Run the seeder unit suites**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_strokes seeder.test.test_hanzi seeder.test.test_writing_references seeder.test.test_validate seeder.test.test_diagnostics seeder.test.test_audio -v`
Expected: PASS.
If `build_writing_references` raises `no complete writing reference` for a stroke atom, that stroke is reachable only through a folded component; report it rather than weakening the validator.
In `seeder/test/test_writing_references.py`, `test_pinned_corpus_and_source_order` may need its total reference count updated; keep its 47 group references for now (Task 4 removes them).

- [ ] **Step 7: Commit**

```bash
git add seeder/strokes.py seeder/build.py seeder/data/stroke-name-overrides.tsv seeder/test/test_strokes.py seeder/test/test_writing_references.py
git commit -m "feat(seeder): name every stroke from pinned cnchar data"
```

---

### Task 4: One atom per form and flattened components

**Files:**
- Modify: `seeder/hanzi.py:70-172`, `apps/web/src/drills/assembly.tsx:29-66`
- Test: `seeder/test/test_hanzi.py`, `seeder/test/test_writing_references.py`, `seeder/test/test_strokes.py`, `seeder/test/test_diagnostics.py`, `apps/web/test/drills.test.tsx`

- [ ] **Step 1: Write the failing seeder tests**

In `seeder/test/test_hanzi.py`, replace `test_ming_and_transitive_children`, `test_pinned_source_keeps_overlapping_roles_separate`, and `test_nested_ternary_and_repeated_slots` with:

```python
    def test_one_atom_per_form(self):
        source = source_for(('明', '日'), {'明': '⿰日月', '日': '⿴囗一', '月': '月'}, {'明': ('míng',)})
        graph = build_hanzi(source)
        self.assertEqual(edges_from(graph, 'character:u660e'), [
            ('character:u65e5', 0, 'left-right', ('recognize', 'write')),
            ('component:u6708', 1, 'left-right', ('recognize', 'write')),
        ])
        self.assertEqual(edges_from(graph, 'character:u65e5'), [
            ('component:u56d7', 0, 'enclosure', ('recognize', 'write')),
            ('component:u4e00', 1, 'enclosure', ('recognize', 'write')),
        ])
        ids = {atom.id for atom in graph.atoms}
        self.assertNotIn('component:u65e5', ids)
        self.assertNotIn('character:u6708', ids)

    def test_nested_ids_are_flattened_with_leaf_layouts(self):
        graph = build_hanzi(source_for(('学', '品'), {'学': '⿱⿱⺍冖子', '品': '⿱口⿰口口'}))
        self.assertEqual([(c, s, l) for c, s, l, _ in edges_from(graph, 'character:u5b66')], [
            ('component:u2e8d', 0, 'top-bottom'), ('component:u5196', 1, 'top-bottom'),
            ('component:u5b50', 2, 'top-bottom'),
        ])
        self.assertEqual([(c, s, l) for c, s, l, _ in edges_from(graph, 'character:u54c1')], [
            ('component:u53e3', 0, 'top-bottom'), ('component:u53e3', 1, 'left-right'),
            ('component:u53e3', 2, 'left-right'),
        ])
        self.assertFalse(any(atom.id.startswith('component:ids:') for atom in graph.atoms))

    def test_pinned_corpus_has_one_atom_per_form(self):
        root = Path(__file__).resolve().parents[1]
        source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        graph = build_hanzi(source)
        forms = [atom.form for atom in graph.atoms]
        self.assertEqual(len(forms), len(set(forms)))
        self.assertFalse(any('⿰' <= atom.form[0] <= '⿿' for atom in graph.atoms))
        self.assertEqual(sum(atom.kind == 'character' for atom in graph.atoms), 655)
```

- [ ] **Step 2: Write the failing web test**

Add to `apps/web/test/drills.test.tsx` (import `AssemblyDrill` from `../src/drills/assembly.js` and the `RepView` type from `@app/contracts` where not imported yet):

```tsx
it('labels flattened mixed-layout slots by position', () => {
  const part = { id: 'component:kou', kind: 'component', track: 'hanzi', form: '口', label: '口', meaning: 'mouth', pinyin: null, mnemonic: null, mnemonicReviewed: false, strokePaths: null, strokeMedians: null, audioBasename: null };
  const rep = { id: 'r1', position: 0, atom: { ...part, id: 'character:pin', kind: 'character', form: '品' }, audioUrl: null, writing: null, skill: 'assemble', drill: 'assemble', isNew: true, choices: [],
    slots: [{ slotIndex: 0, layout: 'top-bottom' }, { slotIndex: 1, layout: 'left-right' }, { slotIndex: 2, layout: 'left-right' }], candidates: [part, part, part] } as unknown as RepView;
  const { container } = render(<AssemblyDrill rep={rep} disabled={false} answer={null} onAnswer={() => undefined} feedback={false} />);
  expect(screen.getByText('Part 1')).toBeVisible();
  expect(screen.getByText('Part 3')).toBeVisible();
  expect(container.querySelector('.assembly-slots')).toHaveClass('assembly-parts');
});
```

- [ ] **Step 3: Run and confirm failure**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_hanzi -v`
Expected: FAIL (`component:u65e5` still emitted; nested `component:ids:` atoms exist).
Run: `pnpm --filter @app/web exec vitest run test/drills.test.tsx`
Expected: FAIL (`Unable to find an element with the text: Part 1`).

- [ ] **Step 4: Implement one atom per form and flattening**

In `seeder/hanzi.py`, add below `nested_id` (keep `nested_id`; `writing_references.py` still imports it):

```python
def _leaves(node: IDSNode, layout: str | None = None):
    """Leaf pieces in reading order, each with the layout of its own IDS operator."""
    if node.operator is None:
        yield node.expression, layout
        return
    own = OPERATORS[node.operator][1]
    for child in node.children:
        yield from _leaves(child, own)
```

In `build_hanzi`:
- Change `def add_character(character: str, kind: str) -> str:` to `def add_character(character: str) -> str:` and start it with `kind = 'character' if character in targets else 'component'` and `atom_id = _codepoint_id(kind, character)`.
- Delete the nested `emit` function.
- Change `def visit(character: str, kind: str)` to `def visit(character: str)`, call `add_character(character)`, and recurse with `visit(child)`.
- Change the target loop to `visit(target)`.
- Replace the edge-emission loop (`for character in sorted(decompositions): for kind in ...`) with:

```python
    for character in sorted(decompositions):
        parent_id = _codepoint_id('character' if character in targets else 'component', character)
        for slot, (leaf, layout) in enumerate(_leaves(decompositions[character])):
            edges[(parent_id, slot)] = SeedEdge(parent_id, add_character(leaf), slot, layout,
                                                ('recognize', 'write'))
```

`role_ids` keeps working unchanged; each form now has one role.

- [ ] **Step 5: Label mixed layouts by position**

In `apps/web/src/drills/assembly.tsx`, replace lines 33-34 with:

```tsx
  const uniform = slots.every((slot) => slot.layout === slots[0]?.layout);
  const layout = uniform ? slots[0]?.layout : undefined;
  const className = layout === 'left-right' ? 'assembly-row' : layout === 'top-bottom' ? 'assembly-column' : layout === 'stroke-seq' ? 'assembly-sequence' : 'assembly-parts';
```

and replace line 58 with:

```tsx
      const label = uniform ? slotLabel(slot.layout, index, slots.length) : `Part ${index + 1}`;
```

- [ ] **Step 6: Update tests that encoded duplicate roles or group atoms**

- `seeder/test/test_writing_references.py` `test_pinned_corpus_and_source_order`: the count of `component:ids:` references becomes 0 and every reference targets a stroke atom; keep the hand-built group-reference tests, which still cover the validator.
- `seeder/test/test_strokes.py`: any remaining assertion on both `character:` and `component:` roles of one form now expects the single atom.
- `seeder/test/test_diagnostics.py` `test_structured_diagnostics_preserve_roles_and_digest`: expected role lists shrink to one atom per form.

- [ ] **Step 7: Run the suites**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_hanzi seeder.test.test_strokes seeder.test.test_writing_references seeder.test.test_diagnostics seeder.test.test_validate seeder.test.test_audio -v`
Run: `pnpm --filter @app/web exec vitest run`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add seeder/hanzi.py seeder/test/test_hanzi.py seeder/test/test_writing_references.py seeder/test/test_strokes.py seeder/test/test_diagnostics.py apps/web/src/drills/assembly.tsx apps/web/test/drills.test.tsx
git commit -m "feat(seeder): keep one atom per form and flatten nested components"
```

---

### Task 5: Readings and glosses

**Files:**
- Create: `seeder/glosses.py`, `seeder/test/test_glosses.py`, `seeder/test/curriculum_report.py`
- Modify: `seeder/hanzi.py` (`add_character`), `seeder/data/gloss-overrides.tsv`
- Test: `seeder/test/test_hanzi.py`

- [ ] **Step 1: Write the failing unit tests**

Create `seeder/test/test_glosses.py`:

```python
import unittest

from seeder.glosses import choose_gloss
from seeder.models import CedictEntry


class GlossTests(unittest.TestCase):
    def test_matching_lowercase_reading_wins(self):
        entries = (CedictEntry('San1', ('surname San',)), CedictEntry('san1', ('three', '3')))
        self.assertEqual(choose_gloss(entries, 'san1'), ('three', False))

    def test_reading_match_beats_first_entry(self):
        entries = (CedictEntry('shang3', ('used in 上聲|上声[shang3 sheng1]',)),
                   CedictEntry('shang4', ('up; upper; above; previous',)))
        self.assertEqual(choose_gloss(entries, 'shang4'), ('up; upper; above; previous', False))

    def test_skipped_senses_and_qualifiers(self):
        self.assertEqual(choose_gloss((CedictEntry('hai2', ('(bound form) child',)),), 'hai2'), ('child', False))
        entries = (CedictEntry('ka1', ('used in 咖喱[ga1 li2]', 'coffee; café')),)
        self.assertEqual(choose_gloss(entries, 'ka1'), ('coffee; café', False))

    def test_only_skipped_senses_is_weak(self):
        self.assertEqual(choose_gloss((CedictEntry('Ji1', ('surname Ji',)),), 'ji1'), ('surname Ji', True))
        self.assertEqual(choose_gloss((), 'ji1'), (None, False))


if __name__ == '__main__':
    unittest.main()
```

Add to `seeder/test/test_hanzi.py` (import `replace` from `dataclasses` and `GlossOverride` from `seeder.models`):

```python
class PinnedGlossTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[1]
        cls.source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        cls.atoms = {atom.form: atom for atom in build_hanzi(cls.source).atoms}

    def test_known_glosses(self):
        self.assertEqual(self.atoms['三'].meaning, 'three')
        self.assertTrue(self.atoms['也'].meaning.startswith('also'))
        self.assertEqual(self.atoms['万'].meaning, 'ten thousand')
        self.assertTrue(self.atoms['个'].meaning.startswith('(classifier'))
        self.assertEqual(self.atoms['书'].meaning, 'book')
        self.assertTrue(self.atoms['上'].meaning.startswith('up'))
        self.assertEqual(self.atoms['妈'].meaning, 'mother; mom')

    def test_reading_overrides(self):
        self.assertEqual(self.atoms['只'].pinyin, 'zhi3')
        self.assertTrue(self.atoms['只'].meaning.startswith('only'))
        self.assertEqual(self.atoms['长'].pinyin, 'chang2')
        self.assertEqual(self.atoms['吧'].pinyin, 'ba5')

    def test_components_without_dictionary_meanings_have_overrides(self):
        for form in '⺈⺊⺌⺍龶':
            self.assertIsNotNone(self.atoms[form].meaning, form)

    def test_override_wins_over_rule(self):
        source = replace(source_for(('明',), {'明': '明'}, {'明': ('míng',)}),
                         gloss_overrides={'明': GlossOverride('ming4', 'test gloss', 'test')})
        atom = next(atom for atom in build_hanzi(source).atoms if atom.form == '明')
        self.assertEqual((atom.pinyin, atom.meaning), ('ming4', 'test gloss'))
```

- [ ] **Step 2: Run and confirm failure**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_glosses seeder.test.test_hanzi -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'seeder.glosses'`.

- [ ] **Step 3: Implement the gloss rule**

Create `seeder/glosses.py`:

```python
"""Choose a learner-facing gloss from CC-CEDICT entries for one reading."""

import re

from seeder.models import CedictEntry


SKIP = re.compile(r'^(?:surname |used in |variant of |old variant of |abbr\. |see |CL:|\(old\)|'
                  r'\(archaic\)|\(dialect\)|Japanese variant|\(Tw\)|\(onom\.\)|\(Cantonese\)|\(slang\))',
                  re.IGNORECASE)
QUALIFIER = re.compile(r'^\((?:bound form|literary|coll\.|formal)\) ')


def _reading(pinyin: str) -> str:
    return pinyin.lower().replace('u:', 'v')


def choose_gloss(entries: tuple[CedictEntry, ...], reading: str | None) -> tuple[str | None, bool]:
    """Return (gloss, weak); weak means every sense matched a skipped pattern."""
    tiers = (
        [entry for entry in entries if reading and _reading(entry.pinyin) == reading and entry.pinyin[:1].islower()],
        [entry for entry in entries if reading and _reading(entry.pinyin) == reading],
        [entry for entry in entries if entry.pinyin[:1].islower()],
        list(entries),
    )
    for tier in tiers:
        for entry in tier:
            for gloss in entry.glosses:
                gloss = QUALIFIER.sub('', gloss)
                if not SKIP.match(gloss):
                    return gloss, False
    first = next((gloss for entry in entries for gloss in entry.glosses), None)
    return first, first is not None
```

- [ ] **Step 4: Use readings, overrides, and the rule in `add_character`**

In `seeder/hanzi.py`, add `from seeder.glosses import choose_gloss` and `from seeder.pinyin import split_pinyin`, and add `SeedContentError` to the models import.
Replace the reading and meaning lines in `add_character` with:

```python
        record = source.dictionary.get(character)
        readings = record.pinyin if record else ()
        if len(readings) > 1:
            message = f'{character}: multiple pinyin readings; selected first'
            diagnostics.add(message)
            warning_sources.add(('multiple-readings', character, message))
        override = source.gloss_overrides.get(character)
        pinyin = numbered_pinyin(readings[0]) if readings else None
        if override and override.reading:
            try:
                split_pinyin(override.reading)
            except ValueError as error:
                raise SeedContentError(f'{character}: unsupported override reading {override.reading}') from error
            pinyin = override.reading
        if override and override.gloss:
            meaning, weak = override.gloss, False
        else:
            meaning, weak = choose_gloss(source.definitions.get(character, ()), pinyin)
            if meaning is None and record:
                meaning = record.definition
        if weak:
            message = f'{character}: only a weak dictionary sense is available; add a gloss override'
            diagnostics.add(message)
            warning_sources.add(('weak-gloss', character, message))
```

and build the atom with `meaning=meaning, pinyin=pinyin`.
`seeder.pinyin` imports only `models` and `romanize`, so this adds no import cycle.

- [ ] **Step 5: Add the reviewed overrides**

Append to `seeder/data/gloss-overrides.tsv` (tab-separated):

```text
吧	ba5	-	HSK uses the sentence particle; Make Me a Hanzi lists ba1 first
只	zhi3	-	HSK uses zhi3 only; zhi1 is the classifier reading
长	chang2	-	HSK 1 sense is chang2 long; zhang3 comes later
便	-	convenient; then	Rule picks the uncommon sense plain
给	-	to give; for	Rule picks the bare sense to
关	-	to close; to turn off	Rule picks mountain pass
汉	-	Han Chinese	Rule picks man
后	-	back; behind; after	Rule picks empress
话	-	speech; words; talk	Rule picks dialect
老	-	old	Rule picks a long prefix note
里	-	inside; in	Rule picks lining
妈	-	mother; mom	Rule picks the syllable ma
奶	-	milk; grandmother	Rule picks breast
漂	-	pretty (in 漂亮)	HSK uses piao4 in 漂亮
苹	-	apple (in 苹果)	Rule picks artemisia
钱	-	money	Rule picks coin
热	-	hot	Rule picks to warm up
时	-	time; when	Rule picks o'clock
太	-	too (much); very	Rule picks highest
同	-	same; together	Rule picks like
午	-	noon	Rule picks an earthly branch note
语	-	language; speech	Rule picks dialect
钟	-	clock; bell; o'clock	Rule picks handleless cup
字	-	character; word	Rule picks letter
跟	-	with; to follow	Rule picks heel
经	-	to pass through; already (in 已经)	Rule picks classics
考	-	to take an exam; to test	Rule picks to beat
然	-	so; like that (in 然后)	Rule picks correct
所	-	place; so (in 所以)	Rule picks actually
望	-	to look at; to hope	Rule picks full moon
药	-	medicine	Rule picks leaf of the iris
周	-	week; circuit	Rule picks to make a circuit
准	-	accurate; to allow	Rule picks to allow only
被	-	by (passive marker); quilt	Rule picks quilt
城	-	city; town	Rule picks city walls
电	-	electricity	Rule picks lightning
店	-	shop; store	Rule picks inn
号	-	number; date; size	Rule picks to call out
叫	-	to call; to be called	Rule picks to shout
现	-	now; present	Rule picks to appear
在	-	at; in; to be at	Rule picks to exist
诉	-	to tell (in 告诉)	Rule picks to complain
才	-	only then; just; talent	Rule picks ability
点	-	dot; o'clock; a little	Rule picks to touch briefly
⺈	-	knife (top form of 刀)	No dictionary entry
⺊	-	divination (form of 卜)	No dictionary entry
⺌	-	small (top form of 小)	No dictionary entry
⺍	-	small (three-dot top form of 小)	No dictionary entry
龶	-	life (top form of 生)	No dictionary entry
```

- [ ] **Step 6: Generate the gloss review artifact**

Create `seeder/test/curriculum_report.py`:

```python
"""Print curriculum review tables; never writes to a database."""

import argparse
from pathlib import Path

from seeder.build import build_manifest
from seeder.sources import load_sources


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('report', choices=('glosses', 'order'))
    parser.add_argument('--limit', type=int, default=100)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
    manifest = build_manifest(source)
    characters = [atom for atom in manifest.atoms if atom.kind == 'character']
    if args.report == 'glosses':
        print('character\tlevel\treading\tsource\tmeaning')
        for atom in sorted(characters, key=lambda item: source.hsk_characters.index(item.form)):
            origin = 'override' if atom.form in source.gloss_overrides else 'rule'
            print(f'{atom.form}\t{source.hsk_levels[atom.form]}\t{atom.pinyin}\t{origin}\t{atom.meaning}')
        return
    print('rank\tcharacter\treading\tmeaning')
    for atom in sorted(characters, key=lambda item: item.rank)[:args.limit]:
        print(f'{atom.rank}\t{atom.form}\t{atom.pinyin}\t{atom.meaning}')


if __name__ == '__main__':
    main()
```

Run: `mkdir -p artifacts/plan-7 && PYTHONIOENCODING=utf-8 uv run --python 3.12 --with psycopg[binary]==3.2.10 python -X utf8 -m seeder.test.curriculum_report glosses > artifacts/plan-7/glosses.tsv`
(The `order` report works after Task 7 adds ranks.)

- [ ] **Step 7: Review every gloss and add overrides**

Read all 655 rows of `artifacts/plan-7/glosses.tsv`.
Add an override row, with a reason, for every gloss that is a sense not used by the common HSK word for the character, a bare fragment such as "to", or a reading the HSK word does not use.
Rerun Step 6 until no such row remains, and record the final override count in the ledger.
The test suite cannot judge sense quality; this review is the acceptance check, and Haga spot-checks the artifact in Task 14.

- [ ] **Step 8: Run the suites**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_glosses seeder.test.test_hanzi seeder.test.test_curriculum_sources seeder.test.test_audio seeder.test.test_validate -v`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add seeder/glosses.py seeder/hanzi.py seeder/data/gloss-overrides.tsv seeder/test/test_glosses.py seeder/test/test_hanzi.py seeder/test/curriculum_report.py
git commit -m "feat(seeder): choose reading-matched glosses with reviewed overrides"
```

---

### Task 6: Only the syllables characters use

**Files:**
- Modify: `seeder/pinyin.py` (`build_pinyin`), `seeder/build.py` (`build_manifest`)
- Test: `seeder/test/test_pinyin.py`

- [ ] **Step 1: Write the failing tests**

Add to the test class in `seeder/test/test_pinyin.py` (import `SeedContentError` from `seeder.models`, `build_manifest` from `seeder.build`, and `Path` and `load_sources` where missing):

```python
    def test_used_readings_limit_syllables_and_parts(self):
        root = Path(__file__).resolve().parents[1]
        source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        graph = build_pinyin(source, frozenset({'yi1', 'shi2'}))
        self.assertEqual(sorted(atom.id for atom in graph.atoms), [
            'final:i', 'initial:sh', 'initial:zero', 'syllable:shi2', 'syllable:yi1', 'tone:1', 'tone:2',
        ])
        with self.assertRaisesRegex(SeedContentError, 'Unsupported character reading'):
            build_pinyin(source, frozenset({'xx5'}))

    def test_full_manifest_keeps_only_character_syllables(self):
        root = Path(__file__).resolve().parents[1]
        manifest = build_manifest(load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt'))
        readings = {atom.pinyin for atom in manifest.atoms if atom.kind == 'character'}
        syllables = {atom.pinyin for atom in manifest.atoms if atom.kind == 'syllable'}
        self.assertEqual(syllables, readings)
        children = {edge.child_id for edge in manifest.edges}
        for atom in manifest.atoms:
            if atom.kind in ('initial', 'final', 'tone'):
                self.assertIn(atom.id, children, atom.id)
```

- [ ] **Step 2: Run and confirm failure**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_pinyin -v`
Expected: FAIL with `TypeError: build_pinyin() takes 1 positional argument but 2 were given`.

- [ ] **Step 3: Implement the filter**

In `seeder/pinyin.py`, add `SeedContentError` to the models import, change the signature to `def build_pinyin(source: SourceData, used: frozenset[str] | None = None) -> SeedGraph:`, and insert immediately before `edges: list[SeedEdge] = []`:

```python
    if used is not None:
        for numbered in sorted(used - set(readings)):
            try:
                readings[numbered] = split_pinyin(numbered)
            except ValueError as error:
                raise SeedContentError(f'Unsupported character reading {numbered}: {error}') from error
        readings = {numbered: parts for numbered, parts in readings.items() if numbered in used}
        roots = {f'{kind}:{value}' for parts in readings.values()
                 for kind, value in (('initial', parts.initial), ('final', parts.final), ('tone', parts.tone))}
        atoms = [atom for atom in atoms if atom.id in roots]
```

In `seeder/build.py`, replace `pinyin = build_pinyin(source)` with:

```python
    readings = frozenset(atom.pinyin for atom in hanzi.atoms if atom.kind == 'character' and atom.pinyin)
    pinyin = build_pinyin(source, readings)
```

- [ ] **Step 4: Run the suites**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_pinyin seeder.test.test_audio seeder.test.test_validate seeder.test.test_writing_references -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add seeder/pinyin.py seeder/build.py seeder/test/test_pinyin.py
git commit -m "feat(seeder): keep only syllables that characters use"
```

---

### Task 7: Teaching order ranks

**Files:**
- Create: `seeder/order.py`, `seeder/test/test_order.py`
- Modify: `seeder/models.py` (`SeedAtom`), `seeder/validate.py`, `seeder/build.py`
- Test: `seeder/test/test_validate.py`

- [ ] **Step 1: Write the failing tests**

Create `seeder/test/test_order.py`:

```python
import unittest
from pathlib import Path

from seeder.build import build_manifest
from seeder.models import SeedAtom, SeedEdge, SeedGraph, SourceData
from seeder.order import assign_order
from seeder.sources import load_sources


def geometry(count):
    return {'stroke_paths': ('M 0 0 L 1 0',) * count, 'stroke_medians': (((0, 0), (1, 0)),) * count}


class OrderTests(unittest.TestCase):
    def test_bottom_up_order_and_sound_introducers(self):
        atoms = (
            SeedAtom('stroke:horizontal', 'stroke', 'hanzi', '一', '横'),
            SeedAtom('stroke:vertical', 'stroke', 'hanzi', '丨', '竖'),
            SeedAtom('character:u4e00', 'character', 'hanzi', '一', '一', pinyin='yi1', **geometry(1)),
            SeedAtom('character:u5341', 'character', 'hanzi', '十', '十', pinyin='shi2', **geometry(2)),
            SeedAtom('initial:zero', 'initial', 'pinyin', 'Ø', 'Zero initial'),
            SeedAtom('initial:sh', 'initial', 'pinyin', 'sh', 'sh'),
            SeedAtom('final:i', 'final', 'pinyin', 'i', 'i'),
            SeedAtom('tone:1', 'tone', 'pinyin', '1', 'Tone 1'),
            SeedAtom('tone:2', 'tone', 'pinyin', '2', 'Tone 2'),
            SeedAtom('syllable:yi1', 'syllable', 'pinyin', 'yī', 'yī', pinyin='yi1'),
            SeedAtom('syllable:shi2', 'syllable', 'pinyin', 'shí', 'shí', pinyin='shi2'),
        )
        edges = (
            SeedEdge('character:u4e00', 'stroke:horizontal', 0, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('character:u5341', 'stroke:horizontal', 0, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('character:u5341', 'stroke:vertical', 1, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('syllable:yi1', 'initial:zero', 0, 'initial', ('hear',)),
            SeedEdge('syllable:yi1', 'final:i', 1, 'final', ('hear',)),
            SeedEdge('syllable:yi1', 'tone:1', 2, 'tone', ('hear',)),
            SeedEdge('syllable:shi2', 'initial:sh', 0, 'initial', ('hear',)),
            SeedEdge('syllable:shi2', 'final:i', 1, 'final', ('hear',)),
            SeedEdge('syllable:shi2', 'tone:2', 2, 'tone', ('hear',)),
        )
        source = SourceData(('十', '一'), {'十': 1, '一': 1}, {}, {}, {})
        ordered = {atom.id: atom for atom in assign_order(SeedGraph(atoms, edges), source).atoms}
        self.assertEqual(sorted(ordered, key=lambda atom_id: ordered[atom_id].rank), [
            'stroke:horizontal', 'character:u4e00', 'initial:zero', 'final:i', 'tone:1', 'syllable:yi1',
            'stroke:vertical', 'character:u5341', 'initial:sh', 'tone:2', 'syllable:shi2',
        ])
        self.assertEqual(ordered['syllable:yi1'].introduced_by, 'character:u4e00')
        self.assertEqual(ordered['final:i'].introduced_by, 'character:u4e00')
        self.assertEqual(ordered['tone:2'].introduced_by, 'character:u5341')
        self.assertIsNone(ordered['stroke:vertical'].introduced_by)

    def test_pinned_order_starts_with_the_simplest_characters(self):
        root = Path(__file__).resolve().parents[1]
        manifest = build_manifest(load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt'))
        self.assertEqual(sorted(atom.rank for atom in manifest.atoms), list(range(len(manifest.atoms))))
        first = sorted((atom for atom in manifest.atoms if atom.kind == 'character'), key=lambda atom: atom.rank)
        self.assertEqual([atom.form for atom in first[:3]], ['一', '二', '三'])
        self.assertEqual(min(manifest.atoms, key=lambda atom: atom.rank).id, 'stroke:horizontal')
        for atom in manifest.atoms:
            self.assertEqual(atom.introduced_by is not None, atom.track == 'pinyin', atom.id)


if __name__ == '__main__':
    unittest.main()
```

Add to `seeder/test/test_validate.py` (import `replace`, `SeedContentError`, `SeedAtom`, and `SeedGraph` where missing):

```python
    def test_ranks_must_be_dense_and_introducers_valid(self):
        one = SeedAtom('character:one', 'character', 'hanzi', '一', '一', rank=0)
        sound = SeedAtom('syllable:yi1', 'syllable', 'pinyin', 'yī', 'yī', pinyin='yi1', rank=1,
                         introduced_by='character:one')
        validate_graph(SeedGraph((one, sound), ()))
        with self.assertRaisesRegex(SeedContentError, 'ranks'):
            validate_graph(SeedGraph((one, replace(sound, rank=None)), ()))
        with self.assertRaisesRegex(SeedContentError, 'ranks'):
            validate_graph(SeedGraph((one, replace(sound, rank=5)), ()))
        with self.assertRaisesRegex(SeedContentError, 'introducer'):
            validate_graph(SeedGraph((one, replace(sound, introduced_by='syllable:yi1')), ()))
        with self.assertRaisesRegex(SeedContentError, 'introducer'):
            validate_graph(SeedGraph((replace(one, introduced_by='character:one'), sound), ()))
```

- [ ] **Step 2: Run and confirm failure**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_order seeder.test.test_validate -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'seeder.order'`.

- [ ] **Step 3: Add the atom fields**

In `seeder/models.py`, add to the end of `SeedAtom`:

```python
    rank: int | None = None
    introduced_by: str | None = None
```

`graph_digest` hashes `asdict(atom)`, so both fields become part of the content digest.

- [ ] **Step 4: Implement the order**

Create `seeder/order.py`:

```python
"""Rank atoms in teaching order: HSK level, then the fewest new pieces, smallest pieces first."""

from dataclasses import replace

from seeder.models import SeedContentError, SeedGraph, SourceData


def assign_order(graph: SeedGraph, source: SourceData) -> SeedGraph:
    """Give every atom a dense rank and every sound the character that introduces it."""
    atoms = {atom.id: atom for atom in graph.atoms}
    children: dict[str, list[str]] = {}
    for edge in sorted(graph.edges, key=lambda item: (item.parent_id, item.slot_index)):
        children.setdefault(edge.parent_id, []).append(edge.child_id)
    closures: dict[str, frozenset[str]] = {}

    def closure(atom_id: str) -> frozenset[str]:
        if atom_id not in closures:
            found = {atom_id}
            for child in children.get(atom_id, ()):
                found |= closure(child)
            closures[atom_id] = frozenset(found)
        return closures[atom_id]

    rank: dict[str, int] = {}
    introduced_by: dict[str, str] = {}

    def place(atom_id: str) -> None:
        if atom_id in rank:
            return
        for child in children.get(atom_id, ()):
            place(child)
        rank[atom_id] = len(rank)

    by_form = {atom.form: atom.id for atom in graph.atoms if atom.kind == 'character'}
    for level in sorted(set(source.hsk_levels.values())):
        pending = [form for form in source.hsk_characters if source.hsk_levels[form] == level and form in by_form]
        position = {form: index for index, form in enumerate(pending)}

        def cost(form: str) -> tuple[int, int, int]:
            atom_id = by_form[form]
            unranked = sum(1 for item in closure(atom_id) if item not in rank)
            return unranked, len(atoms[atom_id].stroke_medians or ()), position[form]

        while pending:
            best = min(pending, key=cost)
            pending.remove(best)
            character_id = by_form[best]
            place(character_id)
            syllable_id = f'syllable:{atoms[character_id].pinyin}'
            if syllable_id in atoms and syllable_id not in rank:
                for atom_id in (*children.get(syllable_id, ()), syllable_id):
                    if atom_id not in rank:
                        rank[atom_id] = len(rank)
                        introduced_by[atom_id] = character_id
    missing = sorted(set(atoms) - set(rank))
    if missing:
        raise SeedContentError(f'Atoms unreachable from HSK characters: {missing[:5]} ({len(missing)} total)')
    return replace(graph, atoms=tuple(replace(atom, rank=rank[atom.id], introduced_by=introduced_by.get(atom.id))
                                      for atom in graph.atoms))
```

- [ ] **Step 5: Validate ranks and introducers**

In `seeder/validate.py`, at the end of `validate_graph`, add:

```python
    ranks = [atom.rank for atom in graph.atoms]
    if any(rank is not None for rank in ranks):
        if any(type(rank) is not int for rank in ranks) or sorted(ranks) != list(range(len(ranks))):
            raise SeedContentError('Atom ranks must be unique, dense, and start at 0')
    for atom in graph.atoms:
        if atom.introduced_by is None:
            continue
        introducer = atoms.get(atom.introduced_by)
        if atom.track != 'pinyin' or introducer is None or introducer.kind != 'character':
            raise SeedContentError(f'Invalid introducer for {atom.id}: {atom.introduced_by}')
```

- [ ] **Step 6: Assign the order in the build**

In `seeder/build.py`, import `from seeder.order import assign_order` and wrap the combined graph:

```python
    graph = assign_order(SeedGraph(
        apply_mnemonics(atoms, mnemonics or {}),
        tuple(sorted((*hanzi.edges, *pinyin.edges), key=lambda item: (item.parent_id, item.slot_index))),
        tuple(sorted((*hanzi.diagnostics, *pinyin.diagnostics))),
        (*hanzi.structured_diagnostics, *pinyin.structured_diagnostics),
    ), source)
```

- [ ] **Step 7: Run the suites and write the order artifact**

Run: `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_order seeder.test.test_validate seeder.test.test_pinyin seeder.test.test_hanzi seeder.test.test_strokes seeder.test.test_audio seeder.test.test_writing_references -v`
Expected: PASS.
Run: `PYTHONIOENCODING=utf-8 uv run --python 3.12 --with psycopg[binary]==3.2.10 python -X utf8 -m seeder.test.curriculum_report order --limit 100 > artifacts/plan-7/order-first-100.tsv`
Read the file; the sequence must build up from one-stroke characters, and anything odd goes in the ledger for the Task 14 review.

- [ ] **Step 8: Commit**

```bash
git add seeder/order.py seeder/models.py seeder/validate.py seeder/build.py seeder/test/test_order.py seeder/test/test_validate.py
git commit -m "feat(seeder): rank atoms in bottom-up teaching order"
```

---

### Task 8: Schema columns and unchanged API atom shape

**Files:**
- Modify: `apps/api/prisma/schema.prisma` (`model Atom`)
- Create: `apps/api/prisma/migrations/20261018000000_atom_teaching_order/migration.sql`, `apps/api/src/atom-row.ts`
- Modify: every `atomSchema.parse(` or `atomSummarySchema.parse(` of a Prisma row in `apps/api/src` and `apps/api/test`
- Test: `apps/api/test/schema-content.test.ts`

- [ ] **Step 1: Write the failing test**

Add to `apps/api/test/schema-content.test.ts` (import `atomSchema` from `@app/contracts` and `publicAtomFields` from `../src/atom-row.js`):

```ts
it('stores teaching order without changing the published atom shape', async () => {
  await testDb.atom.create({ data: { id: 'character:one', kind: 'character', track: 'hanzi', form: '一', label: '一', rank: 3 } });
  await testDb.atom.create({ data: { id: 'syllable:yi1', kind: 'syllable', track: 'pinyin', form: 'yī', label: 'yī', rank: 4, introducedById: 'character:one' } });
  const row = await testDb.atom.findUniqueOrThrow({ where: { id: 'syllable:yi1' } });
  expect(row).toMatchObject({ rank: 4, introducedById: 'character:one' });
  const published = atomSchema.parse(publicAtomFields(row));
  expect(published).not.toHaveProperty('rank');
  expect(published).not.toHaveProperty('introducedById');
  await testDb.atom.delete({ where: { id: 'character:one' } });
  expect((await testDb.atom.findUniqueOrThrow({ where: { id: 'syllable:yi1' } })).introducedById).toBeNull();
  expect((await testDb.atom.create({ data: { id: 'stroke:x', kind: 'stroke', track: 'hanzi', form: 'x', label: 'x' } })).rank).toBe(0);
});
```

- [ ] **Step 2: Run and confirm failure**

Run (test environment loaded): `pnpm --filter @app/api exec vitest run test/schema-content.test.ts`
Expected: FAIL (`Cannot find module '../src/atom-row.js'`).

- [ ] **Step 3: Add the columns**

In `apps/api/prisma/schema.prisma`, inside `model Atom` after `audioBasename String?`:

```prisma
  rank             Int     @default(0)
  introducedById   String?
  introducedBy     Atom?   @relation("introducer", fields: [introducedById], references: [id], onDelete: SetNull)
  introduces       Atom[]  @relation("introducer")
```

and add `@@index([rank])` next to the existing indexes.

Create `apps/api/prisma/migrations/20261018000000_atom_teaching_order/migration.sql`:

```sql
ALTER TABLE "Atom" ADD COLUMN "rank" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Atom" ADD COLUMN "introducedById" TEXT;
CREATE INDEX "Atom_rank_idx" ON "Atom"("rank");
ALTER TABLE "Atom" ADD CONSTRAINT "Atom_introducedById_fkey" FOREIGN KEY ("introducedById") REFERENCES "Atom"("id") ON DELETE SET NULL ON UPDATE CASCADE;
```

Apply it to the test database only, in a child shell so the parent environment keeps both URLs distinct:

```powershell
cmd /c "set ""DATABASE_URL=%TEST_DATABASE_URL%"" && pnpm --filter @app/api exec prisma migrate deploy"
pnpm --filter @app/api exec prisma generate
```

Expected: `Applying migration 20261018000000_atom_teaching_order` against the `_test` database.
Never run `migrate dev` here; the installed database is migrated only in Task 15.

- [ ] **Step 4: Strip internal columns before contract parsing**

Create `apps/api/src/atom-row.ts`:

```ts
/** Teaching-order columns are internal; published atom shapes stay unchanged. */
export function publicAtomFields(row: unknown): unknown {
  if (row === null || typeof row !== 'object') return row;
  const fields: Record<string, unknown> = { ...row };
  delete fields.rank;
  delete fields.introducedById;
  return fields;
}
```

Run `grep -rn "atomSchema.parse\|atomSummarySchema.parse" apps/api/src apps/api/test`.
Wrap every argument that is a Prisma `Atom` row (or a relation such as `rep.atom`) as `atomSchema.parse(publicAtomFields(row))` or `atomSummarySchema.parse(publicAtomFields(row))`; the strict schemas otherwise reject the new columns.
Known sites: `graph/routes.ts`, `graph/study-summary.ts`, `progress/progress-repo.ts`, `content-health/health-repo.ts`, `session/rep-service.ts`, `session/session-service.ts`, and the tests `full-corpus-journey.test.ts`, `prompt-builder.test.ts`, `writing-reference-repo.test.ts`.
Leave parses of hand-built objects unchanged.

- [ ] **Step 5: Run the API suite and typecheck**

Run: `pnpm typecheck` then `pnpm --filter @app/api test`.
Expected: PASS, except the content-pinned corpus assertions listed under Global constraints.

- [ ] **Step 6: Commit**

```bash
git add apps/api/prisma/schema.prisma apps/api/prisma/migrations/20261018000000_atom_teaching_order apps/api/src apps/api/test
git commit -m "feat(api): store atom teaching order"
```

---

### Task 9: Loader columns and progress reset

**Files:**
- Modify: `seeder/load.py`, `seeder/__main__.py`
- Test: `seeder/test/test_load.py`, `seeder/test/test_main.py`

- [ ] **Step 1: Write the failing tests**

Add to `LoadTests` in `seeder/test/test_load.py`:

```python
    def add_progress(self):
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        self.connection.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                'VALUES (%s,%s,%s,%s,%s,now())', ('state', 'learner', 'stroke:heng', 'write', 1))

    def test_ranks_and_introducers_are_stored(self):
        atoms = (
            SeedAtom('character:one', 'character', 'hanzi', '一', '一', rank=0,
                     stroke_paths=('M 0 0 L 1 0',), stroke_medians=(((0, 0), (1, 0)),)),
            SeedAtom('syllable:yi1', 'syllable', 'pinyin', 'yī', 'yī', pinyin='yi1', rank=1,
                     introduced_by='character:one'),
        )
        seed = ContentManifest({'test': 'source-hash'}, atoms, (), (), graph_digest(SeedGraph(atoms, ())))
        load_manifest(self.connection, seed)
        self.assertEqual(self.scalar('SELECT rank FROM "Atom" WHERE id=%s', ('syllable:yi1',)), 1)
        self.assertEqual(self.scalar('SELECT "introducedById" FROM "Atom" WHERE id=%s', ('syllable:yi1',)),
                         'character:one')

    def test_reset_progress_allows_replacing_studied_curriculum(self):
        load_manifest(self.connection, manifest())
        self.add_progress()
        result = load_manifest(self.connection, manifest(changed=True), reset_progress=True)
        self.assertTrue(result.progress_reset)
        self.assertEqual(self.scalar('SELECT count(*) FROM "ReviewState"'), 0)
        self.assertEqual(self.scalar('SELECT count(*) FROM "User"'), 1)
        self.assertEqual(self.scalar('SELECT form FROM "Atom" WHERE id=%s', ('character:one',)), '壹')

    def test_reset_flag_keeps_progress_when_graph_is_unchanged(self):
        load_manifest(self.connection, manifest())
        self.add_progress()
        result = load_manifest(self.connection, manifest(), reset_progress=True)
        self.assertFalse(result.progress_reset)
        self.assertEqual(self.scalar('SELECT count(*) FROM "ReviewState"'), 1)
```

In `seeder/test/test_main.py`, update any assertion on the `load_manifest` call to include `reset_progress=False`, and add a case showing `--reset-progress` passes `reset_progress=True`, following the file's existing mocking pattern.

- [ ] **Step 2: Run and confirm failure**

Run (test environment loaded): `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_load seeder.test.test_main -v`
Expected: FAIL on the missing `rank` and `introducedById` values, then with `unexpected keyword argument 'reset_progress'`.

- [ ] **Step 3: Store rank and introducer**

In `seeder/load.py` `_upsert_atoms`, replace the SQL with:

```python
        cursor.execute('''
            INSERT INTO "Atom" (id, kind, track, form, label, meaning, pinyin, mnemonic,
                                "strokePaths", "strokeMedians", rank)
            SELECT id, kind, track, form, label, meaning, pinyin, mnemonic,
                   stroke_paths, stroke_medians, COALESCE(rank, 0)
            FROM jsonb_to_recordset(%s::jsonb) AS item(
                id text, kind text, track text, form text, label text, meaning text,
                pinyin text, mnemonic text, stroke_paths jsonb, stroke_medians jsonb, rank integer)
            ON CONFLICT (id) DO UPDATE SET
                kind = EXCLUDED.kind, track = EXCLUDED.track, form = EXCLUDED.form,
                label = EXCLUDED.label, meaning = EXCLUDED.meaning,
                pinyin = EXCLUDED.pinyin, rank = EXCLUDED.rank,
                mnemonic = COALESCE(EXCLUDED.mnemonic, "Atom".mnemonic),
                "mnemonicReviewed" = CASE
                    WHEN EXCLUDED.mnemonic IS NOT NULL
                         AND EXCLUDED.mnemonic IS DISTINCT FROM "Atom".mnemonic
                    THEN false ELSE "Atom"."mnemonicReviewed" END,
                "strokePaths" = EXCLUDED."strokePaths",
                "strokeMedians" = EXCLUDED."strokeMedians"
        ''', (json.dumps(rows, ensure_ascii=False, allow_nan=False),))
```

Add below `_upsert_atoms`:

```python
def _update_introducers(cursor, manifest: ContentManifest) -> None:
    """Runs after every atom exists, so the self-referencing foreign key always resolves."""
    rows = [{'id': atom.id, 'introducedById': atom.introduced_by} for atom in manifest.atoms]
    for batch in _batches(rows):
        cursor.execute('''
            UPDATE "Atom" AS atom SET "introducedById" = item."introducedById"
            FROM jsonb_to_recordset(%s::jsonb) AS item(id text, "introducedById" text)
            WHERE atom.id = item.id AND atom."introducedById" IS DISTINCT FROM item."introducedById"
        ''', (json.dumps(batch, ensure_ascii=False),))
```

- [ ] **Step 4: Add the reset**

Add `progress_reset: bool` as the last field of `LoadResult`.
Add a keyword-only parameter `reset_progress: bool = False` to `load_manifest`, and set `progress_reset = False` before the transaction.
Inside `if changed:`, before the existing progress check, add:

```python
                if reset_progress:
                    cursor.execute('DELETE FROM "Rep"')
                    cursor.execute('DELETE FROM "Session"')
                    cursor.execute('DELETE FROM "ReviewState"')
                    progress_reset = True
```

Call `_update_introducers(cursor, manifest)` right after the second `if changed:` block (the one that deletes obsolete atoms and clears audio).
Return `LoadResult(manifest.digest, manifest.atom_count, manifest.edge_count, changed, len(audio.basenames) if audio else 0, progress_reset)`.
Update the docstring to: "Serialize with study transactions and never replace studied graph content unless reset_progress explicitly deletes it."

In `seeder/__main__.py`, add `seed.add_argument('--reset-progress', action='store_true', help='delete learner progress when the curriculum graph changes')`, pass `reset_progress=args.reset_progress` to `load_manifest`, and add `'progressReset': result.progress_reset` to the printed JSON.

- [ ] **Step 5: Run the loader and main suites**

Run (test environment loaded): `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest seeder.test.test_load seeder.test.test_main -v`
Expected: PASS, except `test_full_pinned_manifest_loads_with_declared_counts_and_digest` until Task 12.

- [ ] **Step 6: Commit**

```bash
git add seeder/load.py seeder/__main__.py seeder/test/test_load.py seeder/test/test_main.py
git commit -m "feat(seeder): load teaching order and allow explicit progress reset"
```

---

### Task 10: Queue by rank, sounds after characters

**Files:**
- Modify: `packages/domain/src/queue.ts:25-74`, `apps/api/src/graph/frontier-repo.ts`, `apps/api/src/session/session-service.ts:99-140`
- Test: `packages/domain/test/queue.test.ts`, `packages/domain/test/queue-budget.test.ts`, `apps/api/test/frontier-repo.test.ts`, `apps/api/test/teaching-order.test.ts` (new)

- [ ] **Step 1: Write the failing domain tests**

In `packages/domain/test/queue.test.ts`, change the helper to:

```ts
function frontier(atomId: string, rank: number, track: 'hanzi' | 'pinyin', introducedBy: string | null = null): FrontierItem {
  return { atomId, skill: 'recognize', rank, introducedBy, track, kind: 'component' };
}
```

Replace every inline `depth: n` in frontier literals with `rank: n, introducedBy: null`, import `orderNewItems` alongside `buildQueue`, and add:

```ts
describe('orderNewItems', () => {
  it('orders by rank, not by ID', () => {
    const items = [frontier('a', 2, 'hanzi'), frontier('b', 0, 'hanzi'), frontier('c', 1, 'hanzi')];
    expect(orderNewItems(items, new Set()).map((item) => item.atomId)).toEqual(['b', 'c', 'a']);
  });

  it('holds a sound back until its character has started', () => {
    const items = [frontier('stroke:horizontal', 0, 'hanzi'), frontier('final:i', 2, 'pinyin', 'character:yi')];
    expect(orderNewItems(items, new Set()).map((item) => item.atomId)).toEqual(['stroke:horizontal']);
    expect(orderNewItems(items, new Set(['character:yi'])).map((item) => item.atomId)).toEqual(['stroke:horizontal', 'final:i']);
  });

  it('applies the same rule inside buildQueue', () => {
    const queue = buildQueue({ now: NOW, due: [], frontier: [frontier('final:i', 0, 'pinyin', 'character:yi'), frontier('stroke:x', 1, 'hanzi')], newBudget: 8, overdueCap: 60 });
    expect(queue.map((item) => item.atomId)).toEqual(['stroke:x']);
  });
});
```

In `packages/domain/test/queue-budget.test.ts`, replace `depth` with `rank` and add `introducedBy: null` in frontier literals.

- [ ] **Step 2: Write the failing API tests**

Create `apps/api/test/teaching-order.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { startSession } from '../src/session/session-service.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-10-18T10:00:00.000Z');

describe('teaching order', () => {
  it('introduces new atoms by seeded rank, not by ID', async () => {
    await loadFixture(testDb);
    await testDb.atom.update({ where: { id: 'stroke:shu' }, data: { rank: 0 } });
    await testDb.atom.update({ where: { id: 'stroke:pie' }, data: { rank: 1 } });
    await testDb.atom.update({ where: { id: 'stroke:heng' }, data: { rank: 2 } });
    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const strokes = session.reps.filter((rep) => rep.atom.kind === 'stroke').map((rep) => rep.atom.id);
    expect([...new Set(strokes)]).toEqual(['stroke:shu', 'stroke:pie', 'stroke:heng']);
  });
});
```

In `apps/api/test/frontier-repo.test.ts`, replace `reports depth so shallower atoms can be introduced first` with:

```ts
  it('reports seeded rank and introducer', async () => {
    await loadFixture(testDb);
    await testDb.atom.update({ where: { id: 'stroke:pie' }, data: { rank: 7 } });
    await testDb.atom.update({ where: { id: 'initial:x' }, data: { introducedById: 'character:ming' } });
    const frontier = await loadFrontier(testDb, DEFAULT_USER_ID, NOW);
    expect(frontier.find((item) => item.atomId === 'stroke:pie')).toMatchObject({ rank: 7, introducedBy: null });
    expect(frontier.find((item) => item.atomId === 'initial:x')?.introducedBy).toBe('character:ming');
  });
```

- [ ] **Step 3: Run and confirm failure**

Run: `pnpm --filter @app/domain test`
Expected: FAIL (`orderNewItems` is not exported).
Run (test environment loaded): `pnpm --filter @app/api exec vitest run test/teaching-order.test.ts test/frontier-repo.test.ts`
Expected: FAIL (strokes come out as `stroke:heng`, `stroke:pie`, `stroke:shu`; `rank` is undefined).

- [ ] **Step 4: Implement the domain rule**

In `packages/domain/src/queue.ts`, replace `depth: number;` in `FrontierItem` with:

```ts
  rank: number;
  /** The character that introduces this sound; the pair waits until that character has started. */
  introducedBy: string | null;
```

Add `introduced?: ReadonlySet<string>;` to `QueueInput`.
Add above `buildQueue`:

```ts
/**
 * New pairs in seeded teaching order. A sound waits until the character that
 * introduces it has any review state, so characters come before their sounds.
 */
export function orderNewItems<T extends FrontierItem>(items: readonly T[], introduced: ReadonlySet<string>): T[] {
  return items
    .filter((item) => item.introducedBy === null || introduced.has(item.introducedBy))
    .slice()
    .sort((a, b) => a.rank - b.rank || a.atomId.localeCompare(b.atomId));
}
```

Change the `fresh` computation in `buildQueue` to:

```ts
  const fresh = orderNewItems(input.frontier.filter((item) => schedulable(item.skill)), input.introduced ?? new Set())
    .slice(0, Math.max(0, input.newBudget))
    .map((item) => ({ atomId: item.atomId, skill: item.skill, isNew: true }));
```

- [ ] **Step 5: Use rank in the frontier and the session**

In `apps/api/src/graph/frontier-repo.ts`, delete `depthOf` and the `memo` map, and push:

```ts
      out.push({
        atomId: atom.id,
        skill,
        rank: atom.rank,
        introducedBy: atom.introducedById,
        track,
        kind,
      });
```

Remove the now-unused `Graph` type import if the compiler reports it.

In `apps/api/src/session/session-service.ts`, import `orderNewItems` from `@app/domain`.
Add a sixth query to the `Promise.all` in `startSession` and destructure it as `introducedRows`:

```ts
      tx.reviewState.findMany({ where: { userId }, select: { atomId: true }, distinct: ['atomId'] }),
```

Then add `const introduced = new Set(introducedRows.map((row) => row.atomId));`, and replace the frontier selection and the `buildQueue` call with:

```ts
    const eligibleFrontier = await playableInOrder<FrontierItem>(orderNewItems(frontier
      .filter((item) => (capabilities.writing || item.skill !== 'write')
        && canPromptWithoutAudio(item.atomId, item.skill)
        && !offeredPairs.has(`${item.atomId}\u0000${item.skill}`)), introduced), newBudget);

    const selected = buildQueue({
      now,
      due: eligibleDue,
      frontier: eligibleFrontier,
      newBudget,
      overdueCap: DEFAULT_OVERDUE_CAP,
      introduced,
    });
```

Run `grep -rn "depth" apps/api/src packages/domain/src apps/web/src` and remove any remaining frontier depth reference.

- [ ] **Step 6: Run the suites**

Run: `pnpm --filter @app/domain test`, `pnpm typecheck`, then (test environment loaded) `pnpm --filter @app/api test`.
Expected: PASS, except the content-pinned corpus assertions.

- [ ] **Step 7: Commit**

```bash
git add packages/domain/src/queue.ts packages/domain/test apps/api/src/graph/frontier-repo.ts apps/api/src/session/session-service.ts apps/api/test/teaching-order.test.ts apps/api/test/frontier-repo.test.ts
git commit -m "feat(domain): order new items by rank and let sounds follow characters"
```

---

### Task 11: Sound on character pages and drills

**Files:**
- Create: `apps/web/src/sound-button.tsx`
- Modify: `apps/web/src/pages/atom-detail.tsx`, `apps/web/src/drills/recognition.tsx`
- Test: `apps/web/test/atom-detail.test.tsx`, `apps/web/test/drills.test.tsx`

- [ ] **Step 1: Write the failing tests**

Add to `apps/web/test/atom-detail.test.tsx`:

```tsx
it('links a character to its syllable and offers its sound', async () => {
  const sounded = { ...detail, atom: { ...atom, pinyin: 'ming2', audioBasename: 'clip' } };
  vi.stubGlobal('fetch', vi.fn(async () => json(sounded)));
  const { container } = renderDetail();
  expect(await screen.findByRole('heading', { name: 'Sound' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Syllable ming2' })).toHaveAttribute('href', '/atom/syllable%3Aming2');
  expect(screen.getByRole('button', { name: 'Play sound' })).toBeVisible();
  expect(container.querySelector('audio')).toHaveAttribute('src', '/media/character%3Aming');
});
```

Add to `apps/web/test/drills.test.tsx` (import `RecognitionDrill` from `../src/drills/recognition.js` where needed):

```tsx
it('offers the character sound only after answering', () => {
  const rep = { id: 'r1', position: 0, atom: { id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: '明', meaning: 'bright', pinyin: 'ming2', mnemonic: null, mnemonicReviewed: false, strokePaths: null, strokeMedians: null, audioBasename: 'clip' },
    audioUrl: '/media/character%3Aming', writing: null, skill: 'recognize', drill: 'recognize-choice', isNew: true, choices: [{ id: 'character:ming', label: 'bright' }], slots: [], candidates: [] } as unknown as RepView;
  const { rerender } = render(<RecognitionDrill rep={rep} disabled={false} answer={null} onAnswer={() => undefined} feedback={false} />);
  expect(screen.queryByRole('button', { name: 'Play sound' })).toBeNull();
  rerender(<RecognitionDrill rep={rep} disabled answer={{ kind: 'choice', choiceId: 'character:ming' }} onAnswer={() => undefined} feedback />);
  expect(screen.getByRole('button', { name: 'Play sound' })).toBeVisible();
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `pnpm --filter @app/web exec vitest run test/atom-detail.test.tsx test/drills.test.tsx`
Expected: FAIL (`Unable to find role="heading" and name "Sound"`).

- [ ] **Step 3: Add a shared play button**

Create `apps/web/src/sound-button.tsx`:

```tsx
import { useRef } from 'react';

/** Plays a same-origin media clip; the element never preloads. */
export function SoundButton({ src }: { src: string }): React.JSX.Element {
  const audio = useRef<HTMLAudioElement>(null);
  return <>
    <audio ref={audio} src={src} preload="none" />
    <button type="button" className="study-button" onClick={() => void audio.current?.play()}>Play sound</button>
  </>;
}
```

- [ ] **Step 4: Show the sound on the atom page**

In `apps/web/src/pages/atom-detail.tsx`, import `SoundButton` from `../sound-button.js` and insert after the `atom-meaning` paragraph:

```tsx
        {visible.detail.atom.kind === 'character' && visible.detail.atom.pinyin && <section className="atom-section"><h2>Sound</h2>
          <p><Link to={`/atom/${encodeURIComponent(`syllable:${visible.detail.atom.pinyin}`)}`}>Syllable {visible.detail.atom.pinyin}</Link></p>
          {visible.detail.atom.audioBasename && <SoundButton src={`/media/${encodeURIComponent(visible.detail.atom.id)}`} />}
        </section>}
```

The seeder maps every character to its syllable clip (`seeder/audio.py`), and Task 6 guarantees the syllable atom exists.

- [ ] **Step 5: Show the sound after a character recognition answer**

In `apps/web/src/drills/recognition.tsx`, import `SoundButton` from `../sound-button.js`, destructure `feedback` from props, and add after the `fieldset`:

```tsx
    {feedback && rep.atom.kind === 'character' && rep.audioUrl && <p className="recognition-sound"><SoundButton src={rep.audioUrl} /></p>}
```

Showing it only with feedback keeps the prompt unchanged and gives no hint before answering.

- [ ] **Step 6: Run the web suite and build**

Run: `pnpm --filter @app/web exec vitest run` then `pnpm --filter @app/web build`.
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/sound-button.tsx apps/web/src/pages/atom-detail.tsx apps/web/src/drills/recognition.tsx apps/web/test/atom-detail.test.tsx apps/web/test/drills.test.tsx
git commit -m "feat(web): link characters to their sound"
```

---

### Task 12: Corpus pins and end-to-end checks

**Files:**
- Modify: `seeder/test/test_load.py` (`test_full_pinned_manifest_loads_with_declared_counts_and_digest`), `apps/api/test/full-corpus-journey.test.ts`, `apps/api/test/progress-health-corpus.test.ts`, `apps/web/e2e/study.spec.ts`

- [ ] **Step 1: Print the new corpus numbers**

Run (test environment loaded): `uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m seeder.test.export_browser_fixture --audio-dir "$env:TEMP\plan7-corpus-audio"`
Expected: one JSON line with `digest`, `atoms`, `references`, and `audioMappings`.
Also record from the test database: `SELECT count(*) FROM "Composition"`, `SELECT count(*) FROM "Atom" WHERE "strokePaths" IS NOT NULL`, and `SELECT count(*) FROM "Atom" WHERE kind = 'stroke'`.

- [ ] **Step 2: Repin the seeder full-manifest test**

In `seeder/test/test_load.py`, replace 53, 2422, 6853, the digest `f795af16...`, and 1070 with the values from Step 1, and add:

```python
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom" WHERE id = %s', ('stroke:unknown',)), 0)
        self.assertEqual(self.scalar("SELECT count(*) FROM \"Atom\" WHERE id LIKE 'component:ids:%%'"), 0)
        self.assertEqual(self.scalar('SELECT count(DISTINCT rank) FROM "Atom"'),
                         self.scalar('SELECT count(*) FROM "Atom"'))
```

- [ ] **Step 3: Repin and extend the full-corpus journey**

In `apps/api/test/full-corpus-journey.test.ts`:
- Update the `toMatchObject` digest, atoms, references, and audio mappings, and the composition and writing-reference counts.
- Replace the `component:ids:` block with `expect(await testDb.atom.count({ where: { id: { startsWith: 'component:ids:' } } })).toBe(0);`.
- Change `expect(roots).toHaveLength(6)` to the stroke count from Step 1.
- Inside the day loop, right after `const session = await response.json() as SessionView;`, add:

```ts
      if (day === 0) expect(new Set(session.reps.map((rep) => rep.atom.kind))).toEqual(new Set(['stroke']));
      for (const rep of session.reps.filter((item) => item.isNew && item.atom.track === 'pinyin')) {
        const row = await testDb.atom.findUniqueOrThrow({ where: { id: rep.atom.id } });
        expect(row.introducedById, rep.atom.id).not.toBeNull();
        expect(await testDb.reviewState.count({ where: { userId: 'full-corpus', atomId: row.introducedById! } })).toBeGreaterThan(0);
      }
```

- [ ] **Step 4: Repin the progress and health corpus test**

In `apps/api/test/progress-health-corpus.test.ts`, replace both `2422` literals with the new atom count, keeping `Math.ceil(<count> / 50)` for the page count.

- [ ] **Step 5: Add the first-session browser check**

Add to `apps/web/e2e/study.spec.ts` (import `browserUserId` from `./server.js`):

```ts
test('a fresh learner starts with strokes, not sounds', async ({ page, db }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start session' }).click();
  await expect(page.getByRole('heading', { name: 'Session', exact: true })).toBeVisible();
  const session = await db.session.findFirstOrThrow({ where: { userId: browserUserId }, include: { reps: { include: { atom: true } } } });
  expect(new Set(session.reps.filter((rep) => rep.isNew).map((rep) => rep.atom.kind))).toEqual(new Set(['stroke']));
  await expect(page.getByText(/Identify this (canonical|representative) stroke/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
```

- [ ] **Step 6: Run the corpus suites**

Run sequentially (test environment loaded):
`uv run --python 3.12 --with psycopg[binary]==3.2.10 python -m unittest discover -s seeder/test`
`pnpm --filter @app/api test`
`cd apps/web; pnpm exec playwright test --output ../../artifacts/plan-7/playwright; cd ../..`
Expected: PASS on desktop and the 360-pixel mobile project.

- [ ] **Step 7: Commit**

```bash
git add seeder/test/test_load.py apps/api/test/full-corpus-journey.test.ts apps/api/test/progress-health-corpus.test.ts apps/web/e2e/study.spec.ts
git commit -m "test: repin the curriculum corpus and check the first session"
```

---

### Task 13: Documentation

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `AGENTS.md`, `docs/superpowers/specs/2026-10-18-v2-0-curriculum-quality-design.md`, `docs/HANDOVER.md`

- [ ] **Step 1: Record the implemented decisions in the spec**

Add a dated "Implementation notes (Plan 7)" section to the v2-0 spec stating:
- cnchar qualified (MIT, pinned commit, full coverage after host derivation plus two overrides), so the 8-family fallback was not built.
- Merged cnchar letters (横撇/横钩, 横折折/横折弯, 横折折折钩/横撇弯钩, 竖折撇/竖折折, 斜钩/卧钩) are single atoms labelled with both names, and cnchar's taxonomy is followed as-is (for example 九 uses 横斜钩).
- One-stroke components fold into their stroke atom.
- The stored column is `introducedById` (Prisma naming).
- The character sound appears on the atom page and after answering a character recognition drill.
- 个 is glossed by its classifier sense, not "individual".

- [ ] **Step 2: Update agent guidance**

In both `CLAUDE.md` and `AGENTS.md`, add to the invariants:
- "New atom-skill pairs are offered in seeded `Atom.rank` order; a pinyin pair with `introducedById` waits until that character has review state. The seeder owns the order (`seeder/order.py`)."
- "The seeder emits one atom per written form, no synthetic IDS nodes, named strokes from pinned cnchar data, and only syllables that characters use. Reseeding a changed graph that has progress requires `--reset-progress`."

- [ ] **Step 3: Update the README**

Add a "Curriculum order" subsection describing the bottom-up order, the two override files and their review rule, and the `--reset-progress` flag with the snapshot-first upgrade.

- [ ] **Step 4: Add the handover section**

Add a new top section "Plan 7 v2-0 curriculum quality (2026-10-18)" to `docs/HANDOVER.md` with the new counts, the review artifacts under `artifacts/plan-7/`, and the open installed-upgrade step.

- [ ] **Step 5: Commit**

```bash
git add README.md CLAUDE.md AGENTS.md docs/superpowers/specs/2026-10-18-v2-0-curriculum-quality-design.md docs/HANDOVER.md
git commit -m "docs: record v2-0 curriculum quality"
```

---

### Task 14: Gate, review, and pull request

- [ ] **Step 1: Run the full gate sequentially**

With the test environment loaded, run and log under `.superpowers/sdd/2026-10-18-plan-7-curriculum-quality/gates/`: `pnpm test`, `pnpm typecheck`, `pnpm --filter @app/web build`, the Python suite (`python -m unittest discover -s seeder/test`), and the full Playwright suite.
Expected: every gate exits 0.
Investigate any failure, including timeouts in untouched specs, before continuing.

- [ ] **Step 2: OCR delegate review**

Run `ocr delegate preview --from master --to HEAD --background-file <file>` with a background file under 8,000 characters that summarizes the spec and this plan, then `ocr delegate rule <paths>`.
Review every reviewable diff against its rules, and review the excluded test changes directly.
Fix confirmed High and Medium findings with regression proof and record them in the ledger.

- [ ] **Step 3: Haga reviews the curriculum artifacts**

Share `artifacts/plan-7/glosses.tsv` and `artifacts/plan-7/order-first-100.tsv` with Haga for a spot check; apply requested overrides and rerun the affected suites.

- [ ] **Step 4: Push and open the pull request after Haga authorizes it**

```bash
git push -u origin feat/v2-0-curriculum-quality
gh pr create --title "v2-0: curriculum quality" --body-file <summary file>
```

The body lists the counts before and after, the gate results, the review findings, and the reset requirement for the installed upgrade.
Merging needs Haga's authorization.

---

### Task 15: Installed upgrade with progress reset (needs Haga's authorization)

**Files:**
- Create (untracked): `artifacts/plan-7/installed/upgrade.ps1`, snapshots, and logs

- [ ] **Step 1: Prepare the upgrade script**

Copy `artifacts/plan-5/installed/upgrade.ps1` to `artifacts/plan-7/installed/upgrade.ps1`, change `$dir` to `artifacts\plan-7\installed`, read snapshots with `artifacts/plan-5/installed/main-snapshot.sql`, and change the seed step to:

```powershell
Invoke-Step 'seed with progress reset' { cmd /c "docker compose -f $compose --profile seed run --rm seeder python -m seeder seed --reset-progress > $dir\seed.log 2>&1" }
```

Replace the final "snapshot identical" comparison with a check that the after-state has one user and zero review states, sessions, and reps.

- [ ] **Step 2: Haga runs it**

After Haga confirms the before-snapshot may be discarded, ask Haga to run `! powershell -ExecutionPolicy Bypass -File artifacts/plan-7/installed/upgrade.ps1` from the repo root.

- [ ] **Step 3: Verify and smoke**

Check `seed.log` for `"progressReset": true` and the new atom count, then run the GET-only smoke (the `artifacts/plan-5/installed/nginx-smoke.mjs` pattern) against `http://127.0.0.1:5173`.
Confirm `/api/progress?state=all&limit=1` reports the new total and that the first frontier items are strokes.
Record the results in `docs/HANDOVER.md` on a follow-up docs branch.

---

### Task 16: Main readings and other readings (added 2026-10-18 after Haga's artifact review)

Haga chose: keep one main reading per character for drills and sound, and show the character's other dictionary readings with their meanings on the atom page.
Main readings: 调 tiao2 and 子 zi3 change; 便 bian4 and 干 gan4 stay.
Drilling every reading as its own item is deferred to v2-2 (words).

**Files:**
- Modify: `seeder/data/gloss-overrides.tsv`, `seeder/models.py` (`SeedAtom`), `seeder/glosses.py`, `seeder/hanzi.py`, `seeder/load.py`
- Create: `apps/api/prisma/migrations/20261018010000_atom_other_readings/migration.sql`
- Modify: `apps/api/prisma/schema.prisma`, `apps/api/src/atom-row.ts`, `apps/api/src/graph/routes.ts` (atom detail), `packages/contracts/src/api.ts` (`atomDetailSchema`), `apps/web/src/pages/atom-detail.tsx`
- Test: `seeder/test/test_glosses.py`, `seeder/test/test_hanzi.py`, `seeder/test/test_load.py`, `apps/api/test/routes.test.ts` (or the file that covers `GET /atoms/:id`), `apps/web/test/atom-detail.test.tsx`, plus digest repins

**Rules:**
- Replace the 调 and 子 override rows with `调<TAB>tiao2<TAB>to adjust; to mix (in 空调)<TAB>HSK uses 空调; diao4 is a later reading` and `子<TAB>zi3<TAB>child; son; (noun suffix, toneless in 孩子)<TAB>The character alone is zi3; zi5 only occurs inside words`.
- `other_readings` (seeder) / `otherReadings` (DB JSON column, nullable) is computed only for `character` atoms: every distinct lowercase CC-CEDICT reading of the character other than the main reading, normalized with `u:` to `v`, that `split_pinyin` accepts, and that has a non-weak gloss from entries of that exact reading only.
  Add `reading_gloss(entries, reading) -> str | None` to `seeder/glosses.py`, which applies the same SKIP and QUALIFIER rules as `choose_gloss` but never falls back to other readings.
  Each item is `(numbered, marked, meaning)`, where `marked` comes from `render_tone`; sort by numbered reading; cap at 6.
  `None` when there are none, so non-polyphones are unchanged.
- The field is part of the graph digest (it is a `SeedAtom` field) and is loaded by `_upsert_atoms` as JSON (`[{"pinyin","form","meaning"}]` or NULL).
- Migration: `ALTER TABLE "Atom" ADD COLUMN "otherReadings" JSONB;`, applied to the test database only, exactly as in Task 8 Step 3.
- `publicAtomFields` also drops `otherReadings`; the published `atomSchema` stays unchanged.
- Contract: `atomDetailSchema` gains `otherReadings: z.array(z.object({ pinyin: z.string().min(1), form: z.string().min(1), meaning: z.string().min(1) }).strict()).max(6).default([])`; the route fills it from the row (empty array when NULL).
- Web: inside the existing Sound section, when `otherReadings` is non-empty, render a heading "Other readings" and a list of `form - meaning` items (pinyin text, no new links); keep 44-pixel targets untouched (no new interactive elements) and no 360-pixel overflow (long meanings wrap).

**Tests (write first, see them fail):**
- `test_glosses`: `reading_gloss` returns the exact-reading sense and `None` when that reading has only skipped senses or no entry.
- `test_hanzi` pinned: 长 main `chang2` with an other reading `zhang3`; 调 main `tiao2` with `diao4` among other readings; 子 main `zi3`; 我 has `other_readings is None`; every other-reading meaning is non-empty and every reading passes `split_pinyin`.
- `test_load`: a manifest atom with other readings stores the JSON and a later load with `None` clears it.
- API: `GET /atoms/:id` returns `otherReadings` for a character with the column set and `[]` otherwise.
- Web: the atom page lists "Other readings" with `zhǎng - chief`-style items for a fixture detail, and shows nothing extra when the list is empty.

**Verification:** repin digests and counts everywhere (seeder non-DB tests, `test_load`, `full-corpus-journey.test.ts`; counts should not change), regenerate both `artifacts/plan-7` reports, update README/HANDOVER/spec notes (digest, the readings decision, the other-readings display), then run the full gate script.

**Commits:** `feat(seeder): record other readings and settle main readings`, `feat(api): expose other readings on atom detail`, `feat(web): show other readings on the atom page`, `docs: record the readings decision`.
