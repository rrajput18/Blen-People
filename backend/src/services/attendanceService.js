import env from '../config/env.js';
import { Attendance, User } from '../models/index.js';
import { getTeamEmployeeIds } from '../middleware/rbacMiddleware.js';
import AppError from '../utils/AppError.js';
import {
  calculateWorkingMinutes,
  getDateYMDInTimezone,
} from '../utils/dateUtils.js';
import {
  buildPaginationMeta,
  escapeRegex,
  getPaginationParams,
} from '../utils/paginationUtils.js';
import { createNotification } from './notificationService.js';

const getMinutesSinceMidnightInTimezone = (date, timeZone = env.companyTimezone) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  return hour * 60 + minute;
};

const determineCheckInStatus = (checkInDate) => {
  const checkInMinutes = getMinutesSinceMidnightInTimezone(checkInDate);
  const cutoffMinutes =
    env.shiftStartHour * 60 + env.shiftStartMinute + env.lateGraceMinutes;
  return checkInMinutes <= cutoffMinutes ? 'Present' : 'Late';
};

const buildDateFilter = ({ date, startDate, endDate }) => {
  if (date) {
    return date;
  }

  if (startDate && endDate && endDate < startDate) {
    throw new AppError('endDate cannot be before startDate', 400);
  }

  if (startDate || endDate) {
    const range = {};
    if (startDate) range.$gte = startDate;
    if (endDate) range.$lte = endDate;
    return range;
  }

  return null;
};

export const checkInEmployee = async (employeeId, { notes = '' } = {}) => {
  const now = new Date();
  const todayDate = getDateYMDInTimezone(now, env.companyTimezone);

  const existing = await Attendance.findOne({
    employee: employeeId,
    date: todayDate,
  });

  if (existing) {
    throw new AppError('You have already checked in today', 409);
  }

  const status = determineCheckInStatus(now);

  try {
    const attendance = await Attendance.create({
      employee: employeeId,
      date: todayDate,
      checkInTime: now,
      status,
      notes: notes.trim(),
    });

    await createNotification({
      recipient: employeeId,
      title: 'Attendance Marked',
      message: `Your attendance has been marked as ${status} for ${todayDate}.`,
      type: 'attendance_marked',
      relatedId: attendance._id,
      relatedModel: 'Attendance',
    });

    return attendance;
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('You have already checked in today', 409);
    }
    throw err;
  }
};

export const checkOutEmployee = async (employeeId, { notes } = {}) => {
  const now = new Date();
  const todayDate = getDateYMDInTimezone(now, env.companyTimezone);

  const existing = await Attendance.findOne({
    employee: employeeId,
    date: todayDate,
  });

  if (!existing || !existing.checkInTime) {
    throw new AppError('Cannot check out before checking in', 400);
  }

  if (existing.checkOutTime) {
    throw new AppError('You have already checked out today', 409);
  }

  const workingMinutes = calculateWorkingMinutes(existing.checkInTime, now);
  const nextStatus =
    workingMinutes < env.halfDayMaxMinutes ? 'Half Day' : existing.status;

  let nextNotes = existing.notes;
  if (notes !== undefined && notes.trim()) {
    nextNotes = existing.notes
      ? `${existing.notes} | ${notes.trim()}`
      : notes.trim();
  }

  const updated = await Attendance.findOneAndUpdate(
    {
      _id: existing._id,
      checkInTime: { $ne: null },
      checkOutTime: null,
    },
    {
      $set: {
        checkOutTime: now,
        workingMinutes,
        status: nextStatus,
        notes: nextNotes,
      },
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError('You have already checked out today', 409);
  }

  return updated;
};

export const getTodayAttendance = async (employeeId) => {
  const todayDate = getDateYMDInTimezone(new Date(), env.companyTimezone);
  const record = await Attendance.findOne({
    employee: employeeId,
    date: todayDate,
  });

  return {
    date: todayDate,
    timezone: env.companyTimezone,
    shiftRules: {
      shiftStart: `${String(env.shiftStartHour).padStart(2, '0')}:${String(
        env.shiftStartMinute
      ).padStart(2, '0')}`,
      lateGraceMinutes: env.lateGraceMinutes,
      halfDayMaxMinutes: env.halfDayMaxMinutes,
    },
    record,
  };
};

export const getMyAttendanceHistory = async (employeeId, query = {}) => {
  const { page, limit, skip } = getPaginationParams(query);
  const filter = { employee: employeeId };

  const dateFilter = buildDateFilter(query);
  if (dateFilter) {
    filter.date = dateFilter;
  }

  if (query.status) {
    filter.status = query.status;
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Attendance.countDocuments(filter),
  ]);

  return {
    records,
    pagination: buildPaginationMeta(page, limit, total),
  };
};

export const listAttendanceRecords = async (query = {}, currentUser) => {
  const { page, limit, skip } = getPaginationParams(query);
  const filter = {};

  let allowedEmployeeIds = null;

  if (currentUser.role === 'manager') {
    const teamIds = await getTeamEmployeeIds(currentUser._id);
    allowedEmployeeIds = teamIds.map((id) => id.toString());

    if (query.employee && !allowedEmployeeIds.includes(query.employee.toString())) {
      throw new AppError(
        'Access denied: requested employee is not assigned to your team',
        403
      );
    }
  }

  if (query.employee) {
    filter.employee = query.employee;
  } else if (allowedEmployeeIds !== null) {
    filter.employee = { $in: allowedEmployeeIds };
  }

  // Filter by department or employee name/email search
  if (query.department || query.search) {
    const userFilter = {};
    if (allowedEmployeeIds !== null) {
      userFilter._id = { $in: allowedEmployeeIds };
    }
    if (query.department) {
      userFilter.department = query.department;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
      userFilter.$or = [{ name: regex }, { email: regex }];
    }

    const matchedUsers = await User.find(userFilter).select('_id');
    const matchedIds = matchedUsers.map((u) => u._id.toString());

    if (query.employee) {
      if (!matchedIds.includes(query.employee.toString())) {
        return {
          records: [],
          pagination: buildPaginationMeta(page, limit, 0),
        };
      }
    } else {
      filter.employee = { $in: matchedIds };
    }
  }

  const dateFilter = buildDateFilter(query);
  if (dateFilter) {
    filter.date = dateFilter;
  }

  if (query.status) {
    filter.status = query.status;
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate({
        path: 'employee',
        select: 'name email designation department status',
        populate: { path: 'department', select: 'name code' },
      })
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Attendance.countDocuments(filter),
  ]);

  return {
    records,
    pagination: buildPaginationMeta(page, limit, total),
  };
};
