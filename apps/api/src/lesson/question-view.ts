import { randomInt } from 'node:crypto';
import { atomSchema, lessonQuestionViewSchema, type Answer, type Drill, type LessonQuestionView } from '@app/contracts';
import { gradeAnswer } from '@app/domain';
import { publicAtomFields } from '../atom-row.js';
import type { Tx } from '../db.js';
import { hasUsableAudio, lessonDialogueBasename } from '../media/routes.js';
import { resolveWritingPrompt } from '../session/writing-reference-repo.js';
import { LessonError } from './errors.js';
import { pilotNumbers, type LessonQuestionDefinition } from './pilot.js';

export function lessonDrill(question: LessonQuestionDefinition): Drill {
  return question.presentation === 'write-character' ? 'write-strokes' : 'recognize-choice';
}

export function shuffledLessonChoices(question: LessonQuestionDefinition): string[] {
  const choices = [...question.choiceIds];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [choices[i], choices[j]] = [choices[j]!, choices[i]!];
  }
  return choices;
}

export async function lessonAudioUrl(db: Tx, atomId: string, audioDir?: string): Promise<string | null> {
  if (atomId.startsWith('dialogue:')) {
    return await hasUsableAudio(lessonDialogueBasename(atomId), audioDir) ? '/media/' + encodeURIComponent(atomId) : null;
  }
  const row = await db.atom.findUnique({ where: { id: atomId }, select: { audioBasename: true } });
  return await hasUsableAudio(row?.audioBasename ?? null, audioDir) ? '/media/' + encodeURIComponent(atomId) : null;
}

export async function lessonWriting(db: Tx, atomId: string) {
  const row = await db.atom.findUnique({ where: { id: atomId } });
  return row === null ? null : resolveWritingPrompt(db, atomSchema.parse(publicAtomFields(row)));
}

const prompts = {
  'audio-quantity': 'Which number did you hear?',
  'character-quantity': 'What number does this character mean?',
  'quantity-character': 'Which character matches this quantity?',
  'write-character': 'Write this number in Chinese.',
  'audio-character': 'Which character did you hear?',
} as const;

export async function lessonQuestionView(
  db: Tx, definition: LessonQuestionDefinition, repId: string | null, choiceOrder: readonly string[],
  audioDir?: string, trace = false,
): Promise<LessonQuestionView> {
  if (!('number' in definition)) {
    const choices = choiceOrder.map((choiceId) => definition.choices.find((item) => item.id === choiceId));
    if (choices.some((choice) => !choice) || choices.length !== definition.choices.length
      || new Set(choiceOrder).size !== choices.length) throw new Error('Invalid persisted choice order: ' + definition.id);
    return lessonQuestionViewSchema.parse({
      id: definition.id, repId, presentation: definition.presentation, prompt: definition.prompt,
      reading: definition.reading, notice: definition.notice, choices,
      audioUrl: definition.audioId ? await lessonAudioUrl(db, definition.audioId, audioDir) : null, writing: null,
    });
  }
  const { id, number, presentation, skill, targetAtomId } = definition;
  const word = pilotNumbers[number - 1]!;
  const choices = choiceOrder.map((choiceId) => {
    const item = pilotNumbers.find((value) => value.characterId === choiceId || 'n' + value.number === choiceId);
    if (!item || !definition.choiceIds.includes(choiceId)) throw new Error('Invalid authored choice: ' + choiceId);
    if (item.characterId === choiceId) return { id: choiceId, label: item.glyph, glyph: item.glyph };
    return definition.quantityStyle === 'objects'
      ? { id: choiceId, label: item.name, quantity: item.number }
      : { id: choiceId, label: String(item.number) };
  });
  if (choices.length !== definition.choiceIds.length || new Set(choiceOrder).size !== choices.length) {
    throw new Error('Invalid persisted choice order: ' + id);
  }
  const writing = skill === 'write' ? await lessonWriting(db, targetAtomId) : null;
  return lessonQuestionViewSchema.parse({
    id, repId, presentation, prompt: prompts[presentation], choices,
    glyph: presentation === 'character-quantity' ? word.glyph : undefined,
    quantity: presentation === 'quantity-character' || skill === 'write' ? number : undefined,
    audioUrl: skill === 'hear' ? await lessonAudioUrl(db, targetAtomId, audioDir) : null,
    writing: writing && trace ? { ...writing, mode: 'trace' } : writing,
  });
}

export function questionAvailability(view: LessonQuestionView): 'audio' | 'writing' | null {
  if (view.presentation.startsWith('audio-') && view.audioUrl === null) return 'audio';
  if (view.presentation === 'write-character' && view.writing === null) return 'writing';
  return null;
}

export async function gradeLessonQuestion(
  db: Tx, question: LessonQuestionDefinition, answer: Answer, audioDir?: string,
) {
  const word = 'number' in question ? pilotNumbers[question.number - 1] : undefined;
  const view = await lessonQuestionView(db, question, null, question.choiceIds, audioDir);
  const unavailable = questionAvailability(view);
  if (unavailable) throw new LessonError(409, unavailable + '_unavailable');
  if (answer.kind === 'writing-self-check') {
    if (question.skill !== 'write' || !word) throw new LessonError(400, 'invalid_answer');
    return { correct: answer.correct, provenance: 'self_reported' as const, expected: word.glyph };
  }
  if (question.skill === 'write' ? answer.kind !== 'strokes'
    : answer.kind !== 'choice' || !question.choiceIds.includes(answer.choiceId)) {
    throw new LessonError(400, 'invalid_answer');
  }
  const outcome = gradeAnswer({
    drill: lessonDrill(question), atomId: question.targetAtomId, form: word?.glyph ?? '',
    strokeMedians: view.writing?.medians, choiceId: question.correctChoiceId ?? undefined,
  }, answer);
  return {
    ...outcome,
    expected: 'choices' in question ? question.choices.find((choice) => choice.id === question.correctChoiceId)!.label
      : question.skill === 'write' || question.presentation.endsWith('-character') ? word!.glyph : word!.name,
  };
}
