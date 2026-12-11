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

export const attendanceReportValidator = [
  query('startDate')
    .notEmpty()
    .withMessage('Start date is required')
    .bail()
    .custom((val) => isValidDateYMD(val))
    .withMessage('startDate must be a valid YYYY-MM-DD date'),
  query('endDate')
    .notEmpty()
    .withMessage('End date is required')
    .bail()
    .custom((val) => isValidDateYMD(val))
    .withMessage('endDate must be a valid YYYY-MM-DD date'),
  query('employeeId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid employee ID filter'),
  query('departmentId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid department ID filter'),
  query('status')
    .optional({ checkFalsy: true })
    .isIn(['Present', 'Absent', 'Late', 'Half Day'])
    .withMessage('Invalid attendance status filter'),
  query('sortBy')
    .optional({ checkFalsy: true })
    .isIn(['date', 'employeeName'])
    .withMessage('sortBy must be date or employeeName'),
  query('sortOrder')
    .optional({ checkFalsy: true })
    .isIn(['asc', 'desc'])
    .withMessage('sortOrder must be asc or desc'),
  query('page')
    .optional({ checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),
  query('limit')
    .optional({ checkFalsy: true })
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100'),
];
