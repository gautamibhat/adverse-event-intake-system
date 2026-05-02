import api from './client.js';

function unwrapResponse(response) {
  return response.data?.data ?? response.data;
}

export async function listReviewerCases(params = {}) {
  const response = await api.get('/api/reviewer/cases', { params });
  return unwrapResponse(response);
}

export async function getReviewerCase(caseId) {
  const response = await api.get(`/api/reviewer/cases/${caseId}`);
  return unwrapResponse(response);
}

export async function createFollowUpRequest(caseId, payload) {
  const response = await api.post(`/api/reviewer/cases/${caseId}/follow-up`, payload);
  return unwrapResponse(response);
}

export async function updateReviewerReview(caseId, payload) {
  const response = await api.patch(`/api/reviewer/cases/${caseId}/review`, payload);
  return unwrapResponse(response);
}
