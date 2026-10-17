import { z } from 'zod';
import { layoutSchema, skillSchema, trackSchema, type Skill } from './atom.js';
import { atomSummarySchema } from './api.js';

const digestSchema = z.string().min(1).max(256).nullable();
const observedAtSchema = z.string().datetime({ offset: true });
const cursorSchema = z.string().min(1).max(1024);
const nextCursorSchema = cursorSchema.nullable();
const atomIdSchema = z.string().min(1).max(256);
const countSchema = z.number().int().min(0);
const queryLimitSchema = (maximum: number) => z.union([
  z.number(), z.string().regex(/^[0-9]+$/),
]).pipe(z.coerce.number().int().min(1).max(maximum));
const scheduledSkillSchema = skillSchema.refine(
  (skill): skill is Exclude<Skill, 'say'> => skill !== 'say',
  'say is not scheduled',
);

export const progressStateSchema = z.enum(['locked', 'unlocked', 'mastered']);
export type ProgressState = z.infer<typeof progressStateSchema>;

export const skillProgressSchema = z.object({
  skill: scheduledSkillSchema,
  started: z.boolean(),
  mastered: z.boolean(),
}).strict().refine((value) => !value.mastered || value.started, {
  path: ['mastered'], message: 'mastered skills must be started',
});
export type SkillProgress = z.infer<typeof skillProgressSchema>;

export const progressAtomSchema = z.object({
  atom: atomSummarySchema,
  state: progressStateSchema,
  frontier: z.boolean(),
}).strict().refine((value) => !value.frontier || value.state === 'unlocked', {
  path: ['frontier'], message: 'only unlocked atoms can be on the frontier',
});
export type ProgressAtom = z.infer<typeof progressAtomSchema>;

export const progressCountsSchema = z.object({
  total: countSchema,
  locked: countSchema,
  unlocked: countSchema,
  mastered: countSchema,
  frontier: countSchema,
}).strict().superRefine((counts, context) => {
  if (counts.total !== counts.locked + counts.unlocked + counts.mastered) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['total'], message: 'state counts must sum to total' });
  }
  if (counts.frontier > counts.unlocked) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['frontier'], message: 'frontier cannot exceed unlocked' });
  }
});
export type ProgressCounts = z.infer<typeof progressCountsSchema>;

export const progressPageSchema = z.object({
  digest: digestSchema,
  observedAt: observedAtSchema,
  counts: progressCountsSchema,
  filteredCounts: progressCountsSchema,
  items: z.array(progressAtomSchema).max(50),
  nextCursor: nextCursorSchema,
}).strict().superRefine((page, context) => {
  if (page.items.length > page.filteredCounts.total) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['items'], message: 'page exceeds filtered total' });
  }
  if (page.filteredCounts.total > page.counts.total) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['filteredCounts', 'total'], message: 'filtered total exceeds global total' });
  }
  for (const state of progressStateSchema.options) {
    if (page.items.filter((item) => item.state === state).length > page.filteredCounts[state]) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['items'], message: 'page state exceeds filtered count' });
    }
  }
  if (page.items.filter((item) => item.frontier).length > page.filteredCounts.frontier) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['items'], message: 'page frontier exceeds filtered count' });
  }
});
export type ProgressPage = z.infer<typeof progressPageSchema>;

export const progressEdgeSchema = z.object({
  parentId: atomIdSchema,
  childId: atomIdSchema,
  slotIndex: countSchema,
  layout: layoutSchema,
  requiredSkills: z.array(scheduledSkillSchema).min(1).max(4),
  satisfied: z.boolean(),
}).strict();
export type ProgressEdge = z.infer<typeof progressEdgeSchema>;

const directionSchema = z.object({
  items: z.array(progressEdgeSchema).max(24),
  total: countSchema,
  nextCursor: nextCursorSchema,
}).strict().refine((direction) => direction.total >= direction.items.length, {
  path: ['total'], message: 'total cannot be less than returned occurrences',
});

export const progressNeighborhoodSchema = z.object({
  digest: digestSchema,
  observedAt: observedAtSchema,
  focus: progressAtomSchema,
  skills: z.array(skillProgressSchema).max(4),
  nodes: z.array(progressAtomSchema).min(1).max(49),
  parts: directionSchema,
  builds: directionSchema,
}).strict().superRefine((neighborhood, context) => {
  const nodeIds = neighborhood.nodes.map((node) => node.atom.id);
  const uniqueIds = new Set(nodeIds);
  if (uniqueIds.size !== nodeIds.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['nodes'], message: 'node IDs must be unique' });
  }
  if (nodeIds.filter((id) => id === neighborhood.focus.atom.id).length !== 1) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['nodes'], message: 'focus must appear exactly once' });
  } else if (JSON.stringify(neighborhood.nodes.find((node) => node.atom.id === neighborhood.focus.atom.id))
    !== JSON.stringify(neighborhood.focus)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['nodes'], message: 'focus node must match focus' });
  }
  const skills = neighborhood.skills.map((skill) => skill.skill);
  if (new Set(skills).size !== skills.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['skills'], message: 'skills must be unique' });
  }
  for (const direction of ['parts', 'builds'] as const) {
    neighborhood[direction].items.forEach((edge, index) => {
      if (!uniqueIds.has(edge.parentId) || !uniqueIds.has(edge.childId)) {
        context.addIssue({
          code: z.ZodIssueCode.custom, path: [direction, 'items', index],
          message: 'edge endpoints must appear in nodes',
        });
      }
    });
  }
});
export type ProgressNeighborhood = z.infer<typeof progressNeighborhoodSchema>;

export const progressQuerySchema = z.object({
  track: z.union([trackSchema, z.literal('all')]).default('all'),
  state: z.union([progressStateSchema, z.literal('all')]).default('unlocked'),
  limit: queryLimitSchema(50).default(50),
  cursor: cursorSchema.optional(),
}).strict();
export type ProgressQuery = z.infer<typeof progressQuerySchema>;

export const progressNeighborhoodQuerySchema = z.object({
  limit: queryLimitSchema(24).default(24),
  partsCursor: cursorSchema.optional(),
  buildsCursor: cursorSchema.optional(),
}).strict();
export type ProgressNeighborhoodQuery = z.infer<typeof progressNeighborhoodQuerySchema>;
