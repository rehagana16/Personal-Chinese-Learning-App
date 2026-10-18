import { useRef } from 'react';

/** Plays a same-origin media clip; the element never preloads. */
export function SoundButton({ src }: { src: string }): React.JSX.Element {
  const audio = useRef<HTMLAudioElement>(null);
  return <>
    <audio ref={audio} src={src} preload="none" />
    <button type="button" className="study-button" onClick={() => void audio.current?.play()}>Play sound</button>
  </>;
}
