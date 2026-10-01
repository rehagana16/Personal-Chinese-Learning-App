import { createHash } from 'node:crypto';
import { writingPromptSchema, type Atom, type WritingPrompt } from '@app/contracts';
import type { Tx } from '../db.js';

// Match Python's sorted, compact, ensure_ascii=False reference serialization.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function prompt(atom: Atom, paths: unknown, medians: unknown, representative: boolean): WritingPrompt {
  // Validate before iterating geometry read from JSON columns.
  const parsed = writingPromptSchema.parse({
    mode: atom.kind === 'stroke' ? 'trace' : 'recall', paths, medians,
    viewBox: [-32, -1056, 1088, 1168], representative,
  });
  let minX = -32;
  let maxX = 1056;
  let minY = -112;
  let maxY = 1056;
  for (const stroke of parsed.medians) {
    for (const [x, y] of stroke) {
      minX = Math.min(minX, x - 32);
      maxX = Math.max(maxX, x + 32);
      minY = Math.min(minY, y - 32);
      maxY = Math.max(maxY, y + 32);
    }
  }
  return { ...parsed, viewBox: [minX, -maxY, maxX - minX, maxY - minY] };
}

export async function resolveWritingPrompt(tx: Tx, atom: Atom): Promise<WritingPrompt | null> {
  if (atom.track !== 'hanzi') return null;
  if (atom.strokePaths !== null || atom.strokeMedians !== null) {
    return prompt(atom, atom.strokePaths, atom.strokeMedians, false);
  }
  const ref = await tx.writingReference.findUnique({ where: { atomId: atom.id }, include: { owner: true } });
  if (!ref) return null;
  const version = await tx.contentVersion.findUniqueOrThrow({ where: { id: 1 } });
  const fingerprint = createHash('sha256').update(canonical({
    atom_id: ref.atomId, owner_atom_id: ref.ownerAtomId,
    stroke_indices: ref.strokeIndices, decomposition_path: ref.decompositionPath,
    content_digest: ref.contentDigest, source_hashes: ref.sourceHashes,
    derivation_version: ref.derivationVersion,
  })).digest('hex');
  if (ref.contentDigest !== version.activeGraphDigest
    || canonical(ref.sourceHashes) !== canonical(version.sourceHashes)
    || ref.derivationVersion !== 1 || fingerprint !== ref.referenceFingerprint
    || ref.owner.track !== 'hanzi') {
    throw new Error(`Invalid writing reference provenance: ${atom.id}`);
  }
  const owner = prompt(atom, ref.owner.strokePaths, ref.owner.strokeMedians, true);
  const indices = ref.strokeIndices;
  if (!indices.length || indices.some((index, i) => !Number.isInteger(index) || index < 0
    || index >= owner.paths.length || (i > 0 && index <= indices[i - 1]!))) {
    throw new Error(`Invalid writing reference indices: ${atom.id}`);
  }
  if (atom.kind === 'stroke') {
    const edge = await tx.composition.findUnique({ where: {
      parentId_slotIndex: { parentId: ref.ownerAtomId, slotIndex: indices[0]! },
    } });
    if (ref.decompositionPath.length || indices.length !== 1
      || edge?.layout !== 'stroke-seq' || edge.childId !== atom.id) {
      throw new Error(`Invalid writing stroke exemplar: ${atom.id}`);
    }
  } else {
    let descendant = ref.ownerAtomId;
    if (!atom.id.startsWith('component:ids:') || !ref.decompositionPath.length) {
      throw new Error(`Invalid writing group exemplar: ${atom.id}`);
    }
    for (const slotIndex of ref.decompositionPath) {
      if (!Number.isInteger(slotIndex) || slotIndex < 0) throw new Error('Invalid writing group path');
      const edge = await tx.composition.findUnique({ where: {
        parentId_slotIndex: { parentId: descendant, slotIndex },
      } });
      if (!edge || edge.layout === 'stroke-seq') throw new Error('Missing writing group path');
      descendant = edge.childId;
    }
    if (descendant !== atom.id) throw new Error('Writing group path targets another atom');
  }
  return prompt(atom, indices.map(i => owner.paths[i]), indices.map(i => owner.medians[i]), true);
}
