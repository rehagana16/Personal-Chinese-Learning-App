import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { computeUnlockedBounds } from '../world/camera-rig.js';
import {
  futureIslands, overworldCamera, overworldGlbUrl, worldRegions, type RegionSpec,
} from '../world/world-registry.js';
import { useWorldScene, useWorldStage } from '../world/WorldViewport.js';
import { JourneyDrawers, type DrawerKind } from './JourneyDrawers.js';
import { getRegionProgress, useJourneyData } from './use-journey-data.js';

const statusText = { locked: 'Locked', available: 'Open', 'in-progress': 'In progress', passed: 'Completed' } as const;

export function OverworldView(): React.JSX.Element {
  const navigate = useNavigate();
  const world = useWorldStage();
  const { load, busy, actionError, reload, startPracticeSession } = useJourneyData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [divingId, setDivingId] = useState<string | null>(null);

  const ready = load.kind === 'ready' ? load.data : null;

  const regionStates = useMemo(() => {
    if (!ready) return null;
    return worldRegions.map((region) => ({
      region,
      progress: getRegionProgress(region, ready.catalog),
    }));
  }, [ready]);

  const { lockedBarriers, panBounds } = useMemo(() => {
    const locked = new Set<string>();
    const unlockedPts = [];
    if (regionStates) {
      for (const { region, progress } of regionStates) {
        if (progress.status === 'locked') {
          if (region.overworldBarrier) locked.add(region.overworldBarrier);
        } else {
          unlockedPts.push(region.overworldPosition);
        }
      }
    } else {
      for (const region of worldRegions) {
        if (region.overworldBarrier) locked.add(region.overworldBarrier);
      }
    }
    return {
      lockedBarriers: locked,
      panBounds: computeUnlockedBounds(unlockedPts, 4.4),
    };
  }, [regionStates]);

  const activeRegion = regionStates?.find((item) => item.region.id === selectedId)
    ?? regionStates?.find((item) => item.progress.status === 'in-progress')
    ?? regionStates?.find((item) => item.progress.status === 'available')
    ?? regionStates?.[0]
    ?? null;

  const cameraPose = useMemo(() => {
    if (divingId) {
      const target = worldRegions.find((r) => r.id === divingId);
      if (target) return target.overworldDive;
    }
    return overworldCamera;
  }, [divingId]);

  useWorldScene({
    glbUrl: overworldGlbUrl,
    mode: 'map',
    camera: cameraPose,
    panBounds,
    lockedBarriers,
    flightMs: divingId ? 540 : 620,
  }, [divingId, panBounds?.minX, panBounds?.maxX, panBounds?.minZ, panBounds?.maxZ, lockedBarriers.size]);

  function enterRegion(region: RegionSpec): void {
    if (divingId) return;
    setDivingId(region.id);
    world.prefetch(region.glbUrl);
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      navigate('/region/' + encodeURIComponent(region.id));
    }, reduced ? 0 : 440);
  }

  async function handleDueReview(): Promise<void> {
    if (ready?.summary && !ready.summary.lessonId) { navigate('/session'); return; }
    const ok = await startPracticeSession(true);
    if (ok) navigate('/session');
  }

  return (
    <main className="journey-hud-shell" aria-label="Jade Village world map">
      <header className="hud-top">
        <nav className="hud-breadcrumb" aria-label="Journey location">
          <button type="button" className="hud-crumb" onClick={() => navigate('/')}>Cover</button>
          <span aria-hidden="true">/</span>
          <span className="hud-crumb current">Jade Valley Overworld</span>
        </nav>
        <div className="hud-actions">
          {ready && (ready.stats.overdueCount > 0 || (ready.summary && !ready.summary.lessonId)) && (
            <button type="button" className="hud-pill amber" disabled={busy} onClick={() => void handleDueReview()}>
              {ready.summary && !ready.summary.lessonId ? 'Resume review' : `Reviews (${ready.stats.overdueCount})`}
            </button>
          )}
          <button type="button" className="hud-pill" onClick={() => setDrawer('notebook')}>Notebook</button>
          <button type="button" className="hud-pill" onClick={() => setDrawer('progress')}>Progress</button>
        </div>
      </header>

      {load.kind === 'error' && (
        <div className="hud-floating-card" role="alert">
          <p>Could not load world progress.</p>
          <button type="button" className="study-button" onClick={reload}>Retry</button>
        </div>
      )}

      {regionStates && (
        <ol className="world-markers" role="list" aria-label="World regions">
          {regionStates.map(({ region, progress }) => {
            const unlocked = progress.status !== 'locked';
            const selected = activeRegion?.region.id === region.id;
            return (
              <li
                key={region.id}
                data-world-anchor={region.overworldAnchor}
                data-world-object={region.overworldMesh}
              >
                <button
                  type="button"
                  className="map-beacon"
                  data-status={progress.status}
                  aria-pressed={selected}
                  aria-label={`${region.title}, ${statusText[progress.status]}${progress.dueReviewCount > 0 ? `, ${progress.dueReviewCount} reviews due` : ''}`}
                  onMouseEnter={() => { if (unlocked) world.prefetch(region.glbUrl); }}
                  onClick={() => {
                    if (selected && unlocked) enterRegion(region);
                    else setSelectedId(region.id);
                  }}
                >
                  <span className="map-beacon-badge" aria-hidden="true">
                    {progress.status === 'passed' ? '✓' : progress.status === 'locked' ? '🔒' : region.order}
                  </span>
                  <span className="map-beacon-name">{region.title}</span>
                  {progress.dueReviewCount > 0 && (
                    <span className="review-dot" aria-hidden="true">{progress.dueReviewCount}</span>
                  )}
                </button>
              </li>
            );
          })}
          {futureIslands.map((island) => (
            <li key={island.id} data-world-anchor={island.anchor} data-world-object={island.mesh}>
              <span className="map-beacon future" aria-label={`${island.title}, ${island.subtitle}`}>
                <span className="map-beacon-name">{island.title}</span>
              </span>
            </li>
          ))}
        </ol>
      )}

      {activeRegion && (
        <section className="hud-bottom-sheet" aria-labelledby="region-card-heading">
          {regionStates && (
            <nav className="plaza-trail" aria-label="World trail">
              {regionStates.map(({ region, progress }) => (
                <button
                  key={region.id}
                  type="button"
                  className={`hud-pill trail-chip${region.id === activeRegion.region.id ? ' active' : ''}`}
                  data-status={progress.status}
                  aria-current={region.id === activeRegion.region.id ? 'step' : undefined}
                  onClick={() => setSelectedId(region.id)}
                >
                  {progress.status === 'passed' ? '✓ ' : progress.status === 'locked' ? '🔒 ' : `${region.order}. `}
                  {region.title}
                </button>
              ))}
            </nav>
          )}
          <div className="sheet-header">
            <div>
              <p className="eyebrow">{activeRegion.region.hskBand}</p>
              <h2 id="region-card-heading">{activeRegion.region.title}</h2>
            </div>
            <span className="adventure-status" data-status={activeRegion.progress.status}>
              {statusText[activeRegion.progress.status]}
            </span>
          </div>
          <p className="sheet-desc">{activeRegion.region.subtitle}</p>
          <div className="sheet-footer">
            <span className="study-note">
              {activeRegion.progress.status === 'locked'
                ? (activeRegion.progress.unmet
                  ? `Pass ${activeRegion.progress.unmet.title} to open the bridge ahead.`
                  : 'Complete earlier regions to lift the mist barrier.')
                : `${activeRegion.progress.passed} of ${activeRegion.progress.total} activities passed`}
            </span>
            <div className="sheet-cta-group">
              {activeRegion.progress.status !== 'locked' && (
                <button
                  type="button"
                  className="study-button primary"
                  disabled={Boolean(divingId)}
                  onClick={() => enterRegion(activeRegion.region)}
                >
                  {divingId === activeRegion.region.id ? 'Entering…' : 'Enter Region'}
                </button>
              )}
            </div>
          </div>
          {actionError && <p role="alert" className="study-note">{actionError}</p>}
        </section>
      )}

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
