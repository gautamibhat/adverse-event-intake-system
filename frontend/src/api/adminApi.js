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
