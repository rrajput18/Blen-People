import { Department, User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { escapeRegex } from '../utils/paginationUtils.js';

export const listDepartments = async ({ activeOnly = false } = {}) => {
  const filter = activeOnly ? { isActive: true } : {};
  const departments = await Department.find(filter).sort({ name: 1 }).lean();

  const counts = await User.aggregate([
    { $match: { department: { $ne: null } } },
    {
      $group: {
        _id: '$department',
        totalEmployees: { $sum: 1 },
        activeEmployees: {
          $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
        },
      },
    },
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c]));

  return departments.map((dept) => {
    const stat = countMap.get(dept._id.toString());
    return {
      ...dept,
      totalEmployees: stat?.totalEmployees || 0,
      activeEmployees: stat?.activeEmployees || 0,
    };
  });
};

export const getDepartmentById = async (id) => {
  const department = await Department.findById(id).lean();
  if (!department) {
    throw new AppError('Department not found', 404);
  }

  const employees = await User.find({ department: id })
    .select('name email designation role status')
    .sort({ name: 1 })
    .lean();

  return {
    ...department,
    totalEmployees: employees.length,
    activeEmployees: employees.filter((e) => e.status === 'active').length,
    employees,
  };
};

export const createDepartment = async ({
  name,
  code = '',
  description = '',
  isActive = true,
}) => {
  const existing = await Department.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') },
  });
  if (existing) {
    throw new AppError('Department with this name already exists', 409);
  }

  return Department.create({
    name: name.trim(),
    code: code.trim().toUpperCase(),
    description: description.trim(),
    isActive,
  });
};

export const updateDepartment = async (id, payload) => {
  const department = await Department.findById(id);
  if (!department) {
    throw new AppError('Department not found', 404);
  }

  if (payload.name !== undefined) {
    const duplicate = await Department.findOne({
      _id: { $ne: id },
      name: {
        $regex: new RegExp(`^${escapeRegex(payload.name.trim())}$`, 'i'),
      },
    });
    if (duplicate) {
      throw new AppError('Another department with this name already exists', 409);
    }
    department.name = payload.name.trim();
  }

  if (payload.code !== undefined) department.code = payload.code.trim().toUpperCase();
  if (payload.description !== undefined) {
    department.description = payload.description.trim();
  }
  if (payload.isActive !== undefined) department.isActive = payload.isActive;

  await department.save();
  return department;
};

export const updateDepartmentStatus = async (id, isActive) => {
  const department = await Department.findById(id);
  if (!department) {
    throw new AppError('Department not found', 404);
  }

  department.isActive = isActive;
  await department.save();
  return department;
};
