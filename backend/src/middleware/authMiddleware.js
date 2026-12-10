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

  const token = authHeader.split(' ')[1];
  if (!token) {
    throw new AppError('Authentication token missing.', 401);
  }

  const decoded = jwt.verify(token, env.jwtSecret);

  const user = await User.findById(decoded.id)
    .populate('department', 'name code isActive')
    .populate('manager', 'name email designation')
    .populate('leaveBalances.leaveType', 'name code yearlyLimit isPaid isActive');

  if (!user) {
    throw new AppError('User belonging to this token no longer exists.', 401);
  }

  if (user.status !== 'active') {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  req.user = user;
  next();
});
