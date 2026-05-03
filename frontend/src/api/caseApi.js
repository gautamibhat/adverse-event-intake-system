import api from './client.js';

const API_BASE_URL = '/api/cases';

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

export async function retrieveDraft(caseId, draftToken) {
  const response = await api.post(`${API_BASE_URL}/draft/retrieve`, {
    caseId,
    draftToken
  });
  return unwrapResponse(response);
}

export async function updateDraftCase(caseNumber, payload, draftToken) {
  const response = await api.put(`${API_BASE_URL}/${caseNumber}`, {
    data: payload,
    draftToken
  });
  return unwrapResponse(response);
}

export async function submitCase(caseNumber, draftToken, payload = {}) {
  const response = await api.post(`${API_BASE_URL}/${caseNumber}/submit`, {
    data: payload,
    draftToken
  });
  return unwrapResponse(response);
}

export async function uploadCaseAttachments(caseNumber, draftToken, files = [], metadata = {}) {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append('attachments', file);
  });

  formData.append('draftToken', draftToken);
  formData.append('description', metadata.description || '');
  formData.append('category', metadata.category || 'supporting_document');

  const response = await api.post(`${API_BASE_URL}/${caseNumber}/attachments`, formData);
  return unwrapResponse(response);
}

export async function deleteCaseAttachment(caseNumber, attachmentId, draftToken) {
  const response = await api.delete(`${API_BASE_URL}/${caseNumber}/attachments/${attachmentId}`, {
    data: { draftToken }
  });
  return unwrapResponse(response);
}
