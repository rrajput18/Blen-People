import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createDepartment,
  listDepartments,
  updateDepartment,
} from '../services/departmentService.js';

export const getDepartments = asyncHandler(async (req, res) => {
  const activeOnly = req.query.activeOnly === 'true';
  const departments = await listDepartments({ activeOnly });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Departments fetched successfully',
    data: departments,
  });
});

export const addDepartment = asyncHandler(async (req, res) => {
  const department = await createDepartment(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Department created successfully',
    data: department,
  });
});

export const editDepartment = asyncHandler(async (req, res) => {
  const department = await updateDepartment(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Department updated successfully',
    data: department,
  });
});
