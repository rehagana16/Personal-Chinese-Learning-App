import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'tea-house';
const id = 'tea-house-1-1';
const hear = 'objective:tea-house:hear-preference';
const read = 'objective:tea-house:read-tray-slip';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;

export const teaReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '喜欢吃 / 喜欢喝', label: 'Identify a guest’s food and drink preferences by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '苹果 / 面包 / 茶 / 水', label: 'Match written food and drink names to a tray' },
] as const;

const trays = {
  'apple-tea': 'Apple and tea', 'apple-water': 'Apple and water',
  'bread-tea': 'Bread and tea', 'bread-water': 'Bread and water',
};
const choices = Object.entries(trays).map(([id, label]) => ({ id, label }));

function serve(key: string, tray: keyof typeof trays, source: { clip: string } | { slip: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: `${id}@1/${key}`, objectiveId: listening ? 'hear-preference' : 'read-tray-slip',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: listening ? 'Which tray has both things the guest likes?' : 'Which tray matches the two names on the slip?',
    audioId: listening ? audio(source.clip) : undefined,
    notice: listening ? undefined : { heading: 'Tray slip', detail: source.slip },
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: tray,
  };
}

const foods = wordStep(chapter, 'tea-foods', 'Find the apple and the bread',
  'Touch the apple or the loaf, or play their word cards. Listen for how each food is named.', ['苹果', '面包']);
const drinks = wordStep(chapter, 'tea-drinks', 'Compare the two drinks',
  'Tea is in the low cup with a handle. Water is in the tall glass. Touch each to hear its name.', ['茶', '水']);
const actions = wordStep(chapter, 'tea-actions', 'Eat or drink',
  'Use the first verb for food and the second for drinks. Try each with something on the counter.', ['吃', '喝']);
const people = wordStep(chapter, 'tea-people', 'Ask someone and answer for yourself',
  'Use the first word to address your guest. Use the second to speak for yourself.', ['你', '我']);
const preference = wordStep(chapter, 'tea-preference', 'Ask what someone likes',
  'The first word expresses a preference. The second stands in for the food or drink you want someone to name.', ['喜欢', '什么']);
const model: LessonLearningStep = {
  id: 'tea-model', kind: 'example', title: 'Listen across the counter', references: [], showCharacters: false,
  text: 'The host asks about drinks. Hear how the guest replaces the question word with a drink.',
  lines: [
    { id: 'host', text: '你喜欢喝什么？', pinyin: 'Nǐ xǐhuan hē shénme?', translation: 'What do you like to drink?', audioId: audio('01') },
    { id: 'guest', text: '我喜欢喝茶。', pinyin: 'Wǒ xǐhuan hē chá.', translation: 'I like to drink tea.', audioId: audio('02') },
  ],
};
const listen: LessonLearningStep = {
  id: 'tea-listen', kind: 'practice', title: 'Serve the guest', references: [], showCharacters: false,
  text: 'Play the guest’s preferences. Pick a tray with both the food and the drink.',
  practice: serve('practice-hear', 'apple-tea', { clip: '03' }),
};
const slip: LessonLearningStep = {
  id: 'tea-slip', kind: 'practice', title: 'Read a tray slip', references: [], showCharacters: false,
  text: 'Open the paper slip at the back of the counter and find both items. You can use the word cards for help.',
  practice: serve('practice-read', 'bread-water', { slip: '面包、水' }),
};

export const teaHouse: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 8, chapterTitle: 'Tea House',
  title: 'Serve a tea tray', objective: 'Hear what a guest likes to eat and drink, then match written food names to a tray.',
  prerequisiteLessonIds: ['welcome-pavilion-1-1'],
  resultText: 'You served a guest by ear and filled a written tray slip. Both skills will return in review.',
  learningSteps: [foods, drinks, actions, people, preference, model, listen, slip, {
    ...model, id: 'tea-speak', title: 'Take a seat as the guest',
    text: 'Play the host’s question. Answer aloud with your own drink before comparing with the guest. Then ask about food using 吃 and answer with a food from the counter.',
  }],
  quiz: [serve('quiz-hear', 'bread-water', { clip: '04' }), serve('quiz-read', 'apple-tea', { slip: '茶、苹果' })],
  corrections: [
    { steps: [actions, drinks, { ...listen, id: 'tea-listen-again', practice: serve('retry-hear', 'bread-water', { clip: '04' }) }],
      question: serve('correct-hear', 'apple-water', { clip: '05' }) },
    { steps: [foods, drinks, { ...slip, id: 'tea-slip-again', practice: serve('retry-read', 'apple-tea', { slip: '茶、苹果' }) }],
      question: serve('correct-read', 'bread-tea', { slip: '面包、茶' }) },
  ],
  reviews: [serve('review-hear', 'bread-tea', { clip: '06' }), serve('review-read', 'apple-water', { slip: '水、苹果' })],
};
