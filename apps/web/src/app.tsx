import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { TodayPage } from './pages/today.js';
import { AtomDetailPage } from './pages/atom-detail.js';

function PageFrame({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="app-frame">
      <header className="site-header">
        <Link className="site-name" to="/" aria-label="Hanzi Study home">
          <span className="site-mark" aria-hidden="true">字</span>
          <span>Hanzi Study</span>
        </Link>
      </header>
      <main className="page-content">{children}</main>
    </div>
  );
}

function Session(): React.JSX.Element {
  return <PageFrame><p className="eyebrow">Practice</p><h1>Session</h1><p>Practice session is being prepared.</p><Link className="page-back-link" to="/">Back to Today</Link></PageFrame>;
}

function NotFound(): React.JSX.Element {
  return <PageFrame><p className="eyebrow">Page not found</p><h1>Nothing here</h1><p>This address does not match a study page.</p><Link className="page-back-link" to="/">Back to Today</Link></PageFrame>;
}

export function App(): React.JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PageFrame><TodayPage /></PageFrame>} />
        <Route path="/session" element={<Session />} />
        <Route path="/atom/:id" element={<PageFrame><AtomDetailPage /></PageFrame>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
