import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  checkInEmployee,
  checkOutEmployee,
  getMyAttendanceHistory,
  getTodayAttendance,
  listAttendanceRecords,
} from '../services/attendanceService.js';
import {
  getManagerAttendanceReportPreview,
  streamManagerAttendanceExcel,
} from '../services/attendanceReportService.js';

export const checkIn = asyncHandler(async (req, res) => {
  const attendance = await checkInEmployee(req.user._id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Checked in successfully',
    data: attendance,
  });
});

export const checkOut = asyncHandler(async (req, res) => {
  const attendance = await checkOutEmployee(req.user._id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Checked out successfully',
    data: attendance,
  });
});

export const getMyTodayAttendance = asyncHandler(async (req, res) => {
  const data = await getTodayAttendance(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Today's attendance status fetched successfully",
    data,
  });
});

export const getMyAttendance = asyncHandler(async (req, res) => {
  const { records, pagination } = await getMyAttendanceHistory(
    req.user._id,
    req.query
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance history fetched successfully',
    data: records,
    pagination,
  });
});

export const getAllAttendance = asyncHandler(async (req, res) => {
  const { records, pagination } = await listAttendanceRecords(
    req.query,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance records fetched successfully',
    data: records,
    pagination,
  });
});

export const getManagerAttendanceReport = asyncHandler(async (req, res) => {
  const result = await getManagerAttendanceReportPreview(req.query, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance report generated successfully',
    data: {
      records: result.records,
      summary: result.summary,
      filters: result.filters,
    },
    pagination: result.pagination,
  });
});

export const exportManagerAttendanceReport = asyncHandler(async (req, res) => {
  await streamManagerAttendanceExcel(req.query, req.user, res);
});
