import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { CalendarDays } from 'lucide-react';
import Modal from '../common/Modal';
import ErrorAlert from '../common/ErrorAlert';
import {
  applyLeaveRequest,
  updateLeaveRequest,
} from '../../services/leaveService';
import useToast from '../../hooks/useToast';

const toDateInputValue = (isoOrDate) => {
  if (!isoOrDate) return '';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

const calculateInclusiveDays = (startStr, endStr) => {
  if (!startStr || !endStr) return 0;
  const start = new Date(`${startStr}T00:00:00Z`);
  const end = new Date(`${endStr}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  if (end < start) return -1;
  return Math.round((end - start) / 86400000) + 1;
};

const LeaveFormModal = ({
  isOpen,
  onClose,
  onSuccess,
  leaveTypes = [],
  leaveBalances = [],
  initialLeave = null,
}) => {
  const isEdit = Boolean(initialLeave);
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      leaveType: '',
      startDate: '',
      endDate: '',
      reason: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError('');
    if (initialLeave) {
      reset({
        leaveType: initialLeave.leaveType?._id || initialLeave.leaveType || '',
        startDate: toDateInputValue(initialLeave.startDate),
        endDate: toDateInputValue(initialLeave.endDate),
        reason: initialLeave.reason || '',
      });
    } else {
      reset({
        leaveType: leaveTypes[0]?._id || '',
        startDate: '',
        endDate: '',
        reason: '',
      });
    }
  }, [isOpen, initialLeave, leaveTypes, reset]);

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

  const matchingBalance = leaveBalances.find((b) => {
    const id = b.leaveType?._id || b.leaveType;
    return id === selectedTypeId && (!b.year || b.year === selectedYear);
  });

  const remainingDays = matchingBalance
    ? Math.max(0, matchingBalance.allocated - matchingBalance.used)
    : selectedType?.yearlyLimit ?? 0;

  const onSubmit = async (values) => {
    setServerError('');
    try {
      if (isEdit) {
        const res = await updateLeaveRequest(initialLeave._id, values);
        showToast(res.message || 'Leave request updated', 'success');
      } else {
        const res = await applyLeaveRequest(values);
        showToast(res.message || 'Leave request submitted', 'success');
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setServerError(err.message || 'Failed to save leave request');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Leave Request' : 'Apply for Leave'}
      subtitle="Submit dates and reason for manager approval."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <ErrorAlert message={serverError} />}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Leave Type
          </label>
          <select
            {...register('leaveType', { required: 'Please select a leave type' })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">Select leave type</option>
            {leaveTypes.map((lt) => (
              <option key={lt._id} value={lt._id}>
                {lt.name} {lt.isPaid ? `(Limit: ${lt.yearlyLimit}/yr)` : '(Unpaid)'}
              </option>
            ))}
          </select>
          {errors.leaveType && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.leaveType.message}
            </p>
          )}
          {selectedType && selectedType.isPaid && (
            <p className="mt-1 text-xs text-slate-500">
              Available balance ({selectedYear}):{' '}
              <span className="font-semibold text-slate-800">
                {remainingDays} day(s)
              </span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Start Date
            </label>
            <input
              type="date"
              {...register('startDate', { required: 'Start date is required' })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.startDate && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.startDate.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              End Date
            </label>
            <input
              type="date"
              {...register('endDate', {
                required: 'End date is required',
                validate: (val) =>
                  !startDate ||
                  val >= startDate ||
                  'End date cannot be before start date',
              })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.endDate && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.endDate.message}
              </p>
            )}
          </div>
        </div>

        {computedDays > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-2.5 text-sm text-indigo-800">
            <CalendarDays className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              Calculated Leave Duration:{' '}
              <strong className="font-semibold">
                {computedDays} {computedDays === 1 ? 'day' : 'days'}
              </strong>
            </span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Reason
          </label>
          <textarea
            rows={3}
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
            placeholder="Briefly explain the reason for your leave..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.reason && (
            <p className="mt-1 text-xs text-rose-600">{errors.reason.message}</p>
          )}
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSubmitting
              ? 'Submitting...'
              : isEdit
              ? 'Update Request'
              : 'Submit Request'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default LeaveFormModal;
