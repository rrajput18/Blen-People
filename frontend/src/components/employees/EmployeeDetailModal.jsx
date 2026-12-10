import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { formatAttendanceDate } from '../../utils/formatDate';

const EmployeeDetailModal = ({ isOpen, onClose, employee }) => {
  if (!employee) return null;

  const currentYear = new Date().getUTCFullYear();
  const balances = (employee.leaveBalances || []).filter(
    (b) => !b.year || b.year === currentYear
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={employee.name}
      subtitle={employee.email}
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">
            {employee.role}
          </span>
          <StatusBadge status={employee.status} />
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs">
          <div>
            <p className="text-xs text-slate-500">Department</p>
            <p className="font-medium text-slate-900">
              {employee.department?.name || 'Unassigned'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Designation</p>
            <p className="font-medium text-slate-900">
              {employee.designation || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Reporting Manager</p>
            <p className="font-medium text-slate-900">
              {employee.manager?.name || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Phone</p>
            <p className="font-medium text-slate-900">{employee.phone || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Joining Date</p>
            <p className="font-medium text-slate-900">
              {formatAttendanceDate(employee.joiningDate)}
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
            Leave Balances ({currentYear})
          </h4>
          {balances.length === 0 ? (
            <p className="text-xs text-slate-500">No leave balances assigned.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {balances.map((bal) => {
                const lt = bal.leaveType;
                const remaining = Math.max(
                  0,
                  (bal.allocated || 0) - (bal.used || 0)
                );
                return (
                  <div
                    key={lt?._id || lt?.name}
                    className="rounded-lg border border-slate-200 p-3 text-xs"
                  >
                    <p className="font-semibold text-slate-900">
                      {lt?.name || 'Leave'}
                    </p>
                    <p className="text-slate-600 mt-1 tabular-nums">
                      {lt?.isPaid === false
                        ? 'Unpaid Policy'
                        : `${remaining} remaining (${bal.used} used / ${bal.allocated})`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default EmployeeDetailModal;
