import type { Effort, Rating } from '@app/contracts';

/**
 * Correctness is decided by the server from the submitted answer. The learner
 * may only colour a correct answer as hard or easy; an incorrect answer is
 * always `again`, so self-reported effort can never rescue a failed rep.
 */
export function deriveRating(correct: boolean, effort?: Effort): Rating {
  if (!correct) return 'again';
  if (effort === 'hard') return 'hard';
  if (effort === 'easy') return 'easy';
  return 'good';
}
