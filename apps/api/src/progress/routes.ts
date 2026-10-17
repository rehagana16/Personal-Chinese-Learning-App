import { progressNeighborhoodQuerySchema, progressQuerySchema } from '@app/contracts';
import type { FastifyInstance } from 'fastify';
import type { AppDeps } from '../app.js';
import { CursorError, queryErrorCode } from '../pagination.js';
import { loadProgressNeighborhood, loadProgressPage } from './progress-repo.js';

export function registerProgressRoutes(app: FastifyInstance, deps: AppDeps): void {
  const clock = deps.now ?? (() => new Date());
  app.get('/progress', async (request, reply) => {
    const parsed = progressQuerySchema.safeParse(request.query);
    if (!parsed.success) return reply.code(400).send({ error: queryErrorCode(parsed.error) });
    try {
      return reply.send(await loadProgressPage(deps.db, deps.userId, parsed.data, clock()));
    } catch (error) {
      if (error instanceof CursorError) return reply.code(error.code === 'stale_cursor' ? 409 : 400)
        .send({ error: error.code });
      throw error;
    }
  });

  app.get('/progress/:id', async (request, reply) => {
    const parsed = progressNeighborhoodQuerySchema.safeParse(request.query);
    if (!parsed.success) return reply.code(400).send({ error: queryErrorCode(parsed.error) });
    const { id } = request.params as { id: string };
    try {
      const neighborhood = await loadProgressNeighborhood(
        deps.db, deps.userId, id, parsed.data, clock(),
      );
      if (neighborhood === null) return reply.code(404).send({ error: 'atom_not_found' });
      return reply.send(neighborhood);
    } catch (error) {
      if (error instanceof CursorError) return reply.code(error.code === 'stale_cursor' ? 409 : 400)
        .send({ error: error.code });
      throw error;
    }
  });
}
