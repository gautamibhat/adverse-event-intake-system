import assert from 'node:assert/strict';
import crypto from 'crypto';
import test from 'node:test';
import { env } from '../src/config/env.js';
import {
  __setAuthServiceTestDependencies,
  createAccessToken,
  createRefreshToken,
  revokeAllUserRefreshTokens,
  revokeRefreshToken,
  rotateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken
} from '../src/services/authService.js';

const USER = Object.freeze({
  id: '507f1f77bcf86cd799439011',
  email: 'reviewer@example.com',
  name: 'Review User',
  role: 'reviewer',
  permissions: ['case:review'],
  mustChangePassword: false,
  authSessionVersion: 5
});

function decodeAccessPayload(token) {
  const [encodedPayload] = String(token).split('.');
  return JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
}

function signEncodedPayload(encodedPayload) {
  return crypto.createHmac('sha256', env.authSecret).update(encodedPayload).digest('base64url');
}

function makeSignedAccessToken(payload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encodedPayload}.${signEncodedPayload(encodedPayload)}`;
}

function createFakeRefreshTokenModel() {
  const records = [];

  function findMatchingRecord(query = {}) {
    return records.find((record) =>
      Object.entries(query).every(([key, value]) => String(record[key]) === String(value))
    ) || null;
  }

  return {
    records,
    async create(doc) {
      const record = {
        ...doc,
        _id: `refresh-token-${records.length + 1}`,
        async save() {
          return this;
        }
      };

      records.push(record);
      return record;
    },
    findOne(query) {
      return {
        async select() {
          return findMatchingRecord(query);
        }
      };
    },
    async updateMany(filter, update) {
      const revokedAt = update?.$set?.revokedAt;
      let modified = 0;

      for (const record of records) {
        if (
          String(record.userId) === String(filter.userId) &&
          record.revokedAt == null &&
          filter.revokedAt == null
        ) {
          record.revokedAt = revokedAt;
          modified += 1;
        }
      }

      return { modifiedCount: modified };
    }
  };
}

function installAuthTestDependencies({ now = 1_000_000 } = {}) {
  const model = createFakeRefreshTokenModel();
  let currentTime = now;

  __setAuthServiceTestDependencies({
    RefreshTokenModel: model,
    findActiveUserByIdFn: async (userId) => {
      if (userId !== USER.id) {
        throw new Error(`Unexpected user lookup: ${userId}`);
      }

      return USER;
    },
    now: () => currentTime
  });

  return {
    model,
    setNow(nextNow) {
      currentTime = nextNow;
    }
  };
}

test.afterEach(() => {
  __setAuthServiceTestDependencies();
});

test('login refresh token issuance stores only a server-side hash', async () => {
  const { model } = installAuthTestDependencies();
  const refreshToken = await createRefreshToken(USER, 60);

  assert.equal(model.records.length, 1);
  assert.ok(model.records[0].jti);
  assert.equal(model.records[0].userId, USER.id);
  assert.ok(model.records[0].expiresAt instanceof Date);
  assert.equal(model.records[0].revokedAt, undefined);
  assert.notEqual(model.records[0].tokenHash, refreshToken);
  assert.match(model.records[0].tokenHash, /^[a-f0-9]{64}$/);
});

test('refresh rotates token and revokes the previous token', async () => {
  const { model } = installAuthTestDependencies();
  const firstRefreshToken = await createRefreshToken(USER, 60);
  const rotated = await rotateRefreshToken(firstRefreshToken, 60);

  assert.equal(rotated.user.id, USER.id);
  assert.ok(rotated.refreshToken);
  assert.notEqual(rotated.refreshToken, firstRefreshToken);
  assert.equal(model.records.length, 2);
  assert.ok(model.records[0].revokedAt instanceof Date);
  assert.equal(model.records[1].revokedAt, undefined);
});

test('logout revokes the refresh token', async () => {
  installAuthTestDependencies();
  const refreshToken = await createRefreshToken(USER, 60);

  assert.equal(await revokeRefreshToken(refreshToken), true);

  await assert.rejects(
    () => verifyRefreshToken(refreshToken),
    /Refresh token is invalid or has been revoked/
  );
});

test('revoked refresh token reuse is rejected', async () => {
  installAuthTestDependencies();
  const refreshToken = await createRefreshToken(USER, 60);

  await revokeRefreshToken(refreshToken);

  await assert.rejects(
    () => rotateRefreshToken(refreshToken, 60),
    /Refresh token is invalid or has been revoked/
  );
});

test('expired refresh token is rejected', async () => {
  const { setNow } = installAuthTestDependencies({ now: 1_000_000 });
  const refreshToken = await createRefreshToken(USER, 1);

  setNow(1_002_000);

  await assert.rejects(
    () => rotateRefreshToken(refreshToken, 60),
    /Authentication token expired/
  );
});

test('access token payload includes sv matching user.authSessionVersion', () => {
  installAuthTestDependencies();
  const token = createAccessToken(USER, 3600);
  const payload = decodeAccessPayload(token);

  assert.equal(payload.sv, USER.authSessionVersion);
  assert.equal(payload.type, 'access');
});

test('verifyAccessToken succeeds when token sv matches user.authSessionVersion', async () => {
  installAuthTestDependencies();
  const token = createAccessToken(USER, 3600);
  const user = await verifyAccessToken(token);

  assert.equal(user.id, USER.id);
  assert.equal(user.authSessionVersion, USER.authSessionVersion);
});

test('verifyAccessToken rejects stale sv (simulates login elsewhere)', async () => {
  installAuthTestDependencies();
  const token = createAccessToken({ ...USER, authSessionVersion: 3 }, 3600);

  await assert.rejects(
    () => verifyAccessToken(token),
    /Session replaced\. Please log in again\./
  );
});

test('verifyAccessToken rejects legacy access tokens without sv', async () => {
  installAuthTestDependencies();
  const now = Math.floor(Date.now() / 1000);
  const legacyToken = makeSignedAccessToken({
    v: 1,
    type: 'access',
    sub: USER.id,
    email: USER.email,
    name: USER.name,
    role: USER.role,
    permissions: USER.permissions,
    mustChangePassword: false,
    iat: now,
    exp: now + 3600
  });

  await assert.rejects(
    () => verifyAccessToken(legacyToken),
    /Session replaced\. Please log in again\./
  );
});

test('revokeAllUserRefreshTokens revokes every active token for that user', async () => {
  const { model } = installAuthTestDependencies();
  const first = await createRefreshToken(USER, 60);
  const second = await createRefreshToken(USER, 60);

  assert.equal(model.records.length, 2);
  assert.equal(model.records[0].revokedAt, undefined);
  assert.equal(model.records[1].revokedAt, undefined);

  await revokeAllUserRefreshTokens(USER.id);

  assert.ok(model.records[0].revokedAt instanceof Date);
  assert.ok(model.records[1].revokedAt instanceof Date);

  await assert.rejects(
    () => rotateRefreshToken(first, 60),
    /Refresh token is invalid or has been revoked/
  );
  await assert.rejects(
    () => rotateRefreshToken(second, 60),
    /Refresh token is invalid or has been revoked/
  );
});


test('refresh tokens from an older session cannot restore access', async () => {
  installAuthTestDependencies();
  const stale = await createRefreshToken({ ...USER, authSessionVersion: 3 }, 60);
  await assert.rejects(() => verifyRefreshToken(stale), /Session replaced/);
  await assert.rejects(() => rotateRefreshToken(stale), /Session replaced/);
});

test('malformed token signatures and extra segments return authentication failures', async () => {
  installAuthTestDependencies();
  const token = createAccessToken(USER, 60);
  await assert.rejects(() => verifyAccessToken(`${token}.extra`), { statusCode: 401 });
  const [payload, signature] = token.split('.');
  await assert.rejects(() => verifyAccessToken(`${payload}.${'é'.repeat(signature.length)}`), { statusCode: 401 });
});
