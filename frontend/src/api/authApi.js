import api, { setAccessToken } from './client.js';

function applySession(response) {
  const session = response.data;
  setAccessToken(session.accessToken || '');
  return session;
}

export async function getCurrentUser() {
  const response = await api.get('/api/auth/me');
  return applySession(response);
}

export async function login(credentials) {
  const response = await api.post('/api/auth/login', credentials);
  return applySession(response);
}

export async function changePassword(payload) {
  const response = await api.post('/api/auth/change-password', payload);
  return applySession(response);
}

export async function logout() {
  await api.post('/api/auth/logout');
  setAccessToken('');
}
