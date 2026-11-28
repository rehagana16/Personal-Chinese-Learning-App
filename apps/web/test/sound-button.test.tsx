import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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

it('plays and replays at a single pitch-preserving slow speed when requested', async () => {
  const speeds: number[] = [];
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    speeds.push(this.playbackRate);
    return Promise.resolve();
  });
  const { container } = render(<SoundButton src="/media/syllable%3Ayi1" label="Play one" slow />);
  const audio = container.querySelector('audio')!;
  const play = screen.getByRole('button', { name: 'Play one' });
  expect(screen.getAllByRole('button')).toHaveLength(1);
  audio.currentTime = 0.2;
  await act(async () => { fireEvent.click(play); });
  expect(audio.currentTime).toBe(0);
  expect(audio.preservesPitch).toBe(true);
  audio.currentTime = 0.2;
  await act(async () => { fireEvent.click(play); });
  expect(audio.currentTime).toBe(0);
  expect(speeds).toEqual([0.65, 0.65]);
});
