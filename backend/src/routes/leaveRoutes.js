import { Router } from 'express';
import {
  applyLeave,
  approveLeave,
  cancelLeave,
  editLeave,
  getLeaveById,
  getLeaves,
  rejectLeave,
} from '../controllers/leaveController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  approveLeaveValidator,
  createLeaveValidator,
  leaveFilterValidator,
  leaveIdValidator,
  rejectLeaveValidator,
  updateLeaveValidator,
} from '../validators/leaveValidator.js';

const router = Router();

router.use(protect);

router.post('/', createLeaveValidator, validateRequest, applyLeave);
router.get('/', leaveFilterValidator, validateRequest, getLeaves);
router.get('/:id', leaveIdValidator, validateRequest, getLeaveById);
router.put('/:id', updateLeaveValidator, validateRequest, editLeave);
router.patch(
  '/:id/approve',
  authorize('admin', 'manager'),
  approveLeaveValidator,
  validateRequest,
  approveLeave
);
router.patch(
  '/:id/reject',
  authorize('admin', 'manager'),
  rejectLeaveValidator,
  validateRequest,
  rejectLeave
);
router.patch('/:id/cancel', leaveIdValidator, validateRequest, cancelLeave);

export default router;
