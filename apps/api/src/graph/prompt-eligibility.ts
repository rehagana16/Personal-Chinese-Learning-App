import { atomKindSchema, skillSchema } from '@app/contracts';
import { drillFor, isUnlocked, type Graph, type IsMastered } from '@app/domain';

/** The same target and assembly-child gate governs the queue and its backlog count. */
export function promptEligibility(
  atoms: readonly { id: string; kind: string }[],
  graph: Graph,
  isMastered: IsMastered,
): (atomId: string, skill: string) => boolean {
  const atomById = new Map(atoms.map((atom) => [atom.id, atom]));
  const unlockedIds = new Set(
    atoms.filter((atom) => isUnlocked(atom.id, graph, isMastered)).map((atom) => atom.id),
  );

  return (atomId, skill) => {
    const atom = atomById.get(atomId);
    if (atom === undefined || !unlockedIds.has(atomId)) return false;
    const drill = drillFor(atomKindSchema.parse(atom.kind), skillSchema.parse(skill));
    return drill !== 'assemble' || (graph.edgesByParent.get(atomId) ?? []).every(
      (edge) => unlockedIds.has(edge.childId),
    );
  };
}
