import { validationResult } from 'express-validator';
import AppError from '../utils/AppError.js';

const validateRequest = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new AppError(errors[0].message, 400, errors));
  }
  return next();
};

export default validateRequest;
