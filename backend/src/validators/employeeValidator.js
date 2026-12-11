import { body, param } from 'express-validator';
import { isValidStrictCalendarDate } from '../utils/validationUtils.js';

export const createEmployeeValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('phone').optional().trim().isLength({ max: 20 }).withMessage('Phone number is too long'),
  body('department')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid department ID'),
  body('designation')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Designation cannot exceed 100 characters'),
  body('role')
    .optional()
    .isIn(['employee', 'manager', 'admin'])
    .withMessage('Role must be employee, manager, or admin'),
  body('manager')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid manager ID'),
  body('joiningDate')
    .optional({ nullable: true, checkFalsy: true })
    .custom((val) => isValidStrictCalendarDate(val))
    .withMessage('Invalid joining date format'),
];

export const updateEmployeeValidator = [
  param('id').isMongoId().withMessage('Invalid employee ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('phone').optional().trim().isLength({ max: 20 }).withMessage('Phone number is too long'),
  body('department')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid department ID'),
  body('designation')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Designation cannot exceed 100 characters'),
  body('role')
    .optional()
    .isIn(['employee', 'manager', 'admin'])
    .withMessage('Role must be employee, manager, or admin'),
  body('manager')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid manager ID'),
  body('joiningDate')
    .optional({ nullable: true, checkFalsy: true })
    .custom((val) => isValidStrictCalendarDate(val))
    .withMessage('Invalid joining date format'),
];

export const employeeIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid employee ID'),
];

export const updateEmployeeStatusValidator = [
  param('id').isMongoId().withMessage('Invalid employee ID'),
  body('status')
    .isIn(['active', 'inactive'])
    .withMessage('Status must be active or inactive'),
];
