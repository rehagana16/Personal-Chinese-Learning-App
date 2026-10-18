import { useRef, useState } from 'react';

/** Plays a same-origin media clip; the element never preloads, and a failed play is announced. */
export function SoundButton({ src }: { src: string }): React.JSX.Element {
  const audio = useRef<HTMLAudioElement>(null);
  const [failed, setFailed] = useState(false);
  const play = (): void => {
    const element = audio.current;
    if (!element) return;
    element.play().then(() => setFailed(false), () => setFailed(true));
  };
  return <>
    <audio ref={audio} src={src} preload="none" />
    <button type="button" className="study-button" onClick={play}>Play sound</button>
    <span role="status">{failed ? 'Sound could not play.' : ''}</span>
  </>;
}
