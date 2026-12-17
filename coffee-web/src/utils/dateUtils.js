/**
 * Parses backend timestamps safely.
 * SQL Server DATETIME values serialized without a timezone suffix represent UTC
 * because the backend stores DateTime.UtcNow. Append 'Z' when no offset is present.
 */
export const parseBackendDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(trimmed);
    const isoLike = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(trimmed);
    const normalized = isoLike && !hasZone
      ? `${trimmed.replace(' ', 'T')}Z`
      : trimmed;

    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/**
 * Formats a date in the user's local calendar date (YYYY-MM-DD).
 */
export const toLocalDateKey = (value = new Date()) => {
  const d = parseBackendDate(value);
  if (!d) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

