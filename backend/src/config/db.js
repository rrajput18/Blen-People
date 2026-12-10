import mongoose from 'mongoose';
import env from './env.js';

const STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export const getDatabaseStatus = () => {
  return STATE_LABELS[mongoose.connection.readyState] || 'unknown';
};

const connectDB = async () => {
  if (!env.mongoUri) {
    console.warn('[DB] MONGO_URI is not configured. Database connection skipped.');
    return false;
  }

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    if (env.nodeEnv === 'production') {
      process.exit(1);
    }
    console.warn('[DB] Continuing server startup in development mode without active DB connection.');
    return false;
  }
};

export default connectDB;
