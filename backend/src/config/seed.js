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

const formatDateYMD = (date) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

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
  const [engDept, hrDept, designDept] = await Department.create([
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

  const makeInitialBalances = (usedOverrides = {}) => [
    {
      leaveType: casualLeave._id,
      allocated: casualLeave.yearlyLimit,
      used: usedOverrides.casual || 0,
    },
    {
      leaveType: sickLeave._id,
      allocated: sickLeave.yearlyLimit,
      used: usedOverrides.sick || 0,
    },
    {
      leaveType: earnedLeave._id,
      allocated: earnedLeave.yearlyLimit,
      used: usedOverrides.earned || 0,
    },
    {
      leaveType: unpaidLeave._id,
      allocated: unpaidLeave.yearlyLimit,
      used: 0,
    },
  ];

  // 3. Users (Admin -> Manager -> Employees)
  const admin = await User.create({
    name: 'Ananya Verma',
    email: 'admin@blenpeople.com',
    password: 'Admin@123',
    phone: '+91 9876543210',
    department: hrDept._id,
    designation: 'HR Administrator',
    role: 'admin',
    joiningDate: new Date('2024-01-15'),
    leaveBalances: makeInitialBalances(),
  });

  const manager = await User.create({
    name: 'Rohan Mehta',
    email: 'manager@blenpeople.com',
    password: 'Manager@123',
    phone: '+91 9876543211',
    department: engDept._id,
    designation: 'Engineering Manager',
    role: 'manager',
    manager: admin._id,
    joiningDate: new Date('2024-03-01'),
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
    manager: manager._id,
    joiningDate: new Date('2025-02-10'),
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
    manager: manager._id,
    joiningDate: new Date('2025-05-12'),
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
    manager: manager._id,
    joiningDate: new Date('2025-07-01'),
    leaveBalances: makeInitialBalances(),
  });

  // 4. Sample past Attendance records (yesterday and 2 days ago)
  const dMinus1 = daysFromToday(-1);
  const dMinus2 = daysFromToday(-2);

  await Attendance.create([
    {
      employee: emp1._id,
      date: formatDateYMD(dMinus2),
      checkInTime: new Date(dMinus2.getTime() + 9 * 3600000 + 25 * 60000),
      checkOutTime: new Date(dMinus2.getTime() + 18 * 3600000 + 15 * 60000),
      workingMinutes: 530,
      status: 'Present',
    },
    {
      employee: emp1._id,
      date: formatDateYMD(dMinus1),
      checkInTime: new Date(dMinus1.getTime() + 10 * 3600000 + 5 * 60000),
      checkOutTime: new Date(dMinus1.getTime() + 18 * 3600000 + 30 * 60000),
      workingMinutes: 505,
      status: 'Late',
    },
    {
      employee: emp2._id,
      date: formatDateYMD(dMinus1),
      checkInTime: new Date(dMinus1.getTime() + 9 * 3600000 + 30 * 60000),
      checkOutTime: new Date(dMinus1.getTime() + 13 * 3600000),
      workingMinutes: 210,
      status: 'Half Day',
    },
    {
      employee: emp3._id,
      date: formatDateYMD(dMinus1),
      checkInTime: new Date(dMinus1.getTime() + 9 * 3600000 + 20 * 60000),
      checkOutTime: new Date(dMinus1.getTime() + 18 * 3600000 + 5 * 60000),
      workingMinutes: 525,
      status: 'Present',
    },
  ]);

  // 5. Sample Leave Requests
  const approvedLeave = await LeaveRequest.create({
    employee: emp1._id,
    leaveType: casualLeave._id,
    startDate: daysFromToday(-10),
    endDate: daysFromToday(-9),
    totalDays: 2,
    reason: 'Family function out of town',
    status: 'Approved',
    reviewedBy: manager._id,
    reviewComment: 'Approved. Enjoy your time off.',
    reviewedAt: daysFromToday(-11),
  });

  const pendingLeave = await LeaveRequest.create({
    employee: emp1._id,
    leaveType: earnedLeave._id,
    startDate: daysFromToday(5),
    endDate: daysFromToday(7),
    totalDays: 3,
    reason: 'Planned annual trip',
    status: 'Pending',
  });

  const rejectedLeave = await LeaveRequest.create({
    employee: emp2._id,
    leaveType: casualLeave._id,
    startDate: daysFromToday(2),
    endDate: daysFromToday(3),
    totalDays: 2,
    reason: 'Personal work',
    status: 'Rejected',
    reviewedBy: manager._id,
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
    },
    {
      recipient: emp2._id,
      title: 'Leave Rejected',
      message: 'Your leave request has been rejected.',
      type: 'leave_rejected',
      relatedId: rejectedLeave._id,
    },
    {
      recipient: manager._id,
      title: 'Pending Leave Approval',
      message: `New leave request from ${emp1.name} requires your approval.`,
      type: 'leave_applied',
      relatedId: pendingLeave._id,
    },
  ]);

  console.log('\n[SEED] Database seeded successfully!');
  console.log('--------------------------------------------------');
  console.log('Test Credentials:');
  console.log('  Admin   : admin@blenpeople.com    / Admin@123');
  console.log('  Manager : manager@blenpeople.com  / Manager@123');
  console.log('  Employee: employee@blenpeople.com / Employee@123');
  console.log('  Employee: priya@blenpeople.com    / Employee@123');
  console.log('  Employee: arjun@blenpeople.com    / Employee@123');
  console.log('--------------------------------------------------\n');

  await mongoose.disconnect();
};

seedDatabase().catch(async (err) => {
  console.error('[SEED] Failed to seed database:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
