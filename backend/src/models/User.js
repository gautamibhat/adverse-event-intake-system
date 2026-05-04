import crypto from 'crypto';
import mongoose from 'mongoose';
import { ROLES, ROLE_PERMISSIONS } from '../constants/auth.js';

const { Schema } = mongoose;

const HASH_ALGORITHM = 'sha256';
const HASH_ITERATIONS = 120000;
const HASH_KEY_LENGTH = 64;

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto
    .pbkdf2Sync(password, salt, HASH_ITERATIONS, HASH_KEY_LENGTH, HASH_ALGORITHM)
    .toString('hex');

  return `${HASH_ALGORITHM}:${HASH_ITERATIONS}:${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [algorithm, iterations, salt, hash] = String(storedHash || '').split(':');

  if (!algorithm || !iterations || !salt || !hash) {
    return false;
  }

  const candidate = crypto
    .pbkdf2Sync(password, salt, Number(iterations), HASH_KEY_LENGTH, algorithm)
    .toString('hex');

  return (
    candidate.length === hash.length &&
    crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(hash))
  );
}

const UserSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    name: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: Object.values(ROLES).filter((role) => role !== ROLES.CONSUMER),
      required: true,
      default: ROLES.REVIEWER
    },
    permissions: { type: [String], default: undefined },
    passwordHash: { type: String, required: true },
    mustChangePassword: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    /** Bumped on each login so older access tokens fail verification (strict single session). */
    authSessionVersion: { type: Number, default: 0, min: 0 }
  },
  {
    timestamps: true
  }
);

UserSchema.virtual('id').get(function getId() {
  return this._id.toString();
});

UserSchema.methods.setPassword = function setPassword(password) {
  this.passwordHash = hashPassword(password);
};

UserSchema.methods.verifyPassword = function verifyPasswordForUser(password) {
  return verifyPassword(password, this.passwordHash);
};

UserSchema.methods.toAuthJSON = function toAuthJSON() {
  const permissions = this.permissions?.length
    ? this.permissions
    : ROLE_PERMISSIONS[this.role] ?? [];

  return {
    id: this._id.toString(),
    email: this.email,
    name: this.name,
    role: this.role,
    roles: [this.role],
    permissions,
    mustChangePassword: this.mustChangePassword,
    active: this.active,
    authSessionVersion: this.authSessionVersion ?? 0,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

UserSchema.statics.buildPasswordHash = hashPassword;

export const User = mongoose.model('User', UserSchema);
