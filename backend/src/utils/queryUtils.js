export function getPagination({ page = 1, limit = 20, defaultLimit = 20, maxLimit = 50 } = {}) {
  const cleanPage = Math.max(Number(page) || 1, 1);
  const cleanLimit = Math.min(Math.max(Number(limit) || defaultLimit, 1), maxLimit);

  return { cleanPage, cleanLimit };
}

export function escapeRegExp(value = '') {
  return String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
