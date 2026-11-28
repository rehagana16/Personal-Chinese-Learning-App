# Pilot chapter 1: Your first Chinese numbers

Date: 2026-11-01.
Status: Pilot content and pacing approved on 2026-11-03.
Local implementation began on 2026-11-18 from merged PR #7.
See `docs/HANDOVER.md` for engineering verification and remaining learner release checks.
Audience: A complete beginner in Mandarin, Chinese characters, and pinyin.
Parent design: `2026-11-01-curated-subchapters-design.md`.

## Chapter outcome

By the end, the learner can identify the spoken numbers one, two, and three, recognize their characters, and write those characters from memory.
The learner can distinguish a character's meaning, its spoken reading, and the stroke used to write it.
No prior pinyin typing, tone-number notation, handwriting knowledge, or graph mastery is required.

The three words are one, pronounced yi1 and displayed as yī; two, er4 / èr; and three, san1 / sān.
Their characters are U+4E00, U+4E8C, and U+4E09 respectively.
The visual HTML companion renders the actual characters and marked pinyin.

## Why this is my recommended first pilot

- It gives one coherent, concrete capability: understand and represent the quantities one through three.
- It connects sound, meaning, visual form, and writing around the same small set of words.
- The written forms use a horizontal stroke, so the learner can experience real characters immediately while learning a writing principle in context.
- All three target characters, their main readings, audio mappings, and character geometry already exist in the verified curriculum snapshot.
- The pilot can evaluate the new group-learning and correction flow without introducing a large vocabulary, many stroke types, or a full pinyin course.

This is a design judgment for this app, not a claim that numbers are universally the best opening for every Mandarin learner.
A greetings chapter is a reasonable later choice, but teaching recognition and handwriting of those forms would add considerably more written material to this first pilot.
This pilot alone does not deliver conversational competence or a complete pronunciation foundation.

## The three subchapters

| Subchapter | Meaningful learning group | Outcome | Group quiz |
| --- | --- | --- | --- |
| 1.1 Hear your first numbers | Spoken yī, èr, and sān linked to quantities | Understand which of 1, 2, and 3 was heard | Six audio-to-quantity questions |
| 1.2 Recognize their characters | The three written numbers and horizontal-stroke context | Read the three characters and connect them to known quantities | Four character-to-meaning / quantity-to-character questions |
| 1.3 Write and connect | Three writing patterns for the already-known words, followed by mixed recall | Write all three from memory and reconnect sound with writing | Three handwriting questions and two audio-to-character questions |

These are different learning outcomes using the same words, not three batches of unrelated new vocabulary.
The three-to-five-concept guideline is a guide to manageable scope, not a requirement to add new words to every subchapter.
Do not add a scored quiz between the individual word introductions inside a subchapter.

## Subchapter 1.1: Hear your first numbers

### Learning objective

Given an isolated spoken number, choose its quantity without needing to read a character or type pinyin.

### Learning sequence

1. State the practical goal: understand one, two, and three when heard.
2. Play yī while showing one concrete object, the Arabic numeral 1, and the meaning one.
3. Play èr while showing two objects, 2, and two.
4. Play sān while showing three objects, 3, and three.
5. Let the learner revisit all three references and repeat privately if desired.
6. Show one worked audio-to-quantity example, including its answer and explanation.
7. Offer supported mixed practice covering all three, with reference playback and immediate explanations.
8. Begin the group quiz only after this learning and supported practice block.

Pinyin is an optional pronunciation aid here, with a plain explanation that it uses letters to show sound.
It is not a prerequisite for completing the task.
Briefly model the steady high pitch in yī and sān and the falling pitch in èr, without introducing a scored tone taxonomy.
Do not claim this contrast teaches the entire Mandarin tone system.
Do not show characters as the answer choices before their forms have been taught in 1.2.

### Quiz bank

| ID | Prompt | Answer choices | Correct answer |
| --- | --- | --- | --- |
| 1.1-Q1 | Play yi1 | Quantities 1, 2, 3 as object groups | 1 |
| 1.1-Q2 | Play er4 | Arabic numerals 1, 2, 3 | 2 |
| 1.1-Q3 | Play san1 | Quantities 1, 2, 3 as object groups | 3 |
| 1.1-Q4 | Play er4 | Quantities 1, 2, 3 as object groups | 2 |
| 1.1-Q5 | Play yi1 | Arabic numerals 1, 2, 3 | 1 |
| 1.1-Q6 | Play san1 | Arabic numerals 1, 2, 3 | 3 |

Authoring order is shown for review; presentation should vary answer positions and avoid a predictable number sequence.
Reference replay remains available without a penalty, while translations, written pinyin, and correctness feedback appear only when the answer is checked.
Every number is assessed twice using two visual representations, with no typing requirement.

### Correction

Group mistakes by the spoken-number objective.
For each missed number, replay its reference with its meaning and one contrasting learned number during explanation.
Then hide the explanation and ask one fresh audio-to-quantity question for that number.
This makes the initial corrective round at most three questions.
Any still-unresolved objective returns to supported practice before an explicitly started further corrective attempt.

## Subchapter 1.2: Recognize their characters

### Learning objective

Connect each written form to its already-known meaning and spoken reference.

### Learning sequence

1. Revisit the three known quantities and sounds with a short unscored recap.
2. Introduce the character one beside one object and its spoken reference.
3. Show the horizontal stroke inside that character, with a left-to-right direction demonstration.
4. Explain that the stroke has a writing name; the character has the meaning one.
5. Introduce the character two, comparing its two horizontal strokes with one.
6. Introduce the character three, comparing all three forms side by side.
7. Show a worked character-to-quantity example and supported mixed practice.
8. Let learners trace the forms with visible guides as preparation for 1.3, without scoring recall handwriting yet.
9. Start the group recognition quiz after this block.

The horizontal stroke is supporting teaching content, not a separate independently quizzed item in this pilot.
Avoid saying every horizontal stroke means one, or that Chinese characters generally encode meaning by counting lines.

### Quiz bank

| ID | Prompt | Choices | Correct answer |
| --- | --- | --- | --- |
| 1.2-Q1 | Show character three; ask for its meaning | 1, 2, 3 | 3 |
| 1.2-Q2 | Show character one; ask for its meaning | 1, 2, 3 | 1 |
| 1.2-Q3 | Show character two; ask for its meaning | 1, 2, 3 | 2 |
| 1.2-Q4 | Show two objects; ask which character matches | The three taught characters | Character two |

Do not put the target's pinyin or translation beside the character during the quiz.
Use only taught character forms as options, not unfamiliar glyphs or lookalike distractors from elsewhere in the graph.
Corrective attempts address only missed character-meaning objectives, with fresh answer positions or a different known quantity representation.

## Subchapter 1.3: Write and connect

### Learning objective

Produce the three taught characters from their meaning, using the taught stroke directions and sequence, then identify a character from sound.

### Learning sequence

1. Show the horizontal movement again inside the character one.
2. Demonstrate writing one, from left to right.
3. Demonstrate writing two, top stroke before bottom stroke, with the lower stroke longer.
4. Demonstrate writing three, top to bottom, with a shorter middle stroke and a longer bottom stroke.
5. Provide tracing guides and then gradually remove them for supported recall attempts.
6. Connect completed forms back to their meanings and spoken references.
7. Show a worked mixed-recall example before the group quiz.

Use the pinned source geometry for actual demonstrations and grading.
Directions describe this chapter's horizontal strokes; do not present them as an exhaustive rule for all Chinese writing.
A sketch is not scored during supported practice, and it is never treated as evidence of mastery merely because it matches a visible tracing guide.

### Quiz bank

| ID | Prompt | Response | Correct target |
| --- | --- | --- | --- |
| 1.3-Q1 | Write the number 1 | Unguided handwriting | Character one |
| 1.3-Q2 | Write the number 3 | Unguided handwriting | Character three |
| 1.3-Q3 | Write the number 2 | Unguided handwriting | Character two |
| 1.3-Q4 | Play er4; choose its character | The three taught character forms | Character two |
| 1.3-Q5 | Play yi1; choose its character | The three taught character forms | Character one |

Handwriting prompts show a quantity or English meaning, not the target character, stroke outline, or stroke-order answer.
After drawing, learners reveal a separate model and mark their drawing right or wrong in the authored practice, quiz, and corrective quiz.
The server records quiz decisions as self-reported, uses them for lesson correction and scheduling, and awards verified handwriting mastery only for automatically graded attempts.
When grading cannot identify a particular error reliably, show an honest generic mismatch message and the correct demonstration.
A missing writing capability or unavailable media must not silently skip a required objective and award a full chapter pass.
Allow a pause or device switch that preserves the learner's position.

### Correction

For an incorrect handwritten answer, show the correct motion, offer supported practice, then ask for a fresh unguided response to the same meaning.
For an incorrect sound-to-character answer, explain the known pairing and then ask a fresh question without the answer visible.
Only missed objectives appear in the corrective round.
If the whole block was difficult, use focused relearning before another explicit retry instead of automatically cycling through errors indefinitely.

## Completion and review

- Each subchapter has learning, quiz, correction when needed, and passed states.
- A subchapter passes when its quiz is completed and every missed objective has been resolved in correction.
- A fully correct quiz passes immediately with no artificial correction step.
- Passing 1.1 enables 1.2 immediately, and passing 1.2 enables 1.3 immediately.
- The pilot chapter passes after all three subchapters pass.
- Completion copy states what was demonstrated, such as recognized and wrote the first three numbers, rather than claiming mastery or fluency.
- Keep later review at the individual word-and-skill level, including correctly corrected items.
- Preserve first-attempt mistakes and correction answers as separate history events.
- Use future mixed reviews rather than requiring all teaching screens again.
- Spoken imitation is optional and unscored; browser speech recognition must not award verified pronunciation or tone mastery.

## What is deliberately deferred

Defer the full initial/final inventory, full tone classification and neutral-tone assessment, pinyin typing, timed work, arbitrary stroke-name quizzes, assembly drills, formal grammar, classifiers, and numbers above three.
Use isolated number references in this pilot.
Do not imply that the pronunciation of one is unchanged in every future context; contextual tone changes belong in a later authored unit.
The next chapter should introduce useful people or greeting content with a separately reviewed objective, rather than expand this pilot without evidence.

## Corpus fit and requirements for implementation

The verified snapshot has these target IDs and main readings:

| Purpose | Atom IDs |
| --- | --- |
| Characters | character:u4e00, character:u4e8c, character:u4e09 |
| Whole-number sound targets | syllable:yi1, syllable:er4, syllable:san1 |
| Supporting stroke demonstration | stroke:horizontal |

Current structural dependencies are horizontal stroke to character one; two instances of character one to character two; and character one plus character two to character three.
The pilot's teaching covers those writing relationships before the scored writing block, without waiting for their spaced mastery.
The whole-word hearing objectives are a proposed lesson capability: do not falsely report initial, final, or tone skills as taught or mastered.
This deliberately differs from the existing standalone syllable gate and requires a scoped lesson eligibility rule.

The current syllable hearing UI expects numbered pinyin text, so the proposed audio-to-quantity and audio-to-character choice tasks require explicit lesson-level prompt and grading support.
The existing answer contract includes choices, but that alone does not prove the current syllable hearing grader supports these tasks.
This is not a content-only configuration change.

The pilot targets nine distinct assessable pairs: hearing, recognition, and writing for each of three numbers.
The supporting horizontal-stroke demonstration is not an additional scored pair, and assembly is not automatically added just because the graph has parts.
Approved on 2026-11-03: allow complete authored subchapters and optional immediate continuation, with the current eight-new-pair quota remaining a legacy-session policy.
Do not silently alter a global budget or split a learning block away from its group quiz to fit the old cap.

Generated audio needs a Mandarin-speaker content review before learner release.
Existing mapping and successful playback prove availability, not pronunciation quality.
No installed graph reset, progress reset, or deployment is authorized by this syllabus.

## Pilot evaluation

This is a small first chapter designed for evaluation, not a validated teaching intervention.
Measure whether beginners understand the sound/character/stroke distinction, finish group learning before assessment, understand corrective feedback, resume safely, and retain the three numbers in a later review.
Inspect quiz mistakes by objective and input mode rather than only an aggregate pass percentage.
Do not infer that a quick chapter pass proves long-term retention or spoken production.
Revise the content or scope if people merely memorize answer positions, need unexplained pinyin knowledge, or cannot understand the writing feedback.

## Source basis and limits

Primary project evidence: `artifacts/curriculum-visualization/curriculum-data.json`, the matching-source analysis, pinned Make Me a Hanzi character geometry, and the current session contracts and hearing UI.
The curriculum snapshot was verified against the source manifest on 2026-11-01.

MIT OpenCourseWare, Chinese I (Regular), Fall 2014, syllabus and calendar, retrieved 2026-11-01: a primary institutional example of beginner work on pronunciation, reading, writing, and quizzes after grouped character introductions.
It supports the broad organization, not this exact three-number sequence or proof that this pilot is optimal.
URLs: https://ocw.mit.edu/courses/21g-101-chinese-i-regular-fall-2014/pages/syllabus/ and https://ocw.mit.edu/courses/21g-101-chinese-i-regular-fall-2014/pages/calendar/.

Institute of Education Sciences / What Works Clearinghouse, Organizing Instruction and Study to Improve Student Learning, 2007, retrieved 2026-11-01: government research synthesis recommending spacing, worked examples with practice, combining graphics and verbal descriptions, and quizzing to revisit key content.
It supports general learning mechanisms, not a Mandarin-specific ordering or a fixed three-to-five-concept rule.
URL: https://ies.ed.gov/ncee/wwc/PracticeGuide/1.

The precise chapter scope, question counts, teaching order, and modality progression are author recommendations made for this app.
