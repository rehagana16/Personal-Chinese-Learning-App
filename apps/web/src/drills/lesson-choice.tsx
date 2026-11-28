import { useId } from 'react';
import type { Answer, LessonNotice, LessonQuestionView, StudentCardReading } from '@app/contracts';
import { SoundButton } from '../sound-button.js';
import { WritingDrill } from './writing.js';

export function QuantityDots({ quantity }: { quantity: number }): React.JSX.Element {
  return <span className="quantity-dots" aria-hidden="true">
    {Array.from({ length: quantity }, (_, index) => <span key={index} />)}
  </span>;
}

export function StudentCard({ name, number, age, country }: StudentCardReading) {
  const fields = <dl className="student-card" aria-label="Student card">
    <div><dt lang="zh">名字</dt><dd lang="zh">{name}</dd></div>
    <div><dt>Student no.</dt><dd>{number}</dd></div>
    {age && <div><dt lang="zh">年龄</dt><dd lang="zh">{age}</dd></div>}
    {country && <div><dt lang="zh">国籍</dt><dd lang="zh">{country}</dd></div>}
  </dl>;
  return age || country ? <details className="visitor-note" data-world-object="Student card|Student desk">
    <summary>Inspect student card</summary>{fields}
  </details> : fields;
}

export function ClassNotice({ heading, detail }: LessonNotice) {
  return <div className="class-notice" role="group" aria-label={heading === '上课' ? 'Class notice' : heading}>
    <strong lang={heading === '上课' ? 'zh' : undefined}>{heading}</strong>
    <p lang="zh">{detail}</p>
  </div>;
}

export function ClockFace({ hour }: { hour: number }) {
  return <span className="clock-face" aria-hidden="true">
    <span className="clock-hour" style={{ transform: `rotate(${hour * 30}deg)` }} />
    <span className="clock-minute" />
  </span>;
}

export type NoticeObject = { mesh: string; label: string } | { cards: string[] };

export function SceneNotice({ notice, object }: { notice: LessonNotice; object?: NoticeObject }) {
  const group = useId();
  if (object && 'cards' in object) {
    const lines = notice.detail.split('\n');
    if (lines.length === object.cards.length) {
      return <div className="student-card-rack" role="group" aria-label={notice.heading}>
        {lines.map((line, i) => <details key={object.cards[i]} name={group} className="visitor-note" data-world-object={object.cards[i]}>
          <summary>Student card {i + 1}</summary>
          <p lang="zh">{line}</p>
        </details>)}
      </div>;
    }
  } else if (object) {
    return <details className="visitor-note" data-world-object={object.mesh}>
      <summary>{object.label}</summary><ClassNotice {...notice} />
    </details>;
  }
  return <ClassNotice {...notice} />;
}

type Props = {
  question: LessonQuestionView;
  answer: Answer | null;
  onAnswer: (answer: Answer) => void;
  disabled: boolean;
  audioReady?: boolean;
  onPlayback?: (ok: boolean) => void;
  onDrawingChange?: (drawing: boolean) => void;
  selfCheck?: boolean;
  worldObjects?: Readonly<Record<string, string>>;
  speakerObject?: string;
  messageObject?: NoticeObject;
};

export function LessonQuestionInput({ question, answer, onAnswer, disabled, audioReady = false, onPlayback, onDrawingChange, selfCheck = false, worldObjects, speakerObject, messageObject }: Props) {
  const name = useId();
  const { presentation, prompt, quantity, glyph, audioUrl, writing } = question;
  if (presentation === 'write-character') {
    return <div>
      <p>{prompt} <strong className="lesson-number">{quantity}</strong></p>
      <WritingDrill rep={{ id: question.repId ?? question.id, writing }} disabled={disabled}
        selfCheck={selfCheck}
        value={answer?.kind === 'strokes' ? answer.strokes : []}
        onChange={(strokes) => onAnswer({ kind: 'strokes', strokes })} onDrawingChange={onDrawingChange} />
    </div>;
  }
  return <div className="lesson-choice">
    {audioUrl && <div data-world-object={speakerObject}><SoundButton src={audioUrl} slow onPlayback={onPlayback} /></div>}
    <fieldset disabled={disabled || (!!audioUrl && !audioReady)}>
      <legend>{prompt}</legend>
      {glyph && <p className="recognition-target lesson-glyph" lang="zh">{glyph}</p>}
      {question.reading && <StudentCard {...question.reading} />}
      {question.notice && <SceneNotice notice={question.notice} object={messageObject} />}
      {quantity && <p><span className="lesson-number">{quantity}</span> <QuantityDots quantity={quantity} /></p>}
      <div className="lesson-options">
        {question.choices.map((choice) => (
          <label key={choice.id} className="session-choice lesson-option" data-world-object={worldObjects?.[choice.id]}>
            <input type="radio" name={name} value={choice.id} aria-label={choice.label}
              lang={choice.glyph ? 'zh' : undefined} checked={answer?.kind === 'choice' && answer.choiceId === choice.id}
              onChange={() => onAnswer({ kind: 'choice', choiceId: choice.id })} />
            {choice.glyph ? <span lang="zh" className="lesson-option-glyph">{choice.glyph}</span>
              : choice.quantity ? <QuantityDots quantity={choice.quantity} />
                : <span className={choice.hour ? 'clock-choice' : undefined}>{choice.hour && <ClockFace hour={choice.hour} />}{choice.label}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  </div>;
}
