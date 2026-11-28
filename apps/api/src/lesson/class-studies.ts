import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'classroom-1-2';
const hear = 'objective:class-studies:hear-study-profile';
const read = 'objective:class-studies:read-study-board';
export const classStudiesReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听学校学习', label: 'Match a school level to its spoken Chinese study skill' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读学习技能', label: 'Find a school level by its Chinese skill on a study board' },
] as const;

const schools = {
  elementary: 'Elementary school',
  middle: 'Middle school',
  university: 'University',
} as const;
type School = keyof typeof schools;
const choices = Object.entries(schools).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, school: School, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-study-profile' : 'read-study-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:class-studies:' + source.clip } : { notice: { heading: 'Study board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: school,
  };
}

const lines = [
  { id: 'ask', text: '你是学生吗？你在大学学习汉语吗？', pinyin: 'Nǐ shì xuésheng ma? Nǐ zài dàxué xuéxí Hànyǔ ma?', translation: 'Are you a student? Do you study Chinese at a university?', audioId: 'dialogue:class-studies:01' },
  { id: 'reply', text: '我是学生，在大学学习汉语。我会说汉语，会读汉字，会写汉字。', pinyin: 'Wǒ shì xuésheng, zài dàxué xuéxí Hànyǔ. Wǒ huì shuō Hànyǔ, huì dú Hànzì, huì xiě Hànzì.', translation: 'I am a student and study Chinese at a university. I can speak Chinese, read characters and write characters.', audioId: 'dialogue:class-studies:02' },
];
const exchange = contextStep('ask-studies', 'Talk about where you study', 'Listen to 在大学学习汉语 for where someone studies and 会说 / 会读 / 会写 for learned skills.', { lines });
const example = contextStep('study-board-example', 'Read the study board', 'Tap the ivory study board. Each line pairs a school level with a Chinese language skill.', {
  notice: { heading: 'Study board', detail: '小学　会说汉语\n中学　会读汉字\n大学　会写汉字' },
});
const listen = contextStep('listen', 'Hear each school’s study focus', 'Play the voice and select the school practicing the skill asked for.', {
  practice: question('practice-hear', 'Which school practices reading characters?', 'middle', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the study board', 'Open the study board and choose the school paired with the skill asked for.', {
  practice: question('practice-read', 'Which school can write characters?', 'university', { board: '小学　会说汉语\n中学　会读汉字\n大学　会写汉字' }),
});

export const classStudies: LessonDefinition = {
  id, version: 1, chapterId: 'classroom', chapterTitle: 'Classroom', chapterNumber: 13,
  title: 'Describe school and study skills', objective: 'Identify elementary, middle and university schools and Chinese study skills in speech and on a study board.',
  prerequisiteLessonIds: ['classroom-1-1'],
  resultText: 'You matched school levels and Chinese study skills by ear and on the study board. Both skills will return in review.',
  learningSteps: [
    wordStep('class-studies', 'studies-schools', 'Elementary and middle school', 'Tap the small schoolhouse for 小学 and the two-story hall for 中学.', ['小学', '中学']),
    wordStep('class-studies', 'studies-uni', 'University and student', 'Tap the domed hall for 大学 (university) and hear 学生 (student).', ['大学', '学生']),
    wordStep('class-studies', 'studies-learn', 'Study Chinese', 'Combine 学习 (to study) with 汉语 (Chinese language).', ['学习', '汉语']),
    wordStep('class-studies', 'studies-chars', 'Characters and learned ability', 'Hear 汉字 (Chinese characters) and 会 (can, know how to).', ['汉字', '会']),
    wordStep('class-studies', 'studies-skills', 'Speak and read aloud', 'Pair 说 with 汉语 (speak Chinese) and 读 with 汉字 (read characters).', ['说', '读']),
    wordStep('class-studies', 'studies-write', 'Write and at', 'Pair 写 with 汉字 (write characters) and review 在 before a school.', ['写', '在']),
    wordStep('class-studies', 'studies-be', 'Identify yourself as a student', 'Review 是 and 我 in 我是学生.', ['是', '我']),
    wordStep('class-studies', 'studies-ask', 'Ask a fellow student', 'Review 你 and 吗 to ask 你是学生吗？', ['你', '吗']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Introduce your studies aloud', 'Ask whether someone studies Chinese at university, then state your own school and Chinese skills aloud before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which school practices writing characters?', 'university', { clip: '04' }),
    question('quiz-read', 'Which school can read characters?', 'elementary', { board: '小学　会读汉字\n中学　会写汉字\n大学　会说汉语' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which school practices speaking Chinese?', 'elementary', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which school can speak Chinese?', 'middle', { board: '小学　会写汉字\n中学　会说汉语\n大学　会读汉字' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which school practices reading characters?', 'university', { clip: '06' }),
    question('review-read', 'Which school can write characters?', 'elementary', { board: '小学　会写汉字\n中学　会读汉字\n大学　会说汉语' }),
  ],
};
