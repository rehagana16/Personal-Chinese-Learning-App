import { buildApp } from './app.js';
import { createPrismaClient } from './db.js';
import { bootstrapDefaultLearner } from './bootstrap.js';
import { DEFAULT_USER_ID } from './fixtures/fixture-graph.js';
import { hydrateAudioArchive } from './media/audio-archive.js';

const port = Number(process.env.PORT ?? 3434);
const audioHydration = await hydrateAudioArchive({
  audioDir: process.env.AUDIO_DIR,
  archiveUrl: process.env.AUDIO_ARCHIVE_URL,
  archiveToken: process.env.AUDIO_ARCHIVE_TOKEN,
});
if (audioHydration.hydrated) {
  console.log(`hydrated ${audioHydration.extracted} audio clips`);
}

const db = createPrismaClient();
const app = buildApp({
  db,
  userId: DEFAULT_USER_ID,
  authPassword: process.env.APP_AUTH_PASSWORD,
  authSecret: process.env.APP_AUTH_SECRET,
});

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
