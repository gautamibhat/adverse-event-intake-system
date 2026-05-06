import api from './client.js';

const API_BASE_URL = '/api/reference';

function unwrapResponse(response) {
  return response.data?.data ?? response.data;
}

export async function lookupDrugReference(name) {
  const response = await api.get(`${API_BASE_URL}/drug`, {
    params: { name }
  });

  return unwrapResponse(response);
}

export async function searchMeddraTerms(query, lookupType = 'reaction', limit = 10) {
  const response = await api.get(`${API_BASE_URL}/meddra-terms`, {
    params: {
      q: query,
      type: lookupType,
      limit
    }
  });

  return unwrapResponse(response);
}
