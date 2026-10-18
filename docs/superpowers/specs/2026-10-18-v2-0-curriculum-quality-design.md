# v2-0 Curriculum Quality Design

Date: 2026-10-18
Status: approved in brainstorming on 2026-10-18.
Parent: `2026-10-17-v2-roadmap-design.md` (v2-0 runs before v2-1 hosting).

## Problem

Haga asked to see the installed curriculum before hosting it.
On 2026-10-18 all 2,422 atoms were read through the installed API's read-only `/progress` routes (digest `f795af16...`).

| Track | Kind | Count |
|---|---|---|
| hanzi | stroke | 6 |
| hanzi | component | 462 |
| hanzi | character (HSK 1-3) | 655 |
| pinyin | initial | 22 |
| pinyin | final | 37 |
| pinyin | tone | 5 |
| pinyin | syllable | 1,235 |

Observed defects:

1. New items are ordered by depth and then by atom ID string (`packages/domain/src/queue.ts:69`, `apps/api/src/session/session-service.ts:132`).
   Every depth-0 atom is unlocked at the start, so a fresh learner gets only pinyin finals for about five days (`final:a` to `final:ün`), then initials, then strokes, then tones.
   The first character and the first syllables arrive around day 10-12.
2. The HSK 1-3 list in `seeder/data/hsk-1-3-characters.txt` is alphabetical by pinyin within each level, so it is not a teaching order either.
3. Only 6 stroke atoms exist; `stroke:unknown` ("Unnamed stroke") fills 1,040 stroke slots, while `horizontal` fills 346.
   Common strokes such as 捺, 提, hooks, and most turns have no atom (`seeder/strokes.py` geometry fallback, v1 risk 1).
4. 207 of 655 characters show a weak first CC-CEDICT sense, for example 三 "surname San", 也 "surname Ye", 万 "used in 万俟", 个 "used in 自个儿", 书 "abbr. for 书经".
   The gloss often comes from an entry whose reading differs from the atom's reading.
5. 132 forms exist both as a `component` atom and as a `character` atom (一, 人, 你, 中, ...), so the learner masters them twice.
6. 47 components are synthetic nested IDS nodes such as ⿱⺍冖 or ⿱匕匕, which have no meaning to a learner.
   5 real components have no meaning.
7. Characters are not linked to their syllables.
8. Only 467 of 1,235 syllables match the reading of any character in the graph.

## Decisions

| Question | Decision |
|---|---|
| Direction | Hanzi first and bottom-up: strokes, then components, then characters |
| Sound gate | No gate; a character never waits for its syllable, but the syllable is linked and shown |
| Stroke detail | Full named set (about 25-30) from a licensed stroke-name dataset; fall back to the 8 basic families from geometry if none qualifies |
| Existing progress | Reset to fresh at the upgrade, after a snapshot |

## Content changes (seeder)

### Strokes

- The v2-0 plan first verifies a per-character stroke-name dataset against Make Me a Hanzi stroke order: license compatible with the repo, coverage of every graph form, and stroke count agreement.
  cnchar's stroke-order data is the first candidate; its license is unverified.
- If a dataset qualifies, stroke names come from it and the geometry classifier only cross-checks; disagreements become diagnostics.
- Otherwise, geometry classifies every stroke into the 8 basic families: 点 dot, 横 horizontal, 竖 vertical, 撇 left-falling, 捺 right-falling, 提 rising, 折 turn, 钩 hook.
- Either way, no `stroke:unknown` atom remains, and a committed hand-labelled sample with measured accuracy guards the labels.
- Stroke atom IDs use stable ASCII names, for example `stroke:horizontal-turn-hook`; labels show the Chinese name and an English gloss.

### Components

- One atom per written form.
  A form that is an HSK 1-3 target is a `character`; any other form is a `component`.
  Every edge points to that single atom.
- Synthetic nested IDS nodes are flattened.
  The parent links directly to the leaf pieces in reading order, and each edge keeps the leaf's position for the assemble drill.
  The plan checks how the assemble drill and writing references use `layout` before choosing the position encoding.
- Components without a meaning get one from a committed, reviewed override file.

### Meanings and readings

- A character's reading stays the first Make Me a Hanzi reading unless the override file says otherwise.
- The gloss comes from the CC-CEDICT entry whose reading matches the atom's reading.
  Lowercase-pinyin entries win over capitalised (proper-noun) entries.
- Senses starting with "surname", "used in", "variant of", "old variant of", "abbr.", or "see " are skipped when another sense exists.
- Residual cases go into the same override file; each override records the character, reading, gloss, and reason.
- Content Health flags any remaining gloss that matches a skipped pattern.

### Syllables

- Keep only syllables used by some character reading in the graph, and only the initials, finals, and tones those syllables need.
- Audio is rendered only for kept syllables.
- The atom detail page and the character drills show and play the character's syllable; there is no unlock edge between them.

## Teaching order

### Character order

- Levels in order: HSK 1, then 2, then 3.
- Within a level, repeatedly choose the character needing the fewest atoms not yet introduced; ties go to fewer strokes, then list order.
- No new data source is needed.

### Atom rank

- Walk characters in that order; for each, walk its parts depth-first so that strokes come before components and components before the character.
- Each atom's `rank` is the position at which it is first reached.
- Each pinyin atom's `introducedBy` is the first-ranked character that uses its syllable; initials, finals, and tones take the `introducedBy` of the first syllable that uses them.

### Queue

- New items sort by `rank`, then atom ID, in both `buildQueue` and the session service, replacing depth ordering.
- The unlock rule still decides eligibility; rank only orders eligible items.
- A pinyin atom with `introducedBy` is offered as new only after that character has any review state.
  This is a queue rule, not an unlock edge.
- Expected start, assuming daily study and passed answers: day 1 strokes 横 竖 撇 捺 (recognize and write); day 2-3 一 二 三 十 人 八 and then their syllables; afterwards characters and their sounds alternate as the graph climbs through components.

## Schema and contracts

- A migration adds `Atom.rank Int` and `Atom.introducedBy String?` (a foreign key to `Atom.id`).
- API response shapes stay the same.
- The v1 claim that later tracks need no schema change does not hold for ordering; this migration is the deliberate exception.

## Progress reset and upgrade

- The loader gains an explicit `--reset-progress` flag that deletes the learner's review states, sessions, and reps inside the seed transaction and keeps the user row.
- Without the flag, the loader keeps refusing when learner progress exists and graph IDs change.
- Installed upgrade: snapshot learner rows, rebuild `api`, `web`, and `seeder`, migrate, seed with `--reset-progress`, verify counts and invariants, then run the GET-only smoke.
  It runs only with Haga's authorization.

## Testing

- Seeder:
  - The golden twenty-character sample is regenerated and reviewed.
  - Invariant tests: no `stroke:unknown`, no `⿰`-`⿻` forms, one atom per form, every syllable used by some character, every pinyin atom has `introducedBy`, and ranks are unique and dense.
  - Gloss tests for known cases: 三 three, 也 also, 万 ten thousand, 个 individual.
  - A stroke-label accuracy test against the hand-labelled sample.
- Domain: queue tests for rank ordering and for holding back pinyin items until their introducing character has review state.
- API: the real-corpus test asserts the invariants and that a fresh learner's first new items are strokes used by the first characters.
- Playwright: a fresh learner's first session shows stroke drills and no initial or final.
- Gate: `pnpm test`, `pnpm typecheck`, web build, full Playwright, Python seeder suite, sequentially, then OCR delegate review including tests.

## Risks

| Risk | Mitigation |
|---|---|
| No stroke-name dataset passes license or coverage checks | Fall back to the 8 basic families from geometry, proven by the labelled sample |
| Flattening changes assemble or writing-reference behavior | Check `layout` consumers first and cover them with tests |
| Greedy order produces an odd sequence | Review the first 100 ranked characters in the plan's verification artifact |
| Override file grows large | Keep rules first; overrides only for residuals, each with a reason |

## Out of scope

- Words, grammar, passages, new graders, and hosting (v2-1 to v2-6).
- Frequency-based ordering from an external list.

## Implementation notes (Plan 7, 2026-10-18)

- cnchar qualified: MIT license, pinned commit `b8397db3e08e88ebbf8acf92b5cbab1a7e4c1550`.
  Terminal forms missing from cnchar are named from host characters via Make Me a Hanzi `matches` (majority vote; ties need an override).
  Two stroke-name overrides (無 `sjjffffjdkkk`, 氺 `gkisk`) give full coverage, so the 8-family fallback was not built.
- The geometry cross-check runs only for letters with a geometry family.
  Three `stroke-name-mismatch` diagnostics remain (冉, 罒, 辶).
- Merged cnchar letters (横撇/横钩, 横折折/横折弯, 横折折折钩/横撇弯钩, 竖折撇/竖折折, 斜钩/卧钩) are single atoms labelled with both names.
  cnchar's taxonomy is followed as-is (for example 九 uses 横斜钩).
- One-stroke components (丨 丶 丿 乙 乚 乛 亅) fold into their stroke atom.
- In flattened IDS, each leaf keeps its own operator's layout.
  The assemble drill labels structural slot sets by position ("Part N") when they are mixed or have more than 3 slots.
  Pinyin slots keep Initial/Final/Tone, and the enclosure note shows when any slot is an enclosure.
- The override files are reviewed project data and are not recorded in `source_hashes`; their effect is in the graph digest.
  The gloss overrides have 236 rows and 12 reading overrides after Task 16, with 0 weak-gloss diagnostics.
- 个 is glossed by its classifier sense, not "individual".
- The stored column is `introducedById` (Prisma naming); API atom shapes are unchanged through `publicAtomFields` in `apps/api/src/atom-row.ts`.
- The character sound appears on the atom page (a Sound section with a syllable link and Play) and after answering a character recognition drill.
- Result: digest `f223ba2f747a6f1b884a3aa033aea670786a356f8668bdb5367260772ee37831`, 1,482 atoms, 4,056 edges, 24 writing references, 1,182 audio mappings after Task 16 (Task 12 had `5c2a2777aaa0eeec2b06ccee2bec6a27306300d86ff6fab0dc5b1c2fb5382716` with 1,483 atoms and 4,059 edges; previously 2,422 atoms and 6,853 edges).
  The first syllable is yi1 (rank 5), introduced by 一, and build time grew by about 0.5 s.
  Each syllable is introduced by the first-ranked character that reads it, including a character first ranked as a part of another character.
- Readings decision (Task 16, after Haga's artifact review): each character keeps one main reading for drills and sound.
  调 is tiao2 (HSK uses 空调) and 子 is zi3 (zi5 only occurs inside words); 便 bian4 and 干 gan4 stay.
  The atom page shows up to six other dictionary readings with their own meanings in the Sound section; they are part of the graph digest, stored in `Atom.otherReadings`, and never drilled.
  Drilling every reading as its own item is deferred to v2-2 (words).

