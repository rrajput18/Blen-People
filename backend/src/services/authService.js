import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { User } from '../models/index.js';
import AppError from '../utils/AppError.js';

const signToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
};

const formatAuthUser = (userDoc) => {
  const userObj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete userObj.password;
  delete userObj.tokenVersion;
  return userObj;
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail })
    .select('+password +tokenVersion')
    .populate('department', 'name code isActive')
    .populate('manager', 'name email designation')
    .populate('leaveBalances.leaveType', 'name code yearlyLimit isPaid isActive');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.status !== 'active') {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken(user);

  return {
    token,
    user: formatAuthUser(user),
  };
};

export const logoutUser = async (userId) => {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId)
    .populate('department', 'name code isActive')
    .populate('manager', 'name email designation')
    .populate('leaveBalances.leaveType', 'name code yearlyLimit isPaid isActive');

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return formatAuthUser(user);
};

export const updateMyProfile = async (userId, { name, phone }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (name !== undefined && name.trim()) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim();
  await user.save();

  return getCurrentUser(userId);
};

export const changeMyPassword = async (
  userId,
  { currentPassword, newPassword }
) => {
  const user = await User.findById(userId).select('+password +tokenVersion');
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 400);
  }

  user.password = newPassword;
  await user.save();
};
