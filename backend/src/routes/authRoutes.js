import { Router } from 'express';
import { getMe, login, logout } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import { loginValidator } from '../validators/authValidator.js';

const router = Router();

router.post('/login', loginValidator, validateRequest, login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

export default router;
