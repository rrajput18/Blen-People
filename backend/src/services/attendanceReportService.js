import env from '../config/env.js';
import { Attendance, User } from '../models/index.js';
import { createAttendanceWorkbookStream } from '../utils/attendanceExcelExporter.js';
import AppError from '../utils/AppError.js';
import {
  enumerateDatesBetween,
  formatTimeInTimezone,
  formatWorkingHours,
  getDateYMDInTimezone,
  isWeekdayYMD,
} from '../utils/dateUtils.js';
import { buildPaginationMeta, getPaginationParams } from '../utils/paginationUtils.js';

const MAX_REPORT_DAYS = 366;
const EMPLOYEE_BATCH_SIZE = 50;
const DATE_CHUNK_SIZE = 31;

export const formatEmployeeCode = (employeeId) => {
  return `EMP-${employeeId.toString().slice(-6).toUpperCase()}`;
};

const chunkArray = (arr, size) => {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

const formatAttendanceRow = (emp, ymd, dbRecord, timeZone) => {
  const empIdStr = emp._id.toString();
  const departmentName = emp.department?.name || 'Unassigned';
  const designation = emp.designation || '-';

  if (!dbRecord) {
    return {
      rowId: `${empIdStr}_${ymd}`,
      employeeId: empIdStr,
      employeeCode: formatEmployeeCode(empIdStr),
      employeeName: emp.name,
      email: emp.email,
      departmentName,
      designation,
      date: ymd,
      checkInTime: null,
      checkOutTime: null,
      checkInDisplay: 'Not Checked In',
      checkOutDisplay: 'Not Checked In',
      workingMinutes: 0,
      workingHoursDisplay: '0h 0m',
      status: 'Absent',
      isDerivedAbsent: true,
    };
  }

  const checkInDisplay = dbRecord.checkInTime
    ? formatTimeInTimezone(dbRecord.checkInTime, timeZone)
    : 'Not Checked In';

  let checkOutDisplay = 'Not Checked In';
  if (dbRecord.checkOutTime) {
    checkOutDisplay = formatTimeInTimezone(dbRecord.checkOutTime, timeZone);
  } else if (dbRecord.checkInTime) {
    checkOutDisplay = 'Not Checked Out';
  }

  let workingHoursDisplay = '0h 0m';
  if (dbRecord.checkOutTime) {
    workingHoursDisplay = formatWorkingHours(dbRecord.workingMinutes || 0);
  } else if (dbRecord.checkInTime) {
    workingHoursDisplay = 'In Progress';
  }

  return {
    rowId: dbRecord._id.toString(),
    employeeId: empIdStr,
    employeeCode: formatEmployeeCode(empIdStr),
    employeeName: emp.name,
    email: emp.email,
    departmentName,
    designation,
    date: ymd,
    checkInTime: dbRecord.checkInTime || null,
    checkOutTime: dbRecord.checkOutTime || null,
    checkInDisplay,
    checkOutDisplay,
    workingMinutes: dbRecord.workingMinutes || 0,
    workingHoursDisplay,
    status: dbRecord.status,
    isDerivedAbsent: false,
  };
};

const buildFilterLabels = ({
  targetEmployee,
  departmentId,
  teamDepartments,
  statusFilter,
}) => {
  const parts = [];
  if (targetEmployee) {
    parts.push(`Employee: ${targetEmployee.name}`);
  } else {
    parts.push('Employee: All Team Members');
  }

  if (departmentId) {
    const dept = teamDepartments.find((d) => d._id.toString() === departmentId);
    parts.push(`Department: ${dept ? dept.name : 'Filtered'}`);
  } else {
    parts.push('Department: All');
  }

  parts.push(`Status: ${statusFilter || 'All'}`);
  return parts.join(' | ');
};

export const prepareManagerReportContext = async (query = {}, currentUser) => {
  const { startDate, endDate, employeeId, departmentId, status } = query;

  if (!startDate || !endDate) {
    throw new AppError('Start date and end date are required', 400);
  }

  if (endDate < startDate) {
    throw new AppError('End date cannot be earlier than start date', 400);
  }

  const allDates = enumerateDatesBetween(startDate, endDate);
  if (allDates.length > MAX_REPORT_DAYS) {
    throw new AppError(
      `Date range cannot exceed ${MAX_REPORT_DAYS} days per report`,
      400
    );
  }

  const sortBy = query.sortBy === 'employeeName' ? 'employeeName' : 'date';
  const defaultOrder = sortBy === 'employeeName' ? 'asc' : 'desc';
  const sortOrder = ['asc', 'desc'].includes(query.sortOrder)
    ? query.sortOrder
    : defaultOrder;

  const allTeamMembers = await User.find({
    manager: currentUser._id,
    status: 'active',
  })
    .select('_id name email designation department joiningDate')
    .populate('department', 'name code')
    .sort({ name: 1, _id: 1 })
    .lean();

  const teamMemberMap = new Map(
    allTeamMembers.map((emp) => [emp._id.toString(), emp])
  );

  let selectedEmployee = null;
  if (employeeId) {
    selectedEmployee = teamMemberMap.get(employeeId.toString()) || null;
    if (!selectedEmployee) {
      const exists = await User.exists({ _id: employeeId });
      if (!exists) {
        throw new AppError('Employee not found', 404);
      }
      throw new AppError(
        'Access denied: requested employee is not assigned to your team',
        403
      );
    }
  }

  const deptMap = new Map();
  for (const emp of allTeamMembers) {
    if (emp.department && emp.department._id) {
      deptMap.set(emp.department._id.toString(), {
        _id: emp.department._id,
        name: emp.department.name,
        code: emp.department.code,
      });
    }
  }
  const teamDepartments = Array.from(deptMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  const targetEmployees = allTeamMembers.filter((emp) => {
    if (employeeId && emp._id.toString() !== employeeId.toString()) {
      return false;
    }
    if (departmentId) {
      const empDeptId = emp.department?._id?.toString() || '';
      if (empDeptId !== departmentId.toString()) {
        return false;
      }
    }
    return true;
  });

  const timezone = env.companyTimezone;
  const todayYMD = getDateYMDInTimezone(new Date(), timezone);
  const shiftStartLabel = `${String(env.shiftStartHour).padStart(
    2,
    '0'
  )}:${String(env.shiftStartMinute).padStart(2, '0')}`;

  return {
    startDate,
    endDate,
    allDates,
    todayYMD,
    timezone,
    shiftRules: {
      shiftStart: shiftStartLabel,
      lateGraceMinutes: env.lateGraceMinutes,
      halfDayMaxMinutes: env.halfDayMaxMinutes,
    },
    rulesLabel: `${timezone} | Shift ${shiftStartLabel} (+${env.lateGraceMinutes}m grace), Half Day < ${env.halfDayMaxMinutes}m, Mon-Fri working calendar`,
    managerLabel: `${currentUser.name} (${currentUser.email})`,
    filtersLabel: buildFilterLabels({
      targetEmployee: selectedEmployee,
      departmentId: departmentId ? departmentId.toString() : '',
      teamDepartments,
      statusFilter: status || '',
    }),
    sortBy,
    sortOrder,
    statusFilter: status || '',
    allTeamMembers: allTeamMembers.map((emp) => ({
      _id: emp._id,
      employeeCode: formatEmployeeCode(emp._id),
      name: emp.name,
      email: emp.email,
      designation: emp.designation || '-',
      department: emp.department
        ? {
            _id: emp.department._id,
            name: emp.department.name,
            code: emp.department.code,
          }
        : null,
    })),
    teamDepartments,
    targetEmployees: targetEmployees.map((emp) => ({
      ...emp,
      joiningYMD: emp.joiningDate
        ? getDateYMDInTimezone(new Date(emp.joiningDate), timezone)
        : startDate,
    })),
  };
};

const streamManagerReportRows = async (context, onRow) => {
  const {
    startDate,
    endDate,
    allDates,
    todayYMD,
    timezone,
    sortBy,
    sortOrder,
    statusFilter,
    targetEmployees,
  } = context;

  const empStatsMap = new Map(
    targetEmployees.map((emp) => [
      emp._id.toString(),
      {
        employeeId: emp._id.toString(),
        employeeCode: formatEmployeeCode(emp._id),
        employeeName: emp.name,
        email: emp.email,
        departmentName: emp.department?.name || 'Unassigned',
        applicableWorkingDays: 0,
        matchedCount: 0,
        presentCount: 0,
        absentCount: 0,
        lateCount: 0,
        halfDayCount: 0,
      },
    ])
  );

  let totalRecords = 0;
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let halfDayCount = 0;

  const processPair = async (emp, ymd, dbRecord) => {
    const empIdStr = emp._id.toString();
    const stat = empStatsMap.get(empIdStr);
    const empEndYMD = endDate < todayYMD ? endDate : todayYMD;
    const isApplicableWorkingDay =
      ymd >= emp.joiningYMD && ymd <= empEndYMD && isWeekdayYMD(ymd);

    if (!dbRecord && !isApplicableWorkingDay) {
      return;
    }

    stat.applicableWorkingDays += 1;

    const row = formatAttendanceRow(emp, ymd, dbRecord, timezone);
    if (statusFilter && row.status !== statusFilter) {
      return;
    }

    totalRecords += 1;
    stat.matchedCount += 1;
    if (row.status === 'Present') {
      presentCount += 1;
      stat.presentCount += 1;
    } else if (row.status === 'Late') {
      lateCount += 1;
      stat.lateCount += 1;
    } else if (row.status === 'Half Day') {
      halfDayCount += 1;
      stat.halfDayCount += 1;
    } else if (row.status === 'Absent') {
      absentCount += 1;
      stat.absentCount += 1;
    }

    await onRow(row);
  };

  if (targetEmployees.length > 0 && allDates.length > 0) {
    const nameMultiplier = sortBy === 'employeeName' && sortOrder === 'desc' ? -1 : 1;
    const employeesOrdered = [...targetEmployees].sort(
      (a, b) =>
        nameMultiplier * a.name.localeCompare(b.name) ||
        a._id.toString().localeCompare(b._id.toString())
    );
    const datesOrdered =
      sortOrder === 'desc' && sortBy === 'date'
        ? [...allDates].reverse()
        : [...allDates];

    if (sortBy === 'employeeName') {
      const empChunks = chunkArray(employeesOrdered, EMPLOYEE_BATCH_SIZE);
      for (const empChunk of empChunks) {
        const chunkIds = empChunk.map((e) => e._id);
        const dbQuery = {
          employee: { $in: chunkIds },
          date: { $gte: startDate, $lte: endDate },
        };
        const dbRecords = await Attendance.find(dbQuery)
          .select('employee date checkInTime checkOutTime workingMinutes status')
          .lean();

        const dbMap = new Map(
          dbRecords.map((rec) => [`${rec.employee.toString()}|${rec.date}`, rec])
        );

        for (const emp of empChunk) {
          const empIdStr = emp._id.toString();
          for (const ymd of datesOrdered) {
            await processPair(emp, ymd, dbMap.get(`${empIdStr}|${ymd}`) || null);
          }
        }
      }
    } else {
      const empIds = employeesOrdered.map((e) => e._id);
      const dateChunks = chunkArray(datesOrdered, DATE_CHUNK_SIZE);
      for (const dateChunk of dateChunks) {
        const chunkMin =
          dateChunk[0] < dateChunk[dateChunk.length - 1]
            ? dateChunk[0]
            : dateChunk[dateChunk.length - 1];
        const chunkMax =
          dateChunk[0] > dateChunk[dateChunk.length - 1]
            ? dateChunk[0]
            : dateChunk[dateChunk.length - 1];

        const dbRecords = await Attendance.find({
          employee: { $in: empIds },
          date: { $gte: chunkMin, $lte: chunkMax },
        })
          .select('employee date checkInTime checkOutTime workingMinutes status')
          .lean();

        const dbMap = new Map(
          dbRecords.map((rec) => [`${rec.employee.toString()}|${rec.date}`, rec])
        );

        for (const ymd of dateChunk) {
          for (const emp of employeesOrdered) {
            const empIdStr = emp._id.toString();
            await processPair(emp, ymd, dbMap.get(`${empIdStr}|${ymd}`) || null);
          }
        }
      }
    }
  }

  const employeeSummaries = Array.from(empStatsMap.values())
    .filter((stat) => stat.matchedCount > 0)
    .sort((a, b) => a.employeeName.localeCompare(b.employeeName))
    .map((stat) => {
      const weighted =
        stat.presentCount + stat.lateCount + stat.halfDayCount * 0.5;
      const pct =
        stat.applicableWorkingDays > 0
          ? Number(((weighted / stat.applicableWorkingDays) * 100).toFixed(1))
          : 0;
      return {
        ...stat,
        attendancePercentage: pct,
      };
    });

  const applicableWorkingDays = employeeSummaries.reduce(
    (sum, emp) => sum + emp.applicableWorkingDays,
    0
  );
  const totalWeighted = presentCount + lateCount + halfDayCount * 0.5;
  const attendancePercentage =
    applicableWorkingDays > 0
      ? Number(((totalWeighted / applicableWorkingDays) * 100).toFixed(1))
      : 0;

  return {
    startDate,
    endDate,
    timezone,
    totalEmployeesIncluded: employeeSummaries.length,
    totalRecords,
    applicableWorkingDays,
    presentCount,
    absentCount,
    lateCount,
    halfDayCount,
    attendancePercentage,
    formulaDescription:
      'Attendance % = ((Present + Late + 0.5 * Half Day) / Applicable Working Days) * 100 (Mon-Fri elapsed working days from joining date through today)',
    employeeSummaries,
  };
};

export const getManagerAttendanceReportPreview = async (
  query = {},
  currentUser
) => {
  const context = await prepareManagerReportContext(query, currentUser);
  const { page, limit, skip } = getPaginationParams(query);
  const pagedRecords = [];
  let rowIndex = 0;

  const summary = await streamManagerReportRows(context, (row) => {
    if (rowIndex >= skip && rowIndex < skip + limit) {
      pagedRecords.push(row);
    }
    rowIndex += 1;
  });

  return {
    records: pagedRecords,
    summary,
    filters: {
      teamEmployees: context.allTeamMembers,
      teamDepartments: context.teamDepartments,
    },
    pagination: buildPaginationMeta(page, limit, summary.totalRecords),
  };
};

export const streamManagerAttendanceExcel = async (
  query = {},
  currentUser,
  res
) => {
  const context = await prepareManagerReportContext(query, currentUser);
  const filename = `BLEN_Attendance_Report_${context.startDate}_to_${context.endDate}.xlsx`;

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');

  const exporter = createAttendanceWorkbookStream(res, {
    startDate: context.startDate,
    endDate: context.endDate,
    timezone: context.timezone,
    filtersLabel: context.filtersLabel,
    managerLabel: context.managerLabel,
    rulesLabel: context.rulesLabel,
  });

  const summary = await streamManagerReportRows(context, (row) => {
    exporter.writeRecord(row);
  });

  await exporter.finalize(summary);
};
