import { Department } from '../models/index.js';
import AppError from '../utils/AppError.js';

export const listDepartments = async ({ activeOnly = false } = {}) => {
  const filter = activeOnly ? { isActive: true } : {};
  return Department.find(filter).sort({ name: 1 });
};

export const createDepartment = async ({ name, code = '', description = '', isActive = true }) => {
  const existing = await Department.findOne({
    name: { $regex: new RegExp(`^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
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
        $regex: new RegExp(
          `^${payload.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
          'i'
        ),
      },
    });
    if (duplicate) {
      throw new AppError('Another department with this name already exists', 409);
    }
    department.name = payload.name.trim();
  }

  if (payload.code !== undefined) department.code = payload.code.trim().toUpperCase();
  if (payload.description !== undefined) department.description = payload.description.trim();
  if (payload.isActive !== undefined) department.isActive = payload.isActive;

  await department.save();
  return department;
};
