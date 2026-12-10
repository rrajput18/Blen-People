import { Router } from 'express';
import {
  getAdminDashboard,
  getEmployeeDashboard,
  getManagerDashboard,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(protect);

router.get('/employee', getEmployeeDashboard);
router.get('/manager', authorize('manager', 'admin'), getManagerDashboard);
router.get('/admin', authorize('admin'), getAdminDashboard);

export default router;
