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
  const email = getRequiredLocalSecret('RESET_ADMIN_EMAIL').toLowerCase();
  const password = getRequiredLocalSecret('RESET_ADMIN_PASSWORD');
  validatePasswordStrength(password, (await getSystemSettings()).passwordPolicy);
  const user = await User.findOne({ email, role: ROLES.ADMIN });
  if (!user) throw new Error('Admin account not found.');
  user.setPassword(password);
  user.active = true;
  user.mustChangePassword = true;
  user.authSessionVersion += 1;
  await user.save();
  await revokeAllUserRefreshTokens(user.id);
  console.log('Admin password reset. Change the temporary password after signing in.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
