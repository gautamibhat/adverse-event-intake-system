import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const OPENFDA_EVENT_URL = 'https://api.fda.gov/drug/event.json';
const OPENFDA_SOURCE = 'openFDA FAERS';
const CACHE_TTL_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 5000;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 25;

const LOOKUP_TYPES = {
  reaction: {
    sourceField: 'patient.reaction.reactionmeddrapt',
    countField: 'patient.reaction.reactionmeddrapt.exact',
    meddraLevel: 'PT'
  },
  indication: {
    sourceField: 'patient.drug.drugindication',
    countField: 'patient.drug.drugindication.exact',
    meddraLevel: 'Reported indication term'
  }
};

const cache = new Map();
const MAX_CACHE_ENTRIES = 500;

function normalizeQuery(query) {
  return String(query || '').trim();
}

function normalizeLookupType(lookupType) {
  return String(lookupType || 'reaction').trim().toLowerCase();
}

function normalizeLimit(limit) {
  const parsedLimit = Number(limit);

  if (!Number.isInteger(parsedLimit) || parsedLimit <= 0) {
    return DEFAULT_LIMIT;
  }

  return Math.min(parsedLimit, MAX_LIMIT);
}

function getOpenFdaPrefix(query) {
  return query.match(/[A-Za-z0-9]+/g)?.join('') || '';
}

function validateSearchInput({ query, lookupType, limit }) {
  const normalizedQuery = normalizeQuery(query);
  const normalizedLookupType = normalizeLookupType(lookupType);
  const normalizedLimit = normalizeLimit(limit);

  if (normalizedQuery.length < 2) {
    throw new AppError('Search query must be at least 2 characters.', 400);
  }

  if (getOpenFdaPrefix(normalizedQuery).length < 2) {
    throw new AppError('Search query must include at least 2 letters or numbers.', 400);
  }

  if (!LOOKUP_TYPES[normalizedLookupType]) {
    throw new AppError('Lookup type must be reaction or indication.', 400);
  }

  return {
    query: normalizedQuery,
    lookupType: normalizedLookupType,
    limit: normalizedLimit
  };
}

function getCacheKey({ query, lookupType, limit }) {
  return `${lookupType}:${query.toLowerCase()}:${limit}`;
}

function getCachedResult(cacheKey) {
  const cached = cache.get(cacheKey);

  if (!cached) {
    return null;
  }

  if (Date.now() - cached.cachedAt > CACHE_TTL_MS) {
    cache.delete(cacheKey);
    return null;
  }

  return cached.value;
}

function setCachedResult(cacheKey, value) {
  if (!cache.has(cacheKey) && cache.size >= MAX_CACHE_ENTRIES) {
    cache.delete(cache.keys().next().value);
  }
  cache.set(cacheKey, {
    cachedAt: Date.now(),
    value
  });
}

async function fetchJsonWithTimeout(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        accept: 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`openFDA returned ${response.status}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function buildOpenFdaUrl({ query, lookupType, limit }) {
  const lookup = LOOKUP_TYPES[lookupType];
  const prefix = getOpenFdaPrefix(query);
  const url = new URL(OPENFDA_EVENT_URL);

  url.searchParams.set('search', `${lookup.sourceField}:${prefix}*`);
  url.searchParams.set('count', lookup.countField);
  url.searchParams.set('limit', String(limit));

  if (env.openFdaApiKey) {
    url.searchParams.set('api_key', env.openFdaApiKey);
  }

  return url;
}

function transformCountResults(data, { lookupType, limit }) {
  const lookup = LOOKUP_TYPES[lookupType];
  const results = Array.isArray(data?.results) ? data.results : [];

  return results.slice(0, limit).map((item) => ({
    term: String(item.term || '').trim(),
    lookupType,
    meddraLevel: lookup.meddraLevel,
    count: Number(item.count || 0),
    source: OPENFDA_SOURCE,
    sourceField: lookup.sourceField
  })).filter((item) => item.term);
}

export async function searchMeddraTerms(input = {}) {
  const params = validateSearchInput(input);
  const cacheKey = getCacheKey(params);
  const cached = getCachedResult(cacheKey);

  if (cached) {
    return cached;
  }

  const emptyResult = {
    query: params.query,
    lookupType: params.lookupType,
    source: OPENFDA_SOURCE,
    results: []
  };

  try {
    const data = await fetchJsonWithTimeout(buildOpenFdaUrl(params));
    const result = {
      ...emptyResult,
      results: transformCountResults(data, params)
    };

    setCachedResult(cacheKey, result);
    return result;
  } catch (_error) {
    setCachedResult(cacheKey, emptyResult);
    return emptyResult;
  }
}

export function __clearMeddraTermCache() {
  cache.clear();
}
