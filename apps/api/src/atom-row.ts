/** Teaching-order and other-reading columns are internal; published atom shapes stay unchanged. */
export function publicAtomFields(row: unknown): unknown {
  if (row === null || typeof row !== 'object') return row;
  const fields: Record<string, unknown> = { ...row };
  delete fields.rank;
  delete fields.introducedById;
  delete fields.otherReadings;
  return fields;
}
