import { body, param } from 'express-validator';

export const createLeaveTypeValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Leave type name is required')
    .isLength({ max: 60 })
    .withMessage('Leave type name cannot exceed 60 characters'),
  body('code')
    .optional()
    .trim()
    .isLength({ max: 16 })
    .withMessage('Leave code cannot exceed 16 characters'),
  body('yearlyLimit')
    .notEmpty()
    .withMessage('Yearly limit is required')
    .isInt({ min: 0, max: 365 })
    .withMessage('Yearly limit must be an integer between 0 and 365'),
  body('isPaid').optional().isBoolean().withMessage('isPaid must be a boolean'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters'),
];

export const updateLeaveTypeValidator = [
  param('id').isMongoId().withMessage('Invalid leave type ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Leave type name cannot be empty')
    .isLength({ max: 60 })
    .withMessage('Leave type name cannot exceed 60 characters'),
  body('code')
    .optional()
    .trim()
    .isLength({ max: 16 })
    .withMessage('Leave code cannot exceed 16 characters'),
  body('yearlyLimit')
    .optional()
    .isInt({ min: 0, max: 365 })
    .withMessage('Yearly limit must be an integer between 0 and 365'),
  body('isPaid').optional().isBoolean().withMessage('isPaid must be a boolean'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters'),
];

export const toggleLeaveTypeStatusValidator = [
  param('id').isMongoId().withMessage('Invalid leave type ID'),
  body('isActive').isBoolean().withMessage('isActive must be a boolean'),
];
