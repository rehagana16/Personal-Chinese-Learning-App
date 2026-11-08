# Guided learning flow

Status: approved direction, with meaningful-stroke requirement clarified on 2026-10-30.
Date: 2026-10-30.

## Intent

Make study feel like a guided sequence of small interactive steps, inspired by Duolingo, while keeping the curriculum's progression from strokes to components and characters.
Teach new material before expecting independent recall, then revisit weak material within and across sessions.
Give each foundational stroke a meaningful connection to a real character, rather than presenting isolated shapes as arbitrary facts.

## Approaches

1. Add an optional explanation to the existing quiz.
   This is a small change, but does not deliver a distinct teaching and worked-example phase.
2. Build short guided learning sequences around the existing prerequisite graph and scheduler.
   This is the recommended approach because it preserves the project's curriculum and existing review history while providing the requested learning experience.
3. Replace the graph with fixed lessons.
   This offers direct control of lesson scripts, but sacrifices the existing adaptive prerequisite structure and requires a separate authored curriculum.

## Proposed learner journey

1. The Today screen offers a short study session and tells the learner whether it contains new material, reviews, or both.
2. For each new item or small coherent group, introduce the visible shape, name or meaning, and relevant sound or stroke direction when reliable data exists.
3. Show a worked example of an upcoming question, with the answer and a short explanation of why it is correct.
4. Let the learner attempt a supported practice question, give immediate specific feedback, and offer a retry without treating guided practice as evidence of mastery.
5. Quiz the learner without revealing the answer first, mixing eligible review material with newly introduced material.
6. Repeat missed quiz items later in the session when feasible, and schedule future reviews using existing FSRS state.
7. End with a concise summary of what was learned, what needs more practice, and what becomes available next.

For example, show that the horizontal stroke 横 appears as the character 一, which means "one" and is pronounced yī; demonstrate the stroke before asking the learner to identify or draw it.
Explain that 横 is the name of the stroke and that "one" is the meaning of the character 一, rather than attributing that meaning to every horizontal stroke.
Show the meaningful character as context, while retaining the prerequisite gate before it can be independently quizzed as a character.
The example describes the experience, not a guarantee that every character follows immediately after a single session.

## Learning rules

- The prerequisite graph remains authoritative: strokes precede dependent components and characters, and a locked item cannot become a quiz item merely because it was previewed.
- Continue seeded ordering, the existing new-item budget, backlog throttle, and sound introduction rule unless a separately approved design changes them.
- Worked examples and assisted attempts do not create verified mastery or independently alter FSRS review state.
- Quiz answers remain graded by the server; incorrect answers receive `again`, while learner-reported effort can adjust correct-answer ratings as today.
- Use correctness, existing review state, and explicit effort for adaptation; do not claim to infer difficulty from speed without a separately validated design.
- Repeat failures within a session without creating an unbounded loop, and retain a future due review if the learner ends early.
- Preserve existing learner progress and resumable session behavior across the change.
- Returning learners should be able to review due items without being forced through introductory teaching for material already encountered.

## Content and interaction constraints

- Use existing labels, meanings, sound files, composition relationships, and resolved writing geometry where available.
- Teach every introduced stroke alongside a real, verified character that contains it, with that character's meaning and pronunciation when available.
- Choose examples from the actual curriculum and verify their stroke relationship; prefer simple, early-ranked characters and clearly label a locked character as a preview.
- A read-only query on the installed curriculum on 2026-10-30 found meaningful direct character parents for 21 of 24 stroke atoms, and meaningful character descendants through the prerequisite graph for all 24.
- When a character contains a stroke indirectly through a component, explain the verified component path instead of presenting the stroke as a direct child of the character.
- Never imply that every stroke has a standalone semantic meaning, or that an example character's meaning is the meaning of the stroke in all contexts.
- If no suitable verified meaningful character can be found for a stroke, do not present it as an adequately contextualized introduction; surface the content gap for correction.
- Do not invent definitions, examples, stroke geometry, or pronunciation; provide an honest fallback where content is missing.
- Show short, accessible steps with clear progress, keyboard operation, mobile layouts, and reduced-motion support.
- Do not require speech recognition or imply that unverified speech demonstrates mastery.
- Avoid copying Duolingo branding or artwork.

## Design and implementation decisions to resolve

- Determine a practical unit of introduction from actual queue and content data, including items that have several skills.
- Specify persistent phase and retry state so a refresh, lost response, or interrupted session cannot duplicate grading or lose progress.
- Design the repeat limit, spacing, and early-exit behavior against the existing session and scheduler models.
- Verify each item type has enough correct data for its introduction and worked example, including stroke roots and missing audio or geometry.
- Define a safe migration and compatibility path for existing sessions and review states.
- Design the desktop and mobile screens around representative real content and validate the full journey against a disposable database.

## Acceptance

- A new learner receives instruction and a worked example before an unassisted quiz on new material.
- Every new stroke introduction includes a verified meaningful character example, with a clear distinction between stroke name and character meaning.
- The learner can see how a simple item contributes to more complex material without bypassing mastery prerequisites.
- Incorrect quiz answers return for additional practice and remain scheduled for future review.
- Teaching and assisted practice alone do not unlock content or inflate mastery.
- Existing progress survives upgrade, and a session can be resumed safely at every phase.
- Desktop and narrow mobile journeys are accessible, usable, and free of overflow.
