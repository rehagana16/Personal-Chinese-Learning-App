import { useId } from 'react';
import type { Answer, LessonNotice, LessonQuestionView, StudentCardReading } from '@app/contracts';
import { SoundButton } from '../sound-button.js';
import { matchesMesh, splitMeshes } from '../world/lesson-props.js';
import { WritingDrill } from './writing.js';

export function QuantityDots({ quantity }: { quantity: number }): React.JSX.Element {
  return <span className="quantity-dots" aria-hidden="true">
    {Array.from({ length: quantity }, (_, index) => <span key={index} />)}
  </span>;
}

export function StudentCard({
  name, number, age, country, hoveredMesh = null, onHoverMesh,
}: StudentCardReading & {
  hoveredMesh?: string | null;
  onHoverMesh?: (mesh: string | null) => void;
}) {
  const fields = <dl className="student-card" aria-label="Student card">
    <div><dt lang="zh">名字</dt><dd lang="zh">{name}</dd></div>
    <div><dt>Student no.</dt><dd>{number}</dd></div>
    {age && <div><dt lang="zh">年龄</dt><dd lang="zh">{age}</dd></div>}
    {country && <div><dt lang="zh">国籍</dt><dd lang="zh">{country}</dd></div>}
  </dl>;
  const synced = matchesMesh('Student card|Student desk', hoveredMesh);
  return age || country ? <details
    className={`visitor-note${synced ? ' scene-synced' : ''}`}
    data-world-object="Student card|Student desk"
    data-scene-notice="primary"
    onMouseEnter={() => onHoverMesh?.('Student card')}
    onMouseLeave={() => onHoverMesh?.(null)}
  >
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

export function SceneNotice({
  notice, object, hoveredMesh = null, onHoverMesh,
}: {
  notice: LessonNotice;
  object?: NoticeObject;
  hoveredMesh?: string | null;
  onHoverMesh?: (mesh: string | null) => void;
}) {
  const group = useId();
  if (object && 'cards' in object) {
    const lines = notice.detail.split('\n');
    if (lines.length === object.cards.length) {
      return <div className="student-card-rack" role="group" aria-label={notice.heading}>
        {lines.map((line, i) => {
          const mesh = object.cards[i]!;
          const synced = matchesMesh(mesh, hoveredMesh);
          return <details
            key={mesh}
            name={group}
            className={`visitor-note${synced ? ' scene-synced' : ''}`}
            data-world-object={mesh}
            data-scene-notice-card={i}
            onMouseEnter={() => onHoverMesh?.(mesh)}
            onMouseLeave={() => onHoverMesh?.(null)}
          >
            <summary>Student card {i + 1}</summary>
            <p lang="zh">{line}</p>
          </details>;
        })}
      </div>;
    }
  } else if (object) {
    const primaryMesh = splitMeshes(object.mesh)[0] ?? null;
    const synced = matchesMesh(object.mesh, hoveredMesh);
    return <details
      className={`visitor-note${synced ? ' scene-synced' : ''}`}
      data-world-object={object.mesh}
      data-scene-notice="primary"
      onMouseEnter={() => { if (primaryMesh) onHoverMesh?.(primaryMesh); }}
      onMouseLeave={() => { if (primaryMesh) onHoverMesh?.(null); }}
    >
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
  hoveredMesh?: string | null;
  onHoverMesh?: (mesh: string | null) => void;
};

export function LessonQuestionInput({
  question, answer, onAnswer, disabled, audioReady = false, onPlayback, onDrawingChange,
  selfCheck = false, worldObjects, speakerObject, messageObject, hoveredMesh = null, onHoverMesh,
}: Props) {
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
      {question.reading && <StudentCard {...question.reading} hoveredMesh={hoveredMesh} onHoverMesh={onHoverMesh} />}
      {question.notice && <SceneNotice notice={question.notice} object={messageObject} hoveredMesh={hoveredMesh} onHoverMesh={onHoverMesh} />}
      {quantity && <p><span className="lesson-number">{quantity}</span> <QuantityDots quantity={quantity} /></p>}
      <div className="lesson-options">
        {question.choices.map((choice) => {
          const spec = worldObjects?.[choice.id];
          const primaryMesh = splitMeshes(spec)[0] ?? null;
          const synced = matchesMesh(spec, hoveredMesh);
          return (
            <label
              key={choice.id}
              className={`session-choice lesson-option${synced ? ' scene-synced' : ''}`}
              data-world-object={spec}
              onMouseEnter={() => { if (primaryMesh) onHoverMesh?.(primaryMesh); }}
              onMouseLeave={() => { if (primaryMesh) onHoverMesh?.(null); }}
            >
              <input type="radio" name={name} value={choice.id} aria-label={choice.label}
                lang={choice.glyph ? 'zh' : undefined} checked={answer?.kind === 'choice' && answer.choiceId === choice.id}
                onFocus={() => { if (primaryMesh) onHoverMesh?.(primaryMesh); }}
                onBlur={() => { if (primaryMesh) onHoverMesh?.(null); }}
                onChange={() => onAnswer({ kind: 'choice', choiceId: choice.id })} />
              {choice.glyph ? <span lang="zh" className="lesson-option-glyph">{choice.glyph}</span>
                : choice.quantity ? <QuantityDots quantity={choice.quantity} />
                  : <span className={choice.hour ? 'clock-choice' : undefined}>{choice.hour && <ClockFace hour={choice.hour} />}{choice.label}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  </div>;
}
