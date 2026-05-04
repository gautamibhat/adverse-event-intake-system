import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { ROLES } from '../src/constants/auth.js';
import { User } from '../src/models/User.js';
import {
  __setAuthServiceTestDependencies,
  createAccessToken,
  verifyAccessToken
} from '../src/services/authService.js';
import { incrementAuthSessionVersionForLogin } from '../src/services/userService.js';

/**
 * Requires a disposable MongoDB (set TEST_MONGO_URI). Skipped in CI unless configured.
 * Simulates: Browser A token at v0 → login increments to v1 → Browser A token rejected;
 * new token at v1 succeeds (Browser B).
 */
test('incrementAuthSessionVersionForLogin invalidates prior access token', async (t) => {
  const uri = process.env.TEST_MONGO_URI;

  if (!uri) {
    return t.skip('Set TEST_MONGO_URI to run Mongo-backed auth session tests');
  }

  __setAuthServiceTestDependencies();
  await mongoose.connect(uri);

  const email = `sv-int-${Date.now()}@test.invalid`;
  const passwordHash = User.buildPasswordHash('TempPassword123!');

  const doc = await User.create({
    email,
    name: 'SV Int',
    role: ROLES.REVIEWER,
    passwordHash,
    active: true
  });

  try {
    const beforeLogin = doc.toAuthJSON();

    assert.equal(beforeLogin.authSessionVersion, 0);

    const tokenBrowserA = createAccessToken(beforeLogin, 3600);
    const afterIncrement = await incrementAuthSessionVersionForLogin(doc.id);

    assert.equal(afterIncrement.authSessionVersion, 1);

    await assert.rejects(
      () => verifyAccessToken(tokenBrowserA),
      /Session replaced\. Please log in again\./
    );

    const reloaded = await User.findById(doc.id);
    const tokenBrowserB = createAccessToken(reloaded.toAuthJSON(), 3600);
    const verified = await verifyAccessToken(tokenBrowserB);

    assert.equal(verified.authSessionVersion, 1);
    assert.equal(verified.id, doc.id.toString());
  } finally {
    await User.deleteOne({ _id: doc._id });
    await mongoose.disconnect();
    __setAuthServiceTestDependencies();
  }
});
