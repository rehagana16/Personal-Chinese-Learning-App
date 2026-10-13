import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

it('drains timed-out work before the next test begins, using the real Vitest runner without a database', async () => {
  const helper = fileURLToPath(new URL('./draining-work.ts', import.meta.url)).replaceAll('\\', '/');
  const cli = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'journey-timeout-'));
  try {
    const config = join(directory, 'vitest.config.mjs');
    await writeFile(config, `export default ${JSON.stringify({ root: directory, test: { globals: true, include: ['probe.test.ts'], setupFiles: [], fileParallelism: false, pool: 'forks' } })};`);
    for (const drain of [false, true]) {
      const report = join(directory, `result-${drain}.json`);
      await writeFile(join(directory, 'probe.test.ts'), `
import { drainingWork } from ${JSON.stringify(helper)};
let cleaned = false;
test('intentional timeout', (context) => {
  const work = async (signal) => {
    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 200);
        signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
      });
    } finally {
      await new Promise((resolve) => setTimeout(resolve, 25));
      cleaned = true;
    }
  };
  return ${drain ? 'drainingWork(context, work)' : 'work(new AbortController().signal)'};
}, 50);
test('next reset waits for cleanup', () => { expect(cleaned).toBe(true); });
`);
      const child = spawnSync(process.execPath, [cli, 'run', '--config', config, '--reporter=json', `--outputFile=${report}`], { encoding: 'utf8', timeout: 20_000 });
      expect(child.error).toBeUndefined();
      expect(child.status).toBe(1); // The intentional timeout must still fail.
      const result = JSON.parse(await readFile(report, 'utf8'));
      const assertions = result.testResults[0].assertionResults;
      expect(assertions[0].status).toBe('failed');
      expect(assertions[0].failureMessages.join(' ')).toContain('Test timed out in 50ms');
      expect(assertions[1].status).toBe(drain ? 'passed' : 'failed');
    }
  } finally { await rm(directory, { recursive: true, force: true }); }
});
