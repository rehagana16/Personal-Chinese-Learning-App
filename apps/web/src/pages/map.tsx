import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { VillageWorld } from '../village-world.js';
import { progressNeighborhoodSchema, progressPageSchema, type ProgressNeighborhood, type ProgressPage } from '@app/contracts';
import { apiGet, ApiError, isCursorRejected } from '../api.js';
import { ProgressNeighborhoodView } from '../progress/neighborhood.js';
import { AtomName, atomName } from '../atom-name.js';

type Load<T> = { key: string; kind: 'loading' | 'error' | 'stale' | 'missing' } | { key: string; kind: 'ready'; data: T };
const tracks = ['all', 'hanzi', 'pinyin'] as const;
const states = ['all', 'locked', 'unlocked', 'mastered'] as const;
const trackLabels = { all: 'All tracks', hanzi: 'Hanzi', pinyin: 'Pinyin' };
const stateLabels = { all: 'All states', locked: 'Locked', unlocked: 'Unlocked', mastered: 'Mastered' };

export function MapPage(): React.JSX.Element {
  const [params, setParams] = useSearchParams();
  const returnId = useLocation().state?.lessonSessionId;
  const track = tracks.find((value) => value === params.get('track')) ?? 'all';
  const state = states.find((value) => value === params.get('state')) ?? 'unlocked';
  const focus = params.get('focus') ?? '';
  const cursor = params.get('cursor') ?? '';
  const partsCursor = params.get('partsCursor') ?? '';
  const buildsCursor = params.get('buildsCursor') ?? '';
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [focusAttempt, setFocusAttempt] = useState(0);
  const catalogKey = `${track}|${state}|${cursor}|${catalogAttempt}`;
  const focusKey = `${focus}|${partsCursor}|${buildsCursor}|${focusAttempt}`;
  const [catalog, setCatalog] = useState<Load<ProgressPage>>({ key: catalogKey, kind: 'loading' });
  const [detail, setDetail] = useState<Load<ProgressNeighborhood>>({ key: focusKey, kind: 'loading' });
  const [staleDirections, setStaleDirections] = useState<{ parts: boolean; builds: boolean }>({ parts: false, builds: false });

  function update(changes: Record<string, string | null>): void {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { state: typeof returnId === 'string' ? { lessonSessionId: returnId } : null });
  }

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setCatalog({ key: catalogKey, kind: 'loading' });
    const query = new URLSearchParams({ track, state, limit: '50' });
    if (cursor) query.set('cursor', cursor);
    void apiGet(`/progress?${query}`, progressPageSchema, controller.signal).then((data) => {
      if (active) setCatalog({ key: catalogKey, kind: 'ready', data });
    }).catch((error: unknown) => {
      if (active) setCatalog({ key: catalogKey, kind: isCursorRejected(error, Boolean(cursor)) ? 'stale' : 'error' });
    });
    return () => { active = false; controller.abort(); };
  }, [catalogKey, track, state, cursor]);

  useEffect(() => {
    if (!focus) return;
    const controller = new AbortController();
    let active = true;
    setDetail({ key: focusKey, kind: 'loading' });
    setStaleDirections({ parts: false, builds: false });
    const query = new URLSearchParams({ limit: '24' });
    if (partsCursor) query.set('partsCursor', partsCursor);
    if (buildsCursor) query.set('buildsCursor', buildsCursor);
    const path = `/progress/${encodeURIComponent(focus)}?${query}`;
    void apiGet(path, progressNeighborhoodSchema, controller.signal).then((data) => {
      if (active) setDetail({ key: focusKey, kind: 'ready', data });
    }).catch(async (error: unknown) => {
      if (!active) return;
      if (isCursorRejected(error, Boolean(partsCursor || buildsCursor))) {
        if (partsCursor && buildsCursor) {
          const check = async (name: 'partsCursor' | 'buildsCursor', value: string): Promise<boolean> => {
            try {
              await apiGet(`/progress/${encodeURIComponent(focus)}?${new URLSearchParams({ limit: '24', [name]: value })}`, progressNeighborhoodSchema, controller.signal);
              return false;
            } catch (probeError) { return isCursorRejected(probeError, true); }
          };
          const [parts, builds] = await Promise.all([check('partsCursor', partsCursor), check('buildsCursor', buildsCursor)]);
          if (active) setStaleDirections({ parts, builds });
        } else if (active) setStaleDirections({ parts: Boolean(partsCursor), builds: Boolean(buildsCursor) });
        if (active) setDetail({ key: focusKey, kind: 'stale' });
      } else if (active) setDetail({ key: focusKey, kind: error instanceof ApiError && error.status === 404 ? 'missing' : 'error' });
    });
    return () => { active = false; controller.abort(); };
  }, [focusKey, focus, partsCursor, buildsCursor]);

  const visibleCatalog = catalog.key === catalogKey ? catalog : { key: catalogKey, kind: 'loading' } as const;
  const visibleDetail = detail.key === focusKey ? detail : { key: focusKey, kind: 'loading' } as const;
  return <div className="study-page map-page">
    <p className="eyebrow">Your study desk</p><h1>Notebook</h1>
    <VillageWorld scene="school"><nav className="village-tools" aria-label="Leave the study desk">
      <Link to={typeof returnId === 'string' ? '/lesson-session/' + encodeURIComponent(returnId) : '/'}>
        {typeof returnId === 'string' ? 'Return to lesson' : 'Return to the village'}
      </Link>
    </nav></VillageWorld>
    <p>Browse your structural progress. Locked atoms are available for reading.</p>
    <div className="map-filters">
      <label>Track<select value={track} onChange={(event) => update({ track: event.target.value, cursor: null })}>{tracks.map((value) => <option key={value} value={value}>{trackLabels[value]}</option>)}</select></label>
      <label>State<select value={state} onChange={(event) => update({ state: event.target.value, cursor: null })}>{states.map((value) => <option key={value} value={value}>{stateLabels[value]}</option>)}</select></label>
    </div>
    {visibleCatalog.kind === 'loading' && <p role="status">Loading map...</p>}
    {visibleCatalog.kind === 'error' && <div role="alert"><p>Map could not load.</p><button className="study-button" onClick={() => setCatalogAttempt((value) => value + 1)}>Retry catalog</button></div>}
    {visibleCatalog.kind === 'stale' && <div role="alert"><p>Catalog changed while paging.</p><button className="study-button" onClick={() => update({ cursor: null })}>Restart catalog</button></div>}
    {visibleCatalog.kind === 'ready' && <>
      <section className="map-counts" aria-label="Progress counts"><h2>Progress</h2><dl>
        <div><dt>Total</dt><dd>{visibleCatalog.data.counts.total}</dd></div>
        <div><dt>Locked</dt><dd>{visibleCatalog.data.counts.locked}</dd></div>
        <div><dt>Unlocked</dt><dd>{visibleCatalog.data.counts.unlocked}</dd></div>
        <div><dt>Mastered</dt><dd>{visibleCatalog.data.counts.mastered}</dd></div>
        <div><dt>New skills available</dt><dd>{visibleCatalog.data.counts.frontier}</dd></div>
      </dl></section>
      <p className="map-legend"><strong>Legend:</strong> Locked - prerequisites unmet; Unlocked - structural access; Mastered - all scheduled skills complete; New skills available - unlocked with an unstarted skill.</p>
      <section className="map-catalog" aria-label="Atom catalog"><h2>Atoms</h2><p>{visibleCatalog.data.filteredCounts.total} atoms match these filters; {visibleCatalog.data.items.length} on this page.</p>
        {visibleCatalog.data.items.length === 0 ? <p>No atoms match these filters.</p> : <ul>{visibleCatalog.data.items.map((item) => <li key={item.atom.id}><button className="map-catalog-choice" onClick={() => update({ focus: item.atom.id, partsCursor: null, buildsCursor: null })} aria-label={`Focus ${atomName(item.atom)}`}><AtomName atom={item.atom} /> <small>{item.state}{item.frontier ? ' - New skills available' : ''}</small></button></li>)}</ul>}
        {visibleCatalog.data.nextCursor && <button className="study-button" onClick={() => update({ cursor: visibleCatalog.data.nextCursor })}>Next atoms</button>}
      </section>
    </>}
    {focus && <>
      {visibleDetail.kind === 'loading' && <p role="status">Loading focus...</p>}
      {visibleDetail.kind === 'missing' && <div role="alert"><p>Focused atom was not found.</p><button className="study-button" onClick={() => update({ focus: null, partsCursor: null, buildsCursor: null })}>Clear focus</button></div>}
      {visibleDetail.kind === 'error' && <div role="alert"><p>Focused relationships could not load.</p><button className="study-button" onClick={() => setFocusAttempt((value) => value + 1)}>Retry focus</button></div>}
      {visibleDetail.kind === 'stale' && <div role="alert"><p>Relationships changed while paging.</p>
        {staleDirections.parts && <button className="study-button" onClick={() => update({ partsCursor: null })}>Restart prerequisites</button>}
        {staleDirections.builds && <button className="study-button" onClick={() => update({ buildsCursor: null })}>Restart dependents</button>}
        {!staleDirections.parts && !staleDirections.builds && <button className="study-button" onClick={() => update({ partsCursor: null, buildsCursor: null })}>Restart relationships</button>}
      </div>}
      {visibleDetail.kind === 'ready' && <>
        <ProgressNeighborhoodView neighborhood={visibleDetail.data} onFocus={(atomId) => update({ focus: atomId, partsCursor: null, buildsCursor: null })} />
        <div className="map-paging">
          {visibleDetail.data.parts.nextCursor && <button className="study-button" onClick={() => update({ partsCursor: visibleDetail.data.parts.nextCursor })}>More prerequisites</button>}
          {visibleDetail.data.builds.nextCursor && <button className="study-button" onClick={() => update({ buildsCursor: visibleDetail.data.builds.nextCursor })}>More dependents</button>}
        </div>
      </>}
    </>}
  </div>;
}
