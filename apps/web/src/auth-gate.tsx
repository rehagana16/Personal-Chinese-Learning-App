import { Fragment, useEffect, useState } from 'react';
import { authLoginResultSchema } from '@app/contracts';
import { ApiError, apiPost, subscribeUnauthorized } from './api.js';

export function AuthGate({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [locked, setLocked] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeUnauthorized(() => {
    setLocked(true);
    setError(null);
  }), []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;
    if (password.length === 0) {
      setError('Enter your password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost('/auth/login', { password }, authLoginResultSchema);
      setPassword('');
      setLocked(false);
      setGeneration((current) => current + 1);
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.code === 'too_many_attempts') {
          setError('Too many attempts. Wait 15 minutes and try again.');
        } else if (caught.code === 'invalid_password') {
          setError('Incorrect password.');
        } else if (caught.code === 'network_error') {
          setError('Could not reach the server. If it just woke up, try again.');
        } else {
          setError('Sign-in failed. Try again.');
        }
      } else {
        setError('Sign-in failed. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (locked) {
    return (
      <main className="journey-cover" aria-label="Sign in">
        <section className="cover-card">
          <div className="cover-brand">
            <span className="site-mark cover-mark" aria-hidden="true">字</span>
            <div>
              <p className="eyebrow">Mandarin Journey · Private</p>
              <h1>Sign in</h1>
            </div>
          </div>
          <p className="cover-lead">Enter your password to unlock your study progress on this device.</p>
          <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
            <label className="auth-field">
              <span>Password</span>
              <input
                type="password"
                className="auth-input"
                autoComplete="current-password"
                autoFocus
                disabled={busy}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {error && <p role="alert" className="tray-error">{error}</p>}
            <button type="submit" className="study-button primary cover-cta" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return <Fragment key={generation}>{children}</Fragment>;
}
