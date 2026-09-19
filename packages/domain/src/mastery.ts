/**
 * `verifiedSuccesses` counts only reps the server could verify.
 * Speech reps are self-reported and must never be counted here, or ASR
 * (which cannot hear tones) would unlock downstream atoms.
 */
export interface MasteryInput {
  verifiedSuccesses: number;
  intervalDays: number;
}

export const MASTERY_MIN_SUCCESSES = 2;
export const MASTERY_MIN_INTERVAL_DAYS = 1;

export function meetsMasteryBar(state: MasteryInput): boolean {
  return (
    state.verifiedSuccesses >= MASTERY_MIN_SUCCESSES &&
    state.intervalDays >= MASTERY_MIN_INTERVAL_DAYS
  );
}
