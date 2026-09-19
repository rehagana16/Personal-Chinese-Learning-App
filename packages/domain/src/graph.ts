import type { Composition, Skill } from '@app/contracts';

export interface Graph {
  edgesByParent: ReadonlyMap<string, readonly Composition[]>;
  edgesByChild: ReadonlyMap<string, readonly Composition[]>;
}

export type IsMastered = (atomId: string, skill: Skill) => boolean;
export type WasUnlocked = (atomId: string) => boolean;

export function buildGraph(edges: readonly Composition[]): Graph {
  const edgesByParent = new Map<string, Composition[]>();
  const edgesByChild = new Map<string, Composition[]>();

  for (const edge of edges) {
    const parentBucket = edgesByParent.get(edge.parentId) ?? [];
    parentBucket.push(edge);
    edgesByParent.set(edge.parentId, parentBucket);

    const childBucket = edgesByChild.get(edge.childId) ?? [];
    childBucket.push(edge);
    edgesByChild.set(edge.childId, childBucket);
  }

  return { edgesByParent, edgesByChild };
}

/**
 * An atom with no parts is a root and is always available.
 * Otherwise every part must be mastered at every skill its edge requires.
 */
export function isUnlocked(atomId: string, graph: Graph, isMastered: IsMastered): boolean {
  const edges = graph.edgesByParent.get(atomId);
  if (edges === undefined || edges.length === 0) return true;

  return edges.every((edge) =>
    edge.requiredSkills.every((skill) => isMastered(edge.childId, skill)),
  );
}

export function dependentsOf(atomId: string, graph: Graph): string[] {
  const edges = graph.edgesByChild.get(atomId) ?? [];
  return [...new Set(edges.map((edge) => edge.parentId))];
}

/**
 * Called after a rep changes one atom's mastery. Only that atom's dependents can
 * have changed state, so this never walks the whole graph.
 */
export function computeNewlyUnlocked(
  changedAtomId: string,
  graph: Graph,
  isMastered: IsMastered,
  wasUnlocked: WasUnlocked,
): string[] {
  return dependentsOf(changedAtomId, graph).filter(
    (parentId) => !wasUnlocked(parentId) && isUnlocked(parentId, graph, isMastered),
  );
}
