import mongoose from 'mongoose';
import { Department, LeaveType, User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  getPaginationParams,
} from '../utils/paginationUtils.js';
import { getYearFromDate } from '../utils/dateUtils.js';

const populateEmployeeQuery = (query) =>
  query
    .populate('department', 'name code isActive')
    .populate('manager', 'name email designation role')
    .populate('leaveBalances.leaveType', 'name code yearlyLimit isPaid isActive');

const validateReferences = async ({
  department,
  manager,
  targetUserId = null,
  previousDepartment = null,
}) => {
  if (department) {
    const deptExists = await Department.findById(department);
    if (!deptExists) {
      throw new AppError('Assigned department not found', 404);
    }
    const isChangingDepartment =
      !previousDepartment ||
      previousDepartment.toString() !== department.toString();
    if (isChangingDepartment && !deptExists.isActive) {
      throw new AppError('Cannot assign an inactive department', 400);
    }
  }

  if (manager) {
    if (targetUserId && manager.toString() === targetUserId.toString()) {
      throw new AppError('An employee cannot be assigned as their own manager', 400);
    }

    const managerUser = await User.findById(manager);
    if (!managerUser) {
      throw new AppError('Assigned manager not found', 404);
    }
    if (!['manager', 'admin'].includes(managerUser.role)) {
      throw new AppError('Assigned manager must have manager or admin role', 400);
    }
    if (managerUser.status !== 'active') {
      throw new AppError('Assigned manager must be an active user', 400);
    }
    if (
      targetUserId &&
      managerUser.manager &&
      managerUser.manager.toString() === targetUserId.toString()
    ) {
      throw new AppError('Circular manager assignment is not allowed', 400);
    }
  }
};

export const listEmployees = async (query, currentUser) => {
  const { page, limit, skip } = getPaginationParams(query);
  const filter = {};

  // Managers can only view active employees assigned to their team
  if (currentUser.role === 'manager') {
    filter.manager = currentUser._id;
    filter.status = 'active';
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  if (query.department && mongoose.Types.ObjectId.isValid(query.department)) {
    filter.department = query.department;
  }

  if (query.role && ['employee', 'manager', 'admin'].includes(query.role)) {
    filter.role = query.role;
  }

  if (
    currentUser.role !== 'manager' &&
    query.status &&
    ['active', 'inactive'].includes(query.status)
  ) {
    filter.status = query.status;
  }

  const [employees, total] = await Promise.all([
    populateEmployeeQuery(
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
    ),
    User.countDocuments(filter),
  ]);

  return {
    employees,
    pagination: buildPaginationMeta(page, limit, total),
  };
};

export const getEmployeeById = async (id, currentUser) => {
  const employee = await populateEmployeeQuery(User.findById(id));
  if (!employee) {
    throw new AppError('Employee not found', 404);
  }

  if (currentUser.role === 'manager') {
    const managerId = employee.manager?._id?.toString() || employee.manager?.toString();
    if (managerId !== currentUser._id.toString()) {
      throw new AppError('Access denied: employee is not assigned to your team', 403);
    }
  }

  return employee;
};

export const createEmployee = async (payload) => {
  const normalizedEmail = String(payload.email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An employee with this email already exists', 409);
  }

  const departmentId = payload.department || null;
  const managerId = payload.manager || null;

  await validateReferences({ department: departmentId, manager: managerId });

  const leaveTypes = await LeaveType.findActive();
  const currentYear = getYearFromDate();
  const leaveBalances = leaveTypes.map((lt) => ({
    leaveType: lt._id,
    year: currentYear,
    allocated: lt.yearlyLimit,
    used: 0,
  }));

  const newUser = await User.create({
    name: payload.name.trim(),
    email: normalizedEmail,
    password: payload.password,
    phone: payload.phone?.trim() || '',
    department: departmentId,
    designation: payload.designation?.trim() || '',
    role: payload.role || 'employee',
    manager: managerId,
    joiningDate: payload.joiningDate ? new Date(payload.joiningDate) : new Date(),
    status: 'active',
    leaveBalances,
  });

  return populateEmployeeQuery(User.findById(newUser._id));
};

export const updateEmployee = async (id, payload, currentUser) => {
  const employee = await User.findById(id).select('+tokenVersion');
  if (!employee) {
    throw new AppError('Employee not found', 404);
  }

  if (
    payload.role &&
    id.toString() === currentUser._id.toString() &&
    payload.role !== currentUser.role
  ) {
    throw new AppError('You cannot change your own role', 400);
  }

  if (payload.email) {
    const normalizedEmail = String(payload.email).trim().toLowerCase();
    const duplicate = await User.findOne({
      _id: { $ne: id },
      email: normalizedEmail,
    });
    if (duplicate) {
      throw new AppError('Another employee with this email already exists', 409);
    }
    employee.email = normalizedEmail;
  }

  const nextDepartment =
    payload.department !== undefined ? payload.department || null : employee.department;
  const nextManager =
    payload.manager !== undefined ? payload.manager || null : employee.manager;

  await validateReferences({
    department: nextDepartment,
    manager: nextManager,
    targetUserId: employee._id,
    previousDepartment: employee.department,
  });

  if (payload.name !== undefined) employee.name = payload.name.trim();
  if (payload.phone !== undefined) employee.phone = payload.phone.trim();
  if (payload.designation !== undefined) employee.designation = payload.designation.trim();
  if (payload.role !== undefined && payload.role !== employee.role) {
    employee.role = payload.role;
    employee.tokenVersion = (employee.tokenVersion ?? 0) + 1;
  }
  if (payload.department !== undefined) employee.department = nextDepartment;
  if (payload.manager !== undefined) employee.manager = nextManager;
  if (payload.joiningDate !== undefined && payload.joiningDate) {
    employee.joiningDate = new Date(payload.joiningDate);
  }

  await employee.save();

  return populateEmployeeQuery(User.findById(employee._id));
};

export const updateEmployeeStatus = async (id, status, currentUser) => {
  if (id.toString() === currentUser._id.toString() && status === 'inactive') {
    throw new AppError('You cannot deactivate your own account', 400);
  }

  const employee = await User.findById(id).select('+tokenVersion');
  if (!employee) {
    throw new AppError('Employee not found', 404);
  }

  employee.status = status;
  if (status === 'inactive') {
    employee.tokenVersion = (employee.tokenVersion ?? 0) + 1;
  }
  await employee.save();

  return populateEmployeeQuery(User.findById(employee._id));
};
