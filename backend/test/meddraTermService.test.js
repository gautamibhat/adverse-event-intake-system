import assert from 'node:assert/strict';
import test from 'node:test';
import { __clearMeddraTermCache, searchMeddraTerms } from '../src/services/meddraTermService.js';

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  __clearMeddraTermCache();
});

test('MedDRA term lookup rejects short queries', async () => {
  await assert.rejects(
    () => searchMeddraTerms({ query: 'h' }),
    /Search query must be at least 2 characters/
  );
});

test('MedDRA term lookup rejects invalid lookup types', async () => {
  await assert.rejects(
    () => searchMeddraTerms({ query: 'headache', lookupType: 'llt' }),
    /Lookup type must be reaction or indication/
  );
});

test('MedDRA reaction lookup transforms openFDA count results', async () => {
  let requestedUrl;
  globalThis.fetch = async (url) => {
    requestedUrl = new URL(url);
    return Response.json({
      results: [
        { term: 'HEADACHE', count: 12345 },
        { term: 'HEAD DISCOMFORT', count: 25 }
      ]
    });
  };

  const result = await searchMeddraTerms({ query: 'head', lookupType: 'reaction', limit: 10 });

  assert.equal(result.query, 'head');
  assert.equal(result.lookupType, 'reaction');
  assert.equal(result.source, 'openFDA FAERS');
  assert.equal(requestedUrl.pathname, '/drug/event.json');
  assert.equal(requestedUrl.searchParams.get('search'), 'patient.reaction.reactionmeddrapt:head*');
  assert.equal(requestedUrl.searchParams.get('count'), 'patient.reaction.reactionmeddrapt.exact');
  assert.deepEqual(result.results[0], {
    term: 'HEADACHE',
    lookupType: 'reaction',
    meddraLevel: 'PT',
    count: 12345,
    source: 'openFDA FAERS',
    sourceField: 'patient.reaction.reactionmeddrapt'
  });
});

test('MedDRA indication lookup transforms openFDA count results', async () => {
  let requestedUrl;
  globalThis.fetch = async (url) => {
    requestedUrl = new URL(url);
    return Response.json({
      results: [
        { term: 'MIGRAINE', count: 6789 }
      ]
    });
  };

  const result = await searchMeddraTerms({ query: 'migr', lookupType: 'indication', limit: 10 });

  assert.equal(requestedUrl.searchParams.get('search'), 'patient.drug.drugindication:migr*');
  assert.equal(requestedUrl.searchParams.get('count'), 'patient.drug.drugindication.exact');
  assert.deepEqual(result.results[0], {
    term: 'MIGRAINE',
    lookupType: 'indication',
    meddraLevel: 'Reported indication term',
    count: 6789,
    source: 'openFDA FAERS',
    sourceField: 'patient.drug.drugindication'
  });
});

test('MedDRA lookup returns a safe empty result when openFDA fails', async () => {
  globalThis.fetch = async () => {
    throw new Error('openFDA unavailable');
  };

  const result = await searchMeddraTerms({ query: 'rash', lookupType: 'reaction' });

  assert.deepEqual(result, {
    query: 'rash',
    lookupType: 'reaction',
    source: 'openFDA FAERS',
    results: []
  });
});

test('MedDRA lookup handles timeouts without throwing', async () => {
  globalThis.fetch = async () => {
    const error = new Error('Aborted');
    error.name = 'AbortError';
    throw error;
  };

  const result = await searchMeddraTerms({ query: 'pain', lookupType: 'reaction' });

  assert.deepEqual(result, {
    query: 'pain',
    lookupType: 'reaction',
    source: 'openFDA FAERS',
    results: []
  });
});

test('MedDRA lookup reuses cached results for identical requests', async () => {
  let requestCount = 0;
  globalThis.fetch = async () => {
    requestCount += 1;
    return Response.json({
      results: [
        { term: 'NAUSEA', count: 100 }
      ]
    });
  };

  const firstResult = await searchMeddraTerms({ query: 'nau', lookupType: 'reaction', limit: 10 });
  const secondResult = await searchMeddraTerms({ query: ' NAU ', lookupType: 'reaction', limit: 10 });

  assert.equal(requestCount, 1);
  assert.deepEqual(secondResult, firstResult);
});
