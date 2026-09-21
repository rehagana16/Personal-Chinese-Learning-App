import { describe, expect, it } from 'vitest';
import {
  BACKLOG_THRESHOLD,
  DEFAULT_DAILY_GOAL,
  DEFAULT_NEW_BUDGET,
  DEFAULT_OVERDUE_CAP,
  newAtomBudget,
} from '../src/index.js';

describe('newAtomBudget', () => {
  it('allows the full budget when nothing is overdue', () => {
    expect(newAtomBudget(0)).toBe(DEFAULT_NEW_BUDGET);
  });

  it('still allows new atoms with a small backlog', () => {
    expect(newAtomBudget(BACKLOG_THRESHOLD - 1)).toBe(DEFAULT_NEW_BUDGET);
  });

  it('stops introducing new atoms once the backlog reaches the threshold', () => {
    expect(newAtomBudget(BACKLOG_THRESHOLD)).toBe(0);
    expect(newAtomBudget(BACKLOG_THRESHOLD * 3)).toBe(0);
  });

  it('exposes the documented defaults', () => {
    expect(DEFAULT_NEW_BUDGET).toBe(8);
    expect(DEFAULT_DAILY_GOAL).toBe(40);
    expect(DEFAULT_OVERDUE_CAP).toBe(60);
    expect(BACKLOG_THRESHOLD).toBe(60);
  });
});
