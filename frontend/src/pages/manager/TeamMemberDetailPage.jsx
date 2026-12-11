import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import ErrorAlert from '../../components/common/ErrorAlert';
import { CardSkeleton, TableSkeleton } from '../../components/common/Skeleton';
import { getEmployeeByIdRequest } from '../../services/employeeService';
import { getAllAttendanceRequest } from '../../services/attendanceService';
import {
  formatAttendanceDate,
  formatMinutesToHours,
  formatTime,
} from '../../utils/formatDate';

const TeamMemberDetailPage = () => {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDetails = async () => {
      setLoading(true);
      setError('');
      try {
        const [empRes, attRes] = await Promise.all([
          getEmployeeByIdRequest(id),
          getAllAttendanceRequest({ employee: id, limit: 8, page: 1 }),
        ]);
        if (!active) return;
        setEmployee(empRes.data);
        setAttendance(attRes.data || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load employee details');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDetails();
    return () => {
      active = false;
    };
  }, [id]);

  const currentYear = new Date().getUTCFullYear();
  const balances = (employee?.leaveBalances || []).filter(
    (b) => !b.year || b.year === currentYear
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/manager/team"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Team Members
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          {employee?.name || 'Employee Details'}
        </h1>
        {employee && (
          <p className="text-sm text-slate-500 mt-0.5">
            {employee.designation || employee.role} · {employee.email}
          </p>
        )}
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <div className="space-y-4">
          <CardSkeleton count={3} />
          <TableSkeleton rows={4} columns={4} />
        </div>
      ) : employee ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-900">
                  Profile
                </span>
                <StatusBadge status={employee.status} />
              </div>
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Department</span>
                  <span className="font-medium text-slate-900">
                    {employee.department?.name || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone</span>
                  <span className="font-medium text-slate-900">
                    {employee.phone || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Joined</span>
                  <span className="font-medium text-slate-900">
                    {formatAttendanceDate(employee.joiningDate)}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Leave Balances ({currentYear})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {balances.map((bal) => {
                  const lt = bal.leaveType;
                  const rem = Math.max(
                    0,
                    (bal.allocated || 0) - (bal.used || 0)
                  );
                  return (
                    <div
                      key={lt?._id || lt?.name}
                      className="rounded-lg border border-slate-200 p-3 text-xs flex justify-between items-center"
                    >
                      <span className="font-medium text-slate-800">
                        {lt?.name}
                      </span>
                      <span className="tabular-nums text-slate-600">
                        {lt?.isPaid === false
                          ? 'Unpaid'
                          : `${rem} / ${bal.allocated} left`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Attendance
              </h2>
            </div>
            {attendance.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No attendance records found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Check-In</th>
                      <th className="px-5 py-3">Check-Out</th>
                      <th className="px-5 py-3">Hours</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendance.map((rec) => (
                      <tr key={rec._id}>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {formatAttendanceDate(rec.date)}
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {formatTime(rec.checkInTime)}
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {formatTime(rec.checkOutTime)}
                        </td>
                        <td className="px-5 py-3 tabular-nums text-slate-700">
                          {rec.checkOutTime
                            ? formatMinutesToHours(rec.workingMinutes)
                            : rec.checkInTime
                            ? 'In Progress'
                            : '-'}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={rec.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};

export default TeamMemberDetailPage;
