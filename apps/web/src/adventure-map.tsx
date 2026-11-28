import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { CurrentSessionSummary, LessonCatalogView } from '@app/contracts';
import { VillageWorld } from './village-world.js';
import { villageStop } from './village-stops.js';

type Props = {
  courtyardActions?: ReactNode;
  chapter: LessonCatalogView;
  summary: CurrentSessionSummary | null;
  starting: boolean;
  onStart: (lessonId: string) => void;
  onOpen: (sessionId: string, mode: 'resume' | 'result') => void;
};

const statusLabel = { locked: 'Locked', available: 'Ready', 'in-progress': 'In progress', passed: 'Passed' } as const;

export function AdventureMap({ chapter, summary, starting, onStart, onOpen, courtyardActions }: Props): React.JSX.Element | null {
  const [selectedId, select] = useState<string | null>(null);
  const currentPin = useRef<HTMLButtonElement>(null);
  const current = chapter.lessons.find((lesson) => lesson.id === summary?.lessonId)
    ?? chapter.lessons.find((lesson) => lesson.status === 'in-progress')
    ?? chapter.lessons.find((lesson) => lesson.status === 'available');
  const selected = chapter.lessons.find((lesson) => lesson.id === selectedId) ?? current ?? chapter.lessons.at(-1);
  if (!selected) return null;

  const locations = new Map<string, typeof chapter.lessons>();
  for (const lesson of chapter.lessons) {
    const key = villageStop(lesson.id)?.anchor ?? lesson.id;
    const lessons = locations.get(key);
    if (lessons) lessons.push(lesson);
    else locations.set(key, [lesson]);
  }
  const selectedLocation = locations.get(villageStop(selected.id)?.anchor ?? selected.id)!;

  const passed = chapter.lessons.filter((lesson) => lesson.status === 'passed').length;
  const predecessor = chapter.lessons.find((lesson) => selected.prerequisiteLessonIds?.includes(lesson.id) && lesson.status !== 'passed');
  const activeSession = summary?.lessonId === selected.id ? summary.id : null;
  const resumeId = activeSession ?? (!summary && selected.status === 'in-progress' ? selected.sessionId : null);
  const resultId = selected.status === 'passed' ? selected.sessionId : null;

  return <section className="adventure" aria-labelledby="chapter-heading">
    <div className="adventure-header">
      <div>
        <p className="eyebrow">HSK 1 · Chapter {selected.chapterNumber ?? 1}</p>
        <h2 id="chapter-heading">{selected.chapter ?? chapter.title}</h2>
      </div>
      <div className="adventure-progress">
        <p>{passed} of {chapter.lessons.length} lessons passed</p>
        <progress aria-label="Adventure progress" value={passed} max={chapter.lessons.length} />
      </div>
    </div>
    <div className="adventure-board">
      <div className="adventure-map-column">
        <VillageWorld camera={selectedId ? villageStop(selectedId)?.scene : undefined}>
          <ol className="adventure-terrain" role="list" aria-label="Adventure stops">
            {[...locations.values()].map((lessons, index) => {
              const lesson = lessons.find(l => l.id === selected.id) ?? lessons.find(l => l.id === current?.id)
                ?? lessons.find(l => l.status === 'available') ?? lessons[0]!;
              const stop = villageStop(lesson.id);
              const landmark = stop?.label;
              const name = landmark ? `${landmark}, ${lesson.title}` : lesson.title;
              const isCurrentLocation = lessons.some(l => l.id === current?.id);
              return <li key={stop?.anchor ?? lesson.id} data-world-anchor={stop?.anchor} data-world-object={stop?.mesh}>
                <button type="button" className="adventure-pin" disabled={starting} ref={isCurrentLocation ? currentPin : undefined}
                  aria-label={`${name}, ${statusLabel[lesson.status]}`} aria-controls="adventure-stop-detail"
                  aria-current={isCurrentLocation ? 'step' : undefined} aria-pressed={lesson.id === selected.id}
                  data-status={lesson.status} onClick={() => select(lesson.id)}>
                  <span className="adventure-pin-dot" aria-hidden="true">{lesson.status === 'passed' ? '✓' : index + 1}</span>
                  <span className="adventure-pin-label" aria-hidden="true">{landmark ?? lesson.title}</span>
                </button>
              </li>;
            })}
          </ol>
        </VillageWorld>
        <nav className="village-tools" aria-label="Village destinations">
          {selectedId && <button onClick={() => { select(null); currentPin.current?.focus(); }}>Village overview</button>}
          <Link to="/map">Study desk</Link>
          {courtyardActions}
        </nav>
      </div>
      <section className="adventure-detail" id="adventure-stop-detail" aria-labelledby="adventure-stop-heading">
        <div aria-live="polite">
          <p className="eyebrow">{villageStop(selected.id)?.name}</p>
          {selectedLocation.length > 1 && <div className="adventure-actions" role="group" aria-label="Lessons at this stop">
            {selectedLocation.map(lesson => <button key={lesson.id} className="study-button" disabled={starting}
              aria-pressed={lesson.id === selected.id} onClick={() => select(lesson.id)}>
              {lesson.title} · {statusLabel[lesson.status]}
            </button>)}
          </div>}
          <p className="adventure-status" data-status={selected.status}>{statusLabel[selected.status]}</p>
          <h3 id="adventure-stop-heading">{selected.title}</h3>
          <p>{selected.objective}</p>
          <ul className="adventure-phases" aria-label="Activities at this stop">
            <li>Learn</li><li>Practice</li><li>{selected.quizSize}-question quiz</li>
          </ul>
          {selected.status === 'locked' && <p className="study-note">{predecessor
            ? `Pass ${predecessor.title} to unlock this stop.` : 'Complete the previous stop to unlock this lesson.'}</p>}
          {selected.status === 'available' && summary && <p className="study-note">Finish your current session to start this stop.</p>}
        </div>
        <div className="adventure-actions">
          {resumeId && <button className="study-button primary" disabled={starting} onClick={() => onOpen(resumeId, 'resume')}>Resume lesson</button>}
          {selected.status === 'available' && !summary && <button className="study-button primary" disabled={starting}
            onClick={() => onStart(selected.id)}>{starting ? 'Starting…' : 'Start lesson'}</button>}
          {resultId && <button className="study-button" disabled={starting} onClick={() => onOpen(resultId, 'result')}>View result</button>}
          {current && current.id !== selected.id && <button className="study-button" disabled={starting}
            onClick={() => { select(current.id); currentPin.current?.focus(); }}>Back to current stop</button>}
        </div>
      </section>
    </div>
  </section>;
}
