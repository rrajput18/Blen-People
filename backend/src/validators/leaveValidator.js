import { body, param, query } from 'express-validator';
import {
  isValidDateYMD,
  isValidStrictCalendarDate,
} from '../utils/validationUtils.js';

export const createLeaveValidator = [
  body('leaveType')
    .notEmpty()
    .withMessage('Leave type is required')
    .bail()
    .isMongoId()
    .withMessage('Invalid leave type ID'),
  body('startDate')
    .notEmpty()
    .withMessage('Start date is required')
    .bail()
    .custom((val) => isValidStrictCalendarDate(val))
    .withMessage('Invalid start date'),
  body('endDate')
    .notEmpty()
    .withMessage('End date is required')
    .bail()
    .custom((val) => isValidStrictCalendarDate(val))
    .withMessage('Invalid end date'),
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Reason is required')
    .bail()
    .isLength({ min: 3, max: 500 })
    .withMessage('Reason must be between 3 and 500 characters'),
];

export const updateLeaveValidator = [
  param('id').isMongoId().withMessage('Invalid leave request ID'),
  body('leaveType')
    .optional()
    .isMongoId()
    .withMessage('Invalid leave type ID'),
  body('startDate')
    .optional()
    .custom((val) => isValidStrictCalendarDate(val))
    .withMessage('Invalid start date'),
  body('endDate')
    .optional()
    .custom((val) => isValidStrictCalendarDate(val))
    .withMessage('Invalid end date'),
  body('reason')
    .optional()
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage('Reason must be between 3 and 500 characters'),
];

export const leaveIdValidator = [
  param('id').isMongoId().withMessage('Invalid leave request ID'),
];

export const approveLeaveValidator = [
  param('id').isMongoId().withMessage('Invalid leave request ID'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Approval comment cannot exceed 500 characters'),
  body('reviewComment')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Approval comment cannot exceed 500 characters'),
];

export const rejectLeaveValidator = [
  param('id').isMongoId().withMessage('Invalid leave request ID'),
  body()
    .custom((value) => {
      const text =
        value?.reviewComment ?? value?.comment ?? value?.reason ?? '';
      return typeof text === 'string' && text.trim().length >= 3;
    })
    .withMessage('Rejection reason must be at least 3 characters'),
];

export const leaveFilterValidator = [
  query('employee')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid employee ID filter'),
  query('leaveType')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid leave type ID filter'),
  query('status')
    .optional({ checkFalsy: true })
    .isIn(['Pending', 'Approved', 'Rejected', 'Cancelled'])
    .withMessage('Invalid leave status filter'),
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
  query('scope')
    .optional({ checkFalsy: true })
    .isIn(['my', 'team', 'all'])
    .withMessage('Invalid scope filter'),
];
