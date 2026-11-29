import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'village-gate';
const id = 'village-gate-1-1';
const hear = 'objective:village-gate:hear-location';
const read = 'objective:village-gate:read-sign';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;
type Place = 'school' | 'supermarket';
const forms = { school: '学校', supermarket: '超市' };
const otherPlace = (place: Place) => place === 'school' ? 'supermarket' : 'school';

export const gateReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '在哪儿', label: 'Hear where a familiar place is' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '学校 / 超市', label: 'Find a place on a direction sign' },
] as const;

function location(key: string, clip: string, place: Place, where: 'here' | 'there'): ContextQuestion {
  const choices = [
    { id: place + '-' + where, label: `The ${place} is ${where}` },
    { id: otherPlace(place) + '-' + where, label: `The ${otherPlace(place)} is ${where}` },
    { id: place + '-' + (where === 'here' ? 'there' : 'here'),
      label: `The ${place} is ${where === 'here' ? 'there' : 'here'}` },
  ].sort((a, b) => a.id.localeCompare(b.id));
  return { id: `${id}@1/${key}`, objectiveId: 'hear-location', targetAtomId: hear, skill: 'hear',
    presentation: 'audio-choice', prompt: 'What does the guide tell you?', audioId: audio(clip),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: place + '-' + where };
}

function sign(key: string, target: Place, left: Place): ContextQuestion {
  const choices = [{ id: 'left', label: 'Take the left path' }, { id: 'right', label: 'Take the right path' }];
  return { id: `${id}@1/${key}`, objectiveId: 'read-sign', targetAtomId: read, skill: 'recognize',
    presentation: 'reading-choice', prompt: `Which path leads to the ${target}?`,
    notice: { heading: 'Gate sign', detail: `← ${forms[left]}　│　${forms[otherPlace(left)]} →` },
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: target === left ? 'left' : 'right' };
}

const places = wordStep(chapter, 'gate-places', 'Explore the two destinations',
  'The book marks the school. The basket marks the supermarket. Listen to each place name.', ['学校', '超市']);
const markers = wordStep(chapter, 'gate-markers', 'Stand at the gate',
  'The marker by your feet means here. The marker beyond the gate means there.', ['这里', '那里']);
const ask = wordStep(chapter, 'gate-question', 'Ask where a place is',
  '在 tells where something is. Add 哪儿 to ask where. Listen to the two pieces before you put them together.', ['在', '哪儿']);
const model: LessonLearningStep = {
  id: 'gate-exchange', kind: 'example', title: 'Ask the gate guide', references: [], showCharacters: false,
  text: 'Name the place first, then ask where it is. The guide points to the spot beside you.',
  lines: [
    { id: 'ask', text: '学校在哪儿？', translation: 'Where is the school?', pinyin: 'Xuéxiào zài nǎr?', audioId: audio('01') },
    { id: 'reply', text: '在这里。', translation: 'It is here.', pinyin: 'Zài zhèlǐ.', audioId: audio('02') },
  ],
};
const listen: LessonLearningStep = {
  id: 'gate-listen', kind: 'practice', title: 'Find the guide’s destination', text: 'Listen for the place, then for here or there.',
  references: [], showCharacters: false, practice: location('practice-hear', '03', 'supermarket', 'there'),
};
const directions: LessonLearningStep = {
  id: 'gate-directions', kind: 'practice', title: 'Follow a signpost', text: 'Find the place name, then follow its arrow.',
  references: [], showCharacters: false, practice: sign('practice-read', 'school', 'school'),
};

export const villageGate: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 6, chapterTitle: 'Village Gate',
  title: 'Find your way through the gate', objective: 'Understand where a place is and choose a path from a Chinese sign.',
  resultText: 'You followed the guide and read the signpost. Both skills will return in review.',
  prerequisiteLessonIds: ['weather-pavilion-1-1'],
  learningSteps: [places, markers, ask, model, {
    id: 'gate-example', kind: 'example', title: 'Read the arrows', references: [], showCharacters: false,
    text: 'At this junction the supermarket is to the left and the school is to the right. Each arrow belongs to the name beside it.',
    notice: { heading: 'Gate sign', detail: '← 超市　│　学校 →' },
  }, listen, directions, { ...model, id: 'gate-say', title: 'Give someone directions',
    text: 'Ask where the supermarket is. Answer that it is over there. Replay the school exchange if you need a model.' }],
  quiz: [location('quiz-hear', '04', 'school', 'there'), sign('quiz-read', 'supermarket', 'school')],
  corrections: [
    { steps: [markers, listen], question: location('correct-hear', '05', 'supermarket', 'here') },
    { steps: [places, directions], question: sign('correct-read', 'supermarket', 'supermarket') },
  ],
  reviews: [location('review-hear', '06', 'school', 'here'), sign('review-read', 'school', 'supermarket')],
};
