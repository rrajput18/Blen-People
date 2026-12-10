import { Router } from 'express';
import {
  addDepartment,
  editDepartment,
  getDepartments,
} from '../controllers/departmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  createDepartmentValidator,
  updateDepartmentValidator,
} from '../validators/departmentValidator.js';

const router = Router();

router.use(protect);

router.get('/', getDepartments);
router.post('/', authorize('admin'), createDepartmentValidator, validateRequest, addDepartment);
router.put('/:id', authorize('admin'), updateDepartmentValidator, validateRequest, editDepartment);

export default router;
