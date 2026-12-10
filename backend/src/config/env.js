import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const env = {
  port: parseNumber(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  companyTimezone: process.env.COMPANY_TIMEZONE || 'Asia/Kolkata',
  shiftStartHour: parseNumber(process.env.SHIFT_START_HOUR, 9),
  shiftStartMinute: parseNumber(process.env.SHIFT_START_MINUTE, 30),
  lateGraceMinutes: parseNumber(process.env.LATE_GRACE_MINUTES, 15),
  halfDayMaxMinutes: parseNumber(process.env.HALF_DAY_MAX_MINUTES, 240),
};

export const validateEnv = () => {
  const required = [
    ['MONGO_URI', env.mongoUri],
    ['JWT_SECRET', env.jwtSecret],
  ];

  const missing = required.filter(([, val]) => !val).map(([key]) => key);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

export default env;
