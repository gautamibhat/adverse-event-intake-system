import mongoose from 'mongoose';
import { connectToDatabase } from '../src/config/db.js';
import { env, getRequiredLocalSecret } from '../src/config/env.js';
import { ROLES } from '../src/constants/auth.js';
import { User } from '../src/models/User.js';
import { validatePasswordStrength } from '../src/services/userService.js';
import { getSystemSettings } from '../src/services/systemSettingsService.js';
import { revokeAllUserRefreshTokens } from '../src/services/authService.js';

try {
  await connectToDatabase();
  const email = getRequiredLocalSecret('SEED_ADMIN_EMAIL').toLowerCase();
  const password = getRequiredLocalSecret('SEED_ADMIN_PASSWORD');
  validatePasswordStrength(password, (await getSystemSettings()).passwordPolicy);
  const existing = await User.findOne({ email });
  if (existing) {
    console.log('Account already exists; no changes made.');
  } else {
    await User.create({ email, name: env.seedAdminName || 'Admin User', role: ROLES.ADMIN,
      active: true, mustChangePassword: true, passwordHash: User.buildPasswordHash(password) });
    console.log('Admin created. Change the temporary password after signing in.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
