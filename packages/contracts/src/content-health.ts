import { z } from 'zod';
import { atomSummarySchema } from './api.js';

const digestSchema = z.string().min(1).max(256).nullable();
const observedAtSchema = z.string().datetime({ offset: true });
const cursorSchema = z.string().min(1).max(1024);
const nextCursorSchema = cursorSchema.nullable();
const countSchema = z.number().int().min(0);
const hashSchema = z.string().regex(/^[a-f0-9]{64}$/);
const queryLimitSchema = z.union([
  z.number(), z.string().regex(/^[0-9]+$/),
]).pipe(z.coerce.number().int().min(1).max(50));

export const diagnosticCodeSchema = z.enum([
  'ids-fallback', 'stroke-fallback', 'unknown-stroke', 'multiple-readings', 'unsupported-pinyin',
  'stroke-name-mismatch', 'weak-gloss',
]);
export type DiagnosticCode = z.infer<typeof diagnosticCodeSchema>;

export const seedDiagnosticSchema = z.object({
  id: hashSchema,
  code: diagnosticCodeSchema,
  atomIds: z.array(z.string().min(1).max(256)).max(64),
  subject: z.string().min(1).max(512),
  message: z.string().min(1).max(2048),
}).strict().refine((record) => new Set(record.atomIds).size === record.atomIds.length, {
  path: ['atomIds'], message: 'atom IDs must be unique',
});
export type SeedDiagnostic = z.infer<typeof seedDiagnosticSchema>;

export const diagnosticsSnapshotSchema = z.object({
  schemaVersion: z.literal(1),
  digest: z.string().min(1).max(256),
  sourceHashes: z.record(z.string().min(1).max(256), z.string().min(1).max(256)),
  records: z.array(seedDiagnosticSchema).max(20_000),
}).strict().superRefine((snapshot, context) => {
  if (snapshot.records.length > 20_000) return;
  const ids = snapshot.records.map((record) => record.id);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['records'], message: 'diagnostic IDs must be unique' });
  }
});
export type DiagnosticsSnapshot = z.infer<typeof diagnosticsSnapshotSchema>;

export const healthCategorySchema = z.enum(['audio', 'orphans', 'mnemonics', 'decompositions']);
export type HealthCategory = z.infer<typeof healthCategorySchema>;

export const healthIssueSchema = z.object({
  id: z.string().min(1).max(256),
  code: z.string().min(1).max(128),
  atoms: z.array(atomSummarySchema),
  subject: z.string().min(1).max(512),
  message: z.string().min(1).max(2048),
}).strict();
export type HealthIssue = z.infer<typeof healthIssueSchema>;

export const healthCountSchema = z.object({
  issues: countSchema.nullable(),
  affectedAtoms: countSchema.nullable(),
}).strict().refine((count) => (count.issues === null) === (count.affectedAtoms === null), {
  message: 'unknown totals must both be null',
});
export type HealthCount = z.infer<typeof healthCountSchema>;

export const contentHealthSchema = z.object({
  digest: digestSchema,
  observedAt: observedAtSchema,
  diagnosticsCoverage: z.enum(['captured', 'not-captured', 'unavailable']),
  counts: z.object({
    audio: healthCountSchema,
    orphans: healthCountSchema,
    mnemonics: healthCountSchema,
    decompositions: healthCountSchema,
  }).strict(),
  category: healthCategorySchema,
  items: z.array(healthIssueSchema).max(50),
  nextCursor: nextCursorSchema,
}).strict().superRefine((health, context) => {
  const total = health.counts[health.category].issues;
  if (total !== null && health.items.length > total) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['items'], message: 'page exceeds category issue total' });
  }
  const diagnosticTotal = health.counts.decompositions.issues;
  const diagnosticsCaptured = health.diagnosticsCoverage === 'captured';
  const totalsKnown = diagnosticTotal !== null;
  if (diagnosticsCaptured !== totalsKnown) {
    context.addIssue({
      code: z.ZodIssueCode.custom, path: ['counts', 'decompositions'],
      message: 'diagnostic totals must be known only when diagnostics are captured',
    });
  }
});
export type ContentHealth = z.infer<typeof contentHealthSchema>;

export const audioInspectionStatusSchema = z.enum([
  'unmapped', 'unsafe-mapping', 'missing', 'invalid-file', 'present-unverified', 'inspection-unavailable',
]);
export type AudioInspectionStatus = z.infer<typeof audioInspectionStatusSchema>;

export const audioHealthPageSchema = z.object({
  digest: digestSchema,
  observedAt: observedAtSchema,
  items: z.array(z.object({
    atom: atomSummarySchema,
    status: audioInspectionStatusSchema,
  }).strict()).max(50),
  inspection: z.object({
    distinctFiles: countSchema.max(50),
    inspectedFiles: countSchema.max(50),
    unavailableFiles: countSchema.max(50),
  }).strict(),
  nextCursor: nextCursorSchema,
}).strict().superRefine((page, context) => {
  const { distinctFiles, inspectedFiles, unavailableFiles } = page.inspection;
  if (distinctFiles > page.items.length || inspectedFiles + unavailableFiles > distinctFiles) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['inspection'], message: 'inspection counts exceed page files' });
  }
});
export type AudioHealthPage = z.infer<typeof audioHealthPageSchema>;

export const contentHealthQuerySchema = z.object({
  category: healthCategorySchema.default('audio'),
  limit: queryLimitSchema.default(50),
  cursor: cursorSchema.optional(),
}).strict();
export type ContentHealthQuery = z.infer<typeof contentHealthQuerySchema>;

export const audioHealthQuerySchema = z.object({
  limit: queryLimitSchema.default(50),
  cursor: cursorSchema.optional(),
}).strict();
export type AudioHealthQuery = z.infer<typeof audioHealthQuerySchema>;
