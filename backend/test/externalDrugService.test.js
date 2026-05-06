import assert from 'node:assert/strict';
import test from 'node:test';
import { lookupDrugReference } from '../src/services/externalDrugService.js';

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('drug reference lookup transforms RxNorm and openFDA responses', async () => {
  globalThis.fetch = async (url) => {
    const hostname = new URL(url).hostname;

    if (hostname === 'rxnav.nlm.nih.gov') {
      return Response.json({
        approximateGroup: {
          candidate: [
            {
              rxcui: '1191',
              name: 'Aspirin',
              rank: '1',
              score: '100',
              source: 'RXNORM'
            }
          ]
        }
      });
    }

    return Response.json({
      results: [
        {
          id: 'label-1',
          openfda: {
            brand_name: ['Aspirin'],
            generic_name: ['ASPIRIN'],
            manufacturer_name: ['Example Manufacturer'],
            substance_name: ['ASPIRIN']
          },
          adverse_reactions: ['Upset stomach.'],
          warnings: ['Bleeding risk.'],
          indications_and_usage: ['Pain relief.']
        }
      ]
    });
  };

  const result = await lookupDrugReference(' aspirin ');
  const rxNorm = result.sources.find((source) => source.id === 'rxnorm');
  const openFda = result.sources.find((source) => source.id === 'openfda-label');

  assert.equal(result.query, 'aspirin');
  assert.equal(rxNorm.status, 'ok');
  assert.deepEqual(rxNorm.items[0], {
    rxcui: '1191',
    name: 'Aspirin',
    synonym: '',
    termType: ''
  });
  assert.equal(openFda.status, 'ok');
  assert.equal(openFda.items[0].brandName, 'Aspirin');
  assert.equal(openFda.items[0].warnings, 'Bleeding risk.');
});

test('drug reference lookup preserves partial results when one source fails', async () => {
  globalThis.fetch = async (url) => {
    const hostname = new URL(url).hostname;

    if (hostname === 'rxnav.nlm.nih.gov') {
      throw new Error('RxNav unavailable');
    }

    return Response.json({
      results: [
        {
          id: 'label-2',
          openfda: {
            generic_name: ['IBUPROFEN']
          }
        }
      ]
    });
  };

  const result = await lookupDrugReference('ibuprofen');
  const rxNorm = result.sources.find((source) => source.id === 'rxnorm');
  const openFda = result.sources.find((source) => source.id === 'openfda-label');

  assert.equal(rxNorm.status, 'error');
  assert.deepEqual(rxNorm.items, []);
  assert.equal(rxNorm.error, 'Lookup failed.');
  assert.equal(openFda.status, 'ok');
  assert.equal(openFda.items[0].genericName, 'IBUPROFEN');
});

test('drug reference lookup uses approximate and wildcard searches for partial names', async () => {
  const requestedUrls = [];

  globalThis.fetch = async (url) => {
    requestedUrls.push(new URL(url));

    if (new URL(url).hostname === 'rxnav.nlm.nih.gov') {
      return Response.json({
        approximateGroup: {
          candidate: [
            {
              rxcui: '5640',
              name: 'ibuprofen'
            }
          ]
        }
      });
    }

    return Response.json({
      results: [
        {
          id: 'label-3',
          openfda: {
            generic_name: ['IBUPROFEN']
          }
        }
      ]
    });
  };

  const result = await lookupDrugReference('ibuprof');
  const rxNormUrl = requestedUrls.find((url) => url.hostname === 'rxnav.nlm.nih.gov');
  const openFdaUrl = requestedUrls.find((url) => url.hostname === 'api.fda.gov');

  assert.equal(rxNormUrl.pathname, '/REST/approximateTerm.json');
  assert.equal(rxNormUrl.searchParams.get('term'), 'ibuprof');
  assert.equal(result.sources[0].items[0].name, 'ibuprofen');
  assert.match(openFdaUrl.searchParams.get('search'), /openfda\.generic_name:ibuprof\*/);
});
