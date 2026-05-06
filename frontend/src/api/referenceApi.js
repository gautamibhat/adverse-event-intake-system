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
