import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal';
import ErrorAlert from '../common/ErrorAlert';
import {
  approveLeaveRequest,
  rejectLeaveRequest,
} from '../../services/leaveService';
import useToast from '../../hooks/useToast';
import { formatAttendanceDate } from '../../utils/formatDate';

const LeaveReviewModal = ({ isOpen, onClose, onSuccess, leave, actionType }) => {
  const isReject = actionType === 'reject';
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { comment: '' } });

  useEffect(() => {
    if (isOpen) {
      setServerError('');
      reset({ comment: '' });
    }
  }, [isOpen, reset]);

  if (!leave) return null;

  const onSubmit = async ({ comment }) => {
    setServerError('');
    try {
      if (isReject) {
        const res = await rejectLeaveRequest(leave._id, {
          reviewComment: comment,
        });
        showToast(res.message || 'Leave request rejected', 'info');
      } else {
        const res = await approveLeaveRequest(leave._id, {
          reviewComment: comment,
        });
        showToast(res.message || 'Leave request approved', 'success');
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setServerError(err.message || 'Action failed');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isReject ? 'Reject Leave Request' : 'Approve Leave Request'}
      subtitle={`${leave.employee?.name} · ${leave.leaveType?.name} (${leave.totalDays} day${leave.totalDays > 1 ? 's' : ''})`}
    >
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
        <p>
          <span className="font-semibold text-slate-800">Dates:</span>{' '}
          {formatAttendanceDate(leave.startDate)} →{' '}
          {formatAttendanceDate(leave.endDate)}
        </p>
        <p>
          <span className="font-semibold text-slate-800">Reason:</span>{' '}
          {leave.reason}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <ErrorAlert message={serverError} />}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {isReject ? 'Rejection Reason *' : 'Approval Comment (Optional)'}
          </label>
          <textarea
            rows={3}
            {...register('comment', {
              ...(isReject
                ? {
                    required: 'Rejection reason is required',
                    minLength: {
                      value: 3,
                      message: 'Rejection reason must be at least 3 characters',
                    },
                  }
                : {}),
              maxLength: {
                value: 500,
                message: 'Comment cannot exceed 500 characters',
              },
            })}
            placeholder={
              isReject
                ? 'Provide a clear reason for rejecting this leave...'
                : 'Add an optional note for the employee...'
            }
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.comment && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.comment.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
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
            className={`rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-sm disabled:opacity-60 ${
              isReject
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {isSubmitting
              ? 'Processing...'
              : isReject
              ? 'Confirm Rejection'
              : 'Confirm Approval'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default LeaveReviewModal;
