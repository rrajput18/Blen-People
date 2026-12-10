import env from '../config/env.js';
import {
  Attendance,
  Department,
  LeaveRequest,
  LeaveType,
  User,
} from '../models/index.js';
import { getTeamEmployeeIds } from '../middleware/rbacMiddleware.js';
import {
  getDateYMDInTimezone,
  getYearFromDate,
} from '../utils/dateUtils.js';

const countWorkingDaysBetween = (startYMD, endYMD) => {
  if (endYMD < startYMD) return 0;
  const start = new Date(`${startYMD}T00:00:00Z`);
  const end = new Date(`${endYMD}T00:00:00Z`);
  let workingDays = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      workingDays += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return workingDays;
};

export const getEmployeeDashboardData = async (currentUser) => {
  const now = new Date();
  const todayYMD = getDateYMDInTimezone(now, env.companyTimezone);
  const monthPrefix = todayYMD.slice(0, 7); // YYYY-MM
  const monthStartYMD = `${monthPrefix}-01`;

  const joiningYMD = currentUser.joiningDate
    ? getDateYMDInTimezone(new Date(currentUser.joiningDate), env.companyTimezone)
    : monthStartYMD;

  const effectiveStartYMD =
    joiningYMD > monthStartYMD ? joiningYMD : monthStartYMD;

  const [todayAttendance, monthAttendance, recentLeaves, pendingLeavesCount, userDoc] =
    await Promise.all([
      Attendance.findOne({ employee: currentUser._id, date: todayYMD }),
      Attendance.find({
        employee: currentUser._id,
        date: { $gte: monthStartYMD, $lte: todayYMD },
      }),
      LeaveRequest.find({ employee: currentUser._id })
        .populate('leaveType', 'name code isPaid')
        .sort({ createdAt: -1 })
        .limit(5),
      LeaveRequest.countDocuments({
        employee: currentUser._id,
        status: 'Pending',
      }),
      User.findById(currentUser._id).populate(
        'leaveBalances.leaveType',
        'name code yearlyLimit isPaid isActive'
      ),
    ]);

  let presentCount = 0;
  let lateCount = 0;
  let halfDayCount = 0;

  for (const rec of monthAttendance) {
    if (rec.status === 'Present') presentCount += 1;
    else if (rec.status === 'Late') lateCount += 1;
    else if (rec.status === 'Half Day') halfDayCount += 1;
  }

  const workingDaysElapsed = Math.max(
    1,
    countWorkingDaysBetween(effectiveStartYMD, todayYMD)
  );
  const attendedEquivalent = presentCount + lateCount + halfDayCount * 0.5;
  const attendancePercentage = Math.min(
    100,
    Math.round((attendedEquivalent / workingDaysElapsed) * 100)
  );

  const currentYear = getYearFromDate(now);
  const leaveBalances = (userDoc?.leaveBalances || []).filter(
    (b) =>
      b.leaveType &&
      b.leaveType.isActive !== false &&
      (!b.year || b.year === currentYear)
  );

  return {
    todayDate: todayYMD,
    timezone: env.companyTimezone,
    shiftRules: {
      shiftStart: `${String(env.shiftStartHour).padStart(2, '0')}:${String(
        env.shiftStartMinute
      ).padStart(2, '0')}`,
      lateGraceMinutes: env.lateGraceMinutes,
      halfDayMaxMinutes: env.halfDayMaxMinutes,
    },
    todayAttendance,
    monthlyAttendance: {
      month: monthPrefix,
      workingDaysElapsed,
      presentCount,
      lateCount,
      halfDayCount,
      attendedDays: monthAttendance.length,
      percentage: attendancePercentage,
    },
    leaveBalances,
    pendingLeavesCount,
    recentLeaveRequests: recentLeaves,
  };
};

export const getManagerDashboardData = async (currentUser) => {
  const now = new Date();
  const todayYMD = getDateYMDInTimezone(now, env.companyTimezone);
  const teamIds = await getTeamEmployeeIds(currentUser._id);

  const [teamMembers, todayAttendances, pendingLeaveRequests, pendingLeavesCount] =
    await Promise.all([
      User.find({ _id: { $in: teamIds } })
        .select('name email designation department status')
        .populate('department', 'name code')
        .sort({ name: 1 })
        .lean(),
      Attendance.find({
        employee: { $in: teamIds },
        date: todayYMD,
      }).lean(),
      LeaveRequest.find({
        employee: { $in: teamIds },
        status: 'Pending',
      })
        .populate('employee', 'name email designation')
        .populate('leaveType', 'name code isPaid')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      LeaveRequest.countDocuments({
        employee: { $in: teamIds },
        status: 'Pending',
      }),
    ]);

  const attMap = new Map(
    todayAttendances.map((a) => [a.employee.toString(), a])
  );

  let presentToday = 0;
  let lateToday = 0;
  let halfDayToday = 0;
  let absentToday = 0;

  const teamAttendanceToday = teamMembers.map((member) => {
    const att = attMap.get(member._id.toString()) || null;
    if (!att) {
      absentToday += 1;
    } else if (att.status === 'Present') {
      presentToday += 1;
    } else if (att.status === 'Late') {
      lateToday += 1;
    } else if (att.status === 'Half Day') {
      halfDayToday += 1;
    } else if (att.status === 'Absent') {
      absentToday += 1;
    }

    return {
      employee: member,
      attendance: att,
      effectiveStatus: att?.status || 'Absent',
    };
  });

  return {
    todayDate: todayYMD,
    summary: {
      totalTeamMembers: teamMembers.length,
      presentToday,
      lateToday,
      halfDayToday,
      absentToday,
      pendingLeaveRequests: pendingLeavesCount,
    },
    teamAttendanceToday,
    pendingLeaves: pendingLeaveRequests,
  };
};

export const getAdminDashboardData = async () => {
  const now = new Date();
  const todayYMD = getDateYMDInTimezone(now, env.companyTimezone);
  const currentYear = getYearFromDate(now);
  const monthPrefix = todayYMD.slice(0, 7);
  const monthStartYMD = `${monthPrefix}-01`;

  const [
    activeEmployeeIds,
    inactiveEmployees,
    todayAttendances,
    pendingLeaves,
    approvedLeaves,
    rejectedLeaves,
    monthlyAttendanceAgg,
    attendanceStatusAgg,
    leaveDistributionAgg,
    departmentEmployeesAgg,
    leaveTypes,
    activeUsersWithBalances,
  ] = await Promise.all([
    User.find({ status: 'active' }).distinct('_id'),
    User.countDocuments({ status: 'inactive' }),
    Attendance.find({ date: todayYMD }).select('employee status').lean(),
    LeaveRequest.countDocuments({ status: 'Pending' }),
    LeaveRequest.countDocuments({ status: 'Approved' }),
    LeaveRequest.countDocuments({ status: 'Rejected' }),
    Attendance.aggregate([
      {
        $match: {
          date: { $gte: `${currentYear}-01-01`, $lte: `${currentYear}-12-31` },
        },
      },
      {
        $group: {
          _id: { $substrBytes: ['$date', 0, 7] },
          present: {
            $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] },
          },
          late: {
            $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] },
          },
          halfDay: {
            $sum: { $cond: [{ $eq: ['$status', 'Half Day'] }, 1, 0] },
          },
          total: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Attendance.aggregate([
      {
        $match: {
          date: { $gte: monthStartYMD, $lte: todayYMD },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
    LeaveRequest.aggregate([
      {
        $lookup: {
          from: 'leavetypes',
          localField: 'leaveType',
          foreignField: '_id',
          as: 'leaveTypeDoc',
        },
      },
      { $unwind: '$leaveTypeDoc' },
      {
        $group: {
          _id: '$leaveTypeDoc.name',
          count: { $sum: 1 },
          totalDays: { $sum: '$totalDays' },
        },
      },
      { $sort: { count: -1 } },
    ]),
    Department.aggregate([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: 'users',
          let: { deptId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$department', '$$deptId'] },
                    { $eq: ['$status', 'active'] },
                  ],
                },
              },
            },
          ],
          as: 'employees',
        },
      },
      {
        $project: {
          _id: 0,
          name: '$name',
          code: '$code',
          employees: { $size: '$employees' },
        },
      },
      { $sort: { employees: -1, name: 1 } },
    ]),
    LeaveType.find({ isActive: true }).lean(),
    User.find({ status: 'active' }).select('leaveBalances').lean(),
  ]);

  const activeSet = new Set(activeEmployeeIds.map((id) => id.toString()));
  const todayCheckedInSet = new Set();

  let presentToday = 0;
  let lateToday = 0;
  let halfDayToday = 0;

  for (const att of todayAttendances) {
    const empId = att.employee.toString();
    if (!activeSet.has(empId)) continue;
    if (att.status !== 'Absent') {
      todayCheckedInSet.add(empId);
    }
    if (att.status === 'Present') presentToday += 1;
    else if (att.status === 'Late') lateToday += 1;
    else if (att.status === 'Half Day') halfDayToday += 1;
  }

  const totalEmployees = activeEmployeeIds.length;
  const absentToday = Math.max(0, totalEmployees - todayCheckedInSet.size);

  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  const monthlyAttendanceChart = monthlyAttendanceAgg.map((row) => {
    const monthIndex = Number(row._id.slice(5, 7)) - 1;
    return {
      month: monthNames[monthIndex] || row._id,
      present: row.present,
      late: row.late,
      halfDay: row.halfDay,
      total: row.total,
    };
  });

  const attendanceStatusChart = attendanceStatusAgg.map((row) => ({
    name: row._id,
    value: row.count,
  }));

  const leaveDistributionChart = leaveDistributionAgg.map((row) => ({
    name: row._id,
    value: row.count,
    days: row.totalDays,
  }));

  // Leave usage chart across active users for currentYear
  const usageMap = new Map();
  for (const lt of leaveTypes) {
    usageMap.set(lt._id.toString(), {
      name: lt.name,
      allocated: 0,
      used: 0,
    });
  }

  for (const u of activeUsersWithBalances) {
    for (const bal of u.leaveBalances || []) {
      if (bal.year && bal.year !== currentYear) continue;
      const entry = usageMap.get(bal.leaveType?.toString());
      if (entry) {
        entry.allocated += bal.allocated || 0;
        entry.used += bal.used || 0;
      }
    }
  }

  const leaveUsageChart = Array.from(usageMap.values());

  return {
    todayDate: todayYMD,
    summary: {
      totalEmployees,
      inactiveEmployees,
      presentToday,
      absentToday,
      lateToday,
      halfDayToday,
      pendingLeaves,
      approvedLeaves,
      rejectedLeaves,
    },
    charts: {
      monthlyAttendance: monthlyAttendanceChart,
      leaveDistribution: leaveDistributionChart,
      attendanceStatus: attendanceStatusChart,
      departmentEmployees: departmentEmployeesAgg,
      leaveUsage: leaveUsageChart,
    },
  };
};
