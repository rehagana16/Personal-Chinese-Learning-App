import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const lessonId = 'introductions-1-1';
const recordings = { ask: '01', reply: '02', wang: '03', chen: '04', li: '05', zhou: '06' } as const;
export const introductionsObjectives = {
  hear: 'objective:introductions:hear-name',
  read: 'objective:introductions:read-name',
} as const;
export const introductionReviewAtoms = [
  { id: introductionsObjectives.hear, kind: 'course-objective', track: 'hanzi', form: '听姓名', label: 'Hear a name in an introduction' },
  { id: introductionsObjectives.read, kind: 'course-objective', track: 'hanzi', form: '读姓名', label: 'Read a name on a student card' },
] as const;

const nameReadings: Record<string, string> = {
  林可: 'Lín Kě', 王安: 'Wáng Ān', 陈山: 'Chén Shān', 李宁: 'Lǐ Níng', 周文: 'Zhōu Wén',
};

function schoolLesson(version: 1 | 2): LessonDefinition {
  function question(
    key: string, name: string, distractor: string,
    stimulus: { audio: keyof typeof recordings } | { card: { name: string; number: number } },
  ): ContextQuestion {
    const listening = 'audio' in stimulus;
    const choices = [name, distractor].map((glyph) => ({
      id: Array.from(glyph, (character) => character.codePointAt(0)!.toString(16)).join('-'),
      label: version === 2 && listening ? nameReadings[glyph]! : glyph,
      glyph: version === 2 && listening ? undefined : glyph,
    }));
    if (version === 2 && 'card' in stimulus) {
      choices[1] = { id: 'student-number', label: String(stimulus.card.number), glyph: undefined };
    }
    return {
      id: `${lessonId}@${version}/${key}`, objectiveId: listening ? 'hear-name' : 'read-name',
      targetAtomId: listening ? introductionsObjectives.hear : introductionsObjectives.read,
      skill: listening ? 'hear' : 'recognize',
      presentation: listening ? 'audio-choice' : 'reading-choice',
      prompt: listening ? 'Whose name did you hear?' : 'Which name is on the student card?',
      audioId: listening ? `dialogue:introductions:${recordings[stimulus.audio]}` : undefined,
      reading: 'card' in stimulus ? stimulus.card : undefined,
      choices, choiceIds: choices.map(({ id }) => id), correctChoiceId: choices[0]!.id,
    };
  }

  function step(
    id: string, title: string, text: string, options: Pick<LessonLearningStep, 'lines' | 'reading' | 'practice'> = {},
  ): LessonLearningStep {
    return { id, kind: options.practice ? 'practice' : options.reading ? 'example' : 'teach',
      title, text, references: [], showCharacters: false, ...options };
  }

  const model = [
    { id: 'ask', text: '你好！你叫什么名字？', translation: 'Hello! What is your name?', ...(version === 2 && { pinyin: 'Nǐ hǎo! Nǐ jiào shénme míngzi?' }), audioId: 'dialogue:introductions:01' },
    { id: 'reply', text: '你好！我叫林可。', translation: 'Hello! My name is Lin Ke.', ...(version === 2 && { pinyin: 'Nǐ hǎo! Wǒ jiào Lín Kě.' }), audioId: 'dialogue:introductions:02' },
  ] as const;
  const exampleCard = { name: '林可', number: 1 };
  const hearPractice = question('practice-hear', '王安', '林可', { audio: 'wang' });
  const readPractice = question('practice-read', '王安', '林可', { card: { name: '王安', number: 2 } });

  return {
    id: lessonId, version, chapterId: 'introductions',
    chapterTitle: 'Introductions', chapterNumber: 2,
    resultText: 'You identified a spoken name and read a student card. These skills will return in spaced reviews.',
    title: 'Meet a classmate', objective: 'Hear a name in a conversation and find it on a student card.',
    prerequisiteLessonIds: ['first-numbers-1-3'],
    learningSteps: [
      ...(version === 2 ? [
        wordStep('introductions', 'greet', 'Greet a classmate', 'Listen to the greeting and how to give your name.', ['你好', '我叫']),
        wordStep('introductions', 'ask', 'Ask a classmate', 'Listen to these two parts of the question.', ['你叫', '什么']),
        wordStep('introductions', 'name-card', 'Inspect the name label', 'Look for this label on a student card.', ['名字']),
      ] : []),
      step('meet', 'Listen to the introductions', 'Play both lines. Listen for the name after 我叫.', { lines: model }),
      step('example-card', 'Read the student card', '名字 means name. The line under it tells you who this card belongs to.', { reading: exampleCard }),
      step('practice-hear', 'Listen for the name', 'Use the pattern 我叫 followed by a name.', { practice: hearPractice }),
      step('practice-read', 'Find the name on the card', 'Look for the label 名字.', { practice: readPractice }),
      step('speak', 'Try saying it aloud', 'Pause after the question and answer with your own name. Replay the model to compare.', { lines: model }),
    ],
    quiz: [
      question('quiz-hear', '陈山', '林可', { audio: 'chen' }),
      question('quiz-read', '刘雨', '王安', { card: { name: '刘雨', number: 3 } }),
    ],
    corrections: [
      { question: question('correct-hear', '李宁', '陈山', { audio: 'li' }), steps: [
        step('hear-example', 'Listen for 我叫', 'The name comes after these two words.', { lines: model }),
        step('hear-retry', 'Practice with a name', 'Listen to the whole reply again.', { practice: hearPractice }),
      ] },
      { question: question('correct-read', '张明', '刘雨', { card: { name: '张明', number: 2 } }), steps: [
        step('read-example', 'Find the name label', 'Use 名字 to find the correct line.', { reading: exampleCard }),
        step('read-retry', 'Practice reading a card', 'Look for the name under 名字.', { practice: readPractice }),
      ] },
    ],
    reviews: [
      question('review-hear', '周文', '王安', { audio: 'zhou' }),
      question('review-read', '何玉', '陈山', { card: { name: '何玉', number: 1 } }),
    ],
  };
}

export const introductions = schoolLesson(1);
export const introductionsV2 = schoolLesson(2);
