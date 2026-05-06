export function isFieldRequired(field) {
  if (field.required === true || field.required === 1) return true;

  if (typeof field.required === 'string') {
    const normalized = field.required.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'y';
  }

  return false;
}

export function hasReadinessValue(value, unknownValues = []) {
  if (value === undefined || value === null) return false;

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    const blockedValues = new Set([
      '',
      'unknown',
      'not specified',
      ...unknownValues.map((item) => String(item).trim().toLowerCase())
    ]);
    return !blockedValues.has(normalized);
  }

  if (typeof value === 'number') {
    return Number.isFinite(value);
  }

  if (typeof value === 'boolean') {
    return true;
  }

  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }

  return true;
}
