import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';
import { loadStats } from './stats-service.js';

export interface StatsRouteDeps {
  db: Db;
  userId: string;
  now?: () => Date;
  audioDir?: string;
}

export function registerStatsRoutes(app: FastifyInstance, deps: StatsRouteDeps): void {
  const clock = deps.now ?? (() => new Date());

  app.get('/stats', async (_request, reply) => {
    return reply.send(await loadStats(deps.db, deps.userId, clock(), deps.audioDir));
  });
}
