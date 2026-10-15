import { contentHealthQuerySchema } from '@app/contracts';
import type { FastifyInstance } from 'fastify';
import type { AppDeps } from '../app.js';
import { CursorError } from '../pagination.js';
import { loadContentHealth } from './health-repo.js';

export function registerContentHealthRoutes(app: FastifyInstance, deps: AppDeps): void {
  const clock = deps.now ?? (() => new Date());
  app.get('/content/health', async (request, reply) => {
    const query = contentHealthQuerySchema.safeParse(request.query);
    if (!query.success) return reply.code(400).send({ error: 'invalid_query' });
    try {
      return reply.send(await loadContentHealth(deps.db, query.data, clock()));
    } catch (error) {
      if (error instanceof CursorError) return reply.code(error.code === 'stale_cursor' ? 409 : 400)
        .send({ error: error.code });
      throw error;
    }
  });
}
