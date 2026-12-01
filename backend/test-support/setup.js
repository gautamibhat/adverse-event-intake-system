import { randomBytes } from 'node:crypto';
process.env.NODE_ENV = 'test';
process.env.AUTH_SECRET = randomBytes(64).toString('hex');
process.env.SEED_DEV_USERS = 'false';
