import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal';
import Button from '../common/Button';
import ErrorAlert from '../common/ErrorAlert';
import {
  approveLeaveRequest,
  rejectLeaveRequest,
} from '../../services/leaveService';
import useToast from '../../hooks/useToast';
import { useNotifications } from '../../context/NotificationContext';
import { formatAttendanceDate } from '../../utils/formatDate';

const LeaveReviewModal = ({ isOpen, onClose, onSuccess, leave, actionType }) => {
  const isReject = actionType === 'reject';
  const { showToast } = useToast();
  const { fetchNotifications } = useNotifications();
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
      await Promise.all([
        onSuccess?.(),
        fetchNotifications({ limit: 8, page: 1 }),
      ]);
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
      <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600 space-y-1">
        <p>
          <span className="font-medium text-slate-800">Dates:</span>{' '}
          {formatAttendanceDate(leave.startDate)} →{' '}
          {formatAttendanceDate(leave.endDate)}
        </p>
        <p>
          <span className="font-medium text-slate-800">Reason:</span>{' '}
          {leave.reason}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <ErrorAlert message={serverError} />}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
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
            className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
          />
          {errors.comment && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.comment.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant={isReject ? 'danger' : 'primary'}
            size="sm"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? 'Processing...'
              : isReject
              ? 'Confirm Rejection'
              : 'Confirm Approval'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default LeaveReviewModal;
