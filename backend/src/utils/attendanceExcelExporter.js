import ExcelJS from 'exceljs';
import { formatDateTimeInTimezone } from './dateUtils.js';

const STATUS_STYLE_MAP = {
  Present: {
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } },
    font: { color: { argb: 'FF047857' }, bold: true, size: 10 },
  },
  Absent: {
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } },
    font: { color: { argb: 'FFB91C1C' }, bold: true, size: 10 },
  },
  Late: {
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFBEB' } },
    font: { color: { argb: 'FFB45309' }, bold: true, size: 10 },
  },
  'Half Day': {
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } },
    font: { color: { argb: 'FF1D4ED8' }, bold: true, size: 10 },
  },
};

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
};

const HEADER_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF1F5F9' },
};

const TITLE_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1E293B' },
};

const SECTION_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFEEF2FF' },
};

const applyBannerRow = (ws, rowValues, mergeRange, height = 28) => {
  const row = ws.addRow(rowValues);
  ws.mergeCells(mergeRange);
  row.height = height;
  const firstCell = row.getCell(1);
  firstCell.fill = TITLE_FILL;
  firstCell.font = {
    name: 'Calibri',
    size: 13,
    bold: true,
    color: { argb: 'FFFFFFFF' },
  };
  firstCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  row.commit();
};

const applyMetaRow = (ws, pairs) => {
  const row = ws.addRow(pairs.values);
  for (const merge of pairs.merges || []) {
    ws.mergeCells(merge);
  }
  row.height = 20;
  for (const colIdx of pairs.labelCols || []) {
    const c = row.getCell(colIdx);
    c.font = { size: 10, bold: true, color: { argb: 'FF334155' } };
    c.alignment = { vertical: 'middle', horizontal: 'left' };
  }
  for (const colIdx of pairs.valueCols || []) {
    const c = row.getCell(colIdx);
    c.font = { size: 10, color: { argb: 'FF0F172A' } };
    c.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  }
  row.commit();
};

const styleTableHeaderRow = (row, colCount) => {
  row.height = 24;
  for (let col = 1; col <= colCount; col += 1) {
    const cell = row.getCell(col);
    cell.fill = HEADER_FILL;
    cell.font = { size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      bottom: { style: 'medium', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  }
  row.commit();
};

const writeAttendanceDetailRow = (ws, record, rowIndex) => {
  const dateObj = new Date(`${record.date}T00:00:00Z`);
  const row = ws.addRow([
    record.employeeCode,
    record.employeeName,
    record.email,
    record.departmentName,
    record.designation,
    dateObj,
    record.checkInDisplay,
    record.checkOutDisplay,
    record.workingHoursDisplay,
    record.status,
  ]);

  row.height = 20;
  const zebraFill =
    rowIndex % 2 === 1
      ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFBFD' } }
      : null;

  for (let col = 1; col <= 10; col += 1) {
    const cell = row.getCell(col);
    cell.font = { size: 10, color: { argb: 'FF1E293B' } };
    cell.border = THIN_BORDER;
    cell.alignment = {
      vertical: 'middle',
      horizontal: [6, 7, 8, 9, 10].includes(col) ? 'center' : 'left',
    };
    if (zebraFill && col !== 10) {
      cell.fill = zebraFill;
    }
  }

  const dateCell = row.getCell(6);
  dateCell.numFmt = 'yyyy-mm-dd';

  const statusCell = row.getCell(10);
  const statusStyle = STATUS_STYLE_MAP[record.status];
  if (statusStyle) {
    statusCell.fill = statusStyle.fill;
    statusCell.font = statusStyle.font;
  }

  row.commit();
};

const writeAttendanceSummaryWorksheet = (wb, meta, summary) => {
  const ws = wb.addWorksheet('Attendance Summary', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  ws.columns = [
    { key: 'colA', width: 28 },
    { key: 'colB', width: 24 },
    { key: 'colC', width: 28 },
    { key: 'colD', width: 20 },
    { key: 'colE', width: 22 },
    { key: 'colF', width: 13 },
    { key: 'colG', width: 13 },
    { key: 'colH', width: 13 },
    { key: 'colI', width: 13 },
    { key: 'colJ', width: 16 },
  ];

  // Row 1: Title
  applyBannerRow(
    ws,
    ['BLEN People - Attendance Summary & Analytics'],
    'A1:J1',
    28
  );

  // Rows 2-5: Report Metadata & Methodology
  applyMetaRow(ws, {
    values: ['Selected Date Range', `${meta.startDate} to ${meta.endDate}`],
    merges: ['B2:E2'],
    labelCols: [1],
    valueCols: [2],
  });
  applyMetaRow(ws, {
    values: ['Company Timezone & Rules', meta.rulesLabel],
    merges: ['B3:J3'],
    labelCols: [1],
    valueCols: [2],
  });
  applyMetaRow(ws, {
    values: ['Applied Filters', meta.filtersLabel],
    merges: ['B4:J4'],
    labelCols: [1],
    valueCols: [2],
  });
  applyMetaRow(ws, {
    values: ['Attendance % Calculation', summary.formulaDescription],
    merges: ['B5:J5'],
    labelCols: [1],
    valueCols: [2],
  });

  ws.addRow([]).commit(); // Row 6 spacer

  // Row 7: Overview section banner
  const overviewBanner = ws.addRow(['Team Attendance Overview']);
  ws.mergeCells('A7:C7');
  overviewBanner.height = 22;
  overviewBanner.getCell(1).fill = SECTION_FILL;
  overviewBanner.getCell(1).font = {
    size: 11,
    bold: true,
    color: { argb: 'FF312E81' },
  };
  overviewBanner.getCell(1).alignment = { vertical: 'middle', indent: 1 };
  overviewBanner.commit();

  // Row 8: Overview header
  const ovHdr = ws.addRow(['Metric', 'Value', 'Notes / Definition']);
  ovHdr.height = 22;
  for (let col = 1; col <= 3; col += 1) {
    const c = ovHdr.getCell(col);
    c.fill = HEADER_FILL;
    c.font = { size: 10, bold: true, color: { argb: 'FF0F172A' } };
    c.border = THIN_BORDER;
    c.alignment = { vertical: 'middle', horizontal: col === 2 ? 'right' : 'left' };
  }
  ovHdr.commit();

  const hasDetailRows = summary.totalRecords > 0;
  const lastDetailRow = 5 + summary.totalRecords;
  const statusRange = `'Attendance Details'!$J$6:$J$${lastDetailRow}`;
  const idRange = `'Attendance Details'!$A$6:$A$${lastDetailRow}`;

  const weightedAttended = Number(
    (
      summary.presentCount +
      summary.lateCount +
      summary.halfDayCount * 0.5
    ).toFixed(1)
  );
  const pctDecimal =
    summary.applicableWorkingDays > 0
      ? Number((weightedAttended / summary.applicableWorkingDays).toFixed(4))
      : 0;

  // Rows 9..17 (exact row numbers used cleanly in formulas below)
  const metricRows = [
    [
      'Total Employees Included',
      summary.totalEmployeesIncluded,
      'Distinct team employees included in the filtered report',
      '0',
    ],
    [
      'Total Attendance Records',
      hasDetailRows
        ? { formula: `COUNTA(${idRange})`, result: summary.totalRecords }
        : 0,
      'Total rows listed in Attendance Details',
      '0',
    ],
    [
      'Applicable Working Days (Denominator)',
      summary.applicableWorkingDays,
      'Mon-Fri elapsed working days in scope (from joining date through today)',
      '0',
    ],
    [
      'Present Count',
      hasDetailRows
        ? { formula: `COUNTIF(${statusRange},"Present")`, result: summary.presentCount }
        : 0,
      'Check-ins within shift start + grace window (weight: 1.0)',
      '0',
    ],
    [
      'Late Count',
      hasDetailRows
        ? { formula: `COUNTIF(${statusRange},"Late")`, result: summary.lateCount }
        : 0,
      'Check-ins after shift grace window (weight: 1.0)',
      '0',
    ],
    [
      'Half Day Count',
      hasDetailRows
        ? { formula: `COUNTIF(${statusRange},"Half Day")`, result: summary.halfDayCount }
        : 0,
      'Working duration below minimum full-day threshold (weight: 0.5)',
      '0',
    ],
    [
      'Absent Count',
      hasDetailRows
        ? { formula: `COUNTIF(${statusRange},"Absent")`, result: summary.absentCount }
        : 0,
      'Recorded absences + elapsed working days with no check-in (weight: 0.0)',
      '0',
    ],
    [
      'Weighted Attended Days',
      { formula: 'B12+B13+(0.5*B14)', result: weightedAttended },
      'Present + Late + (0.5 * Half Day)',
      '0.0',
    ],
    [
      'Attendance Percentage',
      {
        formula: 'IF(B11=0,0,B16/B11)',
        result: pctDecimal,
      },
      'Weighted Attended Days / Applicable Working Days',
      '0.0%',
    ],
  ];

  metricRows.forEach(([label, val, note, numFmt], idx) => {
    const r = ws.addRow([label, val, note]);
    r.height = 20;
    const isHighlight = idx === metricRows.length - 1;
    for (let col = 1; col <= 3; col += 1) {
      const c = r.getCell(col);
      c.border = THIN_BORDER;
      c.font = {
        size: 10,
        bold: col === 1 || isHighlight,
        color: { argb: isHighlight ? 'FF312E81' : 'FF1E293B' },
      };
      c.alignment = {
        vertical: 'middle',
        horizontal: col === 2 ? 'right' : 'left',
      };
      if (isHighlight) {
        c.fill = SECTION_FILL;
      }
    }
    r.getCell(2).numFmt = numFmt;
    r.commit();
  });

  ws.addRow([]).commit(); // Row 18 spacer

  // Row 19: Employee-wise section banner
  const empBanner = ws.addRow(['Employee-Wise Attendance Summary']);
  ws.mergeCells('A19:J19');
  empBanner.height = 22;
  empBanner.getCell(1).fill = SECTION_FILL;
  empBanner.getCell(1).font = {
    size: 11,
    bold: true,
    color: { argb: 'FF312E81' },
  };
  empBanner.getCell(1).alignment = { vertical: 'middle', indent: 1 };
  empBanner.commit();

  // Row 20: Employee-wise header
  const empHdr = ws.addRow([
    'Employee ID',
    'Employee Name',
    'Email',
    'Department',
    'Applicable Working Days',
    'Present',
    'Late',
    'Half Day',
    'Absent',
    'Attendance %',
  ]);
  styleTableHeaderRow(empHdr, 10);
  // Align numeric header columns right
  for (let col = 5; col <= 10; col += 1) {
    empHdr.getCell(col).alignment = { vertical: 'middle', horizontal: 'right' };
  }

  const empSummaries = summary.employeeSummaries || [];
  if (empSummaries.length === 0) {
    const emptyRow = ws.addRow(['No employee attendance data matched the selected filters.']);
    ws.mergeCells('A21:J21');
    emptyRow.height = 22;
    emptyRow.getCell(1).font = { size: 10, italic: true, color: { argb: 'FF64748B' } };
    emptyRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    emptyRow.commit();
  } else {
    const firstEmpRow = 21;
    empSummaries.forEach((emp, idx) => {
      const excelRowNum = firstEmpRow + idx;
      const empDecimal =
        emp.applicableWorkingDays > 0
          ? Number(
              (
                (emp.presentCount + emp.lateCount + emp.halfDayCount * 0.5) /
                emp.applicableWorkingDays
              ).toFixed(4)
            )
          : 0;

      const r = ws.addRow([
        emp.employeeCode,
        emp.employeeName,
        emp.email,
        emp.departmentName,
        emp.applicableWorkingDays,
        emp.presentCount,
        emp.lateCount,
        emp.halfDayCount,
        emp.absentCount,
        {
          formula: `IF(E${excelRowNum}=0,0,(F${excelRowNum}+G${excelRowNum}+(0.5*H${excelRowNum}))/E${excelRowNum})`,
          result: empDecimal,
        },
      ]);
      r.height = 20;
      for (let col = 1; col <= 10; col += 1) {
        const c = r.getCell(col);
        c.border = THIN_BORDER;
        c.font = { size: 10, color: { argb: 'FF1E293B' } };
        c.alignment = {
          vertical: 'middle',
          horizontal: col >= 5 ? 'right' : 'left',
        };
      }
      for (let col = 5; col <= 9; col += 1) {
        r.getCell(col).numFmt = '0';
      }
      r.getCell(10).numFmt = '0.0%';
      r.commit();
    });

    const lastEmpRow = firstEmpRow + empSummaries.length - 1;
    const totalRowNum = lastEmpRow + 1;
    const totalRow = ws.addRow([
      'Total',
      `${empSummaries.length} Employee(s)`,
      '-',
      '-',
      { formula: `SUM(E${firstEmpRow}:E${lastEmpRow})`, result: summary.applicableWorkingDays },
      { formula: `SUM(F${firstEmpRow}:F${lastEmpRow})`, result: summary.presentCount },
      { formula: `SUM(G${firstEmpRow}:G${lastEmpRow})`, result: summary.lateCount },
      { formula: `SUM(H${firstEmpRow}:H${lastEmpRow})`, result: summary.halfDayCount },
      { formula: `SUM(I${firstEmpRow}:I${lastEmpRow})`, result: summary.absentCount },
      {
        formula: `IF(E${totalRowNum}=0,0,(F${totalRowNum}+G${totalRowNum}+(0.5*H${totalRowNum}))/E${totalRowNum})`,
        result: pctDecimal,
      },
    ]);
    totalRow.height = 22;
    for (let col = 1; col <= 10; col += 1) {
      const c = totalRow.getCell(col);
      c.fill = HEADER_FILL;
      c.border = THIN_BORDER;
      c.font = { size: 10, bold: true, color: { argb: 'FF0F172A' } };
      c.alignment = {
        vertical: 'middle',
        horizontal: col >= 5 ? 'right' : 'left',
      };
    }
    for (let col = 5; col <= 9; col += 1) {
      totalRow.getCell(col).numFmt = '0';
    }
    totalRow.getCell(10).numFmt = '0.0%';
    totalRow.commit();
  }

  ws.commit();
};

export const createAttendanceWorkbookStream = (outputStream, meta) => {
  const wb = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: outputStream,
    useStyles: true,
    useSharedStrings: false,
  });

  const ws1 = wb.addWorksheet('Attendance Details', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  ws1.columns = [
    { key: 'employeeCode', width: 15 },
    { key: 'employeeName', width: 22 },
    { key: 'email', width: 28 },
    { key: 'departmentName', width: 20 },
    { key: 'designation', width: 22 },
    { key: 'date', width: 16 },
    { key: 'checkInDisplay', width: 17 },
    { key: 'checkOutDisplay', width: 17 },
    { key: 'workingHoursDisplay', width: 15 },
    { key: 'status', width: 16 },
  ];

  // Row 1: Title
  applyBannerRow(
    ws1,
    ['BLEN People - Team Attendance Details Report'],
    'A1:J1',
    28
  );

  // Row 2: Date Range & Filters
  applyMetaRow(ws1, {
    values: [
      'Report Date Range:',
      `${meta.startDate} to ${meta.endDate} (${meta.timezone})`,
      null,
      null,
      null,
      'Applied Filters:',
      meta.filtersLabel,
    ],
    merges: ['B2:E2', 'G2:J2'],
    labelCols: [1, 6],
    valueCols: [2, 7],
  });

  // Row 3: Generated Timestamp & Manager
  applyMetaRow(ws1, {
    values: [
      'Generated At:',
      formatDateTimeInTimezone(new Date(), meta.timezone),
      null,
      null,
      null,
      'Generated By:',
      meta.managerLabel,
    ],
    merges: ['B3:E3', 'G3:J3'],
    labelCols: [1, 6],
    valueCols: [2, 7],
  });

  // Row 4: Spacer
  const spacer = ws1.addRow([]);
  spacer.height = 8;
  spacer.commit();

  // Row 5: Table Header
  const headerRow = ws1.addRow([
    'Employee ID',
    'Employee Name',
    'Email',
    'Department',
    'Designation',
    'Attendance Date',
    'Check-in Time',
    'Check-out Time',
    'Working Hours',
    'Attendance Status',
  ]);
  styleTableHeaderRow(headerRow, 10);
  for (let col = 6; col <= 10; col += 1) {
    headerRow.getCell(col).alignment = { vertical: 'middle', horizontal: 'center' };
  }
  ws1.autoFilter = 'A5:J5';

  let writtenRows = 0;

  return {
    writeRecord(record) {
      writeAttendanceDetailRow(ws1, record, writtenRows);
      writtenRows += 1;
    },
    async finalize(summary) {
      if (writtenRows === 0) {
        const emptyRow = ws1.addRow([
          'No attendance records matched the selected date range and filters.',
        ]);
        ws1.mergeCells('A6:J6');
        emptyRow.height = 24;
        emptyRow.getCell(1).font = {
          size: 10,
          italic: true,
          color: { argb: 'FF64748B' },
        };
        emptyRow.getCell(1).alignment = {
          vertical: 'middle',
          horizontal: 'center',
        };
        emptyRow.commit();
      }
      ws1.commit();
      writeAttendanceSummaryWorksheet(wb, meta, summary);
      await wb.commit();
    },
  };
};
