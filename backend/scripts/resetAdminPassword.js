import mongoose from 'mongoose';
import { connectToDatabase, setupMongoEvents } from '../src/config/db.js';
import { ROLES } from '../src/constants/auth.js';
import { User } from '../src/models/User.js';
import { validatePasswordStrength } from '../src/services/userService.js';

function requireValue(name, value) {
  if (!String(value || '').trim()) {
    throw new Error(`${name} is required.`);
  }
}

async function resetAdminPassword() {
  const email = String(process.env.RESET_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.RESET_ADMIN_PASSWORD || '');

  requireValue('RESET_ADMIN_EMAIL', email);
  requireValue('RESET_ADMIN_PASSWORD', password);
  validatePasswordStrength(password);

  setupMongoEvents();
  await connectToDatabase();

  const admin = await User.findOne({ email, role: ROLES.ADMIN });

  if (!admin) {
    throw new Error(`No admin user found for ${email}`);
  }

  admin.setPassword(password);
  admin.active = true;
  admin.mustChangePassword = true;

  await admin.save();
  console.log(`Admin password reset for ${email}. Password change required on next login.`);
}

resetAdminPassword()
  .catch((error) => {
    console.error('Failed to reset admin password:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
