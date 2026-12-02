import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'welcome-pavilion-1-3';
const hear = 'objective:social-calls:hear-social-circle';
const read = 'objective:social-calls:read-guest-board';
export const socialCallsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听通话与人际', label: 'Match a social update to the right person by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读访客名录', label: 'Find the person paired with a social update on a guest board' },
] as const;

const people = {
  boyfriend: 'Boyfriend (男朋友)',
  girlfriend: 'Girlfriend (女朋友)',
  child: 'Young child (小朋友)',
} as const;
type Person = keyof typeof people;
const choices = Object.entries(people).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, person: Person, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-social-circle' : 'read-guest-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:social-calls:' + source.clip } : { notice: { heading: 'Guest & call board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: person,
  };
}

const lines = [
  { id: 'ask', text: '喂，您有电话！你们认识他们、她们？', pinyin: 'Wèi, nín yǒu diànhuà! Nǐmen rènshi tāmen, tāmen?', translation: 'Hello, you have a phone call! Do you all know them?', audioId: 'dialogue:social-calls:01' },
  { id: 'reply', text: '认识！男朋友、女朋友住家，家有三口人，小朋友有事叫你们！', pinyin: 'Rènshi! Nánpéngyou, nǚpéngyou zhù jiā, jiā yǒu sān kǒu rén, xiǎopéngyǒu yǒu shì jiào nǐmen!', translation: 'We know them! The boyfriend and girlfriend live at home, the family has three people, and the little child calls you all with a matter!', audioId: 'dialogue:social-calls:02' },
];
const exchange = contextStep('ask-social-calls', 'Answer calls and introduce people', 'Listen for 电话 (phone call), 住家 (live at home), and 有事 (have a matter), and who each refers to.', { lines });
const example = contextStep('social-board-example', 'Read the guest and call board', 'Tap the ivory guest plaque. Each row pairs a status (电话, 住家, 有事) with a person.', {
  notice: { heading: 'Guest & call board', detail: '电话　男朋友\n住家　女朋友\n有事　小朋友' },
});
const listen = contextStep('listen', 'Hear who has each update', 'Play the voice and select the person paired with the status asked for.', {
  practice: question('practice-hear', 'Who has a phone call?', 'boyfriend', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the guest and call board', 'Open the guest board and choose the person paired with the status asked for.', {
  practice: question('practice-read', 'Who lives at home?', 'girlfriend', { board: '电话　男朋友\n住家　女朋友\n有事　小朋友' }),
});

export const socialCalls: LessonDefinition = {
  id, version: 1, chapterId: 'welcome-pavilion', chapterTitle: 'Welcome Pavilion', chapterNumber: 6,
  title: 'Take calls and introduce circles', objective: 'Use polite phone greetings, plural pronouns, family counters, and introductions by ear and on a guest board.',
  prerequisiteLessonIds: ['welcome-pavilion-1-2'],
  resultText: 'You matched phone calls and household updates to the right people by ear and on the guest board. Both skills will return in review.',
  learningSteps: [
    wordStep('social-calls', 'call-know', 'Be called and know', 'Hear 叫 (to be called) and 认识 (to know, get to know).', ['叫', '认识']),
    wordStep('social-calls', 'call-polite', 'Polite you and phone hello', 'Use 您 (polite you) and 喂 (hello on the phone).', ['您', '喂']),
    wordStep('social-calls', 'call-phone', 'Telephone and male', 'Hear 电话 (telephone) and 男 (male).', ['电话', '男']),
    wordStep('social-calls', 'call-gender', 'Female and boyfriend', 'Pair 女 (female) with 男朋友 (boyfriend).', ['女', '男朋友']),
    wordStep('social-calls', 'call-friends', 'Girlfriend and young child', 'Hear 女朋友 (girlfriend) and 小朋友 (little child, young friend).', ['女朋友', '小朋友']),
    wordStep('social-calls', 'call-plurals1', 'Plural suffix and you all', 'Add 们 to make plural pronouns like 你们 (you all).', ['们', '你们']),
    wordStep('social-calls', 'call-plurals2', 'They (men/mixed and women)', 'Compare 他们 (they, men or mixed) with 她们 (they, women).', ['他们', '她们']),
    wordStep('social-calls', 'call-home', 'Family counter and reside', 'Count household members with 口 (三口人) and hear 住 (to live).', ['口', '住']),
    wordStep('social-calls', 'call-matter', 'Matter and home', 'Hear 事 (matter, affair) and review 家 (home, family).', ['事', '家']),
    wordStep('social-calls', 'call-anchors', 'Person and to have', 'Review 人 (person) and 有 (to have) for household descriptions.', ['人', '有']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Answer a call and introduce your circle', 'Greet a caller politely with 喂 and 您, then say who lives at home and how many people are in the family before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Who lives at home?', 'child', { clip: '04' }),
    question('quiz-read', 'Who has an errand to handle?', 'boyfriend', { board: '电话　小朋友\n住家　女朋友\n有事　男朋友' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Who has an errand to handle?', 'girlfriend', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Who has a phone call?', 'child', { board: '电话　小朋友\n住家　男朋友\n有事　女朋友' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Who has a phone call?', 'girlfriend', { clip: '06' }),
    question('review-read', 'Who lives at home?', 'boyfriend', { board: '电话　女朋友\n住家　男朋友\n有事　小朋友' }),
  ],
};
