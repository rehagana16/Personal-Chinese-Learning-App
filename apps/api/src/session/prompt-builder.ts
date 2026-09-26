import { layoutSchema, type Atom, type Drill, type Layout } from '@app/contracts';
import type { Graph } from '@app/domain';

export const CHOICE_COUNT = 4;
const ASSEMBLE_DISTRACTORS = 2;

export interface PromptParts {
  choices: { id: string; label: string }[];
  slots: { slotIndex: number; layout: Layout }[];
  candidates: Atom[];
}

/**
 * Builds the renderable pieces for a queued drill.
 *
 * The caller supplies only atoms that are already unlocked and eligible for the
 * current session. This function never expands that pool to meet a choice count,
 * so a small eligible pool can produce fewer than CHOICE_COUNT choices.
 * An incomplete pool fails explicitly instead of producing an unsolvable prompt.
 */
export function buildPrompt(
  drill: Drill,
  atom: Atom,
  pool: readonly Atom[],
  graph: Graph,
): PromptParts {
  const eligibleById = new Map(pool.map((candidate) => [candidate.id, candidate]));
  if (!eligibleById.has(atom.id)) {
    throw new Error(`prompt atom ${atom.id} is missing from the eligible pool`);
  }

  if (drill === 'recognize-choice') {
    const others = pool.filter((candidate) => candidate.id !== atom.id);
    const sameKind = others.filter((candidate) => candidate.kind === atom.kind);
    const rest = others.filter((candidate) => candidate.kind !== atom.kind);

    const choices = [atom, ...sameKind.sort(compareAtomId), ...rest.sort(compareAtomId)]
      .slice(0, CHOICE_COUNT)
      .map((candidate) => ({ id: candidate.id, label: candidate.meaning ?? candidate.label }))
      .sort(compareChoiceId);

    return { choices, slots: [], candidates: [] };
  }

  if (drill === 'assemble') {
    const edges = [...(graph.edgesByParent.get(atom.id) ?? [])].sort(
      (a, b) => a.slotIndex - b.slotIndex,
    );
    const childIds = new Set(edges.map((edge) => edge.childId));
    const missingChild = edges.find((edge) => !eligibleById.has(edge.childId));
    if (missingChild !== undefined) {
      throw new Error(`assembly child ${missingChild.childId} is missing from the eligible pool`);
    }

    const children = edges.map((edge) => eligibleById.get(edge.childId)!);
    const distractors = pool
      .filter((candidate) => !childIds.has(candidate.id) && candidate.id !== atom.id)
      .sort(compareAtomId)
      .slice(0, ASSEMBLE_DISTRACTORS);

    return {
      choices: [],
      slots: edges.map((edge) => ({
        slotIndex: edge.slotIndex,
        layout: layoutSchema.parse(edge.layout),
      })),
      candidates: [...children, ...distractors].sort(compareAtomId),
    };
  }

  return { choices: [], slots: [], candidates: [] };
}

function compareAtomId(a: Atom, b: Atom): number {
  return a.id.localeCompare(b.id);
}

function compareChoiceId(a: { id: string }, b: { id: string }): number {
  return a.id.localeCompare(b.id);
}
