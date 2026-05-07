import mongoose from 'mongoose';
import { connectToDatabase, setupMongoEvents } from '../src/config/db.js';
import { ROLES } from '../src/constants/auth.js';
import { User } from '../src/models/User.js';
import { getSystemSettings } from '../src/services/systemSettingsService.js';

const RESET_PASSWORDS = process.env.RESET_SEED_USER_PASSWORDS === 'true';

function envValue(names, fallback = '') {
  for (const name of names) {
    const value = process.env[name];

    if (value && String(value).trim()) {
      return String(value).trim();
    }
  }

  return fallback;
}

function requiredEnv(names) {
  const value = envValue(names);

  if (!value) {
    throw new Error(`${names.join(' or ')} is required in backend/.env`);
  }

  return value;
}

function validatePassword(password, policy, email) {
  const missing = [];

  if (password.length < policy.minimumLength) {
    missing.push(`minimum ${policy.minimumLength} characters`);
  }

  if (policy.requiresUppercase && !/[A-Z]/.test(password)) {
    missing.push('uppercase letter');
  }

  if (policy.requiresLowercase && !/[a-z]/.test(password)) {
    missing.push('lowercase letter');
  }

  if (policy.requiresNumber && !/[0-9]/.test(password)) {
    missing.push('number');
  }

  if (policy.requiresSpecialCharacter && !/[^A-Za-z0-9]/.test(password)) {
    missing.push('special character');
  }

  if (missing.length) {
    throw new Error(
      `Password for ${email} is too weak. Missing: ${missing.join(', ')}`
    );
  }
}

function getSeedUsers() {
  return [
    {
      email: envValue(['SEED_ADMIN_EMAIL', 'DEFAULT_ADMIN_EMAIL'], 'admin@example.com'),
      name: envValue(['SEED_ADMIN_NAME'], 'Admin User'),
      password: requiredEnv(['SEED_ADMIN_PASSWORD', 'DEFAULT_ADMIN_PASSWORD']),
      role: ROLES.ADMIN,
      mustChangePassword: false
    },
    {
      email: envValue(['SEED_REVIEWER_EMAIL', 'DEFAULT_REVIEWER_EMAIL'], 'reviewer@example.com'),
      name: envValue(['SEED_REVIEWER_NAME'], 'Review User'),
      password: requiredEnv(['SEED_REVIEWER_PASSWORD', 'DEFAULT_REVIEWER_PASSWORD']),
      role: ROLES.REVIEWER,
      mustChangePassword: false
    },
    {
      email: envValue(['SEED_REVIEWER2_EMAIL', 'DEFAULT_REVIEWER2_EMAIL'], 'reviewer2@example.com'),
      name: envValue(['SEED_REVIEWER2_NAME'], 'Review User 2'),
      password: requiredEnv(['SEED_REVIEWER2_PASSWORD', 'DEFAULT_REVIEWER2_PASSWORD']),
      role: ROLES.REVIEWER,
      mustChangePassword: false
    }
  ];
}

async function upsertUser(seedUser) {
  const email = seedUser.email.toLowerCase().trim();

  const existingUser = await User.findOne({ email });

  if (!existingUser) {
    await User.create({
      email,
      name: seedUser.name,
      role: seedUser.role,
      active: true,
      mustChangePassword: seedUser.mustChangePassword,
      passwordHash: User.buildPasswordHash(seedUser.password)
    });

    console.log(`Created ${seedUser.role}: ${email}`);
    return;
  }

  existingUser.name = seedUser.name;
  existingUser.role = seedUser.role;
  existingUser.active = true;
  existingUser.mustChangePassword = seedUser.mustChangePassword;

  if (RESET_PASSWORDS) {
    existingUser.passwordHash = User.buildPasswordHash(seedUser.password);
  }

  await existingUser.save();

  console.log(
    `Updated ${seedUser.role}: ${email}${
      RESET_PASSWORDS ? ' — password reset' : ' — password unchanged'
    }`
  );
}

async function main() {
  setupMongoEvents();

  await connectToDatabase();

  const settings = await getSystemSettings();
  const seedUsers = getSeedUsers();

  const duplicateEmails = seedUsers
    .map((user) => user.email.toLowerCase().trim())
    .filter((email, index, emails) => emails.indexOf(email) !== index);

  if (duplicateEmails.length) {
    throw new Error(`Duplicate seed email found: ${duplicateEmails.join(', ')}`);
  }

  for (const seedUser of seedUsers) {
    validatePassword(seedUser.password, settings.passwordPolicy, seedUser.email);
    await upsertUser(seedUser);
  }

  console.log('Seed users completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed users failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });