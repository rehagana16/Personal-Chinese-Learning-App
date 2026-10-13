import type { TaskContext } from 'vitest';

/** Vitest timeouts reject without cancelling the original async test body. */
export function drainingWork(context: TaskContext, run: (signal: AbortSignal) => Promise<void>): Promise<void> {
  const controller = new AbortController();
  const work = run(controller.signal);
  // The context hook is awaited before the next test's database reset.
  context.onTestFinished(async () => {
    controller.abort();
    await work.catch(() => undefined);
  });
  return work;
}
