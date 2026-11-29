import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  coverCamera, overworldGlbUrl, worldRegions,
} from '../world/world-registry.js';
import { useWorldScene, useWorldStage } from '../world/WorldViewport.js';
import { JourneyDrawers, type DrawerKind } from './JourneyDrawers.js';
import {
  frontierDestination, getRegionProgress, useJourneyData,
} from './use-journey-data.js';

export function CoverView(): React.JSX.Element {
  const navigate = useNavigate();
  const world = useWorldStage();
  const { load, busy, actionError, reload, startPracticeSession } = useJourneyData();
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [diving, setDiving] = useState(false);

  const lockedBarriers = new Set<string>();
  if (load.kind === 'ready') {
    for (const region of worldRegions) {
      if (region.overworldBarrier && getRegionProgress(region, load.data.catalog).status === 'locked') {
        lockedBarriers.add(region.overworldBarrier);
      }
    }
  } else {
    for (const region of worldRegions) {
      if (region.overworldBarrier) lockedBarriers.add(region.overworldBarrier);
    }
  }

  useWorldScene({
    glbUrl: overworldGlbUrl,
    mode: drawer ? 'map' : 'cover',
    camera: coverCamera,
    panBounds: null,
    lockedBarriers,
    flightMs: 0,
  }, [load.kind, lockedBarriers.size, drawer]);

  useEffect(() => {
    if (load.kind !== 'ready') return;
    const dest = frontierDestination(load.data.catalog, load.data.summary);
    world.prefetch(dest.region.glbUrl);
  }, [load, world]);

  function handleContinue(): void {
    if (load.kind !== 'ready' || diving) return;
    const dest = frontierDestination(load.data.catalog, load.data.summary);
    if (dest.activeSessionId) {
      navigate('/lesson-session/' + encodeURIComponent(dest.activeSessionId));
      return;
    }
    setDiving(true);
    world.prefetch(dest.region.glbUrl);
    world.configure({
      glbUrl: overworldGlbUrl,
      mode: 'map',
      camera: dest.region.overworldDive,
      panBounds: null,
      lockedBarriers,
      flightMs: 520,
    });
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      const focus = dest.landmark ? '?stop=' + encodeURIComponent(dest.landmark.id) : '';
      navigate('/region/' + encodeURIComponent(dest.region.id) + focus);
    }, reduced ? 0 : 420);
  }

  async function handleDueReview(): Promise<void> {
    if (load.kind === 'ready' && load.data.summary && !load.data.summary.lessonId) {
      navigate('/session');
      return;
    }
    const ok = await startPracticeSession(true);
    if (ok) navigate('/session');
  }

  const ready = load.kind === 'ready' ? load.data : null;
  const dest = ready ? frontierDestination(ready.catalog, ready.summary) : null;
  const passedCount = ready ? ready.catalog.lessons.filter((l) => l.status === 'passed').length : 0;
  const totalCount = ready ? ready.catalog.lessons.length : 0;

  return (
    <main className="journey-cover" aria-label="Jade Village cover">
      <section className="cover-card">
        <div className="cover-brand">
          <span className="site-mark cover-mark" aria-hidden="true">字</span>
          <div>
            <p className="eyebrow">Mandarin Journey · HSK 1</p>
            <h1>Jade Village</h1>
          </div>
        </div>
        <p className="cover-lead">
          Travel region by region through lanterns, schools, markets, and festivals. Return freely anywhere you have unlocked; earn each bridge forward.
        </p>
        {load.kind === 'loading' && <p className="study-note" role="status">Preparing your map…</p>}
        {load.kind === 'error' && (
          <div role="alert" className="cover-alert">
            <p>Could not load your journey progress.</p>
            <button type="button" className="study-button" onClick={reload}>Retry</button>
          </div>
        )}
        {ready && dest && (
          <>
            <div className="cover-status">
              <span className="cover-pill">{passedCount} / {totalCount} milestones passed</span>
              <span className="cover-pill">Next: {dest.region.title}{dest.landmark ? ` · ${dest.landmark.name}` : ''}</span>
            </div>
            <div className="cover-actions">
              <button type="button" className="study-button primary cover-cta" disabled={busy || diving} onClick={handleContinue}>
                {diving ? 'Entering region…' : dest.activeSessionId ? 'Resume Journey' : passedCount > 0 ? 'Continue Journey' : 'Begin Journey'}
              </button>
              <button type="button" className="study-button cover-secondary" disabled={busy || diving} onClick={() => navigate('/world')}>
                Explore World Map
              </button>
            </div>
            <div className="cover-links">
              {(ready.stats.overdueCount > 0 || (ready.summary && !ready.summary.lessonId)) && (
                <button type="button" className="hud-pill amber" disabled={busy} onClick={() => void handleDueReview()}>
                  {ready.summary && !ready.summary.lessonId ? 'Resume review' : `Due reviews (${ready.stats.overdueCount})`}
                </button>
              )}
              <button type="button" className="hud-pill" onClick={() => setDrawer('notebook')}>Traveler’s Notebook</button>
              <button type="button" className="hud-pill" onClick={() => setDrawer('progress')}>Progress</button>
            </div>
            {actionError && <p role="alert" className="study-note">{actionError}</p>}
          </>
        )}
      </section>
      <JourneyDrawers
        open={drawer}
        onClose={() => setDrawer(null)}
        data={ready}
        busy={busy}
        onStartReview={() => void handleDueReview()}
        onStartLegacy={async () => { const ok = await startPracticeSession(false); if (ok) navigate('/session'); }}
      />
    </main>
  );
}
