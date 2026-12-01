import { env } from '../config/env.js';
import { ROLES } from '../constants/auth.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/appError.js';
import { writeAuditLog } from './auditService.js';
import { DEFAULT_SYSTEM_SETTINGS, getSystemSettings } from './systemSettingsService.js';

export async function findActiveUserById(userId) {
  const user = await User.findById(userId);

  if (!user || !user.active) {
    throw new AppError('Authentication required', 401);
  }

  return user.toAuthJSON();
}

/** After successful password check: bump session generation so prior access tokens stop working. */
export async function incrementAuthSessionVersionForLogin(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { authSessionVersion: 1 } },
    { new: true }
  );

  if (!user || !user.active) {
    throw new AppError('Authentication required', 401);
  }

  return user.toAuthJSON();
}

export async function findUserByEmail(email) {
  return User.findOne({ email: String(email || '').trim().toLowerCase() });
}

export async function listUsers({ excludeUserId = '' } = {}) {
  const query = excludeUserId ? { _id: { $ne: excludeUserId } } : {};
  const users = await User.find(query).sort({ createdAt: -1 });
  return users.map((user) => user.toAuthJSON());
}

export async function createUser(payload, actor = null) {
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');

  if (!email || !password || !payload.name || !payload.role) {
    throw new AppError('Email, name, role, and password are required', 400);
  }

  if (!Object.values(ROLES).includes(payload.role) || payload.role === ROLES.CONSUMER) {
    throw new AppError('Invalid internal user role', 400);
  }

  const settings = await getSystemSettings();
  validatePasswordStrength(password, settings.passwordPolicy);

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
    mustChangePassword: payload.mustChangePassword ?? settings.passwordPolicy.mustChangePasswordOnFirstLogin,
    passwordHash: User.buildPasswordHash(password)
  });

  await user.save();

  await writeAuditLog({
    actor,
    action: 'admin_created_user',
    entityType: 'user',
    entityId: user._id.toString(),
    metadata: {
      email: user.email,
      role: user.role,
      active: user.active,
      mustChangePassword: user.mustChangePassword
    }
  });

  return user.toAuthJSON();
}

export async function updateUser(userId, payload, actor = null) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const before = user.toAuthJSON();
  const isUpdatingSelf = actor?.id && actor.id === user._id.toString();

  if (isUpdatingSelf && payload.active === false) {
    throw new AppError('You cannot deactivate your own admin account', 400);
  }

  if (isUpdatingSelf && payload.role && payload.role !== user.role) {
    throw new AppError('You cannot change your own role', 400);
  }

  if (isUpdatingSelf && payload.password) {
    throw new AppError('You cannot reset your own password through user management', 400);
  }

  if (isUpdatingSelf && payload.mustChangePassword === true) {
    throw new AppError('You cannot force a password change for your own admin account', 400);
  }

  if (payload.email !== undefined) {
    const nextEmail = String(payload.email).trim().toLowerCase();
    const existingUser = await findUserByEmail(nextEmail);

    if (existingUser && existingUser._id.toString() !== user._id.toString()) {
      throw new AppError('A user with that email already exists', 409);
    }

    user.email = nextEmail;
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

  if (payload.mustChangePassword !== undefined) {
    user.mustChangePassword = Boolean(payload.mustChangePassword);
  }

  if (payload.password) {
    const settings = await getSystemSettings();
    validatePasswordStrength(payload.password, settings.passwordPolicy);
    user.setPassword(payload.password);
    user.authSessionVersion += 1;
    user.mustChangePassword = payload.mustChangePassword ?? true;
  }

  await user.save();

  const after = user.toAuthJSON();
  const changedFields = Object.keys(payload).filter((key) => key !== 'password');

  await writeAuditLog({
    actor,
    action: payload.password ? 'admin_reset_user_password' : 'admin_updated_user',
    entityType: 'user',
    entityId: user._id.toString(),
    metadata: {
      email: user.email,
      changedFields,
      passwordReset: Boolean(payload.password),
      before: {
        name: before.name,
        role: before.role,
        active: before.active,
        mustChangePassword: before.mustChangePassword
      },
      after: {
        name: after.name,
        role: after.role,
        active: after.active,
        mustChangePassword: after.mustChangePassword
      }
    }
  });

  return user.toAuthJSON();
}

export async function seedDevelopmentUsers() {
  if (!env.seedDevUsers) {
    return;
  }

  const seeds = [
    {
      email: env.defaultReviewerEmail,
      password: env.defaultReviewerPassword,
      name: 'Review User',
      role: ROLES.REVIEWER,
      mustChangePassword: false
    },
    {
      email: env.defaultReviewer2Email,
      password: env.defaultReviewer2Password,
      name: 'Review User 2',
      role: ROLES.REVIEWER,
      mustChangePassword: false
    },
    {
      email: env.defaultAdminEmail,
      password: env.defaultAdminPassword,
      name: 'Admin User',
      role: ROLES.ADMIN,
      mustChangePassword: false
    }
  ];

  for (const seed of seeds) {
    if (!seed.password) {
      throw new AppError(
        `Password environment variable is required before seeding ${seed.email}. Set it in backend/.env; do not commit it.`,
        500
      );
    }

    const existingUser = await findUserByEmail(seed.email);

    if (existingUser) {
      continue;
    }

    await createUser(seed);
  }
}

export function validatePasswordStrength(password, policy = null) {
  if (typeof password !== 'string' || password.length > 1024) {
    throw new AppError('Password must be a string of at most 1024 characters', 400);
  }
  const value = password;
  const effectivePolicy = policy ?? {
    minimumLength: DEFAULT_SYSTEM_SETTINGS.minimumPasswordLength,
    requiresUppercase: DEFAULT_SYSTEM_SETTINGS.passwordRequireUppercase,
    requiresLowercase: DEFAULT_SYSTEM_SETTINGS.passwordRequireLowercase,
    requiresNumber: DEFAULT_SYSTEM_SETTINGS.passwordRequireNumber,
    requiresSpecialCharacter: DEFAULT_SYSTEM_SETTINGS.passwordRequireSpecialCharacter
  };

  if (value.length < effectivePolicy.minimumLength) {
    throw new AppError(`New password must be at least ${effectivePolicy.minimumLength} characters long`, 400);
  }

  const missingRequirements = [];

  if (effectivePolicy.requiresUppercase && !/[A-Z]/.test(value)) {
    missingRequirements.push('uppercase');
  }

  if (effectivePolicy.requiresLowercase && !/[a-z]/.test(value)) {
    missingRequirements.push('lowercase');
  }

  if (effectivePolicy.requiresNumber && !/[0-9]/.test(value)) {
    missingRequirements.push('number');
  }

  if (effectivePolicy.requiresSpecialCharacter && !/[^A-Za-z0-9]/.test(value)) {
    missingRequirements.push('special');
  }

  if (missingRequirements.length) {
    throw new AppError(
      `New password must include ${missingRequirements.join(', ')} character${missingRequirements.length > 1 ? 's' : ''}`,
      400
    );
  }
}

export async function changeOwnPassword(userId, currentPassword, newPassword) {
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    throw new AppError('Current and new passwords are required', 400);
  }
  const user = await User.findById(userId);

  if (!user || !user.active) {
    throw new AppError('Authentication required', 401);
  }

  if (!user.verifyPassword(currentPassword)) {
    throw new AppError('Current password is incorrect', 400);
  }

  if (user.verifyPassword(newPassword)) {
    throw new AppError('New password must be different from the current password', 400);
  }

  const settings = await getSystemSettings();
  validatePasswordStrength(newPassword, settings.passwordPolicy);
  user.setPassword(newPassword);
  user.authSessionVersion += 1;
  user.mustChangePassword = false;

  await user.save();
  return user.toAuthJSON();
}
