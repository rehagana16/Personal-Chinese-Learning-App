import {
  atomListQuerySchema,
  atomDetailSchema,
  atomHistoryEntrySchema,
  atomOtherReadingSchema,
  atomSchema,
  atomSummarySchema,
  type AtomDetail,
  type AtomListResponse,
} from '@app/contracts';
import { isUnlocked } from '@app/domain';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';
import { loadGraph, loadMasteryLookup } from './graph-repo.js';
import { loadNextUnlocks } from './study-summary.js';
import { publicAtomFields } from '../atom-row.js';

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
    const dependentIds = [...new Set((graph.edgesByChild.get(id) ?? [])
      .map((edge) => edge.parentId))];
    const [childRows, dependentRows, historyRows] = await Promise.all([
      db.atom.findMany({ where: { id: { in: edges.map((edge) => edge.childId) } } }),
      db.atom.findMany({
        where: { id: { in: dependentIds } },
        select: { id: true, kind: true, track: true, form: true,
          label: true, meaning: true, pinyin: true },
        orderBy: { id: 'asc' },
      }),
      db.rep.findMany({
        where: { atomId: id, status: 'answered', session: { userId } },
        select: { id: true, skill: true, correct: true, rating: true,
          provenance: true, answeredAt: true },
        orderBy: [{ answeredAt: 'desc' }, { id: 'desc' }],
        take: 20,
      }),
    ]);
    const childById = new Map(childRows.map((child) => [child.id, child]));

    const detail: AtomDetail = {
      atom: atomSchema.parse(publicAtomFields(row)),
      unlocked: isUnlocked(id, graph, isMastered),
      parts: edges.map((edge) => ({
        atom: atomSchema.parse(publicAtomFields(childById.get(edge.childId))),
        slotIndex: edge.slotIndex,
        layout: edge.layout,
        requiredSkills: edge.requiredSkills,
        mastered: edge.requiredSkills.every((skill) => isMastered(edge.childId, skill)),
      })),
      dependents: dependentRows.map((dependent) => atomSummarySchema.parse(publicAtomFields(dependent))),
      history: historyRows.map((rep) => atomHistoryEntrySchema.parse({
        repId: rep.id,
        skill: rep.skill,
        correct: rep.correct,
        rating: rep.rating,
        provenance: rep.provenance,
        answeredAt: rep.answeredAt?.toISOString(),
      })),
      otherReadings: atomOtherReadingSchema.array().parse(row.otherReadings ?? []),
    };

    return reply.send(atomDetailSchema.parse(detail));
  });

  app.get('/study/next-unlocks', async (_request, reply) =>
    reply.send(await loadNextUnlocks(db, userId)));

  app.get('/atoms', async (request, reply) => {
    const query = atomListQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ error: 'invalid_query' });
    }

    const [rows, graph, isMastered] = await Promise.all([
      db.atom.findMany({ where: { kind: { not: 'course-objective' } }, orderBy: { id: 'asc' } }),
      loadGraph(db),
      loadMasteryLookup(db, userId),
    ]);

    const all = rows.map((row) => ({
      atom: atomSchema.parse(publicAtomFields(row)),
      unlocked: isUnlocked(row.id, graph, isMastered),
    }));

    const status = query.data.status;
    const atoms =
      status === 'all' ? all : all.filter((entry) => entry.unlocked === (status === 'unlocked'));

    const response: AtomListResponse = { atoms };
    return reply.send(response);
  });
}
