import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  FileClock,
  Percent,
  Plus,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { CardSkeleton, TableSkeleton } from '../../components/common/Skeleton';
import CheckInOutCard from '../../components/attendance/CheckInOutCard';
import { getEmployeeDashboardRequest } from '../../services/dashboardService';
import useAuth from '../../hooks/useAuth';
import { formatAttendanceDate } from '../../utils/formatDate';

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

  const monthly = data?.monthlyAttendance;
  const totalPaidAvailable = (data?.leaveBalances || []).reduce((sum, bal) => {
    if (bal.leaveType?.isPaid === false) return sum;
    return sum + Math.max(0, (bal.allocated || 0) - (bal.used || 0));
  }, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good day, ${user?.name?.split(' ')[0] || 'there'}`}
        subtitle={
          data?.todayDate
            ? `${formatAttendanceDate(data.todayDate)} · Personal attendance & time-off overview`
            : 'Personal attendance and time-off overview'
        }
        actions={
          <Link to="/leaves/apply">
            <Button size="md">
              <Plus className="h-4 w-4" />
              Apply for Leave
            </Button>
          </Link>
        }
      />

      {error && <ErrorAlert message={error} />}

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

      {loading ? (
        <CardSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard
            label="Monthly Attendance"
            value={`${monthly?.percentage ?? 0}%`}
            caption={`${monthly?.attendedDays ?? 0} of ${monthly?.workingDaysElapsed ?? 0} working days`}
            icon={Percent}
            accent="indigo"
          />
          <MetricCard
            label="Paid Leave Available"
            value={`${totalPaidAvailable}d`}
            caption="Combined remaining paid balance"
            icon={CalendarCheck2}
            accent="emerald"
          />
          <MetricCard
            label="Pending Requests"
            value={data?.pendingLeavesCount ?? 0}
            caption="Awaiting manager review"
            icon={FileClock}
            accent={data?.pendingLeavesCount > 0 ? 'amber' : 'slate'}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {leave.leaveType?.name || 'Leave'}{' '}
                      <span className="text-slate-400 font-normal">·</span>{' '}
                      <span className="tabular-nums text-slate-600 font-normal">
                        {leave.totalDays}d
                      </span>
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

        <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Leave Balance
            </h2>
            <Link
              to="/leaves/balance"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Ledger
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
                  ? Math.min(100, Math.round((remaining / allocated) * 100))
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
                        className="h-full rounded-full bg-indigo-600 transition-all"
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
