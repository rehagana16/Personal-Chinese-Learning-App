import { buildApp } from './app.js';
import { createPrismaClient } from './db.js';
import { bootstrapDefaultLearner } from './bootstrap.js';
import { DEFAULT_USER_ID } from './fixtures/fixture-graph.js';

const port = Number(process.env.PORT ?? 3434);
const db = createPrismaClient();
const app = buildApp({ db, userId: DEFAULT_USER_ID });

await bootstrapDefaultLearner(db);
await app.listen({ port, host: '0.0.0.0' });
console.log(`api listening on ${port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await app.close();
    await db.$disconnect();
    process.exit(0);
  });
}
