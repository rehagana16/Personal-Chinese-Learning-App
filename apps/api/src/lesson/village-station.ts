import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'village-station';
const id = 'village-station-1-1';
const hear = 'objective:village-station:hear-travel-plan';
const read = 'objective:village-station:read-departure';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;

export const stationReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '上午坐 / 下午坐', label: 'Identify the vehicle for one leg of a spoken travel plan' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '火车 / 飞机 · 几点', label: 'Read the departure hour for a named service' },
] as const;

const vehicles = [{ id: 'train', label: 'Train' }, { id: 'plane', label: 'Plane' }, { id: 'taxi', label: 'Taxi' }];
const writtenHour = { 1: '一点', 2: '两点', 3: '三点' } as const;
const clocks = [1, 2, 3].map((hour) => ({ id: 'hour-' + hour, label: hour + ' PM', hour }));

function journey(key: string, clip: string, period: 'morning' | 'afternoon', vehicle: 'train' | 'plane' | 'taxi'): ContextQuestion {
  return {
    id: `${id}@1/${key}`, objectiveId: 'hear-travel-plan', targetAtomId: hear, skill: 'hear',
    presentation: 'audio-choice', prompt: `How does the traveler get around in the ${period}?`,
    audioId: audio(clip), choices: vehicles, choiceIds: vehicles.map((v) => v.id), correctChoiceId: vehicle,
  };
}

function departure(key: string, service: 'train' | 'plane', times: Record<'train' | 'plane', keyof typeof writtenHour>): ContextQuestion {
  const lines = Object.entries(times).map(([mode, hour]) => `${mode === 'train' ? '火车' : '飞机'}　下午${writtenHour[hour]}`);
  return {
    id: `${id}@1/${key}`, objectiveId: 'read-departure', targetAtomId: read, skill: 'recognize',
    presentation: 'reading-choice', prompt: `What time does the ${service} leave?`,
    notice: { heading: 'Departure times', detail: lines.join('\n') },
    choices: clocks, choiceIds: clocks.map((c) => c.id), correctChoiceId: 'hour-' + times[service],
  };
}

const transport = wordStep(chapter, 'station-vehicles', 'Explore the station models',
  'Tap the train and the plane or use the word cards. Listen for the name of each vehicle.', ['火车', '飞机']);
const taxi = wordStep(chapter, 'station-taxi', 'Take a taxi',
  'Touch the yellow cab to hear its name. Put the verb before a vehicle to say how you travel.', ['出租车', '坐']);
const periods = wordStep(chapter, 'station-periods', 'Separate the two parts of the day',
  'Listen for the first syllable. It tells you whether a trip happens in the morning or the afternoon.', ['上午', '下午']);
const early = wordStep(chapter, 'station-early', 'Set off at one or two',
  'Find the clocks for one and two. When telling the time, say 两点 for two o’clock.', ['一点', '两点']);
const late = wordStep(chapter, 'station-late', 'Ask for the departure time',
  'Compare three o’clock with the question “what time?” Listen to the hour word in both.', ['三点', '几点']);
const model: LessonLearningStep = {
  id: 'station-model', kind: 'example', title: 'Ask about a departure', references: [], showCharacters: false,
  text: 'Recall 你 (you) and 我 (I) from Tea House. The traveler answers the time question with a part of the day and an hour.',
  lines: [
    { id: 'clerk', text: '你几点坐火车？', pinyin: 'Nǐ jǐ diǎn zuò huǒchē?', translation: 'What time do you take the train?', audioId: audio('01') },
    { id: 'traveler', text: '我下午三点坐火车。', pinyin: 'Wǒ xiàwǔ sān diǎn zuò huǒchē.', translation: 'I take the train at three in the afternoon.', audioId: audio('02') },
  ],
};
const listen: LessonLearningStep = {
  id: 'station-listen', kind: 'practice', title: 'Follow the traveler’s plan', references: [], showCharacters: false,
  text: 'The traveler describes two trips. Listen for the part of the day in the question, then choose its vehicle.',
  practice: journey('practice-hear', '03', 'morning', 'train'),
};
const ticket: LessonLearningStep = {
  id: 'station-ticket', kind: 'practice', title: 'Check the departures', references: [], showCharacters: false,
  text: 'Open the tickets at the counter. Find the requested service and tap the matching clock on the departure board.',
  practice: departure('practice-read', 'train', { plane: 3, train: 2 }),
};

export const villageStation: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 9, chapterTitle: 'Village Station',
  title: 'Find your departure', objective: 'Hear how a traveler gets around and find a departure time in Chinese.',
  prerequisiteLessonIds: ['tea-house-1-1'],
  resultText: 'You followed a spoken travel plan and found a departure time. Both skills will return in review.',
  learningSteps: [transport, taxi, periods, early, late, model, listen, ticket, {
    ...model, id: 'station-speak', title: 'Tell the clerk your plan',
    text: 'Play the question. Answer aloud with your own departure hour before comparing with the traveler. Ask it again using the plane instead.',
  }],
  quiz: [journey('quiz-hear', '04', 'afternoon', 'plane'), departure('quiz-read', 'plane', { plane: 1, train: 2 })],
  corrections: [
    { steps: [periods, { ...listen, id: 'station-listen-again', practice: journey('retry-hear', '04', 'afternoon', 'plane') }],
      question: journey('correct-hear', '05', 'morning', 'taxi') },
    { steps: [early, { ...ticket, id: 'station-ticket-again', practice: departure('retry-read', 'plane', { plane: 1, train: 2 }) }],
      question: departure('correct-read', 'train', { train: 3, plane: 2 }) },
  ],
  reviews: [journey('review-hear', '06', 'afternoon', 'train'), departure('review-read', 'plane', { train: 1, plane: 2 })],
};
