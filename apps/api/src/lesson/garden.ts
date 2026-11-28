import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'garden';
const id = 'garden-1-1';
const hear = 'objective:garden:hear-preference';
const read = 'objective:garden:read-program';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;
const activities = { book: '看书', song: '唱歌', tv: '看电视' } as const;
const times = { morning: '上午', afternoon: '下午' } as const;
const places = { home: '家', school: '学校' } as const;
const choices = [{ id: 'book', label: 'Read a book' }, { id: 'song', label: 'Sing' }, { id: 'tv', label: 'Watch TV' }];
const choiceIds = choices.map((choice) => choice.id);
type Activity = keyof typeof activities;
type Entry = readonly [keyof typeof times, keyof typeof places, Activity];

export const gardenReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '喜欢 / 看书 / 唱歌 / 看电视', label: 'Hear which activity a family member likes' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '上午 / 下午 · 学校 / 家', label: 'Find an activity by its time and place' },
] as const;

function preference(key: string, clip: string, parent: 'mother' | 'father', activity: Activity): ContextQuestion {
  return {
    id: `${id}@1/${key}`, objectiveId: 'hear-preference', targetAtomId: hear, skill: 'hear', presentation: 'audio-choice',
    prompt: `What does the ${parent} like to do?`, audioId: audio(clip), choices, choiceIds, correctChoiceId: activity,
  };
}

function program(key: string, entries: [Entry, Entry, Entry], selected: 0 | 1 | 2): ContextQuestion {
  const [time, place, activity] = entries[selected];
  const detail = entries.map(([t, p, a]) => [times[t], places[p], activities[a]].join('　')).join('\n');
  return {
    id: `${id}@1/${key}`, objectiveId: 'read-program', targetAtomId: read, skill: 'recognize', presentation: 'reading-choice',
    prompt: `Which activity is at ${place} in the ${time}?`, notice: { heading: 'Activity program', detail },
    choices, choiceIds, correctChoiceId: activity,
  };
}

const hobbies = wordStep(chapter, 'garden-hobbies', 'Explore the book and microphone',
  'Tap the open book to hear “read a book.” Tap the microphone to hear “sing.”', ['看书', '唱歌']);
const likes = wordStep(chapter, 'garden-likes', 'Say what you like',
  'Tap the TV for the third activity. Put the word for “like” before an activity.', ['看电视', '喜欢']);
const family = wordStep(chapter, 'garden-family', 'Listen for the family member',
  'Say each name aloud. In a sentence about a preference, listen for whose name comes before “like.”', ['妈妈', '爸爸']);
const ask = wordStep(chapter, 'garden-ask', 'Ask about a hobby',
  'Use wǒ when answering about yourself. The phrase zuò shénme asks what someone does.', ['我', '做什么']);
const periods = wordStep(chapter, 'garden-times', 'Look for the time',
  'The first column on the program gives the part of the day. Compare morning and afternoon.', ['上午', '下午']);
const locations = wordStep(chapter, 'garden-locations', 'Look for the place',
  'The second column says where an activity happens. Listen to the words for school and home.', ['学校', '家']);
const model: LessonLearningStep = {
  id: 'garden-model', kind: 'example', title: 'Ask about a family favorite', references: [], showCharacters: false,
  text: 'Hear the question, then listen for the activity in the answer.',
  lines: [
    { id: 'question', text: '妈妈喜欢做什么？', pinyin: 'Māma xǐhuan zuò shénme?', translation: 'What does Mom like to do?', audioId: audio('01') },
    { id: 'reply', text: '妈妈喜欢唱歌。', pinyin: 'Māma xǐhuan chàng gē.', translation: 'Mom likes to sing.', audioId: audio('02') },
  ],
};
const listening: LessonLearningStep = {
  id: 'garden-listen', kind: 'practice', title: 'Hear a family favorite', references: [], showCharacters: false,
  text: 'The speaker talks about two people. Listen for the parent in the question, then tap the matching object.',
  practice: preference('practice-hear', '03', 'mother', 'book'),
};
const reading: LessonLearningStep = {
  id: 'garden-program', kind: 'practice', title: 'Find an activity on the program', references: [], showCharacters: false,
  text: 'Open the program beside the path. Find the line that matches both the time and the place, then tap its activity.',
  practice: program('practice-read', [['afternoon', 'school', 'book'], ['morning', 'school', 'song'], ['morning', 'home', 'tv']], 1),
};
const quizProgram: [Entry, Entry, Entry] = [['morning', 'home', 'song'], ['afternoon', 'school', 'tv'], ['afternoon', 'home', 'book']];

export const garden: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 12, chapterTitle: 'Garden', title: 'Choose a garden activity',
  objective: 'Hear which hobby someone likes and find an activity by its time and place.',
  prerequisiteLessonIds: ['clinic-1-1'], resultText: 'You heard a family preference and read an activity program. Both skills will return in review.',
  learningSteps: [hobbies, likes, family, ask, periods, locations, model, listening, reading, {
    ...model, id: 'garden-speak', title: 'Share your own favorite',
    text: 'Ask what Dad likes to do. Compare the question with the model. Then answer for yourself, starting with wǒ xǐhuan and adding an activity.',
  }],
  quiz: [preference('quiz-hear', '04', 'father', 'song'), program('quiz-read', quizProgram, 2)],
  corrections: [
    { steps: [family, { ...listening, id: 'garden-hear-again', practice: preference('retry-hear', '04', 'father', 'song') }],
      question: preference('correct-hear', '05', 'father', 'book') },
    { steps: [locations, { ...reading, id: 'garden-read-again', practice: program('retry-read', quizProgram, 2) }],
      question: program('correct-read', [['morning', 'home', 'tv'], ['morning', 'school', 'book'], ['afternoon', 'home', 'song']], 0) },
  ],
  reviews: [preference('review-hear', '06', 'father', 'tv'),
    program('review-read', [['morning', 'school', 'tv'], ['afternoon', 'school', 'song'], ['afternoon', 'home', 'book']], 1)],
};
