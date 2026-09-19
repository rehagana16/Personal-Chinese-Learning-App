import Fastify, { type FastifyInstance } from 'fastify';
import type { Db } from './db.js';
import { registerGraphRoutes } from './graph/routes.js';

export interface AppDeps {
  db: Db;
  userId: string;
}

export function buildApp(deps: AppDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get('/health', async (_request, reply) => {
    await deps.db.$queryRaw`SELECT 1`;
    return reply.send({ status: 'ok' });
  });

  registerGraphRoutes(app, deps);

  return app;
}
