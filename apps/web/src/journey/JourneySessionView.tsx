import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { SessionPage } from '../pages/session.js';
import { AtomDetailPage } from '../pages/atom-detail.js';
import { ContentHealthPage } from '../pages/content-health.js';
import { MapPage } from '../pages/map.js';
import { overworldCamera, overworldGlbUrl, worldRegions } from '../world/world-registry.js';
import { useWorldScene } from '../world/WorldViewport.js';

export function JourneySessionView(): React.JSX.Element {
  const courtyard = worldRegions[0]!;
  const emptyBarriers = useMemo(() => new Set<string>(), []);
  useWorldScene({
    glbUrl: courtyard.glbUrl,
    mode: 'lesson',
    camera: courtyard.overview,
    panBounds: null,
    lockedBarriers: emptyBarriers,
    flightMs: 600,
  }, [courtyard.glbUrl]);

  return (
    <div className="journey-hud-shell">
      <header className="hud-top">
        <div className="hud-breadcrumb" aria-label="Review location">
          <span className="hud-crumb current">Practice Courtyard</span>
        </div>
      </header>
      <main className="lesson-floating-tray review-floating-tray">
        <SessionPage />
      </main>
    </div>
  );
}

export function WorldDrawerRoute({ kind }: { kind: 'notebook' | 'atom' | 'health' }): React.JSX.Element {
  const navigate = useNavigate();
  const emptyBarriers = useMemo(() => new Set<string>(), []);
  useWorldScene({
    glbUrl: overworldGlbUrl,
    mode: 'cover',
    camera: overworldCamera,
    panBounds: null,
    lockedBarriers: emptyBarriers,
    flightMs: 0,
  }, []);

  return (
    <main className="journey-hud-shell">
      <div className="drawer-backdrop" role="dialog" aria-modal="true"
        aria-label={kind === 'health' ? 'Content health' : 'Traveler’s Notebook'}>
        <aside className="journey-drawer">
          <div className="drawer-top">
            <h2>{kind === 'health' ? 'Content Health' : 'Traveler’s Notebook'}</h2>
            <button type="button" className="hud-pill" onClick={() => navigate('/world')}>Back to Map</button>
          </div>
          <div className="drawer-body">
            {kind === 'notebook' && <MapPage />}
            {kind === 'atom' && <AtomDetailPage />}
            {kind === 'health' && <ContentHealthPage />}
          </div>
        </aside>
      </div>
    </main>
  );
}
