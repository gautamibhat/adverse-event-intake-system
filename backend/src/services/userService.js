import { env } from '../config/env.js';
import { ROLES } from '../constants/auth.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/appError.js';

export async function findActiveUserById(userId) {
  const user = await User.findById(userId);

  if (!user || !user.active) {
    throw new AppError('Authentication required', 401);
  }

  return user.toAuthJSON();
}

export async function findUserByEmail(email) {
  return User.findOne({ email: String(email || '').trim().toLowerCase() });
}

export async function listUsers() {
  const users = await User.find({}).sort({ createdAt: -1 });
  return users.map((user) => user.toAuthJSON());
}

export async function createUser(payload) {
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');

  if (!email || !password || !payload.name || !payload.role) {
    throw new AppError('Email, name, role, and password are required', 400);
  }

  if (!Object.values(ROLES).includes(payload.role) || payload.role === ROLES.CONSUMER) {
    throw new AppError('Invalid internal user role', 400);
  }

  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    throw new AppError('A user with that email already exists', 409);
  }

  const user = new User({
    email,
    name: payload.name,
    role: payload.role,
    permissions: payload.permissions,
    active: payload.active ?? true,
    passwordHash: User.buildPasswordHash(password)
  });

  await user.save();
  return user.toAuthJSON();
}

export async function updateUser(userId, payload) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (payload.email !== undefined) {
    user.email = String(payload.email).trim().toLowerCase();
  }

  if (payload.name !== undefined) {
    user.name = payload.name;
  }

  if (payload.role !== undefined) {
    if (!Object.values(ROLES).includes(payload.role) || payload.role === ROLES.CONSUMER) {
      throw new AppError('Invalid internal user role', 400);
    }

    user.role = payload.role;
  }

  if (payload.permissions !== undefined) {
    user.permissions = payload.permissions;
  }

  if (payload.active !== undefined) {
    user.active = Boolean(payload.active);
  }

  if (payload.password) {
    user.setPassword(payload.password);
  }

  await user.save();
  return user.toAuthJSON();
}

export async function seedDevelopmentUsers() {
  if (env.nodeEnv === 'production' || !env.seedDevUsers) {
    return;
  }

  const seeds = [
    {
      email: env.defaultReviewerEmail,
      password: env.defaultReviewerPassword,
      name: 'Review User',
      role: ROLES.REVIEWER
    },
    {
      email: env.defaultAdminEmail,
      password: env.defaultAdminPassword,
      name: 'Admin User',
      role: ROLES.ADMIN
    }
  ];

  for (const seed of seeds) {
    const existingUser = await findUserByEmail(seed.email);

    if (existingUser) {
      continue;
    }

    await createUser(seed);
  }
}
