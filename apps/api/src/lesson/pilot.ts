import type { LessonPresentation, StudentCardReading } from '@app/contracts';

const numbers = {
  1: { number: 1, name: 'one', glyph: '一', characterId: 'character:u4e00', audioId: 'syllable:yi1', pinyin: 'yī', writing: 'Draw one horizontal stroke from left to right.' },
  2: { number: 2, name: 'two', glyph: '二', characterId: 'character:u4e8c', audioId: 'syllable:er4', pinyin: 'èr', writing: 'Draw the top stroke first, then the longer bottom stroke. Draw both from left to right.' },
  3: { number: 3, name: 'three', glyph: '三', characterId: 'character:u4e09', audioId: 'syllable:san1', pinyin: 'sān', writing: 'Draw from top to bottom. The middle stroke is shortest and the bottom stroke longest. Draw each from left to right.' },
} as const;
export const pilotNumbers = Object.freeze(Object.values(numbers).map((number) => Object.freeze(number)));
type NumberId = keyof typeof numbers;
type NumberPresentation = Exclude<LessonPresentation, 'audio-choice' | 'reading-choice'>;
const allNumbers = [1, 2, 3] as const;

export type NumberQuestion = Readonly<{
  id: string;
  objectiveId: string;
  number: NumberId;
  targetAtomId: string;
  skill: 'hear' | 'recognize' | 'write';
  presentation: NumberPresentation;
  quantityStyle: 'objects' | 'numerals';
  choiceIds: readonly string[];
  correctChoiceId: string | null;
}>;

export type ContextQuestion = Readonly<{
  id: string;
  objectiveId: string;
  targetAtomId: string;
  skill: 'hear' | 'recognize';
  presentation: 'audio-choice' | 'reading-choice';
  prompt: string;
  reading?: StudentCardReading;
  notice?: { heading: string; detail: string };
  audioId?: string;
  choices: readonly { id: string; label: string; glyph?: string; hour?: number }[];
  choiceIds: readonly string[];
  correctChoiceId: string;
}>;

export type LessonQuestionDefinition = NumberQuestion | ContextQuestion;

export type LessonLearningStep = Readonly<{
  id: string;
  kind: 'teach' | 'example' | 'practice';
  title: string;
  text: string;
  references: readonly NumberId[];
  showCharacters: boolean;
  vocabulary?: readonly { id: string; text: string; pinyin: string; meaning: string; audioId: string }[];
  demonstrate?: NumberId;
  lines?: readonly { id: string; text: string; translation: string; pinyin?: string; audioId: string }[];
  reading?: StudentCardReading;
  notice?: { heading: string; detail: string };
  practice?: LessonQuestionDefinition;
}>;

export function contextStep(id: string, title: string, text: string, content: Pick<LessonLearningStep, 'lines' | 'practice' | 'reading' | 'notice'>): LessonLearningStep {
  return { id, title, text, kind: content.practice ? 'practice' : 'example', references: [], showCharacters: false, ...content };
}

export type LessonDefinition = Readonly<{
  id: string;
  version: number;
  chapterId: string;
  chapterTitle?: string;
  chapterNumber?: number;
  resultText?: string;
  title: string;
  objective: string;
  prerequisiteLessonIds: readonly string[];
  learningSteps: readonly LessonLearningStep[];
  quiz: readonly LessonQuestionDefinition[];
  corrections: readonly Readonly<{
    question: LessonQuestionDefinition;
    steps: readonly LessonLearningStep[];
  }>[];
  reviews: readonly LessonQuestionDefinition[];
}>;

const chapterId = 'first-numbers';
const listeningId = 'first-numbers-1-1';
const recognitionId = 'first-numbers-1-2';
const writingId = 'first-numbers-1-3';

function question(
  lessonId: string, key: string, number: NumberId, presentation: NumberPresentation, quantityStyle: 'objects' | 'numerals' = 'numerals',
): NumberQuestion {
  const audio = presentation.startsWith('audio-');
  const writing = presentation === 'write-character';
  const characters = presentation.endsWith('-character');
  const skill = audio ? 'hear' : writing ? 'write' : 'recognize';
  const targetAtomId = audio ? numbers[number].audioId : numbers[number].characterId;
  return Object.freeze({
    id: `${lessonId}@1/${key}`,
    objectiveId: `${skill}-${number}`,
    number, targetAtomId, skill, presentation, quantityStyle,
    choiceIds: Object.freeze(writing ? [] : pilotNumbers.map((item) => characters ? item.characterId : `n${item.number}`)),
    correctChoiceId: writing ? null : characters ? numbers[number].characterId : `n${number}`,
  });
}

function step(
  id: string, title: string, text: string, references: readonly NumberId[] = [],
  options: Pick<LessonLearningStep, 'demonstrate' | 'practice'> & { example?: boolean; listening?: boolean } = {},
): LessonLearningStep {
  return Object.freeze({
    id, title, text, references: Object.freeze([...references]), showCharacters: !options.listening,
    kind: options.practice ? 'practice' : options.example ? 'example' : 'teach',
    demonstrate: options.demonstrate, practice: options.practice,
  });
}

function defineLesson(
  id: string, title: string, objective: string, prerequisite: string | null, learningSteps: LessonLearningStep[],
  quiz: NumberQuestion[],
): LessonDefinition {
  const firstByObjective = new Map<string, NumberQuestion>();
  for (const item of quiz) {
    if (!firstByObjective.has(item.objectiveId)) firstByObjective.set(item.objectiveId, item);
  }
  const corrections = [...firstByObjective.values()].map((item) => {
    const { number, objectiveId, presentation } = item;
    const word = numbers[number];
    const listening = id === listeningId;
    const contrast = number === 1 ? 2 : 1;
    const correction = question(id, `C-${objectiveId}`, number, presentation, item.quantityStyle === 'objects' ? 'numerals' : 'objects');
    const practice = question(id, `P-${objectiveId}`, number, presentation);
    return Object.freeze({
      question: correction,
      steps: Object.freeze([
        step(`explain-${objectiveId}`, `Revisit ${word.name}`,
          item.skill === 'write' ? word.writing : `Compare ${word.name} with ${numbers[contrast].name}.`,
          item.skill === 'write' ? [number] : [number, contrast],
          { demonstrate: item.skill === 'write' ? number : undefined, listening, example: true }),
        step(`practice-${objectiveId}`, 'Try with support', 'Use the reference while you practice.', [number],
          { practice, demonstrate: item.skill === 'write' ? number : undefined, listening }),
      ]),
    });
  });
  const reviews = [...firstByObjective.values()].map((item) =>
    question(id, `R-${item.objectiveId}`, item.number, item.presentation, item.quantityStyle));
  return Object.freeze({
    id, version: 1, chapterId, title, objective, prerequisiteLessonIds: Object.freeze(prerequisite ? [prerequisite] : []),
    learningSteps: Object.freeze(learningSteps), quiz: Object.freeze(quiz),
    corrections: Object.freeze(corrections), reviews: Object.freeze(reviews),
  });
}

const listening = defineLesson(listeningId, 'Hear your first numbers', 'Choose the quantity for a number you hear.', null, [
  step('listen-intro', 'Listen for one, two, and three',
    'Play each number. Pinyin uses letters and marks to show the sound. You can use it as a guide.', [], { listening: true }),
  ...pilotNumbers.map(({ number, name }) => step(`hear-${number}`, `Hear ${name}`,
    number === 2 ? 'Listen for the pitch falling.' : 'Listen for the steady high pitch.', [number], { listening: true })),
  step('listen-example', 'Match a sound to a quantity', 'The sound yī means one. Play it and look at the single dot.', [1], { listening: true, example: true }),
  ...allNumbers.map((number) => step(`listen-practice-${number}`, 'Match the sound',
    'Play the question, then choose a quantity. You can replay the references below.', allNumbers,
    { practice: question(listeningId, `Practice-${number}`, number, 'audio-quantity', 'objects'), listening: true })),
], [
  question(listeningId, 'Q1', 1, 'audio-quantity', 'objects'),
  question(listeningId, 'Q2', 2, 'audio-quantity'),
  question(listeningId, 'Q3', 3, 'audio-quantity', 'objects'),
  question(listeningId, 'Q4', 2, 'audio-quantity', 'objects'),
  question(listeningId, 'Q5', 1, 'audio-quantity'),
  question(listeningId, 'Q6', 3, 'audio-quantity'),
]);

const recognition = defineLesson(recognitionId, 'Recognize their characters', 'Match each written character to its quantity.', listeningId, [
  step('recognize-recap', 'Recall the three sounds', 'Listen again to one, two, and three.', allNumbers, { listening: true }),
  step('recognize-one', 'Read one', 'Here, one horizontal stroke forms the character for one. Horizontal is the stroke name. One is the meaning of the character.',
    [1], { demonstrate: 1 }),
  step('recognize-two', 'Read two', 'Compare the single stroke for one with the two strokes for two.', [1, 2], { demonstrate: 2 }),
  step('recognize-three', 'Read three', 'Compare all three forms. These characters use the number of lines to show quantity.', allNumbers, { demonstrate: 3 }),
  step('read-example', 'Connect form and meaning', 'Read the two horizontal strokes as two.', [2], { example: true }),
  ...allNumbers.map((number) => step(`read-practice-${number}`, 'Match the form and quantity',
    'Use the references if you need help.', allNumbers,
    { practice: question(recognitionId, `Practice-${number}`, number, number === 2 ? 'quantity-character' : 'character-quantity') })),
], [
  question(recognitionId, 'Q1', 3, 'character-quantity'),
  question(recognitionId, 'Q2', 1, 'character-quantity'),
  question(recognitionId, 'Q3', 2, 'character-quantity'),
  question(recognitionId, 'Q4', 2, 'quantity-character', 'objects'),
]);

const writing = defineLesson(writingId, 'Write and connect', 'Write the three characters from memory and connect them to sounds.', recognitionId, [
  ...pilotNumbers.flatMap(({ number, name, writing: guide }) => [
    step(`write-${number}`, `Watch how to write ${name}`, guide, [number], { demonstrate: number, example: true }),
    step(`trace-${number}`, `Trace ${name}`, 'Follow the guides. Draw one stroke at a time.', [number],
      { demonstrate: number, practice: question(writingId, `Trace-${number}`, number, 'write-character') }),
    step(`recall-${number}`, `Recall ${name}`, 'Try again with a blank canvas.', [],
      { practice: question(writingId, `Recall-${number}`, number, 'write-character') }),
  ]),
  step('connect-example', 'Connect the three forms to their sounds', 'Listen and match the sounds to the characters you wrote.', allNumbers, { example: true }),
], [
  question(writingId, 'Q1', 1, 'write-character'),
  question(writingId, 'Q2', 3, 'write-character'),
  question(writingId, 'Q3', 2, 'write-character'),
  question(writingId, 'Q4', 2, 'audio-character'),
  question(writingId, 'Q5', 1, 'audio-character'),
]);

export const pilotChapter = Object.freeze({
  id: chapterId, title: 'Your first Chinese numbers', lessons: Object.freeze([listening, recognition, writing]),
});

