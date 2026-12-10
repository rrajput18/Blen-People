import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getDatabaseStatus } from '../config/db.js';
import env from '../config/env.js';

export const getHealthStatus = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'BLEN People API is healthy',
    data: {
      service: 'blen-people-api',
      status: 'ok',
      environment: env.nodeEnv,
      database: getDatabaseStatus(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});
