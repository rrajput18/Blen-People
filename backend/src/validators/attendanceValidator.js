import { body, query } from 'express-validator';
import { isValidDateYMD } from '../utils/validationUtils.js';

export const checkInValidator = [
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters'),
];

export const checkOutValidator = [
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters'),
];

export const attendanceFilterValidator = [
  query('date')
    .optional({ checkFalsy: true })
    .custom((val) => isValidDateYMD(val))
    .withMessage('Date must be a valid YYYY-MM-DD date'),
  query('startDate')
    .optional({ checkFalsy: true })
    .custom((val) => isValidDateYMD(val))
    .withMessage('startDate must be a valid YYYY-MM-DD date'),
  query('endDate')
    .optional({ checkFalsy: true })
    .custom((val) => isValidDateYMD(val))
    .withMessage('endDate must be a valid YYYY-MM-DD date'),
  query('status')
    .optional({ checkFalsy: true })
    .isIn(['Present', 'Absent', 'Late', 'Half Day'])
    .withMessage('Invalid attendance status filter'),
  query('employee')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid employee ID filter'),
  query('department')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid department ID filter'),
];
