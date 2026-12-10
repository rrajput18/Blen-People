import { Router } from 'express';
import { param } from 'express-validator';
import {
  getMyNotifications,
  readAllNotifications,
  readNotification,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getMyNotifications);
router.patch('/read-all', readAllNotifications);
router.patch(
  '/:id/read',
  [param('id').isMongoId().withMessage('Invalid notification ID')],
  validateRequest,
  readNotification
);

export default router;
