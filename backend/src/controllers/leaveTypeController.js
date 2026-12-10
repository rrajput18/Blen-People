import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createLeaveType,
  listLeaveTypes,
  updateLeaveType,
  updateLeaveTypeStatus,
} from '../services/leaveTypeService.js';

export const getLeaveTypes = asyncHandler(async (req, res) => {
  const activeOnly =
    req.user.role !== 'admin' ? true : req.query.activeOnly === 'true';
  const leaveTypes = await listLeaveTypes({ activeOnly });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave types fetched successfully',
    data: leaveTypes,
  });
});

export const addLeaveType = asyncHandler(async (req, res) => {
  const leaveType = await createLeaveType(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Leave type created successfully',
    data: leaveType,
  });
});

export const editLeaveType = asyncHandler(async (req, res) => {
  const leaveType = await updateLeaveType(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave type updated successfully',
    data: leaveType,
  });
});

export const toggleLeaveTypeStatus = asyncHandler(async (req, res) => {
  const leaveType = await updateLeaveTypeStatus(req.params.id, req.body.isActive);

  return sendSuccess(res, {
    statusCode: 200,
    message: `Leave type ${leaveType.isActive ? 'activated' : 'deactivated'} successfully`,
    data: leaveType,
  });
});
