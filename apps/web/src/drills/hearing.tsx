import { useRef, useState } from 'react';
import type { Answer, RepView } from '@app/contracts';

type Props = { rep: RepView; disabled: boolean; answer: Answer | null; onAnswer: (answer: Answer) => void; feedback: boolean };

export function HearingDrill({ rep, disabled, answer, onAnswer, feedback }: Props): React.JSX.Element {
  const audio = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState(false);
  const syllable = rep.atom.kind === 'syllable';
  async function play(): Promise<void> {
    try { await audio.current?.play(); setError(false); }
    catch { setError(true); }
  }
  return <div className="hearing-drill">
    <p>Listen to the reference, then answer.</p>
    {rep.audioUrl && <audio ref={audio} src={rep.audioUrl} preload="none" />}
    <button type="button" className="study-button" disabled={disabled || !rep.audioUrl} onClick={() => void play()}>Play reference audio</button>
    {!rep.audioUrl && <p role="status">Reference audio is unavailable.</p>}
    {error && rep.audioUrl && <p role="status">Reference audio could not play. Try again.</p>}
    {syllable ? <label className="session-text">Type numbered pinyin<input maxLength={64} autoComplete="off" spellCheck={false} disabled={disabled} value={answer?.kind === 'text' ? answer.text : ''} onChange={(event) => onAnswer({ kind: 'text', text: event.target.value })} /></label> : <fieldset disabled={disabled}><legend>Choose what you heard</legend>{rep.choices.map((choice) => <label className="session-choice" key={choice.id}><input type="radio" name={`hearing-${rep.id}`} checked={answer?.kind === 'choice' && answer.choiceId === choice.id} onChange={() => onAnswer({ kind: 'choice', choiceId: choice.id })} />{choice.label}</label>)}</fieldset>}
    {feedback && <p>Reference: {rep.atom.form}{rep.atom.pinyin ? ` (${rep.atom.pinyin})` : ''}</p>}
  </div>;
}
