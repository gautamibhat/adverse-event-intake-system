import mongoose from 'mongoose';
import { env } from './env.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableMongoError(err) {
  const message = (err?.message || "").toLowerCase();
  const name = err?.name || "";

  // Retry only on transient/network-ish problems
  return (
    message.includes("timed out") ||
    message.includes("server selection timed out") ||
    message.includes("could not connect to any servers") ||
    message.includes("connection") ||
    message.includes("socket") ||
    message.includes("econnreset") ||
    message.includes("enotfound") ||
    message.includes("network") ||
    name === "MongoNetworkError" ||
    name === "MongooseServerSelectionError"
  );
}

export function setupMongoEvents() {
  mongoose.connection.on("connected", () => {
    console.log("📦 Mongoose connection established");
  });

  mongoose.connection.on("error", (err) => {
    console.error("❌ Mongoose runtime error:", err.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("⚠️ Mongoose disconnected");
  });

  process.on("SIGINT", async () => {
    try {
      await mongoose.connection.close();
      console.log("🛑 MongoDB connection closed due to app termination");
      process.exit(0);
    } catch (err) {
      console.error("Error while closing MongoDB connection:", err.message);
      process.exit(1);
    }
  });
}

export async function connectToDatabase() {
  if (!env.mongoUri) {
    throw new Error("MONGODB_URI is missing in environment variables.");
  }

  const maxRetries = Number(process.env.MONGO_MAX_RETRIES || 5);
  const baseDelay = Number(process.env.MONGO_BASE_DELAY_MS || 500);
  const maxDelay = Number(process.env.MONGO_MAX_DELAY_MS || 10000);

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000, socketTimeoutMS: 45000 });
      console.log('✅ Connected to MongoDB Atlas');
      return mongoose.connection;
    } catch (err) {
      lastError = err;

      if (!isRetryableMongoError(err)) {
        console.error('❌ Non-retryable MongoDB error');
        console.error(err);
        throw err; // Exit immediately on non-retryable errors
      }

      if (attempt === maxRetries) {
        console.error('❌ Maximum retry attempts reached. Could not connect to MongoDB.');
        console.error(lastError);
        throw lastError; // Exit after max retries
      }

      const delay = Math.min(baseDelay * 2 ** attempt, maxDelay) + Math.floor(Math.random() * 300); // Exponential backoff with jitter
      console.warn(`⚠️  MongoDB connection failed (attempt ${attempt + 1}/${maxRetries}). Retrying in ${delay}ms...`);
      await sleep(delay);
    }
  }
}
