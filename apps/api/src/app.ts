import Fastify, { type FastifyInstance } from 'fastify';
import type { Db } from './db.js';
import { registerAuthRoutes } from './auth/routes.js';
import { registerContentHealthRoutes } from './content-health/routes.js';
import { registerGraphRoutes } from './graph/routes.js';
import { registerLessonRoutes } from './lesson/routes.js';
import { registerMediaRoutes } from './media/routes.js';
import { registerProgressRoutes } from './progress/routes.js';
import { registerSessionRoutes } from './session/routes.js';
import { registerStatsRoutes } from './stats/routes.js';

export interface AppDeps {
  db: Db;
  userId: string;
  now?: () => Date;
  audioDir?: string;
  authPassword?: string;
  authSecret?: string;
}

export function buildApp(deps: AppDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  registerAuthRoutes(app, {
    password: deps.authPassword,
    secret: deps.authSecret,
    now: deps.now,
  });

  app.get('/health', async (_request, reply) => {
    await deps.db.$queryRaw`SELECT 1`;
    return reply.send({ status: 'ok' });
  });

  registerGraphRoutes(app, deps);
  registerContentHealthRoutes(app, deps);
  registerProgressRoutes(app, deps);
  const audioDir = deps.audioDir ?? process.env.AUDIO_DIR;
  registerMediaRoutes(app, deps.db, audioDir);
  registerSessionRoutes(app, { ...deps, audioDir });
  registerLessonRoutes(app, { ...deps, audioDir });
  registerStatsRoutes(app, { ...deps, audioDir });

  return app;
}
