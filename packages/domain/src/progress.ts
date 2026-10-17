import type { AtomSummary, ProgressAtom, Skill, SkillProgress } from '@app/contracts';
import { isUnlocked, type Graph } from './graph.js';
import { meetsMasteryBar } from './mastery.js';
import { skillsForAtom } from './queue.js';

export interface ProgressReview {
  atomId: string;
  skill: Skill;
  verifiedSuccesses: number;
  intervalDays: number;
}

export function classifyProgress(
  atoms: readonly AtomSummary[],
  graph: Graph,
  reviews: readonly ProgressReview[],
): { atoms: readonly ProgressAtom[]; skillsByAtom: ReadonlyMap<string, readonly SkillProgress[]> } {
  const reviewsByAtom = new Map<string, Map<Skill, ProgressReview>>();
  for (const review of reviews) {
    const bySkill = reviewsByAtom.get(review.atomId) ?? new Map<Skill, ProgressReview>();
    bySkill.set(review.skill, review);
    reviewsByAtom.set(review.atomId, bySkill);
  }

  const isMastered = (atomId: string, skill: Skill): boolean => {
    const review = reviewsByAtom.get(atomId)?.get(skill);
    return review !== undefined && meetsMasteryBar(review);
  };
  const skillsByAtom = new Map<string, readonly SkillProgress[]>();
  const progressAtoms = atoms.map((atom): ProgressAtom => {
    const skills = skillsForAtom(
      atom.track, atom.kind, (graph.edgesByParent.get(atom.id)?.length ?? 0) > 0,
    ).filter((skill): skill is SkillProgress['skill'] => skill !== 'say');
    const skillProgress = skills.map((skill): SkillProgress => ({
      skill,
      started: reviewsByAtom.get(atom.id)?.has(skill) ?? false,
      mastered: isMastered(atom.id, skill),
    }));
    skillsByAtom.set(atom.id, skillProgress);

    const unlocked = isUnlocked(atom.id, graph, isMastered);
    let state: ProgressAtom['state'];
    if (!unlocked) {
      state = 'locked';
    } else if (skillProgress.every(({ mastered }) => mastered)) {
      state = 'mastered';
    } else {
      state = 'unlocked';
    }
    return {
      atom,
      state,
      frontier: state === 'unlocked' && skillProgress.some(({ started }) => !started),
    };
  });

  return { atoms: progressAtoms, skillsByAtom };
}
