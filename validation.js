export class ValidationError extends Error {}

const MAX_TEXT_LEN = 200;

export function parseNumberOrNull(v, field) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new ValidationError(`${field} must be a number`);
  return n;
}

export function escapeSqlText(v, field) {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') throw new ValidationError(`${field} must be a string`);
  if (v.length > MAX_TEXT_LEN) throw new ValidationError(`${field} exceeds ${MAX_TEXT_LEN}`);
  return v.replace(/'/g, "''");
}
