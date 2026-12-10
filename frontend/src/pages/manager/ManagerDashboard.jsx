import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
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

  const stats = [
    { label: 'Team Size', value: summary?.totalTeamMembers ?? 0, tone: 'text-slate-900' },
    { label: 'Present Today', value: summary?.presentToday ?? 0, tone: 'text-emerald-700' },
    { label: 'Late Today', value: summary?.lateToday ?? 0, tone: 'text-amber-700' },
    { label: 'Absent Today', value: summary?.absentToday ?? 0, tone: 'text-rose-700' },
    { label: 'Pending Approvals', value: summary?.pendingLeaveRequests ?? 0, tone: 'text-indigo-700' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manager Operations"
        subtitle={
          data?.todayDate
            ? `${formatAttendanceDate(data.todayDate)} · Team presence and approval queue`
            : 'Team presence and approval queue'
        }
        actions={
          <Link to="/manager/team">
            <Button variant="secondary" size="md">
              Team Directory
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        }
      />

      {error && <ErrorAlert message={error} />}

      {/* Segmented Team Summary Strip */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          {stats.map((item) => (
            <div key={item.label} className="px-4 py-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {item.label}
              </p>
              <p className={`mt-1 text-2xl font-semibold tabular-nums ${item.tone}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Asymmetric 12-Col Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Pending Leave Approvals Queue (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pending Approval Queue
              </h2>
              <p className="text-xs text-slate-500">
                Review and respond to direct-report requests
              </p>
            </div>
            <Link
              to="/manager/leaves"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              All requests
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} columns={3} />
          ) : !data?.pendingLeaves?.length ? (
            <div className="p-8 text-center text-xs text-slate-500">
              All team leave requests have been reviewed.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.pendingLeaves.map((leave) => (
                <div
                  key={leave._id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900">
                        {leave.employee?.name}
                      </p>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs font-medium text-indigo-700">
                        {leave.leaveType?.name} ({leave.totalDays}d)
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatAttendanceDate(leave.startDate)} →{' '}
                      {formatAttendanceDate(leave.endDate)}
                    </p>
                    {leave.reason && (
                      <p className="text-xs text-slate-600 line-clamp-1">
                        &ldquo;{leave.reason}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setReviewState({
                          open: true,
                          leave,
                          actionType: 'approve',
                        })
                      }
                      className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setReviewState({
                          open: true,
                          leave,
                          actionType: 'reject',
                        })
                      }
                      className="text-rose-700 border-rose-200 hover:bg-rose-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Today's Team Presence (5 cols) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Today&apos;s Team Presence
              </h2>
              <p className="text-xs text-slate-500">Live check-in status</p>
            </div>
            <Link
              to="/manager/attendance"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Logs
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} columns={2} />
          ) : !data?.teamAttendanceToday?.length ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No active team members assigned yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.teamAttendanceToday.map((item) => (
                <div
                  key={item.employee._id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/manager/team/${item.employee._id}`}
                      className="text-sm font-medium text-slate-900 hover:text-indigo-600 truncate block"
                    >
                      {item.employee.name}
                    </Link>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {item.attendance?.checkInTime
                        ? `Checked in at ${formatTime(item.attendance.checkInTime)}`
                        : 'Not checked in yet'}
                    </p>
                  </div>
                  <StatusBadge status={item.effectiveStatus} />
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
