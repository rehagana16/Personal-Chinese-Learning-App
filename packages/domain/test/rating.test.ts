import { describe, expect, it } from 'vitest';
import { deriveRating } from '../src/index.js';

describe('deriveRating', () => {
  it('rates a wrong answer again, whatever the learner claims about effort', () => {
    expect(deriveRating(false)).toBe('again');
    expect(deriveRating(false, 'easy')).toBe('again');
    expect(deriveRating(false, 'hard')).toBe('again');
  });

  it('rates a correct answer good by default', () => {
    expect(deriveRating(true)).toBe('good');
  });

  it('lets a correct answer be reported as hard or easy', () => {
    expect(deriveRating(true, 'hard')).toBe('hard');
    expect(deriveRating(true, 'easy')).toBe('easy');
  });
});
