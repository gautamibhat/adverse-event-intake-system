import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DRUG_CHARACTERIZATION_MAP } from '../src/constants/referenceData.js';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { User } from '../src/models/User.js';
import { env } from '../src/config/env.js';

// A unique database avoids touching developer reports, including when tests run in parallel.
test('fresh database bootstrap, intake with attachment, reviewer access, and password reset', async (t) => {
  if (!process.env.TEST_MONGO_URI) return t.skip('Set TEST_MONGO_URI to run the local workflow test');
  const database = `ae_release_test_${randomUUID().replaceAll('-', '')}`;
  const uri = new URL(process.env.TEST_MONGO_URI);
  uri.pathname = `/${database}`;
  await mongoose.connect(uri.toString());
  const password = randomUUID() + 'Aa1';
  const changedPassword = randomUUID() + 'Bb2';
  const childEnv = { ...process.env, MONGO_URI: uri.toString(), SEED_ADMIN_EMAIL: 'admin@example.test', SEED_ADMIN_PASSWORD: password };
  const originalUploadDir = env.uploadDir;
  const uploadDir = await mkdtemp(path.join(tmpdir(), 'ae-release-uploads-'));
  env.uploadDir = uploadDir;
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(path, { method = 'GET', body, token, cookie } = {}) {
    const response = await fetch(base + path, { method, headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { Cookie: cookie } : {})
    }, body: body ? JSON.stringify(body) : undefined });
    const data = response.status === 204 ? null : await response.json();
    return { status: response.status, data, cookie: response.headers.get('set-cookie')?.split(';')[0] };
  }
  try {
    execFileSync(process.execPath, ['scripts/seedAdmin.js'], { env: childEnv });
    execFileSync(process.execPath, ['scripts/seedAdmin.js'], { env: childEnv });
    assert.equal(await User.countDocuments({ email: childEnv.SEED_ADMIN_EMAIL }), 1);
    assert.equal((await request('/health')).status, 200);
    assert.equal((await request('/api/admin/users')).status, 401);
    const login = await request('/api/auth/login', { method: 'POST', body: { email: childEnv.SEED_ADMIN_EMAIL, password } });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.mustChangePassword, true);
    assert.equal((await request('/api/admin/users', { token: login.data.accessToken })).status, 403);
    const changed = await request('/api/auth/change-password', { method: 'POST', token: login.data.accessToken, cookie: login.cookie,
      body: { currentPassword: password, newPassword: changedPassword } });
    assert.equal(changed.status, 200);
    assert.equal((await request('/api/admin/users', { token: login.data.accessToken })).status, 401);
    assert.equal((await request('/api/auth/me', { cookie: login.cookie })).status, 401);
    const adminToken = changed.data.accessToken;
    const reviewerPassword = randomUUID() + 'Cc3';
    const reviewer = await request('/api/admin/users', { method: 'POST', token: adminToken,
      body: { email: 'reviewer@example.test', name: 'Test Reviewer', role: 'reviewer', password: reviewerPassword, mustChangePassword: false } });
    assert.equal(reviewer.status, 201);
    const reviewerLogin = await request('/api/auth/login', { method: 'POST', body: { email: 'reviewer@example.test', password: reviewerPassword } });
    assert.equal(reviewerLogin.status, 200);
    assert.equal((await request('/api/admin/users', { token: reviewerLogin.data.accessToken })).status, 403);
    assert.equal((await request('/api/reviewer/cases', { token: reviewerLogin.data.accessToken })).status, 200);
    assert.equal((await request('/api/cases/ae-case-form-config')).status, 200);
    const draft = await request('/api/cases/draft', { method: 'POST', body: { patient: { patientinitial: 'ZZ' } } });
    assert.equal(draft.status, 200);
    assert.ok(draft.data.draftToken);
    assert.equal(draft.data.case.draftTokenHash, undefined);
    const retrieveBody = { caseId: draft.data.case.casenumber, draftToken: draft.data.draftToken };
    assert.equal((await request('/api/cases/draft/retrieve', { method: 'POST', body: { ...retrieveBody, draftToken: 'wrong-token' } })).status, 401);
    assert.equal((await request('/api/cases/draft/retrieve', { method: 'POST', body: { ...retrieveBody, caseId: { $ne: null } } })).status, 400);
    assert.equal((await request('/api/cases/draft/retrieve', { method: 'POST', body: retrieveBody })).status, 200);
    const caseNumber = draft.data.case.casenumber;
    const attachmentForm = new FormData();
    attachmentForm.set('draftToken', draft.data.draftToken);
    attachmentForm.append('files', new Blob(['%PDF-1.4 synthetic test file'], { type: 'application/pdf' }), 'synthetic.pdf');
    const upload = await fetch(`${base}/api/cases/${caseNumber}/attachments`, { method: 'POST', body: attachmentForm });
    assert.equal(upload.status, 201);
    const attachment = (await upload.json()).data[0];
    assert.ok(attachment.id);
    const reloaded = await request('/api/cases/draft/retrieve', { method: 'POST', body: retrieveBody });
    assert.equal(reloaded.data.attachments[0].storageKey, undefined);
    assert.equal(reloaded.data.attachments[0].storageUri, undefined);
    const submitted = await request(`/api/cases/${caseNumber}/submit`, { method: 'POST', body: {
      draftToken: draft.data.draftToken,
      data: {
        primarysource: [{ reportergivename: 'Test', reporteremail: 'reporter@example.test' }],
        patient: { patientinitial: 'ZZ' },
        reaction: [{ primarysourcereaction: 'Synthetic headache' }],
        drugs: [{ drugcharacterization: DRUG_CHARACTERIZATION_MAP.SUSPECT, medicinalproduct: 'Synthetic product' }]
      }
    } });
    assert.equal(submitted.status, 200, JSON.stringify(submitted.data));
    assert.equal(submitted.data.caseSubmitted, true);
    assert.equal((await request('/api/cases/draft/retrieve', { method: 'POST', body: retrieveBody })).status, 400);
    const detail = await request(`/api/reviewer/cases/${caseNumber}`, { token: reviewerLogin.data.accessToken });
    assert.equal(detail.status, 200);
    const downloadPath = `/api/reviewer/cases/${caseNumber}/attachments/${attachment.id}/download`;
    assert.equal((await request(downloadPath)).status, 401);
    const download = await fetch(base + downloadPath, { headers: { Authorization: `Bearer ${reviewerLogin.data.accessToken}` } });
    assert.equal(download.status, 200);
    assert.equal(download.headers.get('content-type'), 'application/pdf');
    assert.match(await download.text(), /synthetic test file/);
    execFileSync(process.execPath, ['scripts/resetAdminPassword.js'], { env: { ...childEnv, RESET_ADMIN_EMAIL: childEnv.SEED_ADMIN_EMAIL, RESET_ADMIN_PASSWORD: password } });
    assert.equal((await request('/api/admin/users', { token: adminToken })).status, 401);
    assert.equal((await request('/api/auth/me', { cookie: changed.cookie })).status, 401);
    const resetLogin = await request('/api/auth/login', { method: 'POST', body: { email: childEnv.SEED_ADMIN_EMAIL, password } });
    assert.equal(resetLogin.status, 200);
    assert.equal(resetLogin.data.user.mustChangePassword, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    env.uploadDir = originalUploadDir;
    await rm(uploadDir, { recursive: true, force: true });
  }
});
