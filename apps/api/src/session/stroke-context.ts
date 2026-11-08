import type { Graph } from '@app/domain';

type ContextAtom = {
  id: string;
  kind: string;
  form: string;
  label: string;
  meaning: string | null;
  pinyin: string | null;
  rank: number;
};

/** Find a real character and the actual prerequisite path from a stroke to it. */
export function findStrokeContext<T extends ContextAtom>(
  strokeId: string, atoms: readonly T[], graph: Graph,
): { character: T; path: T[] } | null {
  const byId = new Map(atoms.map((atom) => [atom.id, atom]));
  const stroke = byId.get(strokeId);
  if (!stroke || stroke.kind !== 'stroke') return null;

  const paths = new Map<string, T[]>([[strokeId, [stroke]]]);
  const queue = [strokeId];
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index]!;
    const parents = [...(graph.edgesByChild.get(current) ?? [])]
      .sort((a, b) => a.parentId.localeCompare(b.parentId) || a.slotIndex - b.slotIndex);
    for (const edge of parents) {
      const parent = byId.get(edge.parentId);
      if (!parent || paths.has(parent.id)) continue;
      paths.set(parent.id, [...paths.get(current)!, parent]);
      queue.push(parent.id);
    }
  }

  const character = [...paths.keys()].map((id) => byId.get(id)!)
    .filter((atom) => atom.kind === 'character' && !!atom.meaning?.trim())
    .sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id))[0];
  return character ? { character, path: paths.get(character.id)! } : null;
}
