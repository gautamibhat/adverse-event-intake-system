import { env } from '../config/env.js';

const RXNORM_SOURCE = {
  id: 'rxnorm',
  label: 'RxNorm / RxNav'
};

const OPENFDA_SOURCE = {
  id: 'openfda-label',
  label: 'openFDA Drug Label'
};

class ExternalApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function createSourceResult(source, items = []) {
  return {
    ...source,
    status: 'ok',
    items
  };
}

function createSourceError(source, error) {
  return {
    ...source,
    status: 'error',
    items: [],
    error: error?.name === 'AbortError' ? 'Request timed out.' : 'Lookup failed.'
  };
}

async function fetchJson(url, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        accept: 'application/json'
      }
    });

    if (!response.ok) {
      throw new ExternalApiError(`External API returned ${response.status}`, response.status);
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function compactText(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean).join(' ').trim();
  }

  return typeof value === 'string' ? value.trim() : '';
}

function pickFirst(value) {
  if (Array.isArray(value)) {
    return value.find((item) => typeof item === 'string' && item.trim()) || '';
  }

  return typeof value === 'string' ? value : '';
}

function uniqueByRxcui(items) {
  const seen = new Set();

  return items.filter((item) => {
    if (!item.rxcui || seen.has(item.rxcui)) {
      return false;
    }

    seen.add(item.rxcui);
    return true;
  });
}

function transformRxNorm(data) {
  const candidates = data?.approximateGroup?.candidate || [];
  const concepts = candidates.map((candidate) => ({
    rxcui: candidate.rxcui || '',
    name: candidate.name || '',
    synonym: '',
    termType: ''
  }));

  return uniqueByRxcui(concepts).slice(0, 10);
}

function transformOpenFda(data) {
  const labels = Array.isArray(data?.results) ? data.results : [];

  return labels.slice(0, 5).map((label) => ({
    id: label.id || label.set_id || '',
    brandName: pickFirst(label.openfda?.brand_name),
    genericName: pickFirst(label.openfda?.generic_name),
    manufacturer: pickFirst(label.openfda?.manufacturer_name),
    substanceName: pickFirst(label.openfda?.substance_name),
    adverseReactions: compactText(label.adverse_reactions),
    warnings: compactText(label.warnings || label.boxed_warning),
    indicationsAndUsage: compactText(label.indications_and_usage)
  }));
}

async function lookupRxNorm(name) {
  const url = new URL('https://rxnav.nlm.nih.gov/REST/approximateTerm.json');
  url.searchParams.set('term', name);
  url.searchParams.set('maxEntries', '10');
  url.searchParams.set('option', '1');

  const data = await fetchJson(url, env.externalApiTimeoutMs);
  return createSourceResult(RXNORM_SOURCE, transformRxNorm(data));
}

function getOpenFdaSearchToken(name) {
  return name.match(/[A-Za-z0-9]+/g)?.join('') || '';
}

async function lookupOpenFdaLabel(name) {
  const url = new URL('https://api.fda.gov/drug/label.json');
  const token = getOpenFdaSearchToken(name);
  const search = [
    `openfda.brand_name:${token}*`,
    `openfda.generic_name:${token}*`,
    `openfda.substance_name:${token}*`
  ].join(' OR ');

  url.searchParams.set('search', search);
  url.searchParams.set('limit', '5');

  if (env.openFdaApiKey) {
    url.searchParams.set('api_key', env.openFdaApiKey);
  }

  let data;

  try {
    data = await fetchJson(url, env.externalApiTimeoutMs);
  } catch (error) {
    if (error.status === 404) {
      return createSourceResult(OPENFDA_SOURCE, []);
    }

    throw error;
  }

  return createSourceResult(OPENFDA_SOURCE, transformOpenFda(data));
}

async function settleSource(source, lookup) {
  try {
    return await lookup();
  } catch (error) {
    return createSourceError(source, error);
  }
}

export async function lookupDrugReference(name) {
  const query = name.trim();
  const [rxNormResult, openFdaResult] = await Promise.all([
    settleSource(RXNORM_SOURCE, () => lookupRxNorm(query)),
    settleSource(OPENFDA_SOURCE, () => lookupOpenFdaLabel(query))
  ]);

  return {
    query,
    sources: [rxNormResult, openFdaResult]
  };
}
