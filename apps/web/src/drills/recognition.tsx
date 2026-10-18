import type { Answer, RepView } from '@app/contracts';
import { SoundButton } from '../sound-button.js';

type Props = { rep: RepView; disabled: boolean; answer: Answer | null; onAnswer: (answer: Answer) => void; feedback: boolean };

export function RecognitionDrill({ rep, disabled, answer, onAnswer, feedback }: Props): React.JSX.Element {
  const root = rep.atom.kind === 'stroke' ? rep.writing : null;
  const outlineLabel = root?.representative ? 'Representative stroke example' : 'Canonical stroke';
  const [x, y, width, height] = root?.viewBox ?? [0, 0, 1024, 1024];
  return <div className="recognition-drill">
    {root ? <><p>{root.representative ? 'Identify this representative stroke example.' : 'Identify this canonical stroke.'}</p><svg className="recognition-outline" role="img" aria-label={`${outlineLabel}: ${rep.atom.label}`} viewBox={`${x} ${y} ${width} ${height}`}><g transform="scale(1,-1)">{root.paths.map((path, index) => <path key={index} d={path} />)}</g></svg></> : <p className="recognition-target">{rep.atom.form}</p>}
    <fieldset disabled={disabled}><legend>Choose your answer</legend>{rep.choices.map((choice) => <label className="session-choice" key={choice.id}><input type="radio" name={`choice-${rep.id}`} checked={answer?.kind === 'choice' && answer.choiceId === choice.id} onChange={() => onAnswer({ kind: 'choice', choiceId: choice.id })} />{choice.label}</label>)}</fieldset>
    {feedback && rep.atom.kind === 'character' && rep.audioUrl && <p className="recognition-sound"><SoundButton src={rep.audioUrl} /></p>}
  </div>;
}
