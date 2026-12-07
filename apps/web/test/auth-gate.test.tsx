// @vitest-environment jsdom
import { useEffect, useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { statsSchema } from '@app/contracts';
import { apiGet } from '../src/api.js';
import { AuthGate } from '../src/auth-gate.js';

function ProtectedProbe(): React.JSX.Element {
  const [label, setLabel] = useState('loading');

  useEffect(() => {
    let active = true;
    apiGet('/stats', statsSchema)
      .then((stats) => {
        if (active) setLabel(`reps:${stats.repsToday}`);
      })
      .catch(() => {
        if (active) setLabel('failed');
      });
    return () => { active = false; };
  }, []);

  return <p>{label}</p>;
}

const sampleStats = {
  dayKey: '2026-06-01',
  repsToday: 7,
  goalReps: 40,
  goalMet: false,
  streakDays: 0,
  overdueCount: 0,
  newBudget: 8,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AuthGate', () => {
  it('opens the sign-in screen on 401 unauthorized and remounts children after login', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'invalid_password' }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ authenticated: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(sampleStats), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(
      <AuthGate>
        <ProtectedProbe />
      </AuthGate>,
    );

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();

    const input = screen.getByLabelText('Password');
    fireEvent.change(input, { target: { value: 'wrong-pass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect password.');

    fireEvent.change(input, { target: { value: 'right-pass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(screen.getByText('reps:7')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/auth/login', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ password: 'right-pass' }),
    }));
  });
});
