import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import env from '../config/env.js';
import {
  changeMyPassword,
  getCurrentUser,
  loginUser,
  logoutUser,
  updateMyProfile,
} from '../services/authService.js';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await loginUser({ email, password });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: result,
  });
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully',
    data: null,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'User profile fetched successfully',
    data: { user },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateMyProfile(req.user._id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: { user },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  await changeMyPassword(req.user._id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password updated successfully',
    data: null,
  });
});

export const getSystemSettings = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'System settings fetched successfully',
    data: {
      companyTimezone: env.companyTimezone,
      shiftStart: `${String(env.shiftStartHour).padStart(2, '0')}:${String(
        env.shiftStartMinute
      ).padStart(2, '0')}`,
      lateGraceMinutes: env.lateGraceMinutes,
      halfDayMaxMinutes: env.halfDayMaxMinutes,
      environment: env.nodeEnv,
    },
  });
});
