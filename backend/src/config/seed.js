import mongoose from 'mongoose';
import env, { validateEnv } from './env.js';
import {
  Attendance,
  Department,
  LeaveRequest,
  LeaveType,
  Notification,
  User,
} from '../models/index.js';
import {
  getDateYMDInTimezone,
  getYearFromDate,
  normalizeToUTCMidnight,
} from '../utils/dateUtils.js';

const daysFromToday = (offsetDays) => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays)
  );
};

const seedDatabase = async () => {
  validateEnv();

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log(`[SEED] Connected to MongoDB: ${mongoose.connection.host}`);

  // Ensure schema indexes are synced
  await Promise.all([
    Department.syncIndexes(),
    LeaveType.syncIndexes(),
    User.syncIndexes(),
    Attendance.syncIndexes(),
    LeaveRequest.syncIndexes(),
    Notification.syncIndexes(),
  ]);

  // Clear existing collections for deterministic seed state
  await Promise.all([
    Notification.deleteMany({}),
    LeaveRequest.deleteMany({}),
    Attendance.deleteMany({}),
    User.deleteMany({}),
    LeaveType.deleteMany({}),
    Department.deleteMany({}),
  ]);
  console.log('[SEED] Cleared existing collections');

  // 1. Departments
  const [engDept, hrDept, designDept, opsDept] = await Department.create([
    {
      name: 'Engineering',
      code: 'ENG',
      description: 'Software development and platform engineering',
    },
    {
      name: 'Human Resources',
      code: 'HR',
      description: 'People operations and talent management',
    },
    {
      name: 'Design & Product',
      code: 'DES',
      description: 'UI/UX design and product strategy',
    },
    {
      name: 'Operations',
      code: 'OPS',
      description: 'Business operations and support',
    },
  ]);

  // 2. Leave Types
  const [casualLeave, sickLeave, earnedLeave, unpaidLeave] = await LeaveType.create([
    {
      name: 'Casual Leave',
      code: 'CL',
      yearlyLimit: 12,
      isPaid: true,
      description: 'Short personal time off',
    },
    {
      name: 'Sick Leave',
      code: 'SL',
      yearlyLimit: 10,
      isPaid: true,
      description: 'Medical or health recovery leave',
    },
    {
      name: 'Earned Leave',
      code: 'EL',
      yearlyLimit: 15,
      isPaid: true,
      description: 'Planned annual vacation leave',
    },
    {
      name: 'Unpaid Leave',
      code: 'UL',
      yearlyLimit: 0,
      isPaid: false,
      description: 'Leave without pay when paid balances are exhausted',
    },
  ]);

  const currentYear = getYearFromDate();

  const makeInitialBalances = (usedOverrides = {}) => [
    {
      leaveType: casualLeave._id,
      year: currentYear,
      allocated: casualLeave.yearlyLimit,
      used: usedOverrides.casual || 0,
    },
    {
      leaveType: sickLeave._id,
      year: currentYear,
      allocated: sickLeave.yearlyLimit,
      used: usedOverrides.sick || 0,
    },
    {
      leaveType: earnedLeave._id,
      year: currentYear,
      allocated: earnedLeave.yearlyLimit,
      used: usedOverrides.earned || 0,
    },
    {
      leaveType: unpaidLeave._id,
      year: currentYear,
      allocated: unpaidLeave.yearlyLimit,
      used: 0,
    },
  ];

  // 3. Users (Admin -> Managers -> Employees + Inactive Employee)
  const admin = await User.create({
    name: 'Ananya Verma',
    email: 'admin@blenpeople.com',
    password: 'Admin@123',
    phone: '+91 9876543210',
    department: hrDept._id,
    designation: 'HR Administrator',
    role: 'admin',
    joiningDate: new Date('2024-01-15'),
    status: 'active',
    leaveBalances: makeInitialBalances(),
  });

  const engManager = await User.create({
    name: 'Rohan Mehta',
    email: 'manager@blenpeople.com',
    password: 'Manager@123',
    phone: '+91 9876543211',
    department: engDept._id,
    designation: 'Engineering Manager',
    role: 'manager',
    manager: admin._id,
    joiningDate: new Date('2024-03-01'),
    status: 'active',
    leaveBalances: makeInitialBalances(),
  });

  const opsManager = await User.create({
    name: 'Meera Iyer',
    email: 'meera.manager@blenpeople.com',
    password: 'Manager@123',
    phone: '+91 9876543215',
    department: opsDept._id,
    designation: 'Operations Manager',
    role: 'manager',
    manager: admin._id,
    joiningDate: new Date('2024-04-10'),
    status: 'active',
    leaveBalances: makeInitialBalances(),
  });

  const emp1 = await User.create({
    name: 'Karthik Nair',
    email: 'employee@blenpeople.com',
    password: 'Employee@123',
    phone: '+91 9876543212',
    department: engDept._id,
    designation: 'Software Engineer',
    role: 'employee',
    manager: engManager._id,
    joiningDate: new Date('2025-02-10'),
    status: 'active',
    leaveBalances: makeInitialBalances({ casual: 2 }),
  });

  const emp2 = await User.create({
    name: 'Priya Sharma',
    email: 'priya@blenpeople.com',
    password: 'Employee@123',
    phone: '+91 9876543213',
    department: engDept._id,
    designation: 'Frontend Developer',
    role: 'employee',
    manager: engManager._id,
    joiningDate: new Date('2025-05-12'),
    status: 'active',
    leaveBalances: makeInitialBalances({ sick: 1 }),
  });

  const emp3 = await User.create({
    name: 'Arjun Patel',
    email: 'arjun@blenpeople.com',
    password: 'Employee@123',
    phone: '+91 9876543214',
    department: designDept._id,
    designation: 'Product Designer',
    role: 'employee',
    manager: engManager._id,
    joiningDate: new Date('2025-07-01'),
    status: 'active',
    leaveBalances: makeInitialBalances(),
  });

  const emp4 = await User.create({
    name: 'Sneha Kulkarni',
    email: 'sneha@blenpeople.com',
    password: 'Employee@123',
    phone: '+91 9876543216',
    department: opsDept._id,
    designation: 'Operations Specialist',
    role: 'employee',
    manager: opsManager._id,
    joiningDate: new Date('2025-08-15'),
    status: 'active',
    leaveBalances: makeInitialBalances(),
  });

  // Deactivated employee record (must not be treated as active user)
  await User.create({
    name: 'Vikram Joshi',
    email: 'inactive@blenpeople.com',
    password: 'Employee@123',
    phone: '+91 9876543219',
    department: engDept._id,
    designation: 'Former QA Engineer',
    role: 'employee',
    manager: engManager._id,
    joiningDate: new Date('2024-06-01'),
    status: 'inactive',
    leaveBalances: makeInitialBalances(),
  });

  // 4. Sample Attendance records (past days; today left open for live check-in demo)
  const dMinus1 = daysFromToday(-1);
  const dMinus2 = daysFromToday(-2);
  const dMinus3 = daysFromToday(-3);

  await Attendance.create([
    {
      employee: emp1._id,
      date: getDateYMDInTimezone(dMinus3),
      checkInTime: new Date(dMinus3.getTime() + 9 * 3600000 + 20 * 60000),
      checkOutTime: new Date(dMinus3.getTime() + 18 * 3600000 + 10 * 60000),
      workingMinutes: 530,
      status: 'Present',
    },
    {
      employee: emp1._id,
      date: getDateYMDInTimezone(dMinus2),
      checkInTime: new Date(dMinus2.getTime() + 9 * 3600000 + 25 * 60000),
      checkOutTime: new Date(dMinus2.getTime() + 18 * 3600000 + 15 * 60000),
      workingMinutes: 530,
      status: 'Present',
    },
    {
      employee: emp1._id,
      date: getDateYMDInTimezone(dMinus1),
      checkInTime: new Date(dMinus1.getTime() + 10 * 3600000 + 5 * 60000),
      checkOutTime: new Date(dMinus1.getTime() + 18 * 3600000 + 30 * 60000),
      workingMinutes: 505,
      status: 'Late',
    },
    {
      employee: emp2._id,
      date: getDateYMDInTimezone(dMinus1),
      checkInTime: new Date(dMinus1.getTime() + 9 * 3600000 + 30 * 60000),
      checkOutTime: new Date(dMinus1.getTime() + 13 * 3600000),
      workingMinutes: 210,
      status: 'Half Day',
    },
    {
      employee: emp3._id,
      date: getDateYMDInTimezone(dMinus1),
      checkInTime: new Date(dMinus1.getTime() + 9 * 3600000 + 20 * 60000),
      checkOutTime: new Date(dMinus1.getTime() + 18 * 3600000 + 5 * 60000),
      workingMinutes: 525,
      status: 'Present',
    },
    {
      employee: emp4._id,
      date: getDateYMDInTimezone(dMinus1),
      checkInTime: new Date(dMinus1.getTime() + 9 * 3600000 + 35 * 60000),
      checkOutTime: new Date(dMinus1.getTime() + 18 * 3600000 + 20 * 60000),
      workingMinutes: 525,
      status: 'Present',
    },
  ]);

  // 5. Sample Leave Requests
  const approvedStart = normalizeToUTCMidnight(daysFromToday(-10));
  const approvedEnd = normalizeToUTCMidnight(daysFromToday(-9));

  const approvedLeave = await LeaveRequest.create({
    employee: emp1._id,
    leaveType: casualLeave._id,
    startDate: approvedStart,
    endDate: approvedEnd,
    totalDays: 2,
    year: getYearFromDate(approvedStart),
    reason: 'Family function out of town',
    status: 'Approved',
    reviewedBy: engManager._id,
    reviewComment: 'Approved. Enjoy your time off.',
    reviewedAt: daysFromToday(-11),
  });

  const pendingStart = normalizeToUTCMidnight(daysFromToday(5));
  const pendingEnd = normalizeToUTCMidnight(daysFromToday(7));

  const pendingLeave = await LeaveRequest.create({
    employee: emp1._id,
    leaveType: earnedLeave._id,
    startDate: pendingStart,
    endDate: pendingEnd,
    totalDays: 3,
    year: getYearFromDate(pendingStart),
    reason: 'Planned annual trip',
    status: 'Pending',
  });

  const rejectedStart = normalizeToUTCMidnight(daysFromToday(2));
  const rejectedEnd = normalizeToUTCMidnight(daysFromToday(3));

  const rejectedLeave = await LeaveRequest.create({
    employee: emp2._id,
    leaveType: casualLeave._id,
    startDate: rejectedStart,
    endDate: rejectedEnd,
    totalDays: 2,
    year: getYearFromDate(rejectedStart),
    reason: 'Personal work',
    status: 'Rejected',
    reviewedBy: engManager._id,
    reviewComment: 'Critical sprint release scheduled on those dates.',
    reviewedAt: daysFromToday(-1),
  });

  // 6. Sample Notifications
  await Notification.create([
    {
      recipient: emp1._id,
      title: 'Leave Approved',
      message: 'Your leave request has been approved.',
      type: 'leave_approved',
      relatedId: approvedLeave._id,
      relatedModel: 'LeaveRequest',
    },
    {
      recipient: emp2._id,
      title: 'Leave Rejected',
      message: 'Your leave request has been rejected.',
      type: 'leave_rejected',
      relatedId: rejectedLeave._id,
      relatedModel: 'LeaveRequest',
    },
    {
      recipient: engManager._id,
      title: 'Pending Leave Approval',
      message: `New leave request from ${emp1.name} requires your approval.`,
      type: 'leave_applied',
      relatedId: pendingLeave._id,
      relatedModel: 'LeaveRequest',
    },
  ]);

  const activeUserCount = await User.findActive().countDocuments();

  console.log('\n[SEED] Database seeded successfully!');
  console.log('--------------------------------------------------');
  console.log(
    `Counts -> Departments: ${await Department.countDocuments()}, LeaveTypes: ${await LeaveType.countDocuments()}, Users: ${await User.countDocuments()} (Active: ${activeUserCount}), Attendance: ${await Attendance.countDocuments()}, LeaveRequests: ${await LeaveRequest.countDocuments()}, Notifications: ${await Notification.countDocuments()}`
  );
  console.log('--------------------------------------------------');
  console.log('Test Credentials:');
  console.log('  Admin   : admin@blenpeople.com         / Admin@123');
  console.log('  Manager : manager@blenpeople.com       / Manager@123');
  console.log('  Manager : meera.manager@blenpeople.com / Manager@123');
  console.log('  Employee: employee@blenpeople.com      / Employee@123');
  console.log('  Employee: priya@blenpeople.com         / Employee@123');
  console.log('  Employee: arjun@blenpeople.com         / Employee@123');
  console.log('  Employee: sneha@blenpeople.com         / Employee@123');
  console.log('  Inactive: inactive@blenpeople.com      / Employee@123 (blocked login)');
  console.log('--------------------------------------------------\n');

  await mongoose.disconnect();
};

seedDatabase().catch(async (err) => {
  console.error('[SEED] Failed to seed database:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
