import type { Composition } from '@app/contracts';

/**
 * Two tracks, same shape:
 *   character:ming  <- component:ri + component:yue   (left-right)
 *   component:ri    <- stroke:shu + stroke:heng       (stroke-seq)
 *   syllable:xiang3 <- initial:x + final:iang + tone:3
 * Roots (strokes, initials, finals, tones) have no edges and are always unlocked.
 */
export const fixtureEdges: Composition[] = [
  {
    parentId: 'component:ri',
    childId: 'stroke:shu',
    slotIndex: 0,
    layout: 'stroke-seq',
    requiredSkills: ['write'],
  },
  {
    parentId: 'component:ri',
    childId: 'stroke:heng',
    slotIndex: 1,
    layout: 'stroke-seq',
    requiredSkills: ['write'],
  },
  {
    parentId: 'character:ming',
    childId: 'component:ri',
    slotIndex: 0,
    layout: 'left-right',
    requiredSkills: ['recognize', 'write'],
  },
  {
    parentId: 'character:ming',
    childId: 'component:yue',
    slotIndex: 1,
    layout: 'left-right',
    requiredSkills: ['recognize', 'write'],
  },
  {
    parentId: 'syllable:xiang3',
    childId: 'initial:x',
    slotIndex: 0,
    layout: 'initial',
    requiredSkills: ['hear'],
  },
  {
    parentId: 'syllable:xiang3',
    childId: 'final:iang',
    slotIndex: 1,
    layout: 'final',
    requiredSkills: ['hear'],
  },
  {
    parentId: 'syllable:xiang3',
    childId: 'tone:3',
    slotIndex: 2,
    layout: 'tone',
    requiredSkills: ['hear'],
  },
];

/** Builds an `IsMastered` lookup from a list of "atomId:skill" strings. */
export function masteredSet(pairs: string[]) {
  const set = new Set(pairs);
  return (atomId: string, skill: string) => set.has(`${atomId}:${skill}`);
}
