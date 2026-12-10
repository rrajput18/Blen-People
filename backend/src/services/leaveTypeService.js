import { LeaveType, User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { escapeRegex } from '../utils/paginationUtils.js';
import { getYearFromDate } from '../utils/dateUtils.js';

export const listLeaveTypes = async ({ activeOnly = false } = {}) => {
  const filter = activeOnly ? { isActive: true } : {};
  return LeaveType.find(filter).sort({ name: 1 });
};

export const createLeaveType = async ({
  name,
  code = '',
  yearlyLimit,
  isPaid = true,
  description = '',
}) => {
  const existing = await LeaveType.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') },
  });
  if (existing) {
    throw new AppError('Leave type with this name already exists', 409);
  }

  const leaveType = await LeaveType.create({
    name: name.trim(),
    code: code.trim().toUpperCase(),
    yearlyLimit: Number(yearlyLimit),
    isPaid,
    description: description.trim(),
    isActive: true,
  });

  const currentYear = getYearFromDate();

  // Initialize balance entry for current year on all existing users
  await User.updateMany(
    {
      leaveBalances: {
        $not: {
          $elemMatch: { leaveType: leaveType._id, year: currentYear },
        },
      },
    },
    {
      $push: {
        leaveBalances: {
          leaveType: leaveType._id,
          year: currentYear,
          allocated: Number(yearlyLimit),
          used: 0,
        },
      },
    }
  );

  return leaveType;
};

export const updateLeaveType = async (id, payload) => {
  const leaveType = await LeaveType.findById(id);
  if (!leaveType) {
    throw new AppError('Leave type not found', 404);
  }

  if (payload.name !== undefined) {
    const duplicate = await LeaveType.findOne({
      _id: { $ne: id },
      name: { $regex: new RegExp(`^${escapeRegex(payload.name.trim())}$`, 'i') },
    });
    if (duplicate) {
      throw new AppError('Another leave type with this name already exists', 409);
    }
    leaveType.name = payload.name.trim();
  }

  const previousLimit = leaveType.yearlyLimit;

  if (payload.code !== undefined) leaveType.code = payload.code.trim().toUpperCase();
  if (payload.yearlyLimit !== undefined) leaveType.yearlyLimit = Number(payload.yearlyLimit);
  if (payload.isPaid !== undefined) leaveType.isPaid = payload.isPaid;
  if (payload.description !== undefined) leaveType.description = payload.description.trim();

  await leaveType.save();

  if (payload.yearlyLimit !== undefined && Number(payload.yearlyLimit) !== previousLimit) {
    const currentYear = getYearFromDate();
    await User.updateMany(
      {},
      { $set: { 'leaveBalances.$[elem].allocated': leaveType.yearlyLimit } },
      {
        arrayFilters: [
          { 'elem.leaveType': leaveType._id, 'elem.year': currentYear },
        ],
      }
    );
  }

  return leaveType;
};

export const updateLeaveTypeStatus = async (id, isActive) => {
  const leaveType = await LeaveType.findById(id);
  if (!leaveType) {
    throw new AppError('Leave type not found', 404);
  }

  leaveType.isActive = isActive;
  await leaveType.save();
  return leaveType;
};
