import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  getAdminDashboardData,
  getEmployeeDashboardData,
  getManagerDashboardData,
} from '../services/dashboardService.js';

export const getEmployeeDashboard = asyncHandler(async (req, res) => {
  const data = await getEmployeeDashboardData(req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employee dashboard fetched successfully',
    data,
  });
});

export const getManagerDashboard = asyncHandler(async (req, res) => {
  const data = await getManagerDashboardData(req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Manager dashboard fetched successfully',
    data,
  });
});

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const data = await getAdminDashboardData();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Admin dashboard fetched successfully',
    data,
  });
});
