import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { atomDetailSchema, type AtomDetail } from '@app/contracts';
import { apiGet } from '../api.js';
import { AtomName } from '../atom-name.js';
import { SoundButton } from '../sound-button.js';

type DetailState = { kind: 'loading'; id: string } | { kind: 'error'; id: string } | { kind: 'ready'; id: string; detail: AtomDetail };

export function AtomDetailPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DetailState>({ kind: 'loading', id });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState({ kind: 'loading', id });
    void apiGet(`/atoms/${encodeURIComponent(id)}`, atomDetailSchema, controller.signal)
      .then((detail) => { if (active) setState({ kind: 'ready', id, detail }); })
      .catch(() => { if (active) setState({ kind: 'error', id }); });
    return () => { active = false; controller.abort(); };
  }, [id, attempt]);

  const visible = state.id === id ? state : { kind: 'loading' } as const;
  return (
    <div className="study-page atom-page">
      <Link className="page-back-link" to="/">Back to Today</Link>
      <p className="eyebrow">Atom detail</p>
      {visible.kind === 'loading' && <p role="status">Loading atom…</p>}
      {visible.kind === 'error' && <div role="alert"><p>Atom detail could not load. Check your connection and try again.</p><button className="study-button" onClick={() => setAttempt((value) => value + 1)}>Retry</button></div>}
      {visible.kind === 'ready' && <>
        <div className="atom-heading"><h1 lang="zh">{visible.detail.atom.form}</h1><span className="atom-status">{visible.detail.unlocked ? 'Unlocked' : 'Locked'}</span></div>
        <p className="atom-reading">{visible.detail.atom.pinyin ?? 'Pinyin unavailable'}</p>
        <p className="atom-meaning">{visible.detail.atom.meaning ?? visible.detail.atom.label}</p>
        {visible.detail.atom.kind === 'character' && visible.detail.atom.pinyin && <section className="atom-section"><h2>Sound</h2>
          <p><Link className="atom-sound-link" to={`/atom/${encodeURIComponent(`syllable:${visible.detail.atom.pinyin}`)}`}>Syllable {visible.detail.atom.pinyin}</Link></p>
          {visible.detail.atom.audioBasename && <SoundButton src={`/media/${encodeURIComponent(visible.detail.atom.id)}`} />}
          {visible.detail.otherReadings.length > 0 && <>
            <h3>Other readings</h3>
            <ul className="atom-list">{visible.detail.otherReadings.map((reading) => <li key={reading.pinyin}>{reading.form} - {reading.meaning}</li>)}</ul>
          </>}
        </section>}
        <section className="atom-section"><h2>Memory note</h2><p>{visible.detail.atom.mnemonic ?? 'No mnemonic available.'}</p><p className="study-note">{visible.detail.atom.mnemonicReviewed ? 'Mnemonic reviewed' : 'Mnemonic not reviewed'}</p></section>
        <section className="atom-section"><h2>Parts and mastery</h2>
          {visible.detail.parts.length === 0 ? <p>No parts listed.</p> : <ul className="atom-list">{visible.detail.parts.map((part) => <li key={`${part.slotIndex}:${part.atom.id}`}>
            <Link to={`/atom/${encodeURIComponent(part.atom.id)}`}><AtomName atom={part.atom} /></Link>
            <span>{part.layout.replace('-', ' ')} · {part.requiredSkills.join(', ')} · <span>{part.mastered ? 'Mastered' : 'Not mastered'}</span></span>
          </li>)}</ul>}
        </section>
        <section className="atom-section"><h2>Builds into</h2>
          {visible.detail.dependents.length === 0 ? <p>No dependent atoms listed.</p> : <ul className="atom-list">{visible.detail.dependents.map((atom) => <li key={atom.id}><Link to={`/atom/${encodeURIComponent(atom.id)}`}><AtomName atom={atom} /></Link></li>)}</ul>}
        </section>
        <section className="atom-section"><h2>Recent practice</h2>
          {visible.detail.history.length === 0 ? <p>No answered practice yet.</p> : <ol className="atom-list">{visible.detail.history.map((entry) => <li key={entry.repId}>{entry.answeredAt.slice(0, 10)} · {entry.skill} · {entry.correct ? 'Correct' : 'Incorrect'} · {entry.rating} · {entry.provenance.replace('_', ' ')}</li>)}</ol>}
        </section>
      </>}
    </div>
  );
}
