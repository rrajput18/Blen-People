import { body, param } from 'express-validator';

export const createDepartmentValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Department name is required')
    .isLength({ max: 80 })
    .withMessage('Department name cannot exceed 80 characters'),
  body('code')
    .optional()
    .trim()
    .isLength({ max: 16 })
    .withMessage('Department code cannot exceed 16 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
];

export const updateDepartmentValidator = [
  param('id').isMongoId().withMessage('Invalid department ID'),
  ...createDepartmentValidator.map((rule) => rule),
];
