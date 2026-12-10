import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please provide a valid token.', 401);
  }

  const token = authHeader.split(' ')[1]?.trim();
  if (!token) {
    throw new AppError('Authentication token missing.', 401);
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  if (!decoded?.id) {
    throw new AppError('Invalid authentication token payload.', 401);
  }

  const user = await User.findById(decoded.id)
    .select('+tokenVersion')
    .populate('department', 'name code isActive')
    .populate('manager', 'name email designation')
    .populate('leaveBalances.leaveType', 'name code yearlyLimit isPaid isActive');

  if (!user) {
    throw new AppError('User belonging to this token no longer exists.', 401);
  }

  if (user.status !== 'active') {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  if (
    typeof decoded.tokenVersion !== 'number' ||
    decoded.tokenVersion !== user.tokenVersion
  ) {
    throw new AppError('Session has been logged out or invalidated. Please login again.', 401);
  }

  // Ensure tokenVersion is not exposed downstream
  user.tokenVersion = undefined;
  req.user = user;
  next();
});
