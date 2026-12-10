import { User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { isValidObjectId } from '../utils/validationUtils.js';

export const authorize = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Access denied: you do not have permission to perform this action.', 403)
      );
    }

    return next();
  };
};

export const getTeamEmployeeIds = async (managerId) => {
  const teamMembers = await User.find({
    manager: managerId,
    status: 'active',
  }).select('_id');
  return teamMembers.map((member) => member._id);
};

export const assertCanAccessEmployee = async (actor, targetEmployeeId) => {
  if (!isValidObjectId(targetEmployeeId)) {
    throw new AppError('Invalid employee ID', 400);
  }

  const target = await User.findById(targetEmployeeId).select('manager status role');
  if (!target) {
    throw new AppError('Employee not found', 404);
  }

  if (actor.role === 'admin') {
    return target;
  }

  if (actor.role === 'employee') {
    if (target._id.toString() !== actor._id.toString()) {
      throw new AppError('Access denied: you can only access your own records.', 403);
    }
    return target;
  }

  if (actor.role === 'manager') {
    const isSelf = target._id.toString() === actor._id.toString();
    const isDirectReport =
      target.manager && target.manager.toString() === actor._id.toString();
    if (!isSelf && !isDirectReport) {
      throw new AppError(
        'Access denied: employee is not assigned to your team.',
        403
      );
    }
    return target;
  }

  throw new AppError('Access denied.', 403);
};
