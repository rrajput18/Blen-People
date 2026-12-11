import { Check, Pencil, X } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import DataTable from '../common/DataTable';
import Button from '../common/Button';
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

  const columns = [
    ...(showEmployeeCol
      ? [
          {
            key: 'employee',
            header: 'Employee',
            render: (leave) => (
              <div>
                <div className="font-medium text-slate-900">
                  {leave.employee?.name || '-'}
                </div>
                <div className="text-xs text-slate-500">
                  {leave.employee?.department?.name ||
                    leave.employee?.email ||
                    ''}
                </div>
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'leaveType',
      header: 'Policy',
      cellClassName: 'font-medium text-slate-900 whitespace-nowrap',
      render: (leave) => leave.leaveType?.name || '-',
    },
    {
      key: 'duration',
      header: 'Dates',
      cellClassName: 'text-xs text-slate-700 whitespace-nowrap',
      render: (leave) => (
        <div className="leading-tight">
          <div className="font-medium text-slate-800">
            {formatAttendanceDate(leave.startDate)}
          </div>
          {leave.startDate !== leave.endDate && (
            <div className="text-[11px] text-slate-500">
              to {formatAttendanceDate(leave.endDate)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'totalDays',
      header: 'Days',
      cellClassName: 'font-semibold text-slate-900 whitespace-nowrap tabular-nums text-xs',
      render: (leave) => `${leave.totalDays}d`,
    },
    {
      key: 'reason',
      header: 'Reason & Remarks',
      cellClassName: 'max-w-[180px]',
      render: (leave) => (
        <div>
          <p className="text-slate-700 text-xs line-clamp-2">{leave.reason}</p>
          {leave.reviewComment && (
            <p className="mt-1 text-[11px] text-slate-500 italic line-clamp-1">
              Note: &ldquo;{leave.reviewComment}&rdquo;
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'whitespace-nowrap',
      render: (leave) => <StatusBadge status={leave.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'whitespace-nowrap text-right',
      render: (leave) => {
        const isOwn =
          (leave.employee?._id || leave.employee) === currentUserId;
        const isPending = leave.status === 'Pending';

        if (mode === 'my') {
          return (
            <div className="inline-flex items-center gap-1.5">
              {isPending && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onEdit?.(leave)}
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </Button>
              )}
              {canCancelLeave(leave) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onCancel?.(leave)}
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <X className="h-3 w-3" />
                  Cancel
                </Button>
              )}
              {!isPending && !canCancelLeave(leave) && (
                <span className="text-xs text-slate-400">-</span>
              )}
            </div>
          );
        }

        return (
          <div className="inline-flex items-center gap-1">
            {isPending && !isOwn ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onApprove?.(leave)}
                  className="px-2 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                >
                  <Check className="h-3 w-3" />
                  Approve
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onReject?.(leave)}
                  className="px-2 text-rose-700 border-rose-200 hover:bg-rose-50"
                >
                  <X className="h-3 w-3" />
                  Reject
                </Button>
              </>
            ) : (
              <span className="text-xs text-slate-400">
                {isOwn && isPending ? 'Self request' : 'Reviewed'}
              </span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={leaves}
      loading={loading}
      error={error}
      pagination={pagination}
      onPageChange={onPageChange}
      emptyTitle="No leave requests found"
      emptyDescription="No requests match your current filters."
    />
  );
};

export default LeaveTable;
