import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { VillageProvider } from './village-world.js';
import { TodayPage } from './pages/today.js';
import { AtomDetailPage } from './pages/atom-detail.js';
import { SessionPage } from './pages/session.js';
import { LessonPage } from './pages/lesson.js';
import { MapPage } from './pages/map.js';
import { ContentHealthPage } from './pages/content-health.js';

function PageFrame({ children, homeLink = true }: { children: React.ReactNode; homeLink?: boolean }): React.JSX.Element {
  const brand = <><span className="site-mark" aria-hidden="true">字</span><span>Hanzi Study</span></>;
  return (
    <div className="app-frame">
      <header className="site-header">
        {homeLink ? <Link className="site-name" to="/" aria-label="Hanzi Study home">{brand}</Link> : <span className="site-name">{brand}</span>}
        {homeLink && <nav className="site-nav" aria-label="Main navigation"><Link to="/">Adventure</Link><Link to="/map">Notebook</Link><Link to="/health">Content health</Link></nav>}
      </header>
      <main className="page-content">{children}</main>
      {homeLink && <footer className="site-credits">
        Number recordings by Wei Gao and Nicolas Vion, <a href="https://commons.wikimedia.org/wiki/Commons:Shtooka">Shtooka Project</a>.
        Converted to MP3 under <a href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 France</a>.
        Sources <a href="https://commons.wikimedia.org/wiki/File:Zh-y%C4%AB.ogg" lang="zh">一</a>,{' '}
        <a href="https://commons.wikimedia.org/wiki/File:Zh-%C3%A8r.ogg" lang="zh">二</a>,{' '}
        <a href="https://commons.wikimedia.org/wiki/File:Zh-s%C4%81n.ogg" lang="zh">三</a>.
      </footer>}
    </div>
  );
}

function NotFound(): React.JSX.Element {
  return <PageFrame><p className="eyebrow">Page not found</p><h1>Nothing here</h1><p>This address does not match a study page.</p><Link className="page-back-link" to="/">Back to Today</Link></PageFrame>;
}

export function App(): React.JSX.Element {
  return (
    <BrowserRouter><VillageProvider>
      <Routes>
        <Route path="/" element={<PageFrame><TodayPage /></PageFrame>} />
        <Route path="/session" element={<PageFrame homeLink={false}><SessionPage /></PageFrame>} />
        <Route path="/lesson-session/:id" element={<PageFrame homeLink={false}><LessonPage /></PageFrame>} />
        <Route path="/atom/:id" element={<PageFrame><AtomDetailPage /></PageFrame>} />
        <Route path="/map" element={<PageFrame><MapPage /></PageFrame>} />
        <Route path="/health" element={<PageFrame><ContentHealthPage /></PageFrame>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </VillageProvider></BrowserRouter>
  );
}
