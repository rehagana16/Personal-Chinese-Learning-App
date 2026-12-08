import type { LessonStepView } from '@app/contracts';
import { useState } from 'react';
import { ClockFace } from './lesson-choice.js';
import { SoundButton } from '../sound-button.js';
import { matchesMesh, splitMeshes, wordMeshSpec } from '../world/lesson-props.js';

type Words = NonNullable<LessonStepView['vocabulary']>;

export function WordCards({
  words, stepId, inScene = false, hoveredMesh = null, onHoverMesh, onPlayMesh,
}: {
  words: Words;
  stepId: string;
  inScene?: boolean;
  hoveredMesh?: string | null;
  onHoverMesh?: (mesh: string | null) => void;
  onPlayMesh?: (meshes: readonly string[]) => void;
}) {
  const [hour, setHour] = useState(1);
  return (
    <div className={inScene ? 'scene-words' : undefined}>
      {inScene && stepId === 'two' && (
        <label className="word-clock">
          <ClockFace hour={hour} />
          <select aria-label="Set the school clock" value={hour} onChange={(event) => setHour(Number(event.target.value))}>
            {[1, 2, 3].map((n) => <option key={n} value={n}>{n} o’clock</option>)}
          </select>
          <span role="status">{hour === 2 ? '两点 · two o’clock' : 'Set it to two'}</span>
        </label>
      )}
      <ul className="word-cards" aria-label="Words">
        {words.map((word, index) => {
          const spec = inScene ? wordMeshSpec(stepId, index) : undefined;
          const meshes = splitMeshes(spec);
          const primaryMesh = meshes[0] ?? null;
          const synced = matchesMesh(spec, hoveredMesh);
          return (
            <li
              key={word.id}
              data-word-id={word.id}
              data-world-object={spec}
              className={synced ? 'scene-synced' : undefined}
              onMouseEnter={() => { if (primaryMesh) onHoverMesh?.(primaryMesh); }}
              onMouseLeave={() => { if (primaryMesh) onHoverMesh?.(null); }}
              onFocus={() => { if (primaryMesh) onHoverMesh?.(primaryMesh); }}
              onBlur={() => { if (primaryMesh) onHoverMesh?.(null); }}
            >
              <strong lang="zh">{word.text}</strong>
              <span lang="zh-Latn">{word.pinyin}</span>
              <span>{word.meaning}</span>
              {word.audioUrl && (
                <SoundButton
                  src={word.audioUrl}
                  label={'Hear ' + word.text}
                  visibleLabel="Listen"
                  slow
                  onPlayback={(ok) => {
                    if (ok && meshes.length) onPlayMesh?.(meshes);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
