import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  Clock,
  FileClock,
  Percent,
  Plus,
} from 'lucide-react';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { CardSkeleton, TableSkeleton } from '../../components/common/Skeleton';
import CheckInOutCard from '../../components/attendance/CheckInOutCard';
import { getEmployeeDashboardRequest } from '../../services/dashboardService';
import useAuth from '../../hooks/useAuth';
import {
  formatAttendanceDate,
  formatMinutesToHours,
  formatTime,
} from '../../utils/formatDate';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await getEmployeeDashboardRequest();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const todayRec = data?.todayAttendance;
  const monthly = data?.monthlyAttendance;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Good day, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data?.todayDate
              ? formatAttendanceDate(data.todayDate)
              : 'Your attendance and leave summary'}
          </p>
        </div>

        <Link to="/leaves/apply">
          <Button size="md">
            <Plus className="h-4 w-4" />
            Apply for Leave
          </Button>
        </Link>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Today's Status"
            value={todayRec?.status || 'Not Checked In'}
            caption={
              todayRec?.checkInTime
                ? `In at ${formatTime(todayRec.checkInTime)}`
                : 'No check-in recorded yet'
            }
            icon={CalendarCheck2}
            accent={todayRec ? 'emerald' : 'slate'}
          />
          <MetricCard
            label="Today's Working Hours"
            value={
              todayRec?.checkOutTime
                ? formatMinutesToHours(todayRec.workingMinutes)
                : todayRec?.checkInTime
                ? 'In Progress'
                : '0h 0m'
            }
            caption={
              todayRec?.checkOutTime
                ? `Out at ${formatTime(todayRec.checkOutTime)}`
                : 'Calculated on check-out'
            }
            icon={Clock}
            accent="indigo"
          />
          <MetricCard
            label="Monthly Attendance"
            value={`${monthly?.percentage ?? 0}%`}
            caption={`${monthly?.attendedDays ?? 0} of ${monthly?.workingDaysElapsed ?? 0} working days`}
            icon={Percent}
            accent="emerald"
          />
          <MetricCard
            label="Pending Leave Requests"
            value={data?.pendingLeavesCount ?? 0}
            caption="Awaiting manager review"
            icon={FileClock}
            accent={data?.pendingLeavesCount > 0 ? 'amber' : 'slate'}
          />
        </div>
      )}

      <CheckInOutCard
        onAttendanceUpdated={fetchDashboard}
        externalLoading={loading}
        externalTodayData={
          data
            ? {
                date: data.todayDate,
                timezone: data.timezone,
                shiftRules: data.shiftRules,
                record: data.todayAttendance,
              }
            : null
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Leave Requests */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Leave Requests
            </h2>
            <Link
              to="/leaves"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} columns={4} />
          ) : !data?.recentLeaveRequests?.length ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No leave requests submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentLeaveRequests.map((leave) => (
                <div
                  key={leave._id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {leave.leaveType?.name || 'Leave'} · {leave.totalDays}d
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {formatAttendanceDate(leave.startDate)} →{' '}
                      {formatAttendanceDate(leave.endDate)}
                    </p>
                  </div>
                  <StatusBadge status={leave.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Leave Balances */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Leave Balance
            </h2>
            <Link
              to="/leaves/balance"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="p-5 space-y-4">
            {(data?.leaveBalances || []).map((bal) => {
              const lt = bal.leaveType;
              const isPaid = lt?.isPaid !== false;
              const allocated = bal.allocated || 0;
              const used = bal.used || 0;
              const remaining = Math.max(0, allocated - used);
              const pct =
                isPaid && allocated > 0
                  ? Math.min(100, Math.round((used / allocated) * 100))
                  : 0;

              return (
                <div key={lt?._id || lt?.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {lt?.name}
                    </span>
                    <span className="text-slate-600 tabular-nums">
                      {isPaid ? `${remaining} / ${allocated} left` : 'Unpaid'}
                    </span>
                  </div>
                  {isPaid && (
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
