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
  calculateInclusiveLeaveDays,
  getDateYMDInTimezone,
  getYearFromDate,
  normalizeToUTCMidnight,
} from '../utils/dateUtils.js';

const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata UTC+05:30

const istTimeOnDate = (utcMidnightDate, hour, minute) => {
  return new Date(
    utcMidnightDate.getTime() +
      hour * 3600000 +
      minute * 60000 -
      IST_OFFSET_MS
  );
};

const makeUTCMidnight = (year, monthIndexZeroBased, day) => {
  return new Date(Date.UTC(year, monthIndexZeroBased, day));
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

  await Promise.all([
    Department.syncIndexes(),
    LeaveType.syncIndexes(),
    User.syncIndexes(),
    Attendance.syncIndexes(),
    LeaveRequest.syncIndexes(),
    Notification.syncIndexes(),
  ]);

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

  const makeEmptyBalances = () => [
    { leaveType: casualLeave._id, year: currentYear, allocated: casualLeave.yearlyLimit, used: 0 },
    { leaveType: sickLeave._id, year: currentYear, allocated: sickLeave.yearlyLimit, used: 0 },
    { leaveType: earnedLeave._id, year: currentYear, allocated: earnedLeave.yearlyLimit, used: 0 },
    { leaveType: unpaidLeave._id, year: currentYear, allocated: unpaidLeave.yearlyLimit, used: 0 },
  ];

  // 3. Users (Admin -> Managers -> Active Employees + Inactive Employee)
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
    leaveBalances: makeEmptyBalances(),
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
    leaveBalances: makeEmptyBalances(),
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
    leaveBalances: makeEmptyBalances(),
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
    leaveBalances: makeEmptyBalances(),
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
    leaveBalances: makeEmptyBalances(),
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
    leaveBalances: makeEmptyBalances(),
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
    leaveBalances: makeEmptyBalances(),
  });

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
    leaveBalances: makeEmptyBalances(),
  });

  // 4. Leave Requests across Nov 2026 - Dec 2026 (all 4 statuses & all 4 leave types)
  const leaveSpecs = [
    {
      employee: emp1._id,
      leaveType: casualLeave._id,
      startDate: makeUTCMidnight(2026, 10, 5), // Nov 5-6
      endDate: makeUTCMidnight(2026, 10, 6),
      reason: 'Family function out of town',
      status: 'Approved',
      reviewedBy: engManager._id,
      reviewComment: 'Approved. Have a good trip.',
      reviewedAt: makeUTCMidnight(2026, 10, 3),
    },
    {
      employee: emp1._id,
      leaveType: sickLeave._id,
      startDate: makeUTCMidnight(2026, 10, 18), // Nov 18
      endDate: makeUTCMidnight(2026, 10, 18),
      reason: 'Seasonal fever and rest',
      status: 'Approved',
      reviewedBy: engManager._id,
      reviewComment: 'Take rest and recover soon.',
      reviewedAt: makeUTCMidnight(2026, 10, 18),
    },
    {
      employee: emp1._id,
      leaveType: casualLeave._id,
      startDate: makeUTCMidnight(2026, 11, 1), // Dec 1 (Cancelled)
      endDate: makeUTCMidnight(2026, 11, 1),
      reason: 'Bank errands (rescheduled to weekend)',
      status: 'Cancelled',
    },
    {
      employee: emp1._id,
      leaveType: earnedLeave._id,
      startDate: daysFromToday(6),
      endDate: daysFromToday(8),
      reason: 'Year-end family vacation',
      status: 'Pending',
    },
    {
      employee: emp2._id,
      leaveType: sickLeave._id,
      startDate: makeUTCMidnight(2026, 10, 11), // Nov 11-12
      endDate: makeUTCMidnight(2026, 10, 12),
      reason: 'Dental procedure recovery',
      status: 'Approved',
      reviewedBy: engManager._id,
      reviewComment: 'Approved.',
      reviewedAt: makeUTCMidnight(2026, 10, 10),
    },
    {
      employee: emp2._id,
      leaveType: casualLeave._id,
      startDate: daysFromToday(4),
      endDate: daysFromToday(5),
      reason: 'Personal work',
      status: 'Rejected',
      reviewedBy: engManager._id,
      reviewComment: 'Critical sprint release scheduled on those dates.',
      reviewedAt: daysFromToday(-1),
    },
    {
      employee: emp3._id,
      leaveType: earnedLeave._id,
      startDate: makeUTCMidnight(2026, 10, 23), // Nov 23-25
      endDate: makeUTCMidnight(2026, 10, 25),
      reason: 'Attending design conference & travel',
      status: 'Approved',
      reviewedBy: engManager._id,
      reviewComment: 'Approved.',
      reviewedAt: makeUTCMidnight(2026, 10, 19),
    },
    {
      employee: emp3._id,
      leaveType: casualLeave._id,
      startDate: daysFromToday(10),
      endDate: daysFromToday(11),
      reason: 'Home shifting assistance',
      status: 'Pending',
    },
    {
      employee: emp4._id,
      leaveType: unpaidLeave._id,
      startDate: makeUTCMidnight(2026, 11, 2), // Dec 2-3
      endDate: makeUTCMidnight(2026, 11, 3),
      reason: 'Extended personal travel',
      status: 'Approved',
      reviewedBy: opsManager._id,
      reviewComment: 'Approved as unpaid leave.',
      reviewedAt: makeUTCMidnight(2026, 10, 29),
    },
    {
      employee: engManager._id,
      leaveType: casualLeave._id,
      startDate: makeUTCMidnight(2026, 10, 13), // Nov 13
      endDate: makeUTCMidnight(2026, 10, 13),
      reason: 'Family event',
      status: 'Approved',
      reviewedBy: admin._id,
      reviewComment: 'Approved.',
      reviewedAt: makeUTCMidnight(2026, 10, 11),
    },
  ];

  const createdLeaves = await LeaveRequest.create(
    leaveSpecs.map((spec) => {
      const startDate = normalizeToUTCMidnight(spec.startDate);
      const endDate = normalizeToUTCMidnight(spec.endDate);
      return {
        ...spec,
        startDate,
        endDate,
        totalDays: calculateInclusiveLeaveDays(startDate, endDate),
        year: getYearFromDate(startDate),
      };
    })
  );

  // Sync user leaveBalances.used directly from Approved paid leaves
  const paidLeaveTypeIds = new Set([
    casualLeave._id.toString(),
    sickLeave._id.toString(),
    earnedLeave._id.toString(),
  ]);

  const approvedByEmpType = new Map();
  const approvedDateRangesByEmp = new Map();

  for (const lv of createdLeaves) {
    if (lv.status !== 'Approved') continue;

    const empKey = lv.employee.toString();
    if (!approvedDateRangesByEmp.has(empKey)) {
      approvedDateRangesByEmp.set(empKey, []);
    }
    approvedDateRangesByEmp.get(empKey).push({
      startYMD: getDateYMDInTimezone(lv.startDate, 'UTC'),
      endYMD: getDateYMDInTimezone(lv.endDate, 'UTC'),
    });

    const ltKey = lv.leaveType.toString();
    if (paidLeaveTypeIds.has(ltKey)) {
      const mapKey = `${empKey}:${ltKey}:${lv.year}`;
      approvedByEmpType.set(
        mapKey,
        (approvedByEmpType.get(mapKey) || 0) + lv.totalDays
      );
    }
  }

  const allActiveUsers = [
    admin,
    engManager,
    opsManager,
    emp1,
    emp2,
    emp3,
    emp4,
  ];

  for (const usr of allActiveUsers) {
    let changed = false;
    for (const bal of usr.leaveBalances) {
      const key = `${usr._id.toString()}:${bal.leaveType.toString()}:${bal.year}`;
      const usedDays = approvedByEmpType.get(key) || 0;
      if (usedDays > 0) {
        bal.used = usedDays;
        changed = true;
      }
    }
    if (changed) {
      await usr.save();
    }
  }

  // 5. Attendance Records from Nov 1, 2026 through yesterday (leaving today open for live Check-In testing)
  const rangeStart = makeUTCMidnight(2026, 10, 1); // 2026-11-01
  const todayYMD = getDateYMDInTimezone(new Date(), env.companyTimezone);
  const yesterday = daysFromToday(-1);
  const attendanceDocs = [];

  const isOnApprovedLeave = (empIdStr, ymd) => {
    const ranges = approvedDateRangesByEmp.get(empIdStr) || [];
    return ranges.some((r) => ymd >= r.startYMD && ymd <= r.endYMD);
  };

  let cursor = new Date(rangeStart);
  let dayIndex = 0;

  while (cursor <= yesterday) {
    const dow = cursor.getUTCDay();
    const ymd = getDateYMDInTimezone(cursor, 'UTC');

    // Only Mon-Fri working days, never create a record for today
    if (dow !== 0 && dow !== 6 && ymd < todayYMD) {
      allActiveUsers.forEach((usr, uIdx) => {
        const empIdStr = usr._id.toString();
        if (isOnApprovedLeave(empIdStr, ymd)) {
          return;
        }

        const pattern = (dayIndex * 7 + uIdx * 3) % 20;

        if (pattern === 19) {
          // Recorded Absent day (no check-in/check-out)
          attendanceDocs.push({
            employee: usr._id,
            date: ymd,
            checkInTime: null,
            checkOutTime: null,
            workingMinutes: 0,
            status: 'Absent',
            notes: 'Unscheduled absence',
          });
          return;
        }

        if (pattern === 17) {
          // Half Day
          const checkIn = istTimeOnDate(cursor, 9, 32);
          const checkOut = istTimeOnDate(cursor, 13, 12);
          attendanceDocs.push({
            employee: usr._id,
            date: ymd,
            checkInTime: checkIn,
            checkOutTime: checkOut,
            workingMinutes: 220,
            status: 'Half Day',
            notes: 'Left early for personal appointment',
          });
          return;
        }

        if (pattern === 3 || pattern === 11 || pattern === 15) {
          // Late arrival
          const lateMin = 50 + (uIdx % 10); // 09:50..09:59 or 10:05
          const checkIn =
            pattern === 15
              ? istTimeOnDate(cursor, 10, 8 + uIdx)
              : istTimeOnDate(cursor, 9, lateMin);
          const checkOut = istTimeOnDate(cursor, 18, 25 + (uIdx % 15));
          const mins = Math.floor((checkOut - checkIn) / 60000);
          attendanceDocs.push({
            employee: usr._id,
            date: ymd,
            checkInTime: checkIn,
            checkOutTime: checkOut,
            workingMinutes: mins,
            status: 'Late',
          });
          return;
        }

        // Standard Present day
        const inMin = 12 + ((dayIndex + uIdx * 5) % 28); // 09:12..09:39
        const outMin = 5 + ((dayIndex * 3 + uIdx * 7) % 35); // 18:05..18:39
        const checkIn = istTimeOnDate(cursor, 9, inMin);
        const checkOut = istTimeOnDate(cursor, 18, outMin);
        const mins = Math.floor((checkOut - checkIn) / 60000);

        attendanceDocs.push({
          employee: usr._id,
          date: ymd,
          checkInTime: checkIn,
          checkOutTime: checkOut,
          workingMinutes: mins,
          status: 'Present',
        });
      });
      dayIndex += 1;
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  await Attendance.insertMany(attendanceDocs);

  // 6. Notifications
  const emp1Approved = createdLeaves.find(
    (l) => l.employee.equals(emp1._id) && l.status === 'Approved'
  );
  const emp1Pending = createdLeaves.find(
    (l) => l.employee.equals(emp1._id) && l.status === 'Pending'
  );
  const emp2Rejected = createdLeaves.find(
    (l) => l.employee.equals(emp2._id) && l.status === 'Rejected'
  );
  const emp3Pending = createdLeaves.find(
    (l) => l.employee.equals(emp3._id) && l.status === 'Pending'
  );

  await Notification.create([
    {
      recipient: emp1._id,
      title: 'Leave Approved',
      message: 'Your Casual Leave request (Nov 5-6, 2026) has been approved.',
      type: 'leave_approved',
      relatedId: emp1Approved?._id,
      relatedModel: 'LeaveRequest',
      isRead: true,
    },
    {
      recipient: emp1._id,
      title: 'Sick Leave Approved',
      message: 'Your Sick Leave request (Nov 18, 2026) has been approved.',
      type: 'leave_approved',
      relatedId: emp1Approved?._id,
      relatedModel: 'LeaveRequest',
      isRead: false,
    },
    {
      recipient: emp2._id,
      title: 'Leave Rejected',
      message: 'Your Casual Leave request has been rejected.',
      type: 'leave_rejected',
      relatedId: emp2Rejected?._id,
      relatedModel: 'LeaveRequest',
      isRead: false,
    },
    {
      recipient: engManager._id,
      title: 'Pending Leave Approval',
      message: `New Earned Leave request from ${emp1.name} requires your approval.`,
      type: 'leave_applied',
      relatedId: emp1Pending?._id,
      relatedModel: 'LeaveRequest',
      isRead: false,
    },
    {
      recipient: engManager._id,
      title: 'Pending Leave Approval',
      message: `New Casual Leave request from ${emp3.name} requires your approval.`,
      type: 'leave_applied',
      relatedId: emp3Pending?._id,
      relatedModel: 'LeaveRequest',
      isRead: false,
    },
  ]);

  const activeUserCount = await User.findActive().countDocuments();

  console.log('\n[SEED] Database seeded successfully!');
  console.log('--------------------------------------------------');
  console.log(
    `Attendance Window: 2026-11-01 -> ${getDateYMDInTimezone(yesterday, 'UTC')} (${dayIndex} working days)`
  );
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
