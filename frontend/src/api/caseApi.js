import api from './client.js';

const API_BASE_URL = '/cases';

function unwrapResponse(response) {
  return response.data?.data ?? response.data;
}

export async function getAeCaseFormConfig() {
  const response = await api.get(`${API_BASE_URL}/ae-case-form-config`);
  return unwrapResponse(response);
}

export async function createAndSaveDraftCase(payload) {
  const response = await api.post(`${API_BASE_URL}/draft`, payload);
  return unwrapResponse(response);
}

export async function updateDraftCase(caseNumber, payload) {
  const response = await api.put(`${API_BASE_URL}/${caseNumber}`, payload);
  return unwrapResponse(response);
}

export async function getCase(caseNumber) {
  const response = await api.get(`${API_BASE_URL}/${caseNumber}`);
  return unwrapResponse(response);
}

export async function submitCase(caseNumber) {
  const response = await api.post(`${API_BASE_URL}/${caseNumber}/submit`);
  return unwrapResponse(response);
}
