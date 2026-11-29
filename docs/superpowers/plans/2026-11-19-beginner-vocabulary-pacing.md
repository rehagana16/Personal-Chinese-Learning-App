# Map-Based Mandarin Adventure and Beginner Vocabulary Plan

> **For agentic workers:** Use `superpowers:executing-plans` when implementing the numbered tasks.

**Goal:** Let learners travel through a continuous village map, learn words from objects and people, practice at the same location, and pass a quiz to travel onward.

**Architecture:** The map owns location and navigation, the lesson runner owns the current activity, and the server owns eligibility, grading, and saved progress.
Author vocabulary and its first use in versioned lessons and bind the actions available at each step to visible objects and equivalent HTML controls.

**Tech stack:** Fastify, Prisma, Zod, React, Three.js, Blender Python, Playwright, and the existing Python audio pipeline.

**Spec:** [Guided Mandarin adventure rebuild](../specs/2026-11-18-guided-mandarin-adventure-rebuild-design.md) and [HSK 1-3 rollout](2026-11-18-guided-mandarin-adventure-hsk-1-3.md).

The village shares one renderer across learner routes.
Introductions and Notice Board have vocabulary-first second editions.
Supply Stall and [Weather Pavilion](../../curriculum/2026-11-19-hsk-1-weather-pavilion.md) bring the map to seven stops, with object-based learning, supported choices, independent quizzes, correction, and separate listening and reading reviews.
[Village Gate](../../curriculum/2026-11-19-hsk-1-village-gate.md) adds an eighth stop where the learner hears six words in pairs before using a guide and a directional sign.
[Welcome Pavilion](../../curriculum/2026-11-19-hsk-1-welcome-pavilion.md) adds a ninth stop with two speaking figures, a sealed message, six phrases taught in pairs, and separate listening and reading reviews.
[Tea House](../../curriculum/2026-11-19-hsk-1-tea-house.md) adds a tenth stop where learners hear words in pairs, select a physical tray and use the same counter to fill a written slip.
[Village Station](../../curriculum/2026-11-20-hsk-1-village-station.md) adds the eleventh stop with selectable vehicles, paper tickets and a departure board with three clocks.
[Market](../../curriculum/2026-11-20-hsk-1-market.md) adds the twelfth stop with three selectable products, three numbered price tiles and a shelf label card.
[Clinic](../../curriculum/2026-11-20-hsk-1-clinic.md) adds the thirteenth stop, with a doctor, bed and water glass for answering a patient and a clipboard for reading their plan.
[Garden](../../curriculum/2026-11-20-hsk-1-garden.md) adds the fourteenth stop, with three selectable hobby objects and a program that requires matching time and place.
[Classroom](../../curriculum/2026-11-21-hsk-1-classroom.md) adds the fifteenth stop, where the learner selects subject desks by ear and uses weekday and time to read a chalkboard timetable.
[School Yard](../../curriculum/2026-11-21-hsk-1-school-yard.md) adds the sixteenth stop, with 13 spoken chunks in seven steps before learners follow an after-class plan and open three student cards.
[Workshop](../../curriculum/2026-11-21-hsk-1-workshop.md) adds the seventeenth stop, with three model buildings, a shift board and seven pairs of words before the dialogue.
[Festival Kitchen](../../curriculum/2026-11-21-hsk-1-festival-kitchen.md) adds the eighteenth stop, with tappable dishes, spoken food preferences and a menu.
Village School now also offers an age exchange from its existing map pin, with ten taught words, a desk card, slow listening and two review objectives.
After ages, learners meet an exchange student and identify a nationality by ear and on a desk card.
Village School adds spoken family introductions and a written family note on the desk after nationality.
Notice Board now offers a second activity on the same map pin.
Learners hear six pairs of words, open the physical board and identify both time and place in announcements and notices.
Supply Stall now also has a shelf with four selectable models for listening to size requests and matching shelf labels.
Weather Pavilion now also has a rain-and-snow stand with four selectable forecast plaques, a weather question, spoken reports and written forecast slips.
Village Gate now also has a neighborhood stand with shop, restaurant and cinema models for spoken preferences and written place descriptions.
Welcome Pavilion now also has a guest desk with a telephone, happy plaque, busy ledger stack and guest note for polite phone requests and everyday feelings.
Tea House now also has a daily meals table with breakfast, lunch and dinner models and a meal plan card for cooking exchanges and three-meal reading.
Village Station now also has a route display with school, hospital and home models and a travel board for asking how friends travel and matching modes to destinations.
Market now also has a shopping stall with clothes, fruit and mobile phone models and a store board for stock inquiries, price evaluations and purchase intentions.
Clinic now also has a care table with a medical kit, evening pillow, water pitcher and care note for medical advice, reassurance and visiting a sick friend.
Garden now also has a weekend plans bench with a film reel, gramophone, garden kite and Sunday invitation card for leisure plans and evaluations.
Classroom now also has a study profile stand with elementary, middle and university halls and a study board for student identity and Chinese study skills.
School Yard now also has a campus routine stand with a study desk, pair of chairs, question lectern and routine board for school rooms and daily routines.
The [descriptor audit](../../curriculum/2026-11-22-hsk-1-task-descriptors.md) proposes extending Workshop with occupations, daily work schedules and workplace preferences next.
The comparison below records the starting point before this increment.
See the [latest handover](../../HANDOVER.md) for the playable preview, desktop and mobile checks, and the next HSK 1 destination.

## November 19 starting point and intended changes

| Area | November 18 plan | Verified implementation | Change or remaining work |
| --- | --- | --- | --- |
| Adventure | Guided movement between authored scenes. | Five stops have map pins. Lanterns already respond to direct touches. Lesson and practice routes each mount a village view, with most activities in a separate panel. | Keep the village in view across travel, turn landmarks into entry points and props into lesson controls, and reach Notebook and due review from the map. |
| Beginner sequence | Each chapter has prerequisites, teaching, supported practice, independent assessment, correction, and review. | First Numbers teaches isolated items before its group quizzes. Introductions and Notice Board open with full dialogues. | Define prerequisites at word and skill level, teach up to two new chunks per screen, and introduce the full exchange after its required chunks. |
| Listening and reading | Slow dialogue, contextual practice, and fresh prompts. | Native number recordings and synthesized contextual previews use 0.65x pitch-preserving playback. Notice Board exposes both full lines and English on the first step and uses 今天 in listening practice before a dedicated teaching step. | Add verified word-level replay, explicitly teach listening contrasts, and fade written help before independent assessment. |
| Writing and speaking | Handwriting in the pilot, with speaking assessment planned for contextual lessons. | Authored handwriting has a learner-scored model comparison in practice, quizzes, and correction. Private speaking uses model-and-repeat. | Document writing self-check as completed. Keep scored speaking and Mandarin-speaker review in release work. |
| Progress and notebook | Resume saved sessions, grade and unlock on the server, retain FSRS, and build a learner notebook. | Versioned Session and Rep data, targeted correction, contextual review, and the existing graph-based Notebook route are in place. | Handle version changes without shifting saved steps. Provide lesson-level vocabulary help now, then extend Notebook lookup and history. |
| HSK completeness | Finish Level 1, then Level 2 and Level 3 with coverage inventories and mocks. | The pinned inventory records 655 seeded recognition characters. Three early HSK 1 chapters are playable, with the two contextual chapters covering parts of their task groups. | Validate taught and assessed coverage before authoring more destinations. Complete Level 1 and its mock before scaling to Levels 2 and 3. |

### Confirmed first exposures

- Notice Board is map stop five, labeled HSK 1 Chapter 3 in the catalog, and the open lesson is **Find the class time**.
- Version 1 starts at step `listen`, with 明天几点上课？ and 明天下午三点上课。, zero vocabulary references, and an instruction to find 明天, 下午, and 三点.
- The worked example shows the notice and mentions 两点, then supported listening uses 今天 in the audio, supported reading uses 两点 on a notice, and the written quiz uses 今天 with the same time pattern.
- Correction explicitly contrasts 今天 and 明天 after a listening miss, while later review uses new combinations of day and hour.
- Introductions shows its dialogue before teaching the name label on a student card, and some listening choices require matching unfamiliar names in Hanzi.
- Check name identification and written name recognition separately so the listening task can measure hearing without depending on unfamiliar name characters.

Source locations are [Notice Board](../../../apps/api/src/lesson/notice-board.ts), [Introductions](../../../apps/api/src/lesson/introductions.ts), [catalog and version lookup](../../../apps/api/src/lesson/catalog.ts), and [lesson renderer](../../../apps/web/src/pages/lesson.tsx).

## How a learner travels through the map

The first visit opens at the lanterns with one visible action to hear a number.
A returning learner opens at the active stop with an action to resume the exact saved step, including a pending review in the Practice Courtyard.
Selecting a landmark focuses the camera and shows its name, learning objective, and available action.
Learners can inspect locked landmarks, see their actual prerequisite, and return to the current stop in one action.
Travel is guided by landmark selection, with immediate camera changes under reduced motion.

At the Notice Board, tap the calendar to hear 今天 and 明天, set the clock to 两点, and tap the bell to hear when class starts.
During practice, listen to an announcement, select a day and hour on those objects, and check the choice.
During the quiz, hear a fresh announcement or read a fresh notice and use the available choices independently.
A miss brings the learner back to the relevant calendar or clock for correction.
A pass marks the trail and offers travel when the catalog lists an available next destination.
At the last authored stop, offer the completed result, Notebook, and eligible practice.

## Map implementation milestones

Deliver M1 alongside the existing lessons, then M2 with the vocabulary and saved-session tasks below.
Expand to Supply Stall and subsequent HSK destinations after this journey passes on desktop and mobile.

### M1. Make the village the learner shell

- [x] Share the village view across Adventure, lesson, practice, and Notebook routes using the learner layout in `apps/web/src/app.tsx`, preserving direct lesson and Notebook links, reload, and browser Back.
- [x] Extend `apps/web/src/village-world.tsx` and `village-renderer.ts` to focus the camera on the selected location within the loaded scene and to restore an overview when the learner returns to the trail.
- [x] In `apps/web/src/adventure-map.tsx`, replace the index-based landmark, location, and anchor arrays with a mapping keyed by the stable lesson ID, and use it for lesson camera selection too.
- [x] Show unmet prerequisites from authored lesson relationships in the catalog view, including after catalog reordering.
- [x] Make both a landmark and its keyboard-focusable label select the same destination, and reuse the existing start, resume, or result action for the selected stop.
- [ ] Put the Notebook at a study desk and due review and adaptive study in the Practice Courtyard, with a direct return to the active stop and a visible resume action for an existing session.
- [x] Treat exploration and Notebook lookup as navigation only, and submit answers and start sessions only through the existing explicit learner actions.

### M2. Complete the Notice Board journey, then extend it to other stops

- [x] Extend `art/blender/build-lantern-courtyard.py` with named calendar, clock, and bell objects and anchors, and verify their names in the exported GLB.
- [x] Extend the existing lantern picking path to active scene objects, and route object selection and its accessible HTML equivalent to the same lesson handler exactly once.
- [x] Limit available actions by phase and use the current question's choices during assessment, with equivalent labels and feedback on the scene and in the keyboard controls.
- [ ] Give quiz props neutral labels and visuals so the same clock or calendar can collect an answer independently, and remove access to hints, word lookup, listening transcripts, and the handwriting model before a response.
- [ ] At Village School, let learners approach a classmate, hear a short introduction, and inspect a student card to practice the taught name field.
- [ ] At Recognition Bridge, match a character to a quantity, and at Writing Pavilion open the writing surface and complete the existing draw, reveal, and self-check flow.
- [x] For Supply Stall, teach a named item and quantity through the merchandise, practice selecting an order, then assess a fresh spoken order using taught words.
- [ ] For later HSK 1–3 destinations, map each syllabus outcome to a learner action, independent evidence, and later review before counting the destination as curriculum coverage.

The current implementation evidence is in the [map controls](../../../apps/web/src/adventure-map.tsx), [renderer](../../../apps/web/src/village-renderer.ts), [village lifecycle](../../../apps/web/src/village-world.tsx), and [Blender generator](../../../art/blender/build-lantern-courtyard.py).

## 1. Teach the Notice Board vocabulary in the scene

- [x] In `apps/api/src/lesson/notice-board.ts`, author the sequence below with stable step and vocabulary IDs.
- [x] For vocabulary-containing steps, extend `LessonLearningStep` in `apps/api/src/lesson/pilot.ts` and the step view in `packages/contracts/src/lesson.ts` with optional `vocabulary` and `reviewVocabulary` entries carrying `id`, `text`, `pinyin`, `meaning`, and `audioId` in the definition or resolved `audioUrl` in the view.
- [x] Reuse `lessonAudioUrl` and the preview recording pipeline for isolated chunks, register the clips in `apps/api/src/media/routes.ts`, record their scripts in `apps/api/src/media/recordings/README.md`, and include vocabulary and correction-step audio in availability checks.
- [x] In `apps/web/src/pages/lesson.tsx`, show Hanzi, pinyin, English, and a replay button on the teaching cards, with the existing slow-audio behavior and keyboard access.
- [x] In worked examples, default to Hanzi with optional pinyin and translation, plus a way to reopen the words already taught in that lesson.
- [x] In supported practice, offer a `Review words` control that keeps the prompt and learner choice intact when closed, and require an applied choice before continuing.
- [x] Keep the independent listening transcript hidden and the independent reading notice free of translation, pinyin, and vocabulary help through quiz submission.
- [ ] In correction, reopen the word contrast relevant to the missed skill before a fresh prompt, and keep the later due review independent.

| Order | Scene interaction | Words and support |
| --- | --- | --- |
| 1 | Tap the two date cards. | 今天 `jīntiān` and 明天 `míngtiān` with audio and meanings. |
| 2 | Match a displayed time to a clock. | 下午 `xiàwǔ` and 点 `diǎn` as the hour marker, building 一点 and 三点 from First Numbers. |
| 3 | Set the clock to two. | 两点 `liǎng diǎn` with audio and a side-by-side contrast with 二 `èr`. |
| 4 | Use the class bell and question card. | 上课 `shàngkè` and 几点 `jǐ diǎn` with audio and meanings. |
| 5 | Listen to the exchange and read the notice. | Combine the taught chunks, with optional pinyin and English and a day-then-hour cue. |
| 6 | Pick the matching day and time from an announcement and a separate notice. | Reuse taught chunks in combinations, with optional word recap. |
| 7 | Ask and answer privately, then take the two-question quiz. | Model replay during speaking practice, followed by independent listening and reading. |

## 2. Preserve saved progress across lesson versions

- [x] In `apps/api/src/lesson/catalog.ts`, separate current course entries from historical definitions, with exactly one current entry per lesson ID and lookup by lesson ID plus version across both sets.
- [x] Keep v1 step positions and question IDs resolvable for saved sessions and receipts.
- [x] Keep stable contextual objective atom IDs and skills across versions so FSRS history continues on the same pairs.
- [x] Use v2 for fresh starts, with version-distinct IDs for new or changed question content and one authoritative lookup for each issued ID.
- [x] For the untouched Notice Board v1 opening, show a `Start updated lesson` action in the saved session and send `{ upgradeFromVersion: 1 }` through the existing lesson-start POST and transaction lock, and leave opening a lesson or pressing Resume as a regular start request.
- [x] On that explicit action, update the existing session to v2 only when it is still active at v1 `learn`, step 0, with no passed practice or saved reps, and match the expected version and step in the update, and return the current session if the request races with progress or repeats.
- [x] Keep progressed v1 sessions resumable at their original step and completed v1 passes valid for results, next-stop unlocks, and due reviews.
- [x] Update `loadLessonCatalog` in `apps/api/src/lesson/lesson-service.ts` to include a resolvable active historical session, so map status and resume links match the saved session.
- [ ] Add API regressions for fresh v2 starts, same-ID opt-in at step 0, repeat and stale requests, progressed v1 resume, old question receipts, a passed v1 unlocking the next destination, and saved due-review pairs retaining their IDs and state.

## 3. Check authored vocabulary before expanding HSK 1

- [ ] In `apps/api/test/lesson-catalog.test.ts`, add a coverage check for current contextual lesson definitions using explicit vocabulary IDs for standalone teaching, named prerequisite lesson and skill, and the chunks used by dialogue, prompts, notices, answer choices, and audio scripts.
- [ ] At each step, require meaningful listening or reading chunks to have been taught for the corresponding modality or explicitly supplied by a named prerequisite, and apply the same rule to correction and later review.
- [x] Check the Hanzi spans in rendered prompts, choices, notices, and dialogues against the authored chunk sequences and check each audio ID against its expected script in the Python renderer.
- [x] Use pinned word-to-clip expectations and media smoke playback to catch rendering or packaging errors that script matching cannot detect.
- [x] Treat transparent support such as a translated scene label or a proper name with an audio or fully supported identification cue as separate from assessed vocabulary.
- [ ] Reject an unknown text chunk in a required reading answer, an untaught audio contrast in listening, and a new word that appears only in a quiz, correction question, or due review.
- [x] Apply the check to Introductions v2, with upfront teaching of 你好, 你叫, 什么, 名字, and 我叫 in small chunks, a taught 名字 card label, and pinyin choices for identifying spoken names.
- [x] For reading, have the learner select the value in the taught 名字 field from the card, with a distractor from another visible field and exact visual matching allowed for unfamiliar names.
- [x] Use the same checks for Supply Stall after both updated chapters pass their browser journeys.

## 4. Verify the learner journey and complete the course roadmap

- [ ] In `apps/web/e2e/lesson.spec.ts`, enter Notice Board from its landmark, teach and practice with the calendar and clock, miss a quiz item, finish correction, and observe the server-confirmed trail state.
- [x] Reorder catalog entries in a map test and confirm each label, mesh, camera, prerequisite, and resume target still identifies the correct lesson.
- [x] Open Notebook from a learning step, go back, reload the lesson URL, and verify the same saved session and step with no additional answers or ratings.
- [ ] Test a pending legacy review through the courtyard, and test the last authored stop with no next lesson.
- [ ] Run the same core journey with pointer input and keyboard only, at 360 pixels, with reduced motion, and with WebGL disabled or lost mid-session.
- [ ] Check that scene controls remain reachable above the mobile activity panel, that one prop tap produces one action, and that only one village canvas remains after repeated travel.
- [x] Run the targeted catalog, session, progress-preservation, and web lesson tests, then `pnpm typecheck`.
- [x] Run `pnpm --filter @app/web exec playwright test e2e/lesson.spec.ts` against a migrated dedicated `_test` database, keeping database suites serial.
- [ ] Verify desktop and 360-pixel mobile input, focus, layout and overflow, correct clip-to-word playback at 0.65x, help toggle and dismissal, practice through quiz, wrong-answer correction, pass, next-stop unlock, and due review.
- [x] In the browser journey assert that the first Notice Board screen shows 今天 and 明天 with replay and contains neither the full dialogue nor the notice, and verify that independent quiz items hide their answer-revealing support.
- [ ] Verify both saved v1 paths and the v2 path with reload before quiz and during correction, including media failure and retry.
- [x] Review the diff with Open Code Review before refreshing the isolated preview, and verify the actual preview catalog and saved position from read-only endpoints after refresh.
- [x] Update [Notice Board](../../curriculum/2026-11-18-hsk-1-notice-board.md), [Introductions](../../curriculum/2026-11-18-hsk-1-introductions.md), and [handover](../../HANDOVER.md) with the implemented sequence and checks.
- [ ] Continue the [HSK 1 chapter map](../../curriculum/2026-11-18-hsk-1-chapter-map.md) using the [pinned coverage baseline](../../curriculum/2026-11-18-hsk-3-0-coverage.md), with separate counts for seeded, taught, assessed, and reviewed requirements.
- [ ] Finish the Notebook across existing content, profile the interactive world on a physical phone, obtain Mandarin-speaker review, and validate speaking assessment and cumulative mocks before level sign-off.
- [ ] Keep the installed cutover separately authorized and verify learner progress before and after it.
