import mongoose from 'mongoose';
import env from './env.js';

const STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let connectionPromise = null;

export const getDatabaseStatus = () => {
  return STATE_LABELS[mongoose.connection.readyState] || 'unknown';
};

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  if (!env.mongoUri) {
    console.warn('[DB] MONGO_URI is not configured. Database connection skipped.');
    return false;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongoUri, {
        serverSelectionTimeoutMS: 5000,
      })
      .then((conn) => {
        console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
        return true;
      })
      .catch((error) => {
        connectionPromise = null;
        console.error(`[DB] MongoDB connection failed: ${error.message}`);
        if (env.nodeEnv === 'production' && !process.env.VERCEL) {
          process.exit(1);
        }
        return false;
      });
  }

  return connectionPromise;
};

export default connectDB;
