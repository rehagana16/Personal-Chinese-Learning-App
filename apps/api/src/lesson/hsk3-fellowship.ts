import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-feelings-3-2';
const hear = 'objective:hsk3-fellowship:hear-fellowship-act';
const read = 'objective:hsk3-fellowship:read-fellowship-board';
export const hsk3FellowshipReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听亲友相聚过节', label: 'Match uncle, sisters, or students cues to chatting together, recognizing friends, or celebrating holidays by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读亲友相聚牌', label: 'Find the gathering activity paired with a person cue on a peaks fellowship board' },
] as const;

const gatherings = {
  chat: 'Chat together (一块儿聊天儿)',
  meet: 'Meet & recognize (遇见认得)',
  holiday: 'Welcome & celebrate (欢迎过节)',
} as const;
type FellowshipAct = keyof typeof gatherings;
const choices = Object.entries(gatherings).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, act: FellowshipAct, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-fellowship-act' : 'read-fellowship-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-fellowship:' + source.clip } : { notice: { heading: 'Peaks fellowship board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: act,
  };
}

const lines = [
  { id: 'ask', text: '欢迎咱们！老叔叔、姐妹、男人、女人、男生、女生，出生、来自面前身边！', pinyin: 'Huānyíng zánmen! Lǎo shūshu, jiěmèi, nánrén, nǚrén, nánshēng, nǚshēng, chūshēng, láizì miànqián shēnbiān!', translation: 'Welcome to us all! Longtime uncle, sisters, men, women, boys, and girls, born and hailing right here around us!', audioId: 'dialogue:hsk3-fellowship:01' },
  { id: 'reply', text: '遇到、遇见、认得！咱们一块儿聊、聊天儿，一块儿过节！', pinyin: 'Yùdào, yùjiàn, rènde! Zánmen yíkuàir liáo, liáotiānr, yíkuàir guòjié!', translation: 'Running into, meeting, and recognizing one another! Let us chat together and celebrate the holiday together!', audioId: 'dialogue:hsk3-fellowship:02' },
];
const exchange = contextStep('ask-hsk3-fellowship', 'Chat with friends, welcome guests and celebrate holidays', 'Listen for 叔叔 (uncle), 姐妹 (sisters), and 男生女生 (students) paired with 一块儿聊天儿 (chat together), 遇见认得 (meet and recognize), and 欢迎过节 (welcome and celebrate).', { lines });
const example = contextStep('fellowship-board-example', 'Read the peaks fellowship board', 'Tap the ivory fellowship board. Each row pairs a guest cue (叔叔, 姐妹, 男生女生) with their gathering activity.', {
  notice: { heading: 'Peaks fellowship board', detail: '叔叔　一块儿聊天儿\n姐妹　遇见认得\n男生女生　欢迎过节' },
});
const listen = contextStep('listen', 'Hear which activity matches each guest cue', 'Play the voice and select the gathering activity paired with the cue asked for.', {
  practice: question('practice-hear', 'What do the sisters enjoy?', 'meet', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks fellowship board', 'Open the fellowship board and choose the activity listed for the cue asked for.', {
  practice: question('practice-read', 'What do the students enjoy?', 'holiday', { board: '叔叔　一块儿聊天儿\n姐妹　遇见认得\n男生女生　欢迎过节' }),
});

export const hsk3Fellowship: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-fellowship', chapterTitle: 'Peaks Feelings & Fellowship Hall', chapterNumber: 32,
  title: 'Chat with friends, welcome guests and celebrate holidays', objective: 'Talk about people, origins, chance meetings, and festive chats using 男人, 女人, 男生, 女生, 姐妹, 叔叔, 老, 出生, 来自, 认得, 欢迎, 咱们, 聊, 聊天儿, 一块儿, 身边, 面前, 遇到, 遇见, and 过节.',
  prerequisiteLessonIds: ['hsk3-feelings-3-1'],
  resultText: 'You matched Peaks Fellowship cues to chatting together, meeting and recognizing friends, and welcoming guests for holidays by ear and on the fellowship board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-fellowship', 'fw-adult', 'Man and woman', 'Hear 男人 (man) and 女人 (woman).', ['男人', '女人']),
    wordStep('hsk3-fellowship', 'fw-youth', 'Boy and girl students', 'Pair 男生 (boy, male student) with 女生 (girl, female student).', ['男生', '女生']),
    wordStep('hsk3-fellowship', 'fw-kin', 'Sisters and uncle', 'Hear 姐妹 (sisters) and 叔叔 (uncle).', ['姐妹', '叔叔']),
    wordStep('hsk3-fellowship', 'fw-born', 'Longtime and be born', 'Pair 老 (old, longtime) with 出生 (to be born).', ['老', '出生']),
    wordStep('hsk3-fellowship', 'fw-origin', 'Come from and recognize', 'Tap the welcome arch for 来自 (come from) and 认得 (recognize, know).', ['来自', '认得']),
    wordStep('hsk3-fellowship', 'fw-welcome', 'Welcome and inclusive we', 'Hear 欢迎 (welcome) and 咱们 (we, us together).', ['欢迎', '咱们']),
    wordStep('hsk3-fellowship', 'fw-chat', 'Chat and have a chat', 'Tap the tea tray for 聊 (chat) and 聊天儿 (have a chat).', ['聊', '聊天儿']),
    wordStep('hsk3-fellowship', 'fw-near', 'Together and by one’s side', 'Pair 一块儿 (together) with 身边 (by one’s side).', ['一块儿', '身边']),
    wordStep('hsk3-fellowship', 'fw-meet', 'In front of and encounter', 'Hear 面前 (in front of) and 遇到 (encounter, run into).', ['面前', '遇到']),
    wordStep('hsk3-fellowship', 'fw-fest', 'Meet and celebrate a festival', 'Tap the festival drum for 遇见 (meet) and 过节 (celebrate a holiday).', ['遇见', '过节']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Welcome guests and gather together for a holiday chat', 'Greet uncle, sisters, and students, recognize friends in front of you, and chat together for the festival before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What does uncle enjoy?', 'holiday', { clip: '04' }),
    question('quiz-read', 'What does uncle enjoy?', 'meet', { board: '叔叔　遇见认得\n姐妹　一块儿聊天儿\n男生女生　欢迎过节' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What do the students enjoy?', 'chat', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What do the sisters enjoy?', 'meet', { board: '叔叔　欢迎过节\n姐妹　遇见认得\n男生女生　一块儿聊天儿' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What do the sisters enjoy?', 'holiday', { clip: '06' }),
    question('review-read', 'What do the students enjoy?', 'chat', { board: '叔叔　遇见认得\n姐妹　欢迎过节\n男生女生　一块儿聊天儿' }),
  ],
};
