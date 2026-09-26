import { describe, expect, it } from 'vitest';
import { groupOf, interleave, type InterleaveItem } from '../src/index.js';

function item(id: string, group: string): InterleaveItem {
  return { id, group };
}

describe('interleave', () => {
  it('returns a single item unchanged', () => {
    expect(interleave([item('a', 'x')]).map((entry) => entry.id)).toEqual(['a']);
  });

  it('breaks up a run of one group when another group is available', () => {
    const out = interleave([
      item('a1', 'a'),
      item('a2', 'a'),
      item('a3', 'a'),
      item('b1', 'b'),
      item('b2', 'b'),
      item('b3', 'b'),
    ]);

    const groups = out.map((entry) => entry.group);
    for (let index = 1; index < groups.length; index += 1) {
      expect(groups[index]).not.toBe(groups[index - 1]);
    }
  });

  it('uses the largest eligible group to avoid an avoidable repeat', () => {
    const input = [item('a1', 'a'), item('b1', 'b'), item('c1', 'c'), item('c2', 'c'), item('c3', 'c')];

    expect(interleave(input).map((entry) => entry.id)).toEqual(['c1', 'a1', 'c2', 'b1', 'c3']);
  });

  it('keeps the unavoidable tail after every other group is exhausted', () => {
    const input = [item('a1', 'a'), item('b1', 'b'), item('b2', 'b'), item('b3', 'b'), item('b4', 'b'), item('b5', 'b')];

    expect(interleave(input).map((entry) => entry.id)).toEqual(['b1', 'a1', 'b2', 'b3', 'b4', 'b5']);
  });

  it('keeps every item exactly once', () => {
    const input = [item('a1', 'a'), item('a2', 'a'), item('b1', 'b'), item('c1', 'c')];

    expect(interleave(input).map((entry) => entry.id).sort()).toEqual(['a1', 'a2', 'b1', 'c1']);
  });

  it('tolerates a single group, leaving order intact rather than failing', () => {
    expect(interleave([item('a1', 'a'), item('a2', 'a'), item('a3', 'a')]).map((entry) => entry.id)).toEqual([
      'a1',
      'a2',
      'a3',
    ]);
  });

  it('is deterministic', () => {
    const input = [item('a1', 'a'), item('a2', 'a'), item('b1', 'b'), item('b2', 'b')];

    expect(interleave(input)).toEqual(interleave(input));
  });
});

describe('groupOf', () => {
  it('groups by track then kind', () => {
    expect(groupOf('hanzi', 'stroke')).toBe('hanzi:stroke');
    expect(groupOf('pinyin', 'tone')).toBe('pinyin:tone');
  });
});
