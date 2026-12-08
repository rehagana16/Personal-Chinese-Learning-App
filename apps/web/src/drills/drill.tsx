import type { Answer, RepView } from '@app/contracts';
import { RecognitionDrill } from './recognition.js';
import { HearingDrill } from './hearing.js';
import { AssemblyDrill } from './assembly.js';
import { LessonQuestionInput, type NoticeObject } from './lesson-choice.js';
import { WritingDrill } from './writing.js';

export type DrillProps = {
  rep: RepView;
  disabled: boolean;
  answer: Answer | null;
  onAnswer: (answer: Answer) => void;
  feedback: boolean;
  onDrawingChange?: (drawing: boolean) => void;
  audioReady?: boolean;
  onPlayback?: (ok: boolean) => void;
  worldObjects?: Readonly<Record<string, string>>;
  messageObject?: NoticeObject;
  hoveredMesh?: string | null;
  onHoverMesh?: (mesh: string | null) => void;
};

export function supportsDrill(rep: RepView): boolean {
  return rep.lessonQuestion !== undefined || (rep.skill === 'recognize' && rep.drill === 'recognize-choice' && (rep.atom.kind !== 'stroke' || rep.writing !== null))
    || (rep.skill === 'hear' && (rep.atom.kind === 'syllable' ? rep.drill === 'recall-text' : rep.drill === 'recognize-choice'))
    || (rep.skill === 'assemble' && rep.drill === 'assemble')
    || (rep.skill === 'write' && rep.drill === 'write-strokes' && rep.writing !== null);
}

export function DrillInput(props: DrillProps): React.JSX.Element {
  const { rep } = props;
  if (rep.lessonQuestion) return <LessonQuestionInput {...props} question={rep.lessonQuestion} />;
  if (!supportsDrill(rep)) return <p role="alert">This drill combination is not supported in this client.</p>;
  if (rep.skill === 'recognize' && rep.drill === 'recognize-choice') return <RecognitionDrill {...props} />;
  if (rep.skill === 'hear' && (rep.drill === 'recognize-choice' || rep.drill === 'recall-text')) return <HearingDrill {...props} />;
  if (rep.skill === 'assemble' && rep.drill === 'assemble') return <AssemblyDrill key={rep.id} {...props} />;
  if (rep.skill === 'write' && rep.drill === 'write-strokes') return <WritingDrill rep={rep} disabled={props.disabled} value={props.answer?.kind === 'strokes' ? props.answer.strokes : []} onChange={(strokes) => props.onAnswer({ kind: 'strokes', strokes })} onDrawingChange={props.onDrawingChange} />;
  return <p role="alert">This drill combination is not supported in this client.</p>;
}
