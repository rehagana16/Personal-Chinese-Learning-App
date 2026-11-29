import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'welcome-pavilion-1-2';
const hear = 'objective:welcome-requests:hear-request';
const read = 'objective:welcome-requests:read-intent';
export const welcomeRequestsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听请求感受', label: 'Understand a spoken request or feeling at the welcome desk' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读留言意图', label: 'Identify a guest’s request or feeling in a short note' },
] as const;

const intents = {
  call: 'Make a phone call',
  happy: 'Feels happy',
  busy: 'Is busy',
} as const;
type Intent = keyof typeof intents;
const choices = Object.entries(intents).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, intent: Intent, source: { clip: string } | { note: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-request' : 'read-intent',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: listening ? 'What does the guest say or ask?' : 'What does the guest’s note tell you?',
    ...(listening ? { audioId: 'dialogue:welcome-requests:' + source.clip } : { notice: { heading: 'Guest note', detail: source.note } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: intent,
  };
}

const lines = [
  { id: 'ask', text: '请问，我可以打电话吗？', pinyin: 'Qǐngwèn, wǒ kěyǐ dǎ diànhuà ma?', translation: 'Excuse me, may I make a phone call?', audioId: 'dialogue:welcome-requests:01' },
  { id: 'reply', text: '可以，请坐。', pinyin: 'Kěyǐ, qǐng zuò.', translation: 'You may, please have a seat.', audioId: 'dialogue:welcome-requests:02' },
];
const exchange = contextStep('ask-request', 'Make a polite request', 'Listen to how 请问 opens a polite question and 可以 grants permission.', { lines });
const example = contextStep('guest-note', 'Read a guest’s note', 'Tap the ivory note on the desk. Look for a request with 可以 or a feeling after 很.', {
  notice: { heading: 'Guest note', detail: '请问，我可以打电话吗？' },
});
const listen = contextStep('listen', 'Understand the guest’s request', 'Play the voice, then pick the matching object on the desk.', {
  practice: question('practice-hear', 'call', { clip: '03' }),
});
const noteStep = contextStep('read', 'Read the guest’s message', 'Open the note and select what the guest is telling you.', {
  practice: question('practice-read', 'busy', { note: '我很忙，请坐。' }),
});

export const welcomeRequests: LessonDefinition = {
  id, version: 1, chapterId: 'welcome-pavilion', chapterTitle: 'Welcome Pavilion', chapterNumber: 7,
  title: 'Make requests and share feelings', objective: 'Understand polite requests and everyday feelings in speech and short guest notes.',
  prerequisiteLessonIds: ['welcome-pavilion-1-1'],
  resultText: 'You understood polite requests and feelings by ear and in short guest notes. Both skills will return in review.',
  learningSteps: [
    wordStep('welcome-requests', 'welcome-req-ask', 'Ask politely', 'Open a polite question with 请问 and ask permission with 可以.', ['请问', '可以']),
    wordStep('welcome-requests', 'welcome-req-actions', 'Ask to call', 'Tap the desk telephone to hear 打电话 and the note for 请.', ['打电话', '请']),
    wordStep('welcome-requests', 'welcome-req-sit', 'Offer a seat', 'Combine 请 with 坐 to invite someone to sit. Add 吗 for a yes-no question.', ['坐', '吗']),
    wordStep('welcome-requests', 'welcome-req-feelings', 'Share how you feel', 'Compare happy and busy on the guest desk.', ['高兴', '忙']),
    wordStep('welcome-requests', 'welcome-req-degree', 'Add very or not', 'Listen for 不 before 忙 or 打电话 to know what is ruled out.', ['很', '不']),
    wordStep('welcome-requests', 'welcome-req-people', 'Address your guest', 'Review you and I before hearing the full exchange.', ['你', '我']),
    exchange, example, listen, noteStep,
    contextStep('speak', 'Ask and respond aloud', 'Ask politely to make a phone call, then reply as the host and compare with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'happy', { clip: '04' }),
    question('quiz-read', 'call', { note: '请问，我可以打电话吗？' }),
  ],
  corrections: [
    { question: question('correct-hear', 'busy', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'happy', { note: '我不忙，很高兴。' }), steps: [example, noteStep] },
  ],
  reviews: [
    question('review-hear', 'call', { clip: '06' }),
    question('review-read', 'happy', { note: '我很高兴，请坐。' }),
  ],
};
