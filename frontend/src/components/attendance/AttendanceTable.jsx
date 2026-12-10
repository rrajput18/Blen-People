import StatusBadge from '../common/StatusBadge';
import Loader from '../common/Loader';
import EmptyState from '../common/EmptyState';
import ErrorAlert from '../common/ErrorAlert';
import Pagination from '../common/Pagination';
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
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {error && (
        <div className="p-4">
          <ErrorAlert message={error} />
        </div>
      )}

      {loading ? (
        <Loader label="Loading attendance records..." />
      ) : records.length === 0 ? (
        <EmptyState
          title="No attendance records found"
          description="No check-ins match your selected filters."
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  {showEmployeeColumn && (
                    <th className="px-5 py-3.5">Employee</th>
                  )}
                  {showEmployeeColumn && (
                    <th className="px-5 py-3.5">Department</th>
                  )}
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Check-In</th>
                  <th className="px-5 py-3.5">Check-Out</th>
                  <th className="px-5 py-3.5">Working Hours</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {records.map((row) => (
                  <tr
                    key={row._id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    {showEmployeeColumn && (
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">
                          {row.employee?.name || '—'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.employee?.email || ''}
                        </div>
                      </td>
                    )}
                    {showEmployeeColumn && (
                      <td className="px-5 py-3.5 text-slate-600">
                        {row.employee?.department?.name || '—'}
                      </td>
                    )}
                    <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                      {formatAttendanceDate(row.date)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                      {formatTime(row.checkInTime)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                      {row.checkOutTime ? (
                        formatTime(row.checkOutTime)
                      ) : (
                        <span className="text-xs text-slate-400">
                          Not checked out
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 font-medium whitespace-nowrap">
                      {row.checkOutTime
                        ? row.workingHoursFormatted ||
                          formatMinutesToHours(row.workingMinutes)
                        : row.checkInTime
                        ? 'In Progress'
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={onPageChange} />
        </>
      )}
    </div>
  );
};

export default AttendanceTable;
