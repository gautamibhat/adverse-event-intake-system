import api from './client.js';

function unwrapResponse(response) {
  return response.data?.data ?? response.data;
}

export async function listReviewerCases(params = {}) {
  const response = await api.get('/api/reviewer/cases', { params });
  return unwrapResponse(response);
}

export async function getReviewerDashboard() {
  const response = await api.get('/api/reviewer/dashboard');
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

export async function assignCaseToMe(caseId) {
  const response = await api.patch(`/api/reviewer/cases/${caseId}/assign`);
  return unwrapResponse(response);
}

export async function unassignCase(caseId) {
  const response = await api.patch(`/api/reviewer/cases/${caseId}/unassign`);
  return unwrapResponse(response);
}

export async function listFollowUps(params = {}) {
  const response = await api.get('/api/reviewer/follow-ups', { params });
  return unwrapResponse(response);
}

export async function listReadyForMapping(params = {}) {
  const response = await api.get('/api/reviewer/ready-for-mapping', { params });
  return unwrapResponse(response);
}

export async function getStructuredCaseExport(caseId) {
  const response = await api.get(`/api/reviewer/cases/${caseId}/export`);
  return unwrapResponse(response);
}

function getDownloadFileName(response, fallback = 'attachment') {
  const disposition = response.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  return match?.[1] || fallback;
}

export async function downloadReviewerAttachment(caseId, attachmentId, fallbackFileName = 'attachment') {
  const response = await api.get(
    `/api/reviewer/cases/${caseId}/attachments/${attachmentId}/download`,
    { responseType: 'blob' }
  );

  return {
    blob: response.data,
    fileName: getDownloadFileName(response, fallbackFileName)
  };
}

export async function getReviewReports() {
  const response = await api.get('/api/reviewer/reports');
  return unwrapResponse(response);
}
