import type { AtomKind, Drill, Skill } from '@app/contracts';

const DRILL_BY_SKILL: Record<Skill, Drill> = {
  recognize: 'recognize-choice',
  write: 'write-strokes',
  assemble: 'assemble',
  hear: 'recall-text',
  say: 'say-speech',
};

/**
 * Which drill presents a given (kind, skill) pair. `kind` is accepted because
 * later plans vary the drill by atom kind - a stroke will be written on a canvas
 * while a character is assembled from parts - but today the skill alone decides.
 */
export function drillFor(kind: AtomKind, skill: Skill): Drill {
  if (skill === 'hear' && kind !== 'syllable') return 'recognize-choice';
  return DRILL_BY_SKILL[skill];
}
