import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectToDatabase() {
  await mongoose.connect(env.mongoUri);
  // TODO: add retry/backoff strategy for production readiness.
  console.log('MongoDB connected');
}
