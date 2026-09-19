import {
  atomListQuerySchema,
  atomSchema,
  type AtomDetail,
  type AtomListResponse,
} from '@app/contracts';
import { isUnlocked } from '@app/domain';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';
import { loadGraph, loadMasteryLookup } from './graph-repo.js';

export interface GraphRouteDeps {
  db: Db;
  userId: string;
}

export function registerGraphRoutes(app: FastifyInstance, deps: GraphRouteDeps): void {
  const { db, userId } = deps;

  app.get('/atoms/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const row = await db.atom.findUnique({ where: { id } });
    if (row === null) {
      return reply.code(404).send({ error: 'atom_not_found' });
    }

    const [graph, isMastered] = await Promise.all([
      loadGraph(db),
      loadMasteryLookup(db, userId),
    ]);

    const edges = [...(graph.edgesByParent.get(id) ?? [])];
    const childRows = await db.atom.findMany({
      where: { id: { in: edges.map((edge) => edge.childId) } },
    });
    const childById = new Map(childRows.map((child) => [child.id, child]));

    const detail: AtomDetail = {
      atom: atomSchema.parse(row),
      unlocked: isUnlocked(id, graph, isMastered),
      parts: edges.map((edge) => ({
        atom: atomSchema.parse(childById.get(edge.childId)),
        slotIndex: edge.slotIndex,
        layout: edge.layout,
        requiredSkills: edge.requiredSkills,
        mastered: edge.requiredSkills.every((skill) => isMastered(edge.childId, skill)),
      })),
    };

    return reply.send(detail);
  });

  app.get('/atoms', async (request, reply) => {
    const query = atomListQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ error: 'invalid_query' });
    }

    const [rows, graph, isMastered] = await Promise.all([
      db.atom.findMany({ orderBy: { id: 'asc' } }),
      loadGraph(db),
      loadMasteryLookup(db, userId),
    ]);

    const all = rows.map((row) => ({
      atom: atomSchema.parse(row),
      unlocked: isUnlocked(row.id, graph, isMastered),
    }));

    const status = query.data.status;
    const atoms =
      status === 'all' ? all : all.filter((entry) => entry.unlocked === (status === 'unlocked'));

    const response: AtomListResponse = { atoms };
    return reply.send(response);
  });
}
