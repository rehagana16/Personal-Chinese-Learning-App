import { describe, expect, it } from 'vitest';
import { meetsMasteryBar } from '../src/index.js';

describe('meetsMasteryBar', () => {
  it('is not met by a single success', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 1, intervalDays: 4 })).toBe(false);
  });

  it('is not met when the interval is still under a day, however many successes', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 9, intervalDays: 0.5 })).toBe(false);
  });

  it('is met at exactly two successes and a one day interval', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 2, intervalDays: 1 })).toBe(true);
  });

  it('is met comfortably past the bar', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 7, intervalDays: 30 })).toBe(true);
  });

  it('treats a never-reviewed atom as unmastered', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 0, intervalDays: 0 })).toBe(false);
  });
});
