import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createEmployee,
  getEmployeeById,
  listEmployees,
  updateEmployee,
  updateEmployeeStatus,
} from '../services/employeeService.js';

export const getEmployees = asyncHandler(async (req, res) => {
  const { employees, pagination } = await listEmployees(req.query, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employees fetched successfully',
    data: employees,
    pagination,
  });
});

export const getEmployee = asyncHandler(async (req, res) => {
  const employee = await getEmployeeById(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employee fetched successfully',
    data: employee,
  });
});

export const addEmployee = asyncHandler(async (req, res) => {
  const employee = await createEmployee(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Employee created successfully',
    data: employee,
  });
});

export const editEmployee = asyncHandler(async (req, res) => {
  const employee = await updateEmployee(req.params.id, req.body, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employee updated successfully',
    data: employee,
  });
});

export const changeEmployeeStatus = asyncHandler(async (req, res) => {
  const employee = await updateEmployeeStatus(
    req.params.id,
    req.body.status,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: `Employee ${employee.status === 'active' ? 'activated' : 'deactivated'} successfully`,
    data: employee,
  });
});
