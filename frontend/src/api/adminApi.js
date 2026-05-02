import api from './client.js';

function unwrapResponse(response) {
  return response.data?.data ?? response.data;
}

export async function listUsers() {
  const response = await api.get('/api/admin/users');
  return unwrapResponse(response);
}

export async function createUser(payload) {
  const response = await api.post('/api/admin/users', payload);
  return unwrapResponse(response);
}

export async function updateUser(userId, payload) {
  const response = await api.put(`/api/admin/users/${userId}`, payload);
  return unwrapResponse(response);
}

export async function getDashboard() {
  const response = await api.get('/api/admin/dashboard');
  return unwrapResponse(response);
}

export async function listReviewers() {
  const response = await api.get('/api/admin/reviewers');
  return unwrapResponse(response);
}

export async function listCases(params = {}) {
  const response = await api.get('/api/admin/cases', { params });
  return unwrapResponse(response);
}

export async function getCaseDetails(caseNumber) {
  const response = await api.get(`/api/admin/cases/${caseNumber}`);
  return unwrapResponse(response);
}

export async function assignCase(caseNumber, reviewerId) {
  const response = await api.put(`/api/admin/cases/${caseNumber}/assignment`, { reviewerId });
  return unwrapResponse(response);
}

export async function getFormConfiguration() {
  const response = await api.get('/api/admin/form-config');
  return unwrapResponse(response);
}

export async function updateFormFieldConfiguration(payload) {
  const response = await api.patch('/api/admin/form-config/field', payload);
  return unwrapResponse(response);
}

export async function listAuditLogs() {
  const response = await api.get('/api/admin/audit-logs');
  return unwrapResponse(response);
}

export async function getSettings() {
  const response = await api.get('/api/admin/settings');
  return unwrapResponse(response);
}

export async function updateSettings(payload) {
  const response = await api.put('/api/admin/settings', payload);
  return unwrapResponse(response);
}
