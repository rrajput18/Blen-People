import { Router } from 'express';
import {
  addEmployee,
  changeEmployeeStatus,
  editEmployee,
  getEmployee,
  getEmployees,
} from '../controllers/employeeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  createEmployeeValidator,
  employeeIdParamValidator,
  updateEmployeeStatusValidator,
  updateEmployeeValidator,
} from '../validators/employeeValidator.js';

const router = Router();

router.use(protect);

router.get('/', authorize('admin', 'manager'), getEmployees);
router.post('/', authorize('admin'), createEmployeeValidator, validateRequest, addEmployee);
router.get(
  '/:id',
  authorize('admin', 'manager'),
  employeeIdParamValidator,
  validateRequest,
  getEmployee
);
router.put('/:id', authorize('admin'), updateEmployeeValidator, validateRequest, editEmployee);
router.patch(
  '/:id/status',
  authorize('admin'),
  updateEmployeeStatusValidator,
  validateRequest,
  changeEmployeeStatus
);

export default router;
