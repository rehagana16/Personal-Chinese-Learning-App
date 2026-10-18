import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SoundButton } from '../src/sound-button.js';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('reports a sound that could not play instead of leaving the rejection unhandled', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('blocked', 'NotAllowedError'));
  render(<SoundButton src="/media/character%3Aming" />);
  expect(screen.getByRole('status')).toHaveTextContent('');
  fireEvent.click(screen.getByRole('button', { name: 'Play sound' }));
  expect(await screen.findByText('Sound could not play.')).toHaveAttribute('role', 'status');
  expect(play).toHaveBeenCalledTimes(1);
});

it('clears the playback message once the sound plays', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(new Error('network')).mockResolvedValue(undefined);
  render(<SoundButton src="/media/character%3Aming" />);
  fireEvent.click(screen.getByRole('button', { name: 'Play sound' }));
  expect(await screen.findByText('Sound could not play.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Play sound' }));
  await vi.waitFor(() => expect(screen.queryByText('Sound could not play.')).toBeNull());
  expect(play).toHaveBeenCalledTimes(2);
});
