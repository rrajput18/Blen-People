import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  FileClock,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import ErrorAlert from '../../components/common/ErrorAlert';
import { CardSkeleton, TableSkeleton } from '../../components/common/Skeleton';
import LeaveReviewModal from '../../components/leave/LeaveReviewModal';
import { getManagerDashboardRequest } from '../../services/dashboardService';
import { formatAttendanceDate, formatTime } from '../../utils/formatDate';

const ManagerDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewState, setReviewState] = useState({
    open: false,
    leave: null,
    actionType: 'approve',
  });

  const fetchDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await getManagerDashboardRequest();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load manager dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Team Overview
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {data?.todayDate
            ? `Real-time attendance and leave approvals for ${formatAttendanceDate(
                data.todayDate
              )}`
            : 'Monitor team attendance and review pending leave requests.'}
        </p>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <MetricCard
            label="Team Members"
            value={summary?.totalTeamMembers ?? 0}
            caption="Active direct reports"
            icon={Users}
            accent="indigo"
          />
          <MetricCard
            label="Present Today"
            value={summary?.presentToday ?? 0}
            caption="Checked in on time"
            icon={UserCheck}
            accent="emerald"
          />
          <MetricCard
            label="Late Today"
            value={summary?.lateToday ?? 0}
            caption="Checked in after grace"
            icon={Clock}
            accent="amber"
          />
          <MetricCard
            label="Absent Today"
            value={summary?.absentToday ?? 0}
            caption="Not checked in yet"
            icon={AlertCircle}
            accent="rose"
          />
          <MetricCard
            label="Pending Leaves"
            value={summary?.pendingLeaveRequests ?? 0}
            caption="Awaiting your action"
            icon={FileClock}
            accent={summary?.pendingLeaveRequests > 0 ? 'amber' : 'slate'}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Today's Team Attendance */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Today&apos;s Team Attendance
            </h2>
            <Link
              to="/manager/attendance"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View logs
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} columns={3} />
          ) : !data?.teamAttendanceToday?.length ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No active team members assigned yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.teamAttendanceToday.map((item) => (
                <div
                  key={item.employee._id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/manager/team/${item.employee._id}`}
                      className="text-sm font-medium text-slate-900 hover:text-indigo-600 truncate block"
                    >
                      {item.employee.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {item.attendance?.checkInTime
                        ? `In: ${formatTime(item.attendance.checkInTime)}`
                        : 'No check-in today'}
                    </p>
                  </div>
                  <StatusBadge status={item.effectiveStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Approvals */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Pending Leave Approvals
            </h2>
            <Link
              to="/manager/leaves"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Manage all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} columns={3} />
          ) : !data?.pendingLeaves?.length ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No pending leave requests from your team.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.pendingLeaves.map((leave) => (
                <div
                  key={leave._id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {leave.employee?.name} ·{' '}
                      <span className="text-slate-600 font-normal">
                        {leave.leaveType?.name} ({leave.totalDays}d)
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {formatAttendanceDate(leave.startDate)} →{' '}
                      {formatAttendanceDate(leave.endDate)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setReviewState({
                          open: true,
                          leave,
                          actionType: 'approve',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setReviewState({
                          open: true,
                          leave,
                          actionType: 'reject',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <LeaveReviewModal
        isOpen={reviewState.open}
        onClose={() =>
          setReviewState({ open: false, leave: null, actionType: 'approve' })
        }
        onSuccess={fetchDashboard}
        leave={reviewState.leave}
        actionType={reviewState.actionType}
      />
    </div>
  );
};

export default ManagerDashboard;
