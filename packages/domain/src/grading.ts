import type { Answer, Drill, Point, Provenance } from '@app/contracts';
import { gradeWriting } from './writing.js';

export interface ExpectedAnswer {
  drill: Drill;
  atomId: string;
  form: string;
  answerText?: string;
  choiceId?: string;
  strokeMedians?: readonly (readonly Point[])[];
  slots?: readonly { slotIndex: number; atomId: string }[];
}

export interface GradeOutcome {
  correct: boolean;
  provenance: Provenance;
  expected: string;
}

/** Canonical composition, trimmed, so a decomposed diacritic still compares equal. */
function normalizeText(value: string): string {
  return value.normalize('NFC').trim();
}

function verified(correct: boolean, expected: string): GradeOutcome {
  return { correct, provenance: 'verified', expected };
}

/**
 * Grades a submitted answer against what the server knows to be true. Speech is
 * the one drill whose result cannot be verified - the transcript comes from the
 * client and no audio reaches the server - so it is always self reported, and is
 * excluded from the mastery bar by the caller.
 */
export function gradeAnswer(expected: ExpectedAnswer, answer: Answer): GradeOutcome {
  switch (expected.drill) {
    case 'write-strokes':
      return verified(
        answer.kind === 'strokes' && gradeWriting(expected.strokeMedians ?? [], answer.strokes),
        expected.form,
      );
    case 'recognize-choice':
      return verified(
        answer.kind === 'choice' && answer.choiceId === (expected.choiceId ?? expected.atomId),
        expected.choiceId ?? expected.atomId,
      );

    case 'recall-text':
      const expectedText = expected.answerText ?? expected.form;
      return verified(
        answer.kind === 'text' && normalizeText(answer.text) === normalizeText(expectedText),
        expectedText,
      );

    case 'assemble': {
      const want = [...(expected.slots ?? [])].sort((a, b) => a.slotIndex - b.slotIndex);
      if (answer.kind !== 'assembly' || want.length === 0) return verified(false, expected.form);

      const got = [...answer.slots].sort((a, b) => a.slotIndex - b.slotIndex);
      const same =
        got.length === want.length &&
        want.every(
          (slot, i) => got[i]?.slotIndex === slot.slotIndex && got[i]?.atomId === slot.atomId,
        );

      return verified(same, expected.form);
    }

    case 'say-speech':
      return {
        correct:
          answer.kind === 'speech' &&
          normalizeText(answer.transcript) === normalizeText(expected.form),
        provenance: 'self_reported',
        expected: expected.form,
      };
  }
}
