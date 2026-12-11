import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { applyLeaveRequest } from '../../services/leaveService';
import { getLeaveTypesRequest } from '../../services/leaveTypeService';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';

const calculateInclusiveDays = (startStr, endStr) => {
  if (!startStr || !endStr) return 0;
  const start = new Date(`${startStr}T00:00:00Z`);
  const end = new Date(`${endStr}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  if (end < start) return -1;
  return Math.round((end - start) / 86400000) + 1;
};

const ApplyLeavePage = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [leaveTypes, setLeaveTypes] = useState([]);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      leaveType: '',
      startDate: '',
      endDate: '',
      reason: '',
    },
  });

  useEffect(() => {
    getLeaveTypesRequest(true)
      .then((res) => {
        const list = res.data || [];
        setLeaveTypes(list);
        if (list[0]?._id) {
          reset((prev) => ({
            ...prev,
            leaveType: prev.leaveType || list[0]._id,
          }));
        }
      })
      .catch(() => {});
  }, [reset]);

  const selectedTypeId = watch('leaveType');
  const startDate = watch('startDate');
  const endDate = watch('endDate');

  const computedDays = useMemo(
    () => calculateInclusiveDays(startDate, endDate),
    [startDate, endDate]
  );

  const selectedType = leaveTypes.find((lt) => lt._id === selectedTypeId);
  const selectedYear = startDate
    ? Number(startDate.slice(0, 4))
    : new Date().getUTCFullYear();

  const matchingBalance = (user?.leaveBalances || []).find((b) => {
    const id = b.leaveType?._id || b.leaveType;
    return id === selectedTypeId && (!b.year || b.year === selectedYear);
  });

  const remainingDays = matchingBalance
    ? Math.max(0, (matchingBalance.allocated || 0) - (matchingBalance.used || 0))
    : selectedType?.yearlyLimit ?? 0;

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await applyLeaveRequest(values);
      showToast(res.message || 'Leave request submitted', 'success');
      await refreshUser();
      navigate('/leaves');
    } catch (err) {
      setServerError(err.message || 'Unable to submit leave request');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Apply for Leave"
        subtitle="Submit a time-off request for approval. Overlapping dates and balance limits are checked automatically."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5"
        >
          {serverError && <ErrorAlert message={serverError} />}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Leave Type
            </label>
            <select
              {...register('leaveType', { required: 'Please select a leave type' })}
              className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              <option value="">Select leave type</option>
              {leaveTypes.map((lt) => (
                <option key={lt._id} value={lt._id}>
                  {lt.name} {lt.isPaid ? `(${lt.yearlyLimit} days/yr)` : '(Unpaid)'}
                </option>
              ))}
            </select>
            {errors.leaveType && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.leaveType.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                {...register('startDate', { required: 'Start date is required' })}
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />
              {errors.startDate && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.startDate.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                End Date
              </label>
              <input
                type="date"
                min={startDate || undefined}
                {...register('endDate', {
                  required: 'End date is required',
                  deps: ['startDate'],
                  validate: (val) =>
                    !startDate ||
                    val >= startDate ||
                    'End date cannot precede start date',
                })}
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />
              {errors.endDate && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.endDate.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Reason
            </label>
            <textarea
              rows={4}
              {...register('reason', {
                required: 'Reason is required',
                minLength: {
                  value: 3,
                  message: 'Reason must be at least 3 characters',
                },
                maxLength: {
                  value: 500,
                  message: 'Reason cannot exceed 500 characters',
                },
              })}
              placeholder="Explain the reason for your leave..."
              className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
            {errors.reason && (
              <p className="mt-1 text-xs text-rose-600">{errors.reason.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <Button
              variant="secondary"
              onClick={() => navigate('/leaves')}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Submit Leave Request'}
            </Button>
          </div>
        </form>

        {/* Policy & Duration Summary */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CalendarDays className="h-4 w-4 text-indigo-600" />
            Request Summary
          </div>

          <div className="space-y-3 text-xs border-t border-slate-100 pt-3">
            <div className="flex justify-between">
              <span className="text-slate-500">Policy</span>
              <span className="font-medium text-slate-900">
                {selectedType?.name || '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Calculated Days</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {computedDays > 0 ? `${computedDays} day(s)` : '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">
                Available Balance ({selectedYear})
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {selectedType?.isPaid === false
                  ? 'Unlimited (Unpaid)'
                  : `${remainingDays} day(s)`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Approver</span>
              <span className="font-medium text-slate-900">
                {user?.manager?.name || 'Admin'}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600 space-y-1.5">
            <p className="font-semibold text-slate-700 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
              Policy Rules
            </p>
            <p>Balances are deducted only after Manager or Admin approval.</p>
            <p>Overlapping Pending/Approved dates are automatically blocked.</p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default ApplyLeavePage;
