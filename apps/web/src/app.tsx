import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { AuthGate } from './auth-gate.js';
import { WorldStage } from './world/WorldViewport.js';
import { CoverView } from './journey/CoverView.js';
import { OverworldView } from './journey/OverworldView.js';
import { RegionView } from './journey/RegionView.js';
import { JourneyLessonView } from './journey/JourneyLessonView.js';
import { JourneySessionView, WorldDrawerRoute } from './journey/JourneySessionView.js';

function NotFound(): React.JSX.Element {
  return (
    <main className="journey-hud-shell">
      <section className="hud-floating-card">
        <p className="eyebrow">Path not found</p>
        <h1>Off the map</h1>
        <p>This address does not match a village destination.</p>
        <Link className="study-button primary" to="/world">Return to World Map</Link>
      </section>
    </main>
  );
}

export function App(): React.JSX.Element {
  return (
    <BrowserRouter>
      <WorldStage>
        <AuthGate>
          <Routes>
            <Route path="/" element={<CoverView />} />
            <Route path="/world" element={<OverworldView />} />
            <Route path="/region/:regionId" element={<RegionView />} />
            <Route path="/lesson-session/:id" element={<JourneyLessonView />} />
            <Route path="/session" element={<JourneySessionView />} />
            <Route path="/map" element={<WorldDrawerRoute kind="notebook" />} />
            <Route path="/atom/:id" element={<WorldDrawerRoute kind="atom" />} />
            <Route path="/health" element={<WorldDrawerRoute kind="health" />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthGate>
      </WorldStage>
    </BrowserRouter>
  );
}
