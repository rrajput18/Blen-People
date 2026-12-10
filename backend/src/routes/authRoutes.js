import { Router } from 'express';
import {
  changePassword,
  getMe,
  getSystemSettings,
  login,
  logout,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  changePasswordValidator,
  loginValidator,
  updateProfileValidator,
} from '../validators/authValidator.js';

const router = Router();

router.post('/login', loginValidator, validateRequest, login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.patch('/profile', protect, updateProfileValidator, validateRequest, updateProfile);
router.patch(
  '/change-password',
  protect,
  changePasswordValidator,
  validateRequest,
  changePassword
);
router.get('/system-settings', protect, authorize('admin'), getSystemSettings);

export default router;
