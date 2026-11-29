import { useRef, useState } from 'react';

const SLOW_PLAYBACK_RATE = 0.65;

/** Plays a same-origin media clip; the element never preloads, and a failed play is announced. */
export function SoundButton({ src, label = 'Play sound', visibleLabel = label, slow = false, onPlayback }: {
  src: string;
  label?: string;
  visibleLabel?: string;
  slow?: boolean;
  onPlayback?: (ok: boolean) => void;
}): React.JSX.Element {
  const audio = useRef<HTMLAudioElement>(null);
  const playback = useRef(0);
  const [failed, setFailed] = useState(false);
  const play = (): void => {
    const element = audio.current;
    if (!element) return;
    const attempt = ++playback.current;
    onPlayback?.(false);
    const rate = slow ? SLOW_PLAYBACK_RATE : 1;
    element.preservesPitch = true;
    element.defaultPlaybackRate = rate;
    element.playbackRate = rate;
    element.currentTime = 0;
    const report = (ok: boolean) => {
      if (audio.current !== element || element.getAttribute('src') !== src || attempt !== playback.current) return;
      setFailed(!ok);
      onPlayback?.(ok);
    };
    void element.play().then(() => report(true), () => report(false));
  };
  return <>
    <audio ref={audio} src={src} preload="none" />
    <button type="button" className="study-button" aria-label={visibleLabel === label ? undefined : label} onClick={play}>{visibleLabel}</button>
    <span role="status">{failed ? 'Sound could not play.' : ''}</span>
  </>;
}
