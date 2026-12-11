import env from '../config/env.js';
import { LeaveRequest, LeaveType, User } from '../models/index.js';
import {
  assertCanAccessEmployee,
  getTeamEmployeeIds,
} from '../middleware/rbacMiddleware.js';
import AppError from '../utils/AppError.js';
import {
  calculateInclusiveLeaveDays,
  getDateYMDInTimezone,
  getYearFromDate,
  normalizeToUTCMidnight,
} from '../utils/dateUtils.js';
import {
  buildPaginationMeta,
  escapeRegex,
  getPaginationParams,
} from '../utils/paginationUtils.js';
import { runInTransaction } from '../utils/transactionUtils.js';
import { createNotification, createNotifications } from './notificationService.js';

const populateLeaveQuery = (query) =>
  query
    .populate({
      path: 'employee',
      select: 'name email designation department manager status',
      populate: { path: 'department', select: 'name code' },
    })
    .populate('leaveType', 'name code yearlyLimit isPaid isActive')
    .populate('reviewedBy', 'name email role designation');

const acquireEmployeeLeaveLock = async (employeeId, session = null) => {
  if (!session) return;
  await User.findOneAndUpdate(
    { _id: employeeId },
    { $inc: { __v: 1 } },
    { session }
  );
};

const ensureNoOverlap = async ({
  employeeId,
  startDate,
  endDate,
  excludeLeaveId = null,
  session = null,
}) => {
  const overlapQuery = {
    employee: employeeId,
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  };

  if (excludeLeaveId) {
    overlapQuery._id = { $ne: excludeLeaveId };
  }

  const overlapping = await LeaveRequest.findOne(overlapQuery).session(session);
  if (overlapping) {
    throw new AppError(
      'You already have an overlapping leave request for the selected dates',
      409
    );
  }
};

const ensureAndGetBalanceEntry = async (
  userId,
  leaveTypeDoc,
  year,
  session = null
) => {
  const user = await User.findById(userId).session(session);
  if (!user) {
    throw new AppError('Employee not found', 404);
  }

  let balanceEntry = user.leaveBalances.find(
    (b) => b.leaveType.toString() === leaveTypeDoc._id.toString() && b.year === year
  );

  if (!balanceEntry) {
    user.leaveBalances.push({
      leaveType: leaveTypeDoc._id,
      year,
      allocated: leaveTypeDoc.yearlyLimit,
      used: 0,
    });
    await user.save({ session });
    balanceEntry = user.leaveBalances.find(
      (b) => b.leaveType.toString() === leaveTypeDoc._id.toString() && b.year === year
    );
  }

  return { user, balanceEntry };
};

const ensureSufficientPaidBalance = async ({
  employeeId,
  leaveTypeDoc,
  year,
  requestedDays,
  excludeLeaveId = null,
  session = null,
}) => {
  if (!leaveTypeDoc.isPaid) return;

  const { balanceEntry } = await ensureAndGetBalanceEntry(
    employeeId,
    leaveTypeDoc,
    year,
    session
  );

  const pendingFilter = {
    employee: employeeId,
    leaveType: leaveTypeDoc._id,
    year,
    status: 'Pending',
  };
  if (excludeLeaveId) {
    pendingFilter._id = { $ne: excludeLeaveId };
  }

  const pendingLeaves = await LeaveRequest.find(pendingFilter)
    .select('totalDays')
    .session(session);
  const pendingDays = pendingLeaves.reduce((sum, item) => sum + item.totalDays, 0);
  const effectiveAvailable = balanceEntry.allocated - balanceEntry.used - pendingDays;

  if (requestedDays > effectiveAvailable) {
    throw new AppError(
      `Insufficient leave balance. Available: ${Math.max(0, effectiveAvailable)} day(s), requested: ${requestedDays} day(s)`,
      400
    );
  }
};

export const createLeaveRequest = async (currentUser, payload) => {
  const leaveTypeDoc = await LeaveType.findById(payload.leaveType);
  if (!leaveTypeDoc) {
    throw new AppError('Leave type not found', 404);
  }
  if (!leaveTypeDoc.isActive) {
    throw new AppError('Selected leave type is inactive', 400);
  }

  const startDate = normalizeToUTCMidnight(payload.startDate);
  const endDate = normalizeToUTCMidnight(payload.endDate);
  const totalDays = calculateInclusiveLeaveDays(startDate, endDate);
  const year = getYearFromDate(startDate);

  const leaveRequest = await runInTransaction(async (session) => {
    await acquireEmployeeLeaveLock(currentUser._id, session);

    await ensureNoOverlap({
      employeeId: currentUser._id,
      startDate,
      endDate,
      session,
    });

    await ensureSufficientPaidBalance({
      employeeId: currentUser._id,
      leaveTypeDoc,
      year,
      requestedDays: totalDays,
      session,
    });

    const [created] = await LeaveRequest.create(
      [
        {
          employee: currentUser._id,
          leaveType: leaveTypeDoc._id,
          startDate,
          endDate,
          totalDays,
          year,
          reason: payload.reason.trim(),
          status: 'Pending',
        },
      ],
      { session }
    );
    return created;
  });

  // Notify assigned manager or active admins
  const employeeDoc = await User.findById(currentUser._id).select('name manager');
  if (employeeDoc?.manager) {
    await createNotification({
      recipient: employeeDoc.manager,
      title: 'New Leave Request',
      message: `New leave request from ${employeeDoc.name} requires your approval.`,
      type: 'leave_applied',
      relatedId: leaveRequest._id,
      relatedModel: 'LeaveRequest',
    });
  } else {
    const admins = await User.find({
      role: 'admin',
      status: 'active',
      _id: { $ne: currentUser._id },
    }).select('_id');

    await createNotifications(
      admins.map((admin) => ({
        recipient: admin._id,
        title: 'New Leave Request',
        message: `New leave request from ${employeeDoc?.name || currentUser.name} requires your approval.`,
        type: 'leave_applied',
        relatedId: leaveRequest._id,
        relatedModel: 'LeaveRequest',
      }))
    );
  }

  return populateLeaveQuery(LeaveRequest.findById(leaveRequest._id));
};

export const listLeaveRequests = async (query = {}, currentUser) => {
  const { page, limit, skip } = getPaginationParams(query);
  const filter = {};

  if (currentUser.role === 'employee') {
    filter.employee = currentUser._id;
  } else if (currentUser.role === 'manager') {
    const teamIds = await getTeamEmployeeIds(currentUser._id);
    const teamIdStrings = teamIds.map((id) => id.toString());
    const allowedIds = [...teamIdStrings, currentUser._id.toString()];

    if (query.employee) {
      if (!allowedIds.includes(query.employee.toString())) {
        throw new AppError(
          'Access denied: requested employee is not assigned to your team',
          403
        );
      }
      filter.employee = query.employee;
    } else if (query.scope === 'my') {
      filter.employee = currentUser._id;
    } else if (query.scope === 'team') {
      filter.employee = { $in: teamIds };
    } else {
      filter.employee = { $in: [...teamIds, currentUser._id] };
    }
  } else if (query.employee) {
    filter.employee = query.employee;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    const userFilter = { $or: [{ name: regex }, { email: regex }] };
    if (filter.employee) {
      userFilter._id =
        typeof filter.employee === 'object' && filter.employee.$in
          ? { $in: filter.employee.$in }
          : filter.employee;
    }
    const matchedUsers = await User.find(userFilter).select('_id');
    filter.employee = { $in: matchedUsers.map((u) => u._id) };
  }

  if (query.leaveType) {
    filter.leaveType = query.leaveType;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.date) {
    const targetDate = normalizeToUTCMidnight(query.date);
    filter.startDate = { $lte: targetDate };
    filter.endDate = { $gte: targetDate };
  } else if (query.startDate || query.endDate) {
    const rangeStart = query.startDate
      ? normalizeToUTCMidnight(query.startDate)
      : null;
    const rangeEnd = query.endDate
      ? normalizeToUTCMidnight(query.endDate)
      : null;

    if (rangeStart && rangeEnd && rangeEnd < rangeStart) {
      throw new AppError('endDate cannot be before startDate', 400);
    }

    if (rangeEnd) {
      filter.startDate = { $lte: rangeEnd };
    }
    if (rangeStart) {
      filter.endDate = { $gte: rangeStart };
    }
  }

  const [leaves, total] = await Promise.all([
    populateLeaveQuery(
      LeaveRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ),
    LeaveRequest.countDocuments(filter),
  ]);

  return {
    leaves,
    pagination: buildPaginationMeta(page, limit, total),
  };
};

export const getLeaveRequestById = async (leaveId, currentUser) => {
  const leave = await populateLeaveQuery(LeaveRequest.findById(leaveId));
  if (!leave) {
    throw new AppError('Leave request not found', 404);
  }

  await assertCanAccessEmployee(currentUser, leave.employee._id);
  return leave;
};

export const updateLeaveRequest = async (leaveId, payload, currentUser) => {
  const updatedLeave = await runInTransaction(async (session) => {
    await acquireEmployeeLeaveLock(currentUser._id, session);

    const leave = await LeaveRequest.findById(leaveId).session(session);
    if (!leave) {
      throw new AppError('Leave request not found', 404);
    }

    if (leave.employee.toString() !== currentUser._id.toString()) {
      throw new AppError(
        'Access denied: you can only edit your own leave requests',
        403
      );
    }

    if (leave.status !== 'Pending') {
      throw new AppError('Only pending leave requests can be edited', 409);
    }

    const targetLeaveTypeId = payload.leaveType || leave.leaveType;
    const leaveTypeDoc = await LeaveType.findById(targetLeaveTypeId).session(
      session
    );
    if (!leaveTypeDoc || !leaveTypeDoc.isActive) {
      throw new AppError('Selected leave type is unavailable or inactive', 400);
    }

    const startDate = payload.startDate
      ? normalizeToUTCMidnight(payload.startDate)
      : leave.startDate;
    const endDate = payload.endDate
      ? normalizeToUTCMidnight(payload.endDate)
      : leave.endDate;

    const totalDays = calculateInclusiveLeaveDays(startDate, endDate);
    const year = getYearFromDate(startDate);

    await ensureNoOverlap({
      employeeId: currentUser._id,
      startDate,
      endDate,
      excludeLeaveId: leave._id,
      session,
    });

    await ensureSufficientPaidBalance({
      employeeId: currentUser._id,
      leaveTypeDoc,
      year,
      requestedDays: totalDays,
      excludeLeaveId: leave._id,
      session,
    });

    const nextFields = {
      leaveType: leaveTypeDoc._id,
      startDate,
      endDate,
      totalDays,
      year,
      ...(payload.reason !== undefined ? { reason: payload.reason.trim() } : {}),
    };

    const updated = await LeaveRequest.findOneAndUpdate(
      { _id: leaveId, employee: currentUser._id, status: 'Pending' },
      { $set: nextFields },
      { new: true, runValidators: true, session }
    );

    if (!updated) {
      throw new AppError('Only pending leave requests can be edited', 409);
    }

    return updated;
  });

  return populateLeaveQuery(LeaveRequest.findById(updatedLeave._id));
};

const verifyReviewerAuthority = async (leave, currentUser, session = null) => {
  if (leave.employee.toString() === currentUser._id.toString()) {
    throw new AppError('You cannot approve or reject your own leave request', 403);
  }

  const targetEmployee = await User.findById(leave.employee).session(session);
  if (!targetEmployee) {
    throw new AppError('Employee associated with this leave request was not found', 404);
  }

  if (currentUser.role === 'manager') {
    const isDirectReport =
      targetEmployee.manager &&
      targetEmployee.manager.toString() === currentUser._id.toString();
    if (!isDirectReport) {
      throw new AppError(
        'Access denied: you can only review leave requests for your assigned team',
        403
      );
    }
  }

  return targetEmployee;
};

export const approveLeaveRequest = async (leaveId, payload = {}, currentUser) => {
  const comment = (payload.reviewComment ?? payload.comment ?? '').trim();

  const approvedLeave = await runInTransaction(async (session) => {
    const existing = await LeaveRequest.findById(leaveId).session(session);
    if (!existing) {
      throw new AppError('Leave request not found', 404);
    }

    await acquireEmployeeLeaveLock(existing.employee, session);

    await verifyReviewerAuthority(existing, currentUser, session);

    if (existing.status !== 'Pending') {
      throw new AppError('Only pending leave requests can be approved', 409);
    }

    const leaveTypeDoc = await LeaveType.findById(existing.leaveType).session(
      session
    );
    if (!leaveTypeDoc) {
      throw new AppError('Leave type not found', 404);
    }

    // Atomically claim the pending leave request first to prevent concurrent double-approvals
    const claimed = await LeaveRequest.findOneAndUpdate(
      { _id: leaveId, status: 'Pending' },
      {
        $set: {
          status: 'Approved',
          reviewedBy: currentUser._id,
          reviewComment: comment,
          reviewedAt: new Date(),
        },
      },
      { new: true, session }
    );

    if (!claimed) {
      throw new AppError('Leave request has already been processed', 409);
    }

    if (leaveTypeDoc.isPaid) {
      await ensureAndGetBalanceEntry(
        claimed.employee,
        leaveTypeDoc,
        claimed.year,
        session
      );

      // Atomically deduct balance only if remaining >= claimed.totalDays
      const updatedUser = await User.findOneAndUpdate(
        {
          _id: claimed.employee,
          $expr: {
            $gt: [
              {
                $size: {
                  $filter: {
                    input: '$leaveBalances',
                    as: 'b',
                    cond: {
                      $and: [
                        { $eq: ['$$b.leaveType', leaveTypeDoc._id] },
                        { $eq: ['$$b.year', claimed.year] },
                        {
                          $gte: [
                            { $subtract: ['$$b.allocated', '$$b.used'] },
                            claimed.totalDays,
                          ],
                        },
                      ],
                    },
                  },
                },
              },
              0,
            ],
          },
        },
        {
          $inc: { 'leaveBalances.$[elem].used': claimed.totalDays },
        },
        {
          arrayFilters: [
            { 'elem.leaveType': leaveTypeDoc._id, 'elem.year': claimed.year },
          ],
          new: true,
          session,
        }
      );

      if (!updatedUser) {
        if (!session) {
          // Compensating rollback when running on standalone MongoDB without transactions
          await LeaveRequest.findByIdAndUpdate(claimed._id, {
            $set: {
              status: 'Pending',
              reviewedBy: null,
              reviewComment: '',
              reviewedAt: null,
            },
          });
        }
        throw new AppError(
          'Insufficient leave balance to approve this request',
          400
        );
      }
    }

    return claimed;
  });

  await createNotification({
    recipient: approvedLeave.employee,
    title: 'Leave Approved',
    message: 'Your leave request has been approved.',
    type: 'leave_approved',
    relatedId: approvedLeave._id,
    relatedModel: 'LeaveRequest',
  });

  return populateLeaveQuery(LeaveRequest.findById(approvedLeave._id));
};

export const rejectLeaveRequest = async (leaveId, payload = {}, currentUser) => {
  const rejectionReason = (
    payload.reviewComment ??
    payload.comment ??
    payload.reason ??
    ''
  ).trim();

  if (!rejectionReason) {
    throw new AppError('Rejection reason is required', 400);
  }

  const existing = await LeaveRequest.findById(leaveId);
  if (!existing) {
    throw new AppError('Leave request not found', 404);
  }

  await verifyReviewerAuthority(existing, currentUser);

  if (existing.status !== 'Pending') {
    throw new AppError('Only pending leave requests can be rejected', 409);
  }

  const rejectedLeave = await LeaveRequest.findOneAndUpdate(
    { _id: leaveId, status: 'Pending' },
    {
      $set: {
        status: 'Rejected',
        reviewedBy: currentUser._id,
        reviewComment: rejectionReason,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!rejectedLeave) {
    throw new AppError('Leave request has already been processed', 409);
  }

  await createNotification({
    recipient: rejectedLeave.employee,
    title: 'Leave Rejected',
    message: 'Your leave request has been rejected.',
    type: 'leave_rejected',
    relatedId: rejectedLeave._id,
    relatedModel: 'LeaveRequest',
  });

  return populateLeaveQuery(LeaveRequest.findById(rejectedLeave._id));
};

export const cancelLeaveRequest = async (leaveId, currentUser) => {
  const cancelledLeave = await runInTransaction(async (session) => {
    await acquireEmployeeLeaveLock(currentUser._id, session);
    const leave = await LeaveRequest.findById(leaveId).session(session);
    if (!leave) {
      throw new AppError('Leave request not found', 404);
    }

    if (leave.employee.toString() !== currentUser._id.toString()) {
      throw new AppError(
        'Access denied: you can only cancel your own leave requests',
        403
      );
    }

    if (!['Pending', 'Approved'].includes(leave.status)) {
      throw new AppError(
        'Cannot cancel a rejected or already cancelled leave request',
        400
      );
    }

    if (leave.status === 'Approved') {
      const todayCompanyYMD = getDateYMDInTimezone(
        new Date(),
        env.companyTimezone
      );
      const todayCompanyMidnight = normalizeToUTCMidnight(todayCompanyYMD);
      if (todayCompanyMidnight >= leave.startDate) {
        throw new AppError(
          'Cannot cancel an approved leave that has already started',
          400
        );
      }
    }

    const previousStatus = leave.status;

    const updated = await LeaveRequest.findOneAndUpdate(
      { _id: leaveId, status: previousStatus },
      { $set: { status: 'Cancelled' } },
      { new: true, session }
    );

    if (!updated) {
      throw new AppError('Leave request status changed concurrently', 409);
    }

    if (previousStatus === 'Approved') {
      const leaveTypeDoc = await LeaveType.findById(updated.leaveType).session(
        session
      );
      if (leaveTypeDoc?.isPaid) {
        await User.findOneAndUpdate(
          { _id: updated.employee },
          { $inc: { 'leaveBalances.$[elem].used': -updated.totalDays } },
          {
            arrayFilters: [
              { 'elem.leaveType': leaveTypeDoc._id, 'elem.year': updated.year },
            ],
            session,
          }
        );
      }
    }

    return updated;
  });

  const employeeDoc = await User.findById(cancelledLeave.employee).select(
    'name manager'
  );
  if (employeeDoc?.manager) {
    await createNotification({
      recipient: employeeDoc.manager,
      title: 'Leave Request Cancelled',
      message: `${employeeDoc.name} cancelled their leave request.`,
      type: 'leave_cancelled',
      relatedId: cancelledLeave._id,
      relatedModel: 'LeaveRequest',
    });
  }

  return populateLeaveQuery(LeaveRequest.findById(cancelledLeave._id));
};
