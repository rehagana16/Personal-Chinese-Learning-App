# Guided Mandarin adventure rebuild

Date: 2026-11-18.
Status: Haga selected the guided scene flow and a course through HSK Level 3.
Haga chose guided interactive scenes and asked to carry over the existing curriculum and learner progress.
Haga wants a ground-up learner experience, including an opening that feels like entering an adventure and objects that learners can use directly.
Blender assets should be generated and exported by Python scripts.

## Product direction

Open in an authored scene with a clear first action.
The first destination is the Lantern Courtyard, built in Blender as an editable scene with three individually addressable lanterns.
The lanterns become learning controls: tap one to hear its number, use the scene's objects to practice matching sounds and quantities, then answer the grouped quiz to unlock the next destination.
The chapter progresses to character recognition at the bridge and handwriting at the writing pavilion.
Give each destination a clear task, visible feedback, and a short path back to the learner's saved position.

The primary learner destinations are the adventure, saved material, and due reviews.
The adventure owns orientation, starting and resuming lessons, travel between completed and locked scenes, and the chapter outcome.
The learner's notebook presents the existing characters, sound references, handwriting material, and progress in the new visual language.
Due reviews and adaptive study share one practice courtyard that supports the existing assessment formats.
A mixed review stays in that courtyard as the prompt and interactive props change from item to item.
The shared setting keeps the full curriculum available while new authored destinations are added.
Content diagnostics remain a maintenance surface outside the learner navigation.

## Curriculum coverage and completion

The isolated preview was checked on 2026-11-18 against the pinned recognition-character list and the authored lesson catalog.

| Area | Verified coverage today |
| --- | --- |
| HSK recognition characters | All 655 characters from the pinned HSK 1, 2, and 3 recognition-character lists are present, with 246, 125, and 284 entries respectively and no missing or extra character forms. |
| Supporting content | The graph has 24 strokes, 276 components, 22 initials, 35 finals, 5 tones, and 465 syllables across 4,056 prerequisite relationships. |
| Learning media | The preview has 1,182 audio mappings and 24 stroke or component writing references. |
| Authored adventure | First Numbers is one chapter with three subchapters, three characters, nine distinct assessed item-skill pairs, and grouped quizzes of 6, 4, and 5 questions. |

The 1,482-atom baseline includes recognition characters and their supporting material.
The pinned HSK source establishes coverage of the three recognition-character lists.
A complete language course also needs authored vocabulary, sentence patterns, contextual listening and speaking, and reading units, which remain curriculum work.
The existing roadmap records planned word, grammar, tone-grading, and reading capabilities in `2026-10-17-v2-roadmap-design.md`.
The pinned source and extraction method are recorded in `../../../seeder/SOURCES.md`.

### Required coverage in the rebuild

Verify that the new learner experience retains every existing stable content identifier, prerequisite relationship, audio mapping, writing reference, and authored quiz objective.
Give all currently supported item-skill pairs a reachable practice and review path in the new experience under the applicable eligibility rules.
Keep strokes and sound parts connected to the material they support, and retain a lookup for learners who want to revisit them.
Keep a coverage inventory in the project that shows where learners meet each topic, which skills they can practice, and which objectives have a guided chapter.
Tie every authored chapter to learner outcomes, prerequisite knowledge, learning and supported practice, a grouped assessment, correction, and later review.
Verify coverage by comparing stable identifiers and relationships and exercising each supported activity type, including with a nonempty learner history.

### Coverage map for the rebuilt experience

| Material | Current learner activity | Rebuild destination |
| --- | --- | --- |
| 655 recognition characters | Character recognition, handwriting with available geometry, and assembly for characters with parts. | Authored chapters introduce selected forms in context, the practice courtyard carries the eligible drills, and the notebook provides lookup and progress. |
| 276 components and 24 strokes | Recognition, assembly where parts exist, and writing or tracing where the API supplies geometry. | The practice courtyard retains these drills, and the notebook links each part to its parent forms and writing examples. |
| 465 syllables, 22 initials, 35 finals, and 5 tones | Audio choice or typed syllable recall when playable audio is available. | Scene activities teach selected sounds, and the practice courtyard and notebook preserve listening and review paths. |
| First Numbers | Hear a number and choose its quantity, connect forms to quantities, and write the forms from memory. | The Lantern Courtyard, bridge, and writing pavilion retain all nine assessed pairs, targeted correction, and later review. |
| Words, sentence patterns, short conversations, reading, and speaking | Course-level objectives and activities still to be authored. | Add topic chapters and assess the skills each chapter teaches, including speaking only when it has an appropriate assessment method. |

For existing items, use server eligibility to determine the available activities and preserve prerequisite order, writing geometry, playable audio checks, and review state.
For new chapters, record the target words, patterns, and forms together with the exact listening, reading, speaking, and writing tasks that teach and assess them.
Track each objective by stable ID across introduction, example, supported practice, independent quiz, correction, and later review.
A count of available atoms measures the corpus, while the coverage map measures the authored and assessed course.

### Course authoring target

The release target is HSK 3.0 Levels 1 through 3, delivered in order.
First Numbers opens Level 1, and introductions are the next authored chapter.
The [HSK coverage baseline](../../curriculum/2026-11-18-hsk-3-0-coverage.md) pins the applicable syllabus, documents the verified counts and source pages, and maps the first chapter to its syllabus entries.
The [implementation plan](../plans/2026-11-18-guided-mandarin-adventure-hsk-1-3.md) tracks the playable milestones and their verification.

The curriculum covers the syllabus tasks, topics, vocabulary senses and expressions, grammar patterns, recognition characters, and specified writing characters.
Teach and assess listening, reading, writing, and speaking according to each level's tasks, then use the official HSK 3.0 sample formats for level assessments.
Keep lesson and correction playback slow at 0.65x with pitch preserved.
Include original complete phrases and dialogues as the course advances and use the relevant exam conditions for exam simulations.
Keep speaking practice with model audio and replay available as the assessment method is validated against Mandarin-speaker judgments.
Use reviewed human scoring for open speaking or writing responses until automated scoring is validated for the particular task.
Mark a level ready for exam practice when syllabus coverage is complete, required skills have real assessments, and learners can take a fresh integrated mock.

## Learner flow

1. A first-time learner enters the Lantern Courtyard and can start with a single clear action.
2. A returning learner sees the active lesson or review and can resume it directly from the scene.
3. Teaching introduces sounds and forms through objects and worked examples.
4. Supported practice gives immediate feedback inside the scene and leaves study ratings untouched.
5. Each subchapter ends with its existing 6-, 4-, or 5-question quiz after the required preparation.
6. Missed objectives lead to guided repair and another independent response before the next destination opens.
7. Passing updates the trail and offers immediate optional travel onward.
8. The learner sees due reviews separately from finishing a scene and can revisit completed results without starting a session.

Reuse the existing beginner playback speed of 0.65x with pitch preserved.
Use the current writing geometry and server grader in the pavilion.
Recall trials keep the answer glyphs and stroke guides out of the response surface until feedback.

## Movement and asset pipeline

Haga selected guided movement between authored scenes.
Within a scene, focus on a few objects with clear actions, such as a lantern that responds when activated.
Free-roam movement would require avatar controls, collision, camera navigation, and additional ways to discover the correct lesson on a phone.
Guided scenes keep the relevant objects in reach and support mouse, touch, and keyboard access.

Generate the environments, interactive prop meshes, lighting studies, and named animation exports with headless Blender and Python.
Keep scripts and scene sources editable and versioned when assets are adopted into the app.
Use separately addressable objects for interactions and play restrained animations that respond to learner actions.
Use HTML controls for each actionable object so the same activity works with keyboard and assistive technology.
Render the village with Three.js as the main adventure map and use cameras within the same world for the three lesson locations and practice.
Anchor the HTML controls to Blender objects so they follow the landmarks as learners rotate the map.
For devices without WebGL, keep the same controls over a fallback still.
For reduced motion, disable automatic object animation and keep manual controls available.
Measure opening load time, input response, and rendering on the 360-pixel mobile test device before committing to the renderer for later scenes.

## Data and application ownership

Keep the pinned corpus, character and sound identifiers, audio references, writing geometry, and authored chapter definitions.
Keep completed and pending sessions, answer history, reading and writing progress, and scheduled review dates.
The existing API remains authoritative for lesson state, unlocks, grading, receipts, and FSRS review scheduling.
A lesson pass opens the next scene and leaves structural mastery governed by the existing evidence rules.
Map legacy pending sessions into the new learner flow with their original drill types and saved positions.
Preserve that compatibility through the UI transition so users can finish sessions created before the rebuild.
Use a separate local preview for development and a guarded test database for disposable browser runs.
An installed switchover requires explicit authorization and before-and-after progress verification.

## Delivery order

1. Build the new learner shell and opening scene with the real resume and start contracts.
2. Rebuild the first-numbers learning, practice, quiz, correction, and travel flow as one complete journey.
3. Rebuild due reviews, notebook, progress history, and adaptive study in the same experience, with a coverage inventory traceable to the current corpus.
4. Verify that every supported legacy drill and open-session shape can continue through the new learner shell.
5. Deliver and verify HSK 3.0 Level 1, then Level 2, then Level 3, with cumulative review and integrated assessments.
6. Run independent Open Code Review, desktop and mobile journey checks, curriculum coverage checks, and progress preservation checks before a separately approved switch.

## Acceptance

- The first interaction happens in the adventure scene, and returning learners can reach the right saved step without replaying the introduction.
- Scene objects respond to touch and keyboard, and supported practice and quizzes save real server results.
- Passing advances the destination, and a missed objective routes to the corresponding correction.
- All three pilot lessons, due reviews, existing corpus study, and history can be reached through the new learner experience.
- The curriculum inventory accounts for all 1,482 current atoms and shows a path for each currently supported study activity.
- Every in-scope HSK 3.0 requirement is mapped to instruction and assessed learner outcomes, with evidence for practice, correction, and review.
- Starting, pausing, refreshing, and resuming preserve phase, response status, and prior review history.
- Focus stays visible at 360 pixels and at desktop widths, and the complete learning path remains usable with reduced motion or a still image.
- A migration or switchover does not reset progress, change stable content identifiers, or change mastery rules.
- Mandarin-speaker review of learner-facing wording and generated audio is recorded before learner release.
