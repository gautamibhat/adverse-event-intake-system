import api from './client';

export async function createDraftCase() {
  const { data } = await api.post('/cases/draft');
  return data;
}

export async function saveDraftCase(caseId, payload) {
  const { data } = await api.put(`/cases/${caseId}/intake`, payload);
  return data;
}

export async function submitCase(caseId) {
  const { data } = await api.post(`/cases/${caseId}/submit`);
  return data;
}
