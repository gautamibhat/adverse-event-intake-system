import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGO_URI ?? 'mongodb+srv://ae_assist_db_user:ufs9RZUu2ei6u2uV@free-cluster.heydejo.mongodb.net/?appName=free-cluster',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'
};
