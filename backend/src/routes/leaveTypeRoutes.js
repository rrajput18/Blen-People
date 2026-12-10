import { Router } from 'express';
import {
  addLeaveType,
  editLeaveType,
  getLeaveTypes,
  toggleLeaveTypeStatus,
} from '../controllers/leaveTypeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  createLeaveTypeValidator,
  toggleLeaveTypeStatusValidator,
  updateLeaveTypeValidator,
} from '../validators/leaveTypeValidator.js';

const router = Router();

router.use(protect);

router.get('/', getLeaveTypes);
router.post('/', authorize('admin'), createLeaveTypeValidator, validateRequest, addLeaveType);
router.put('/:id', authorize('admin'), updateLeaveTypeValidator, validateRequest, editLeaveType);
router.patch(
  '/:id/status',
  authorize('admin'),
  toggleLeaveTypeStatusValidator,
  validateRequest,
  toggleLeaveTypeStatus
);

export default router;
