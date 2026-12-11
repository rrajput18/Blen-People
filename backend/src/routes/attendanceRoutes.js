import { Router } from 'express';
import {
  checkIn,
  checkOut,
  exportManagerAttendanceReport,
  getAllAttendance,
  getManagerAttendanceReport,
  getMyAttendance,
  getMyTodayAttendance,
} from '../controllers/attendanceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';
import validateRequest from '../middleware/validateMiddleware.js';
import {
  attendanceFilterValidator,
  attendanceReportValidator,
  checkInValidator,
  checkOutValidator,
} from '../validators/attendanceValidator.js';

const router = Router();

router.use(protect);

router.post('/check-in', checkInValidator, validateRequest, checkIn);
router.post('/check-out', checkOutValidator, validateRequest, checkOut);
router.get('/my/today', getMyTodayAttendance);
router.get('/my', attendanceFilterValidator, validateRequest, getMyAttendance);
router.get(
  '/report',
  authorize('manager'),
  attendanceReportValidator,
  validateRequest,
  getManagerAttendanceReport
);
router.get(
  '/export',
  authorize('manager'),
  attendanceReportValidator,
  validateRequest,
  exportManagerAttendanceReport
);
router.get(
  '/',
  authorize('admin', 'manager'),
  attendanceFilterValidator,
  validateRequest,
  getAllAttendance
);

export default router;
