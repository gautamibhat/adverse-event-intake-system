import mongoose from 'mongoose';
import { connectToDatabase, setupMongoEvents } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { ROLES } from '../src/constants/auth.js';
import { User } from '../src/models/User.js';
import { validatePasswordStrength } from '../src/services/userService.js';

function requireSeedValue(name, value) {
  if (!String(value || '').trim()) {
    throw new Error(`${name} is required.`);
  }
}

async function seedAdmin() {
  requireSeedValue('SEED_ADMIN_EMAIL', env.seedAdminEmail);
  requireSeedValue('SEED_ADMIN_NAME', env.seedAdminName);
  requireSeedValue('SEED_ADMIN_PASSWORD', env.seedAdminPassword);
  validatePasswordStrength(env.seedAdminPassword);

  setupMongoEvents();
  await connectToDatabase();

  const email = env.seedAdminEmail.trim().toLowerCase();
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    console.log(`Admin seed skipped: user already exists for ${email}`);
    return;
  }

  const admin = new User({
    email,
    name: env.seedAdminName.trim(),
    role: ROLES.ADMIN,
    active: true,
    mustChangePassword: false,
    passwordHash: User.buildPasswordHash(env.seedAdminPassword)
  });

  await admin.save();
  console.log(`Admin user created for ${email}`);
}

seedAdmin()
  .catch((error) => {
    console.error('Failed to seed admin user:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
