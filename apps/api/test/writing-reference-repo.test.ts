import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { atomSchema } from '@app/contracts';
import { testDb } from './db-helper.js';
import { resolveWritingPrompt } from '../src/session/writing-reference-repo.js';
import { publicAtomFields } from '../src/atom-row.js';

const paths = ['M 33 -80 L 33 800', 'M -200 1200 L 60 50'];
const medians = [[[33, -80], [33, 800]], [[-200, 1200], [60, 50]]];
const hashes = { source: 'pinned' };

async function reference(atomId: string, indices: number[], path: number[]) {
  const fields = {
    atom_id: atomId, content_digest: 'digest', decomposition_path: path,
    derivation_version: 1, owner_atom_id: 'character:owner', source_hashes: hashes,
    stroke_indices: indices,
  };
  return testDb.writingReference.create({ data: {
    atomId, ownerAtomId: fields.owner_atom_id, strokeIndices: indices,
    decompositionPath: path, contentDigest: 'digest', sourceHashes: hashes,
    derivationVersion: 1,
    referenceFingerprint: createHash('sha256').update(JSON.stringify(fields)).digest('hex'),
  } });
}

describe('writing reference resolution', () => {
  beforeEach(async () => {
    await testDb.contentVersion.update({ where: { id: 1 }, data: { activeGraphDigest: 'digest', sourceHashes: hashes } });
    await testDb.atom.createMany({ data: [
      { id: 'character:owner', kind: 'character', track: 'hanzi', form: '明', label: 'owner', strokePaths: paths, strokeMedians: medians },
      { id: 'stroke:root', kind: 'stroke', track: 'hanzi', form: '一', label: 'root' },
      { id: 'component:ids:test', kind: 'component', track: 'hanzi', form: 'group', label: 'group' },
      { id: 'initial:x', kind: 'initial', track: 'pinyin', form: 'x', label: 'x' },
    ] });
    await testDb.composition.createMany({ data: [
      { parentId: 'character:owner', childId: 'stroke:root', slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['write'] },
      { parentId: 'character:owner', childId: 'component:ids:test', slotIndex: 1, layout: 'left-right', requiredSkills: ['write'] },
    ] });
  });

  async function resolve(id: string) {
    return resolveWritingPrompt(testDb, atomSchema.parse(publicAtomFields(await testDb.atom.findUniqueOrThrow({ where: { id } }))));
  }

  it('uses own geometry and covers transformed negative and extreme points', async () => {
    const prompt = await resolve('character:owner');
    expect(prompt).toMatchObject({ mode: 'recall', representative: false, paths, medians });
    const [x, y, width, height] = prompt!.viewBox;
    for (const [px, py] of [[33, 80], [33, -800], [-200, -1200]]) {
      expect(px).toBeGreaterThanOrEqual(x);
      expect(px).toBeLessThanOrEqual(x + width);
      expect(py).toBeGreaterThanOrEqual(y);
      expect(py).toBeLessThanOrEqual(y + height);
    }
    expect(x).toBe(-232);
    expect(y).toBe(-1232);
  });

  it('traces roots and recalls source-space component selections', async () => {
    await reference('stroke:root', [0], []);
    await reference('component:ids:test', [0, 1], [1]);
    expect(await resolve('stroke:root')).toMatchObject({ mode: 'trace', representative: true, medians: [medians[0]] });
    expect(await resolve('component:ids:test')).toMatchObject({ mode: 'recall', representative: true, medians });
  });

  it('returns null only when no applicable geometry is available', async () => {
    expect(await resolve('initial:x')).toBeNull();
    expect(await resolve('stroke:root')).toBeNull();
  });

  it('prefers own geometry even when an unrelated reference is stale', async () => {
    await reference('character:owner', [0], []);
    await testDb.writingReference.update({ where: { atomId: 'character:owner' }, data: { contentDigest: 'stale' } });
    expect(await resolve('character:owner')).toMatchObject({ representative: false, paths, medians });
  });

  it('independently rejects a correctly fingerprinted wrong group path', async () => {
    await reference('component:ids:test', [0], [0]);
    await expect(resolve('component:ids:test')).rejects.toThrow('group path');
  });

  it('independently rejects correctly fingerprinted duplicate indices', async () => {
    await reference('component:ids:test', [0, 0], [1]);
    await expect(resolve('component:ids:test')).rejects.toThrow('indices');
  });

  it.each([
    { contentDigest: 'stale' }, { sourceHashes: { source: 'changed' } },
    { referenceFingerprint: 'tampered' }, { strokeIndices: [9] },
    { derivationVersion: 2 }, { decompositionPath: [1] },
  ])('rejects stale or malformed persisted references: %j', async (data) => {
    await reference('stroke:root', [0], []);
    await testDb.writingReference.update({ where: { atomId: 'stroke:root' }, data });
    await expect(resolve('stroke:root')).rejects.toThrow();
  });

  it('restricts deletion of a referenced owner or target', async () => {
    await reference('stroke:root', [0], []);
    await expect(testDb.atom.delete({ where: { id: 'character:owner' } })).rejects.toThrow();
    await expect(testDb.atom.delete({ where: { id: 'stroke:root' } })).rejects.toThrow();
  });
});
