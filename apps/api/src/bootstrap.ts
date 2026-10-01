import type { Db } from './db.js';
import { DEFAULT_USER_ID } from './fixtures/fixture-graph.js';

/** A new database can serve sessions without installing demonstration atoms. */
export async function bootstrapDefaultLearner(db: Db): Promise<void> {
  await db.user.upsert({
    where: { id: DEFAULT_USER_ID },
    create: { id: DEFAULT_USER_ID },
    update: {},
  });
}
