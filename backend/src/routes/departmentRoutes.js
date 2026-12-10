import { Router } from 'express';
import {
  addDepartment,
  editDepartment,
  getDepartment,
  getDepartments,
  toggleDepartmentStatus,
} from '../controllers/departmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  createDepartmentValidator,
  departmentIdValidator,
  toggleDepartmentStatusValidator,
  updateDepartmentValidator,
} from '../validators/departmentValidator.js';

const router = Router();

router.use(protect);

router.get('/', getDepartments);
router.get(
  '/:id',
  authorize('admin'),
  departmentIdValidator,
  validateRequest,
  getDepartment
);
router.post(
  '/',
  authorize('admin'),
  createDepartmentValidator,
  validateRequest,
  addDepartment
);
router.put(
  '/:id',
  authorize('admin'),
  updateDepartmentValidator,
  validateRequest,
  editDepartment
);
router.patch(
  '/:id/status',
  authorize('admin'),
  toggleDepartmentStatusValidator,
  validateRequest,
  toggleDepartmentStatus
);

export default router;
