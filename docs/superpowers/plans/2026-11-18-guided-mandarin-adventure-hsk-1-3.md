# Guided Mandarin Adventure through HSK 3 Implementation Plan

> Implement one verified milestone at a time and update `docs/HANDOVER.md` at each checkpoint.

**Goal:** Deliver a guided Mandarin adventure through HSK 3.0 Level 3 while preserving the current curriculum and learner progress.

**Architecture:** Use a server-backed lesson catalog and the existing Session, Rep, and FSRS workflow for scene lessons, grading, saved progress, and review.
Use editable Blender Python scenes with semantic HTML controls for laptop, phone, keyboard, and reduced-motion use.

**Tech stack:** React, Vite, Fastify, Prisma, PostgreSQL, Zod, Playwright, and Blender Python.

**Spec:** [Guided Mandarin adventure rebuild](../specs/2026-11-18-guided-mandarin-adventure-rebuild-design.md).

## 1. Pin the target and author the next HSK 1 chapter

- [x] Record HSK 3.0 Levels 1-3 in the design and handover.
- [x] Verify the official PDF hash, vocabulary rows, task counts, handwriting lists, and exact recognition seed order with `seeder/test/hsk_syllabus_report.py`.
- [x] Map the nine existing First Numbers item-skill pairs through the three vocabulary, recognition, and writing rows in [coverage baseline](../../curriculum/2026-11-18-hsk-3-0-coverage.md).
- [x] Draft [Introductions](../../curriculum/2026-11-18-hsk-1-introductions.md) with original dialogue, card reading, independent assessment, and fresh corrective prompts.
- [ ] Before course release, verify the scripts, rubric, and preview media with a Mandarin speaker.

## 2. Deliver the rebuilt First Numbers journey

Use `apps/web/src/app.tsx` for the learner shell, `apps/web/src/pages/today.tsx` for the existing start and resume orchestration, and `apps/web/src/pages/lesson.tsx` for the stateful lesson runner.
The lesson scene component consumes only the current `LessonSessionView`, with user actions delegated to the runner.
Use the existing `/lessons`, `/sessions/current/summary`, and lesson start routes for location and availability.

- [x] Adopt the Blender Python generator in `art/blender/build-lantern-courtyard.py`, document its headless invocation, and verify the three exported animation targets.
- [x] Build the live Three.js village as the arrival map with server-backed start, resume, and results.
- [x] Bind listening references to the Blender lantern meshes with 0.65x pitch-preserving native recordings and keep references out of independent quizzes.
- [x] Allow a lantern tap to select an answer in supported listening practice and keep server validation.
- [x] Frame the bridge and writing pavilion around the existing recognition and writing activities, using stable lesson IDs to select the scene.
- [x] Let learners compare authored handwriting with a model and mark it right or wrong in practice, quizzes, and correction.
- [x] Present pass, corrective round, and onward travel inside the adventure while preserving the existing quiz counts, scoring, and versioned lesson IDs.
- [x] Confirm the saved step, answer receipts, locked destinations, completed results, media recovery, legacy session resume, and due review in `apps/web/e2e/lesson.spec.ts` and `apps/web/e2e/study.spec.ts` with desktop and 360-pixel mobile Chromium.
- [x] Verify the fallback still, keyboard and touch controls, and reduced-motion playback in the pilot.
- [x] Connect the village overview, authored activities, Notebook, and Practice Courtyard through the shared map journey in the [map and vocabulary improvement plan](2026-11-19-beginner-vocabulary-pacing.md).
- [ ] Profile the village GLB (7.58 MB at Festival Kitchen) on a physical phone and a throttled connection before course release.

## 3. Make existing material reachable in the new shell

Keep `apps/web/src/drills/drill.tsx` as the supported drill dispatcher for the practice courtyard and use the existing graph and progress routes for the notebook and history.

- [x] Route adaptive study and due review to the shared courtyard, including carried-over pending sessions.
- [ ] Build notebook lookup for characters, sound parts, strokes and components, linking prerequisite and writing references with their existing IDs.
- [ ] Check each supported drill type in its normal path, then compare atom, relationship, writing, audio, and learner-progress snapshots in a guarded, distinct test database.

## 4. Expand the catalog and finish HSK 1

Notice Board and Introductions have vocabulary-first routes and a guarded upgrade for untouched sessions in the [map and vocabulary improvement plan](2026-11-19-beginner-vocabulary-pacing.md).

The server catalog includes Introductions, Notice Board, Supply Stall, Weather Pavilion, Village Gate, Welcome Pavilion, Tea House, Village Station, Market, Clinic, Garden, Classroom, School Yard, Workshop and Festival Kitchen after First Numbers.
Keep versioned definitions and saved session IDs resolvable when revising those chapters.
Use server-owned stable objective IDs for vocabulary and contextual skills that cannot be represented faithfully as isolated character or syllable practice.

- [x] Enumerate Level 1 task groups and proposed destinations in the [HSK 1 chapter map](../../curriculum/2026-11-18-hsk-1-chapter-map.md).
- [x] Map the [59 individual Level 1 task descriptors](../../curriculum/2026-11-22-hsk-1-task-descriptors.md) to current evidence and gaps, and index [300 vocabulary rows](../../curriculum/2026-11-21-hsk-1-vocabulary.csv) against directly taught written forms.
- [x] Extend Village School with vocabulary-first age listening, student-card reading, correction and spaced review accessible after either saved name edition.
- [x] Add a nationality exchange after the age lesson with a spoken introduction, student-card reading and separate assessments and reviews.
- [x] Add family introductions after nationality, with six relationship terms, a desk note and separate listening and reading checks.
- [x] Extend Notice Board with a second activity that assesses both the hour and venue in a class announcement and a posted schedule.
- [ ] Map phrase-level uses and required senses, topic entries, grammar rows, recognition characters and shared writing characters to teaching and independent checks.
- [ ] Assign each requirement to a chapter and each assessed outcome to instruction, supported practice, independent quiz, correction, and later review.
- [x] Implement Introductions in the preview with contextual listening, card reading, and private speaking practice.
- [x] Implement Notice Board in the preview with day and time listening, notice reading, clock choices, and private speaking practice.
- [x] Add Supply Stall with object-based instruction, spoken and written orders, separate quiz objectives, targeted correction, and due review.
- [x] Add an optional size lesson at the same stall with four selectable stock models, a shelf label, private role-play and separate listening and reading reviews.
- [x] Author Weather Pavilion using the vocabulary-first sequence and record its partial [task 4 coverage](../../curriculum/2026-11-19-hsk-1-weather-pavilion.md).
- [x] Add a rain-and-snow activity at Weather Pavilion with four selectable forecast plaques, a forecast slip, private weather Q&A and separate listening and reading reviews.
- [x] Author [Village Gate](../../curriculum/2026-11-19-hsk-1-village-gate.md) for Level 1 task 5, including understanding a spoken location and reading names and arrows on signs.
- [x] Add a place-descriptions activity at Village Gate with three selectable miniature places, a village guide board, spoken preferences and separate listening and reading reviews.
- [x] Author [Welcome Pavilion](../../curriculum/2026-11-19-hsk-1-welcome-pavilion.md) for Level 1 task 6, including polite spoken exchanges and short social messages.
- [x] Add a requests-and-feelings activity at Welcome Pavilion with a desk phone, warm medallion, ledger stack, guest note, spoken prompts and separate listening and reading reviews.
- [x] Author [Tea House](../../curriculum/2026-11-19-hsk-1-tea-house.md) for Level 1 task 7, including spoken food and drink preferences and reading a tray slip.
- [x] Add a daily-meals and cooking activity at Tea House with selectable breakfast, lunch and dinner models, a meal plan card, spoken cooking plans and separate listening and reading reviews.
- [x] Author [Village Station](../../curriculum/2026-11-20-hsk-1-village-station.md) for Level 1 task 8, including spoken travel arrangements and reading a departure detail.
- [x] Add a routes-and-companions activity at Village Station with model school, hospital and home destinations, a travel board, spoken multi-traveler routes and separate listening and reading reviews.
- [x] Author [Market](../../curriculum/2026-11-20-hsk-1-market.md) for Level 1 task 9, including listening for a product's price and reading shelf labels.
- [x] Add a stock-and-value activity at Market with clothes, fruit and phone models, a store board, spoken purchase intentions and separate listening and reading reviews.
- [x] Author [Clinic](../../curriculum/2026-11-20-hsk-1-clinic.md) for Level 1 task 10 with spoken wishes, private illness reporting and supplementary reading.
- [x] Add an advice-and-visiting activity at Clinic with a doctor's kit, evening pillow, water pitcher, care note, spoken reassurance and advice, and separate listening and supplementary reading reviews.
- [x] Author [Garden](../../curriculum/2026-11-20-hsk-1-garden.md) for Level 1 task 11 with spoken family preferences and a program requiring both time and place.
- [x] Add a weekend-plans activity at Garden with a movie reel, gramophone, garden kite, invitation card, spoken Sunday plans and separate listening and reading reviews.
- [x] Author [Classroom](../../curriculum/2026-11-21-hsk-1-classroom.md) for Level 1 task 12 with subject desks, spoken study plans and a weekly timetable.
- [x] Add a school-and-study-skills activity at Classroom with elementary, middle and university models, a study board, spoken language-skill profiles and separate listening and reading reviews.
- [x] Author [School Yard](../../curriculum/2026-11-21-hsk-1-school-yard.md) for Level 1 task 13 with after-class listening and student card reading.
- [x] Add a campus-rooms and daily-routines activity at School Yard with a study desk, chairs, question lectern, campus routine board, spoken daily routines and separate listening and reading reviews.
- [x] Author [Workshop](../../curriculum/2026-11-21-hsk-1-workshop.md) for Level 1 task 14 with basic work information, independent assessment and later review.
- [x] Author [Festival Kitchen](../../curriculum/2026-11-21-hsk-1-festival-kitchen.md) for Level 1 task 15 with traditional food and drink preferences and menu reading.
- [ ] Add speaking evaluation with Mandarin-speaker review or a validated scorer.
- [x] Add eligible review for the scored Introductions and Notice Board objectives through the existing answer and scheduling infrastructure.
- [ ] Fill the gaps identified in the Level 1 requirement inventory with explicit teaching, slow audio and fresh questions for quizzes and review.
- [ ] Check that the coverage inventory has no gaps, required media decodes, and an original Level 1 mock follows the current HSK 3.0 sample format.

## 5. Finish HSK 2, then HSK 3

- [ ] For Level 2, cover the 200 new vocabulary rows, 125 new recognition characters, applicable later senses, grammar, topics, task descriptors, and shared writing requirements.
- [ ] For Level 3, cover the 500 new vocabulary rows, 284 new recognition characters, 150 new writing characters, applicable later senses, grammar, topics, task descriptors, and the relevant speaking and writing assessment formats.
- [ ] At each level, exercise mixed cumulative review and an unseen integrated mock before marking it ready for exam practice.
- [ ] Independently check the release with Open Code Review, content review by a Mandarin speaker, and migration, resume and progress-preservation checks.
- [ ] Keep the installed switch subject to separate authorization and before-and-after learner-progress verification.

## Execution evidence

Run Python loader, API database tests, and Playwright database tests in series using a distinct `_test` database.
Use `pnpm --filter @app/web test`, `pnpm --filter @app/web build`, and the targeted lesson and study browser suite for the first playable journey.
Keep each numbered milestone and its latest verification result in the handover so another session can resume from a specific step.
