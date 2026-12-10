import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  approveLeaveRequest,
  cancelLeaveRequest,
  createLeaveRequest,
  getLeaveRequestById,
  listLeaveRequests,
  rejectLeaveRequest,
  updateLeaveRequest,
} from '../services/leaveService.js';

export const applyLeave = asyncHandler(async (req, res) => {
  const leave = await createLeaveRequest(req.user, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Leave request created successfully',
    data: leave,
  });
});

export const getLeaves = asyncHandler(async (req, res) => {
  const { leaves, pagination } = await listLeaveRequests(req.query, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave requests fetched successfully',
    data: leaves,
    pagination,
  });
});

export const getLeaveById = asyncHandler(async (req, res) => {
  const leave = await getLeaveRequestById(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request fetched successfully',
    data: leave,
  });
});

export const editLeave = asyncHandler(async (req, res) => {
  const leave = await updateLeaveRequest(req.params.id, req.body, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request updated successfully',
    data: leave,
  });
});

export const approveLeave = asyncHandler(async (req, res) => {
  const leave = await approveLeaveRequest(req.params.id, req.body, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request approved successfully',
    data: leave,
  });
});

export const rejectLeave = asyncHandler(async (req, res) => {
  const leave = await rejectLeaveRequest(req.params.id, req.body, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request rejected successfully',
    data: leave,
  });
});

export const cancelLeave = asyncHandler(async (req, res) => {
  const leave = await cancelLeaveRequest(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request cancelled successfully',
    data: leave,
  });
});
