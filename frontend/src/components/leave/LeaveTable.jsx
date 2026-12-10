import { Check, Pencil, X } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import Loader from '../common/Loader';
import EmptyState from '../common/EmptyState';
import ErrorAlert from '../common/ErrorAlert';
import Pagination from '../common/Pagination';
import { formatAttendanceDate } from '../../utils/formatDate';

const LeaveTable = ({
  leaves = [],
  pagination,
  loading,
  error,
  onPageChange,
  mode = 'my', // 'my' | 'review'
  currentUserId,
  onEdit,
  onCancel,
  onApprove,
  onReject,
}) => {
  const showEmployeeCol = mode === 'review';

  const canCancelLeave = (leave) => {
    if (leave.status === 'Pending') return true;
    if (leave.status === 'Approved') {
      const todayYmd = new Date().toISOString().slice(0, 10);
      const startYmd = new Date(leave.startDate).toISOString().slice(0, 10);
      return todayYmd < startYmd;
    }
    return false;
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {error && (
        <div className="p-4">
          <ErrorAlert message={error} />
        </div>
      )}

      {loading ? (
        <Loader label="Loading leave requests..." />
      ) : leaves.length === 0 ? (
        <EmptyState
          title="No leave requests found"
          description="No requests match your current filters."
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  {showEmployeeCol && <th className="px-5 py-3.5">Employee</th>}
                  <th className="px-5 py-3.5">Leave Type</th>
                  <th className="px-5 py-3.5">Duration</th>
                  <th className="px-5 py-3.5">Days</th>
                  <th className="px-5 py-3.5">Reason &amp; Remarks</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {leaves.map((leave) => {
                  const isOwn =
                    (leave.employee?._id || leave.employee) === currentUserId;
                  const isPending = leave.status === 'Pending';

                  return (
                    <tr
                      key={leave._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {showEmployeeCol && (
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-slate-900">
                            {leave.employee?.name || '—'}
                          </div>
                          <div className="text-xs text-slate-500">
                            {leave.employee?.department?.name ||
                              leave.employee?.email ||
                              ''}
                          </div>
                        </td>
                      )}

                      <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {leave.leaveType?.name || '—'}
                      </td>

                      <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap text-xs">
                        <div>{formatAttendanceDate(leave.startDate)}</div>
                        <div className="text-slate-400">
                          to {formatAttendanceDate(leave.endDate)}
                        </div>
                      </td>

                      <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {leave.totalDays}d
                      </td>

                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="text-slate-700 text-xs line-clamp-2">
                          {leave.reason}
                        </p>
                        {leave.reviewComment && (
                          <p className="mt-1 text-[11px] text-slate-500 italic">
                            Note: &ldquo;{leave.reviewComment}&rdquo;
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <StatusBadge status={leave.status} />
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        {mode === 'my' && (
                          <div className="inline-flex items-center gap-1.5">
                            {isPending && (
                              <button
                                type="button"
                                onClick={() => onEdit?.(leave)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                            )}
                            {canCancelLeave(leave) && (
                              <button
                                type="button"
                                onClick={() => onCancel?.(leave)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                              >
                                <X className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            )}
                            {!isPending && !canCancelLeave(leave) && (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        )}

                        {mode === 'review' && (
                          <div className="inline-flex items-center gap-1.5">
                            {isPending && !isOwn ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onApprove?.(leave)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onReject?.(leave)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {isOwn && isPending ? 'Self request' : 'Reviewed'}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={onPageChange} />
        </>
      )}
    </div>
  );
};

export default LeaveTable;
