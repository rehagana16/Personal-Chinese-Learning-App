import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router';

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

function Today(): React.JSX.Element {
  return <PageFrame><p className="eyebrow">Your study desk</p><h1>Today</h1><p>Study overview is being prepared.</p></PageFrame>;
}

function Session(): React.JSX.Element {
  return <PageFrame><p className="eyebrow">Practice</p><h1>Session</h1><p>Practice session is being prepared.</p><Link className="page-back-link" to="/">Back to Today</Link></PageFrame>;
}

function AtomDetail(): React.JSX.Element {
  const { id } = useParams();
  return <PageFrame><p className="eyebrow">Atom detail</p><h1>{id}</h1><p>Atom details are being prepared.</p><Link className="page-back-link" to="/">Back to Today</Link></PageFrame>;
}

function NotFound(): React.JSX.Element {
  return <PageFrame><p className="eyebrow">Page not found</p><h1>Nothing here</h1><p>This address does not match a study page.</p><Link className="page-back-link" to="/">Back to Today</Link></PageFrame>;
}

export function App(): React.JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Today />} />
        <Route path="/session" element={<Session />} />
        <Route path="/atom/:id" element={<AtomDetail />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
