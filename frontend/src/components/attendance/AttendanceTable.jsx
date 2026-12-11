import StatusBadge from '../common/StatusBadge';
import DataTable from '../common/DataTable';
import {
  formatAttendanceDate,
  formatMinutesToHours,
  formatTime,
} from '../../utils/formatDate';

const AttendanceTable = ({
  records = [],
  pagination,
  loading,
  error,
  onPageChange,
  showEmployeeColumn = false,
}) => {
  const columns = [
    ...(showEmployeeColumn
      ? [
          {
            key: 'employee',
            header: 'Employee',
            render: (row) => (
              <div>
                <div className="font-medium text-slate-900">
                  {row.employee?.name || '-'}
                </div>
                <div className="text-xs text-slate-500">
                  {row.employee?.email || ''}
                </div>
              </div>
            ),
          },
          {
            key: 'department',
            header: 'Department',
            render: (row) => (
              <span className="text-xs text-slate-600">
                {row.employee?.department?.name || '-'}
              </span>
            ),
          },
        ]
      : []),
    {
      key: 'date',
      header: 'Date',
      cellClassName: 'font-medium text-slate-900 whitespace-nowrap',
      render: (row) => formatAttendanceDate(row.date),
    },
    {
      key: 'checkInTime',
      header: 'Check-In',
      cellClassName: 'text-slate-700 whitespace-nowrap tabular-nums text-xs',
      render: (row) => formatTime(row.checkInTime),
    },
    {
      key: 'checkOutTime',
      header: 'Check-Out',
      cellClassName: 'text-slate-700 whitespace-nowrap tabular-nums text-xs',
      render: (row) =>
        row.checkOutTime ? (
          formatTime(row.checkOutTime)
        ) : row.checkInTime ? (
          <span className="text-slate-400">Active shift</span>
        ) : (
          <span className="text-slate-400">-</span>
        ),
    },
    {
      key: 'workingMinutes',
      header: 'Working Hours',
      cellClassName: 'text-slate-800 font-medium whitespace-nowrap tabular-nums text-xs',
      render: (row) =>
        row.checkOutTime
          ? row.workingHoursFormatted || formatMinutesToHours(row.workingMinutes)
          : row.checkInTime
          ? 'In Progress'
          : '-',
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={records}
      loading={loading}
      error={error}
      pagination={pagination}
      onPageChange={onPageChange}
      emptyTitle="No attendance records found"
      emptyDescription="No check-ins match your selected filters."
    />
  );
};

export default AttendanceTable;
