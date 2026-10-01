import { atomKindSchema, skillSchema, trackSchema } from '@app/contracts';
import { drillFor, isUnlocked, skillsForAtom, type Graph, type IsMastered } from '@app/domain';

/** The same target and assembly-child gate governs the queue and its backlog count. */
export function promptEligibility(
  atoms: readonly { id: string; kind: string; track: string; pinyin?: string | null }[],
  graph: Graph,
  isMastered: IsMastered,
  audioAtomIds?: ReadonlySet<string>,
): (atomId: string, skill: string) => boolean {
  const atomById = new Map(atoms.map((atom) => [atom.id, atom]));
  const unlockedIds = new Set(
    atoms.filter((atom) => isUnlocked(atom.id, graph, isMastered)).map((atom) => atom.id),
  );

  return (atomId, skill) => {
    const atom = atomById.get(atomId);
    if (atom === undefined || !unlockedIds.has(atomId)) return false;
    const parsedSkill = skillSchema.parse(skill);
    const kind = atomKindSchema.parse(atom.kind);
    const allowed = skillsForAtom(
      trackSchema.parse(atom.track),
      kind,
      (graph.edgesByParent.get(atomId)?.length ?? 0) > 0,
    );
    if (!allowed.includes(parsedSkill)
      || (parsedSkill === 'hear' && audioAtomIds !== undefined && !audioAtomIds.has(atomId))
      || (parsedSkill === 'hear' && kind === 'syllable' && !atom.pinyin)) {
      return false;
    }
    const drill = drillFor(kind, parsedSkill);
    return drill !== 'assemble' || (graph.edgesByParent.get(atomId) ?? []).every(
      (edge) => unlockedIds.has(edge.childId),
    );
  };
}
