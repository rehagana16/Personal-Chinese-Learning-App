import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'welcome-pavilion';
const id = 'welcome-pavilion-1-1';
const hear = 'objective:welcome-pavilion:hear-visitor';
const read = 'objective:welcome-pavilion:read-message';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;

export const welcomeReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '你好 / 再见', label: 'Reply to a visitor’s spoken greeting or polite expression' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '谢谢 / 对不起', label: 'Reply to a short social message' },
] as const;

const replies = { hello: '你好', goodbye: '再见', thanks: '不客气', apology: '没关系' } as const;
const choices = Object.entries(replies).map(([id, label]) => ({ id, label, glyph: label }));

function exchange(key: string, reply: keyof typeof replies, source: { clip: string } | { message: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: `${id}@1/${key}`, objectiveId: listening ? 'hear-visitor' : 'read-message',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: listening ? 'What would you say back to the visitor?' : 'Which reply fits the visitor’s message?',
    audioId: listening ? audio(source.clip) : undefined,
    notice: listening ? undefined : { heading: 'Visitor’s message', detail: source.message },
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: reply,
  };
}

const greeting = wordStep(chapter, 'welcome-greetings', 'Meet the visitor',
  'Greet someone arriving with 你好. Say 再见 when they leave. You can answer each with the same phrase.', ['你好', '再见']);
const gratitude = wordStep(chapter, 'welcome-thanks', 'Accept a thank-you',
  'The visitor thanks the host. The host replies that they are welcome. Listen to each person’s part.', ['谢谢', '不客气']);
const apology = wordStep(chapter, 'welcome-apology', 'Respond to an apology',
  'The visitor apologizes. The host reassures them that it is okay. Replay each side.', ['对不起', '没关系']);
const model: LessonLearningStep = {
  id: 'welcome-model', kind: 'example', title: 'Listen at the welcome desk', references: [], showCharacters: false,
  text: 'The host hands over a village map. Listen to the visitor, then to the host’s reply.',
  lines: [
    { id: 'visitor', text: '谢谢！', translation: 'Thank you!', pinyin: 'Xièxie!', audioId: audio('01') },
    { id: 'host', text: '不客气。', translation: 'You’re welcome.', pinyin: 'Bú kèqi.', audioId: audio('02') },
  ],
};
const listen: LessonLearningStep = {
  id: 'welcome-listen', kind: 'practice', title: 'Take the host’s place', references: [], showCharacters: false,
  text: 'Tap the visitor in the travel hat or use Play sound. Choose what you would say next.',
  practice: exchange('practice-hear', 'hello', { clip: '03' }),
};
const message: LessonLearningStep = {
  id: 'welcome-message', kind: 'practice', title: 'Open a visitor’s message', references: [], showCharacters: false,
  text: 'Open the envelope on the desk or choose Read visitor’s message. Read it and choose a reply.',
  practice: exchange('practice-read', 'apology', { message: '对不起！' }),
};

export const welcomePavilion: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 7, chapterTitle: 'Welcome Pavilion',
  title: 'Welcome a visitor', objective: 'Choose a polite reply to a visitor in person and in a short message.',
  prerequisiteLessonIds: ['village-gate-1-1'],
  resultText: 'You answered a visitor and replied to a message. Both skills will return in review.',
  learningSteps: [greeting, gratitude, apology, model, listen, message, {
    ...model, id: 'welcome-speak', title: 'Try the exchange aloud',
    text: 'Play the visitor’s line. Say your reply aloud before playing the host’s line to compare.',
  }],
  quiz: [exchange('quiz-hear', 'apology', { clip: '04' }), exchange('quiz-read', 'thanks', { message: '谢谢！' })],
  corrections: [
    { steps: [apology, gratitude, { ...listen, id: 'welcome-listen-again',
      practice: exchange('practice-hear-again', 'apology', { clip: '04' }) }],
      question: exchange('correct-hear', 'thanks', { clip: '05' }) },
    { steps: [gratitude, greeting, { ...message, id: 'welcome-message-again',
      practice: exchange('practice-read-again', 'thanks', { message: '谢谢！' }) }],
      question: exchange('correct-read', 'goodbye', { message: '再见。' }) },
  ],
  reviews: [exchange('review-hear', 'goodbye', { clip: '06' }), exchange('review-read', 'hello', { message: '你好！' })],
};
