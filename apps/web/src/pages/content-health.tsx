import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { audioHealthPageSchema, contentHealthSchema, type AudioHealthPage, type ContentHealth, type HealthCategory } from '@app/contracts';
import { apiGet, isCursorRejected } from '../api.js';
import { AtomName } from '../atom-name.js';

type Load<T> = { key: string; kind: 'loading' | 'error' | 'stale' } | { key: string; kind: 'ready'; data: T };
const categories: { id: HealthCategory; label: string; explanation: string }[] = [
  { id: 'audio', label: 'Audio mappings', explanation: 'Required readings without a safe audio mapping.' },
  { id: 'orphans', label: 'Orphan atoms', explanation: 'Atoms outside composition relationships. Review before changing curriculum.' },
  { id: 'mnemonics', label: 'Unreviewed mnemonics', explanation: 'Written mnemonics still awaiting editorial review.' },
  { id: 'decompositions', label: 'Source diagnostics', explanation: 'Seeder warnings about decomposition and reading source material.' },
];
const audioStatus: Record<AudioHealthPage['items'][number]['status'], string> = {
  unmapped: 'No audio mapping',
  'unsafe-mapping': 'Unsafe audio mapping',
  missing: 'File missing',
  'invalid-file': 'Invalid file',
  'present-unverified': 'Present; playback not verified',
  'inspection-unavailable': 'Inspection unavailable',
};

function issueCount(value: number | null, noun: string): string {
  if (value === null) return `Unknown ${noun}`;
  return `${value} ${noun}${value === 1 ? '' : 's'}`;
}

function categoryCount(count: ContentHealth['counts'][HealthCategory] | undefined, loading: boolean): string {
  if (count) return `${issueCount(count.issues, 'issue')}; ${issueCount(count.affectedAtoms, 'affected atom')}`;
  return loading ? 'Loading counts' : 'Counts unavailable';
}

function provenanceLabel(coverage: ContentHealth['diagnosticsCoverage']): string {
  if (coverage === 'captured') return 'captured';
  if (coverage === 'not-captured') return 'not captured';
  return 'unavailable';
}

function emptyIssueMessage(issues: number | null): string {
  if (issues === null) return 'No findings on this page; source coverage is unknown.';
  return 'No findings on this page.';
}

export function ContentHealthPage(): React.JSX.Element {
  const [params, setParams] = useSearchParams();
  const category = categories.find((item) => item.id === params.get('category'))?.id ?? 'audio';
  const view = params.get('view') === 'files' && category === 'audio' ? 'files' : 'issues';
  // The issues list is hidden in the file view, so its cursor would fail without a visible restart.
  const cursor = view === 'issues' ? params.get('cursor') ?? '' : '';
  const audioCursor = params.get('audioCursor') ?? '';
  const [issueAttempt, setIssueAttempt] = useState(0);
  const [audioAttempt, setAudioAttempt] = useState(0);
  const issueKey = `${category}|${cursor}|${issueAttempt}`;
  const audioKey = `${view}|${audioCursor}|${audioAttempt}`;
  const [issues, setIssues] = useState<Load<ContentHealth>>({ key: issueKey, kind: 'loading' });
  const [files, setFiles] = useState<Load<AudioHealthPage>>({ key: audioKey, kind: 'loading' });

  function update(changes: Record<string, string | null>): void {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    }
    setParams(next);
  }

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setIssues({ key: issueKey, kind: 'loading' });
    const query = new URLSearchParams({ category, limit: '50' });
    if (cursor) query.set('cursor', cursor);
    void apiGet(`/content/health?${query}`, contentHealthSchema, controller.signal).then((data) => {
      if (active) setIssues({ key: issueKey, kind: 'ready', data });
    }).catch((error: unknown) => {
      if (active) setIssues({ key: issueKey, kind: isCursorRejected(error, Boolean(cursor)) ? 'stale' : 'error' });
    });
    return () => { active = false; controller.abort(); };
  }, [issueKey, category, cursor]);

  useEffect(() => {
    if (view !== 'files') return;
    const controller = new AbortController();
    let active = true;
    setFiles({ key: audioKey, kind: 'loading' });
    const query = new URLSearchParams({ limit: '50' });
    if (audioCursor) query.set('cursor', audioCursor);
    void apiGet(`/content/health/audio?${query}`, audioHealthPageSchema, controller.signal).then((data) => {
      if (active) setFiles({ key: audioKey, kind: 'ready', data });
    }).catch((error: unknown) => {
      if (active) setFiles({ key: audioKey, kind: isCursorRejected(error, Boolean(audioCursor)) ? 'stale' : 'error' });
    });
    return () => { active = false; controller.abort(); };
  }, [audioKey, view, audioCursor]);

  const visibleIssues = issues.key === issueKey ? issues : { key: issueKey, kind: 'loading' } as const;
  const visibleFiles = files.key === audioKey ? files : { key: audioKey, kind: 'loading' } as const;
  const report = visibleIssues.kind === 'ready' ? visibleIssues.data : null;

  return <div className="study-page health-page">
    <p className="eyebrow">Your study desk</p><h1>Content health</h1>
    <p>Read-only review of content findings. Counts describe warnings and affected atoms, not learning progress.</p>
    <div className="health-cards" role="group" aria-label="Health categories">
      {categories.map(({ id, label, explanation }) => {
        const count = report?.counts[id];
        return <section className="health-card" key={id} aria-label={label}>
          <h2>{label}</h2><p>{explanation}</p>
          <p className="health-count">{categoryCount(count, visibleIssues.kind === 'loading')}</p>
          <button className="study-button" aria-current={category === id ? 'true' : undefined} onClick={() => update({ category: id, view: null, cursor: null, audioCursor: null })}>View {label.toLowerCase()}</button>
        </section>;
      })}
    </div>
    {report && <p className="health-provenance">Diagnostic provenance {provenanceLabel(report.diagnosticsCoverage)}.
      {report.diagnosticsCoverage !== 'captured' && ' Source diagnostic totals are unknown until a compatible seed refreshes provenance. Other categories remain inspectable.'}
    </p>}
    {category === 'audio' && <div className="health-views" role="group" aria-label="Audio views">
      <button className="study-button" aria-current={view === 'issues' ? 'true' : undefined} onClick={() => update({ view: null, cursor: null, audioCursor: null })}>Mapping issues</button>
      <button className="study-button" aria-current={view === 'files' ? 'true' : undefined} onClick={() => update({ view: 'files', cursor: null, audioCursor: null })}>File checks</button>
    </div>}
    {view === 'issues' ? <section className="health-results" aria-label="Issues">
      <h2>{categories.find((item) => item.id === category)?.label} findings</h2>
      {visibleIssues.kind === 'loading' && <p role="status">Loading issues...</p>}
      {visibleIssues.kind === 'error' && <div role="alert"><p>Issues unavailable. Try again.</p><button className="study-button" onClick={() => setIssueAttempt((value) => value + 1)}>Retry issues</button></div>}
      {visibleIssues.kind === 'stale' && <div role="alert"><p>Issue page changed while paging.</p><button className="study-button" onClick={() => update({ cursor: null })}>Restart issues</button></div>}
      {report && <>
        {report.items.length === 0 ? <p>{emptyIssueMessage(report.counts[category].issues)}</p> : <ul className="health-list">{report.items.map((item) => <li key={item.id}>
          <strong>{item.subject}</strong><span className="health-code">{item.code}</span><p>{item.message}</p>
          {item.atoms.length > 0 && <div className="health-atom-links">{item.atoms.map((atom) => <Link key={atom.id} to={`/atom/${encodeURIComponent(atom.id)}`}><AtomName atom={atom} /></Link>)}</div>}
        </li>)}</ul>}
        {report.nextCursor && <button className="study-button" onClick={() => update({ cursor: report.nextCursor })}>Next issues</button>}
      </>}
    </section> : <section className="health-results" aria-label="Audio file checks">
      <h2>Audio file checks</h2><p>Only files on this page are checked. File presence does not verify playback.</p>
      {visibleFiles.kind === 'loading' && <p role="status">Loading file checks...</p>}
      {visibleFiles.kind === 'error' && <div role="alert"><p>File checks unavailable. Try again.</p><button className="study-button" onClick={() => setAudioAttempt((value) => value + 1)}>Retry files</button></div>}
      {visibleFiles.kind === 'stale' && <div role="alert"><p>File page changed while paging.</p><button className="study-button" onClick={() => update({ audioCursor: null })}>Restart files</button></div>}
      {visibleFiles.kind === 'ready' && <>
        <p className="health-inspection">{visibleFiles.data.inspection.inspectedFiles} inspected; {visibleFiles.data.inspection.unavailableFiles} unavailable; {visibleFiles.data.inspection.distinctFiles} distinct files on this page.</p>
        {visibleFiles.data.items.length === 0 ? <p>No audio-required atoms on this page.</p> : <ul className="health-list">{visibleFiles.data.items.map(({ atom, status }) => <li key={atom.id}>
          <Link to={`/atom/${encodeURIComponent(atom.id)}`}><AtomName atom={atom} /></Link><span className="health-file-status">{audioStatus[status]}</span>
        </li>)}</ul>}
        {visibleFiles.data.nextCursor && <button className="study-button" onClick={() => update({ audioCursor: visibleFiles.data.nextCursor })}>Next files</button>}
      </>}
    </section>}
  </div>;
}
