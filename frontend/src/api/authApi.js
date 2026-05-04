import api, { setAccessToken } from './client.js';

let currentUserRequest = null;

function applySession(response) {
  const session = response.data;
  setAccessToken(session.accessToken || '');
  return session;
}

export async function getCurrentUser() {
  if (!currentUserRequest) {
    currentUserRequest = api
      .get('/api/auth/me')
      .then(applySession)
      .finally(() => {
        currentUserRequest = null;
      });
  }

  return currentUserRequest;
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
