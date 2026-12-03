# HSK 3.0 Levels 1-3 coverage baseline

Haga selected a course through Level 3 on 2026-11-18.
The course uses the HSK 3.0 syllabus, the same exam series as the existing recognition character seed.
First Numbers is implemented in the pilot.
The [Introductions chapter](2026-11-18-hsk-1-introductions.md) adds preview lessons in contextual listening and reading.
The [Notice Board chapter](2026-11-18-hsk-1-notice-board.md) assesses the day and hour, then combines the hour and venue in announcements and posted schedules.
The [Supply Stall chapter](2026-11-19-hsk-1-supply-stall.md) assesses quantity for books and pens, then item identity and size for schoolbags and cups.
The [Weather Pavilion chapter](2026-11-19-hsk-1-weather-pavilion.md) adds hot and cold forecasts, then a weather question and rain-or-snow forecasts, reusing day and time words from Notice Board.
The [Village Gate chapter](2026-11-19-hsk-1-village-gate.md) adds spoken locations and directional signs, then spoken place preferences and written place descriptions for the shop, restaurant and cinema.
The [Welcome Pavilion chapter](2026-11-19-hsk-1-welcome-pavilion.md) adds greetings and polite replies to a visitor, then polite phone requests and everyday feelings in speech and short guest notes.
The [Tea House chapter](2026-11-19-hsk-1-tea-house.md) assesses a guest's spoken food and drink preferences and tray items, then adds cooking exchanges and daily breakfast, lunch and dinner plans in speech and print.
The [Village Station chapter](2026-11-20-hsk-1-village-station.md) assesses spoken travel legs and departure hours, then adds asking how a friend gets somewhere and matching transport modes to destinations in speech and on a travel board.
The [Market chapter](2026-11-20-hsk-1-market.md) assesses listening for a product's price and reading shelf labels, then adds stock inquiries, spoken purchase intentions and reading stock and price evaluations on a store board.
The [Clinic chapter](2026-11-20-hsk-1-clinic.md) assesses a speaker's wish when ill and adds reassurance, medical advice and visit offers in speech and supplementary care notes.
The [Garden chapter](2026-11-20-hsk-1-garden.md) assesses family leisure preferences and activity times and places, then adds weekend invitations and evaluations (好看, 好听, 好玩儿) in speech and written Sunday plans.
The [Classroom chapter](2026-11-21-hsk-1-classroom.md) assesses hearing classes by time of day and reading a weekly timetable, then adds school levels (小学, 中学, 大学) and Chinese study skills (说汉语, 读汉字, 写汉字) in speech and on a study board.
The [School Yard chapter](2026-11-21-hsk-1-school-yard.md) assesses listening for a particular person's after-class plan and reading an activity on the matching student card, then adds school room furnishings (房间, 桌子, 椅子) and daily campus routines (早上, 中午, 下课) in speech and on a routine board.
The [Workshop chapter](2026-11-21-hsk-1-workshop.md) assesses hearing where one parent works and reading family work shifts.
The [Festival Kitchen chapter](2026-11-21-hsk-1-festival-kitchen.md) assesses traditional food preferences by ear and dish and drink pairings on a menu.
Sixteen playable chapters cover parts of all 15 Level 1 task groups. [HSK 1 chapter map](2026-11-18-hsk-1-chapter-map.md)

## Source

Use the [official Chinese Test Service syllabus](https://www.chinesetest.cn/syllabus) and its [linked PDF](https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf).
The PDF retrieved on 2026-11-18 has SHA-256 `d8b6646599bc9a0c9616a4cb06d4b37461f8792f70a3171016d00fcd8eda09ad`.
Run `uv run --with pymupdf==1.28.2 python -m seeder.test.hsk_syllabus_report path/to/hsk-syllabus.pdf` from the repository root to reproduce the source checks.
Page numbers below are one-based PDF pages, with printed page numbers three lower.
This PDF has a different hash from the [original character-source pin](../../seeder/SOURCES.md), and its 655 recognition entries match the existing seed in both identity and order.
Keep the original seed pin and IDs to preserve graph provenance and learner progress.

| Requirement | HSK 1 | HSK 2 | HSK 3 |
| --- | --- | --- | --- |
| Task groups | 15 (pp. 5-8) | 17 (pp. 9-13) | 22 (pp. 14-20) |
| Topics | pp. 59-60 | pp. 61-62 | pp. 63-65 |
| New vocabulary entries | 300, rows 1-300 | 200, rows 301-500 | 500, rows 501-1000 |
| Cumulative vocabulary entries | 300 | 500 | 1,000 |
| Grammar | pp. 386-388 | pp. 389-391 | pp. 392-394 |
| New recognition characters | 246 (pp. 356-357) | 125 (p. 358) | 284 (pp. 359-360) |
| Writing characters | 100 shared with Level 2 (p. 377) | Shared list (p. 377) | 150 additional (p. 378), 250 cumulative |

The 1,000 vocabulary rows occupy PDF pages 80-104.
Numbered entries keep their primary level and sense or usage labels.
Later-level senses on an earlier row need their own mapping, so 1,000 rows is a baseline for inventory, not a count of assessed skills.
Writing-list membership is separate from the assessment format for each level.
Follow the official HSK 3.0 sample papers when selecting the skills, interaction formats, pacing, and speaking component for each mock.

## Coverage progress

The [Level 1 descriptor audit](2026-11-22-hsk-1-task-descriptors.md) maps all 59 syllabus bullets to existing lesson evidence and open work.
The [Level 1 vocabulary inventory](2026-11-21-hsk-1-vocabulary.csv) lists all 300 source rows, readings, page numbers and matching lesson references.
All 300 of 300 Level 1 vocabulary rows now match the written form of an isolated word card or a First Numbers word across 41 curated lessons (19 landmarks, including the unseen four-choice `hsk1-mock-1-1` integrated mock at Region 5 Mastery Hall) in Regions 1 through 5.
An individual word card establishes teaching evidence only, and each lesson pairs its taught vocabulary with contextual dialogue, supported practice, independent listening and reading quizzes, targeted correction, and spaced review.
To reproduce the CSV, run the source-check command above with `--level-one-vocabulary` and capture UTF-8 standard output.

| Requirement | Evidence today | Work remaining |
| --- | --- | --- |
| Recognition characters | 655 of 655 seeded in verified order. | Teach them in context and associate them with authored learner outcomes and review. |
| Writing characters | All 250 occur in the recognition corpus. | Verify geometry per target and author writing objectives and graded attempts. |
| Vocabulary | First Numbers teaches three number words. The contextual chapters map their vocabulary to syllabus rows, including family workplaces, after-class activities and traditional food. | Track all 1,000 entries and required senses by level, including reuse in context. |
| Grammar, tasks, topics | All 15 Level 1 task groups have partial coverage in the chapter map. | Complete row- and descriptor-level mappings and author lessons and assessments for every required outcome. |
| Contextual listening and reading | Fifteen contextual chapters independently assess listening and reading, with correction and spaced review for each. | Review pronunciation with a Mandarin speaker and address the remaining descriptors in each task group. |
| Speaking and integrated mocks | Introductions offers private speaking practice and has a draft rubric. | Verify scoring for required formats and build fresh level mocks from the HSK 3.0 samples. |

### First Numbers evidence

The [pilot catalog](../../apps/api/src/lesson/pilot.ts) teaches and tests isolated quantity, recognition, and handwriting.
It lays groundwork for Level 1 tasks involving numbers and quantities, including basic item information on PDF page 5.
Count curriculum coverage at the skill level.
The pilot's nine assessed pairs do not satisfy a contextual exchange, grammar pattern, or speaking objective.

| Word | Vocabulary row | Recognition row | Writing row |
| --- | --- | --- | --- |
| 一 | 254 | Level 1 row 212 | Shared row 88 |
| 二 | 49 | Level 1 row 43 | Shared row 18 |
| 三 | 173 | Level 1 row 147 | Shared row 59 |

## How coverage is counted

Record each syllabus requirement with a stable source reference scoped to this PDF, such as `vocab:254`, `recognition:1:212`, or `writing:1-2:88`.
Use the PDF page, heading or table row, and a local qualifier for task descriptors, topics, grammar, and later-level senses.
Give each app objective its own stable ID and record which requirements it supports.
Track separate evidence for teaching, supported practice, independent assessment, correction, and later review.
Keep missing evidence visible as incomplete.
Before a level is marked complete, verify full coverage, earlier-level retention, media availability, original assessments with unseen items, and Mandarin-speaker review of learner-facing content.
