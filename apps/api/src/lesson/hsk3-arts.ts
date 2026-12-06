import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-arena-3-2';
const hear = 'objective:hsk3-arts:hear-arts-program';
const read = 'objective:hsk3-arts:read-arts-board';
export const hsk3ArtsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听音乐摄影文化', label: 'Match gala, painter, or newspaper cues to music show, camera photo, or culture news by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读音乐摄影牌', label: 'Find the arts feature paired with a cue on a peaks arts board' },
] as const;

const features = {
  concert: 'Music show (音乐表演)',
  photo: 'Camera photo (相机照片)',
  news: 'Culture & news (文化新闻)',
} as const;
type ArtsFeature = keyof typeof features;
const choices = Object.entries(features).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, feature: ArtsFeature, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-arts-program' : 'read-arts-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-arts:' + source.clip } : { notice: { heading: 'Peaks arts board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: feature,
  };
}

const lines = [
  { id: 'ask', text: '晚会音乐节目表演！耳机声音、声，相机照相、拍照三张照片，照名人、画家！', pinyin: 'Wǎnhuì yīnyuè jiémù biǎoyǎn! Ěrjī shēngyīn, shēng, xiàngjī zhàoxiàng, pāizhào sān zhāng zhàopiàn, zhào míngrén, huàjiā!', translation: 'Evening gala music programs and performances! Headphones carry sound, while cameras snap three photos of celebrities and painters!', audioId: 'dialogue:hsk3-arts:01' },
  { id: 'reply', text: '报纸新闻、历史文化故事！一晚会表演，二相机照片！', pinyin: 'Bàozhǐ xīnwén, lìshǐ wénhuà gùshi! Yī wǎnhuì biǎoyǎn, èr xiàngjī zhàopiàn!', translation: 'Newspaper news, history, culture, and stories! First the evening gala show, second camera photos!', audioId: 'dialogue:hsk3-arts:02' },
];
const exchange = contextStep('ask-hsk3-arts', 'Enjoy concerts, photography and cultural shows', 'Listen for 晚会 (gala), 画家 (painter), and 报纸 (newspaper) paired with 音乐表演 (music show), 相机照片 (camera photo), and 文化新闻 (culture and news).', { lines });
const example = contextStep('arts-board-example', 'Read the peaks arts board', 'Tap the ivory arts board. Each row pairs a cue (晚会, 画家, 报纸) with its cultural feature.', {
  notice: { heading: 'Peaks arts board', detail: '晚会　音乐表演\n画家　相机照片\n报纸　文化新闻' },
});
const listen = contextStep('listen', 'Hear which feature matches each arts cue', 'Play the voice and select the feature paired with the cue asked for.', {
  practice: question('practice-hear', 'What matches the painter?', 'photo', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks arts board', 'Open the arts board and choose the feature listed for the cue asked for.', {
  practice: question('practice-read', 'What appears in the newspaper?', 'news', { board: '晚会　音乐表演\n画家　相机照片\n报纸　文化新闻' }),
});

export const hsk3Arts: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-arts', chapterTitle: 'Peaks Sports & Arts Arena', chapterNumber: 30,
  title: 'Enjoy concerts, photography and cultural shows', objective: 'Discuss performances, music, photography, news, and history using 音乐, 节目, 表演, 晚会, 画家, 名人, 故事, 新闻, 报纸, 文化, 历史, 声音, 声, 耳机, 相机, 照相, 拍照, 照片, 照, and 张.',
  prerequisiteLessonIds: ['hsk3-arena-3-1'],
  resultText: 'You matched Peaks Arts cues to music shows, camera photos, and culture news by ear and on the arts board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-arts', 'at-music', 'Music and program', 'Tap the brass headphones for 音乐 (music) and hear 节目 (program, show).', ['音乐', '节目']),
    wordStep('hsk3-arts', 'at-gala', 'Perform and evening gala', 'Pair 表演 (perform, show) with 晚会 (evening gala, party).', ['表演', '晚会']),
    wordStep('hsk3-arts', 'at-fame', 'Painter and celebrity', 'Hear 画家 (painter, artist) and 名人 (celebrity, famous figure).', ['画家', '名人']),
    wordStep('hsk3-arts', 'at-news', 'Story and news', 'Tap the folded gazette for 故事 (story) and 新闻 (news).', ['故事', '新闻']),
    wordStep('hsk3-arts', 'at-culture', 'Newspaper and culture', 'Pair 报纸 (newspaper) with 文化 (culture).', ['报纸', '文化']),
    wordStep('hsk3-arts', 'at-sound', 'History and sound', 'Hear 历史 (history) and 声音 (sound, voice).', ['历史', '声音']),
    wordStep('hsk3-arts', 'at-audio', 'Voice marker and headphones', 'Pair 声 (sound, tone) with 耳机 (headphones, earphones).', ['声', '耳机']),
    wordStep('hsk3-arts', 'at-cam', 'Camera and take pictures', 'Tap the slate 相机 (camera) and hear 照相 (take a photo).', ['相机', '照相']),
    wordStep('hsk3-arts', 'at-snap', 'Shoot photo and photograph', 'Pair 拍照 (take a picture) with 照片 (photograph).', ['拍照', '照片']),
    wordStep('hsk3-arts', 'at-sheet', 'Photograph and flat counter', 'Hear 照 (photograph, shine) and 张 (measure word for photos/paper).', ['照', '张']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Review an evening gala and photo gallery', 'Describe the music performance, camera photos of painters and celebrities, and newspaper culture stories before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is at the gala?', 'news', { clip: '04' }),
    question('quiz-read', 'What is at the gala?', 'photo', { board: '晚会　相机照片\n画家　音乐表演\n报纸　文化新闻' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What appears in the newspaper?', 'concert', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What matches the painter?', 'photo', { board: '晚会　文化新闻\n画家　相机照片\n报纸　音乐表演' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What matches the painter?', 'news', { clip: '06' }),
    question('review-read', 'What appears in the newspaper?', 'concert', { board: '晚会　相机照片\n画家　文化新闻\n报纸　音乐表演' }),
  ],
};
