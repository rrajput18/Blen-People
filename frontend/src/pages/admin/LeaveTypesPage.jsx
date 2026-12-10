import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pencil, Plus, Power } from 'lucide-react';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import useToast from '../../hooks/useToast';
import {
  createLeaveTypeRequest,
  getLeaveTypesRequest,
  toggleLeaveTypeStatusRequest,
  updateLeaveTypeRequest,
} from '../../services/leaveTypeService';

const LeaveTypesPage = () => {
  const { showToast } = useToast();
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [formError, setFormError] = useState('');
  const [togglingType, setTogglingType] = useState(null);
  const [toggleLoading, setToggleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      code: '',
      yearlyLimit: 12,
      isPaid: true,
      description: '',
    },
  });

  const fetchLeaveTypes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getLeaveTypesRequest(false);
      setLeaveTypes(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load leave types');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaveTypes();
  }, [fetchLeaveTypes]);

  const openCreateModal = () => {
    setEditingType(null);
    setFormError('');
    reset({
      name: '',
      code: '',
      yearlyLimit: 12,
      isPaid: true,
      description: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (lt) => {
    setEditingType(lt);
    setFormError('');
    reset({
      name: lt.name || '',
      code: lt.code || '',
      yearlyLimit: lt.yearlyLimit ?? 0,
      isPaid: lt.isPaid ?? true,
      description: lt.description || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    setFormError('');
    const payload = {
      ...values,
      yearlyLimit: Number(values.yearlyLimit),
      isPaid: Boolean(values.isPaid),
    };

    try {
      if (editingType) {
        const res = await updateLeaveTypeRequest(editingType._id, payload);
        showToast(res.message || 'Leave type updated', 'success');
      } else {
        const res = await createLeaveTypeRequest(payload);
        showToast(res.message || 'Leave type created', 'success');
      }
      setModalOpen(false);
      await fetchLeaveTypes();
    } catch (err) {
      setFormError(err.message || 'Failed to save leave type');
    }
  };

  const handleConfirmToggle = async () => {
    if (!togglingType) return;
    setToggleLoading(true);
    try {
      const nextState = !togglingType.isActive;
      const res = await toggleLeaveTypeStatusRequest(togglingType._id, nextState);
      showToast(res.message || 'Leave type status updated', 'info');
      setTogglingType(null);
      await fetchLeaveTypes();
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    } finally {
      setToggleLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Leave Type Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure organization leave policies, yearly limits, and status.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Leave Type
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {error && (
          <div className="p-4">
            <ErrorAlert message={error} />
          </div>
        )}

        {loading ? (
          <Loader label="Loading leave types..." />
        ) : leaveTypes.length === 0 ? (
          <EmptyState
            title="No leave types configured"
            description="Create a leave type to get started."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Leave Type</th>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Yearly Limit</th>
                  <th className="px-5 py-3.5">Policy</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {leaveTypes.map((lt) => (
                  <tr key={lt._id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{lt.name}</div>
                      {lt.description && (
                        <div className="text-xs text-slate-500">
                          {lt.description}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 font-mono text-xs">
                      {lt.code || '—'}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {lt.isPaid ? `${lt.yearlyLimit} days / year` : 'Unlimited (Unpaid)'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                          lt.isPaid
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {lt.isPaid ? 'Paid' : 'Unpaid'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={lt.isActive ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(lt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setTogglingType(lt)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                            lt.isActive
                              ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {lt.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingType ? 'Edit Leave Type' : 'Add Leave Type'}
        subtitle="Set yearly allocation limits for employees."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {formError && <ErrorAlert message={formError} />}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Name
              </label>
              <input
                type="text"
                {...register('name', {
                  required: 'Leave type name is required',
                  minLength: { value: 2, message: 'At least 2 characters' },
                })}
                placeholder="e.g. Casual Leave"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Code
              </label>
              <input
                type="text"
                {...register('code')}
                placeholder="CL"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Yearly Limit (Days)
              </label>
              <input
                type="number"
                min={0}
                max={365}
                {...register('yearlyLimit', {
                  required: 'Yearly limit is required',
                  min: { value: 0, message: 'Cannot be negative' },
                  max: { value: 365, message: 'Cannot exceed 365' },
                })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.yearlyLimit && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.yearlyLimit.message}
                </p>
              )}
            </div>

            <label className="flex items-center gap-2.5 pt-5 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                {...register('isPaid')}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Paid Leave Policy
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              {...register('description')}
              placeholder="Optional description..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : editingType ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(togglingType)}
        onClose={() => setTogglingType(null)}
        onConfirm={handleConfirmToggle}
        loading={toggleLoading}
        variant={togglingType?.isActive ? 'danger' : 'primary'}
        title={
          togglingType?.isActive
            ? 'Deactivate Leave Type'
            : 'Activate Leave Type'
        }
        message={
          togglingType?.isActive
            ? `Deactivating "${togglingType?.name}" prevents employees from submitting new requests with this type. Existing records remain preserved.`
            : `Activate "${togglingType?.name}" so employees can apply for it?`
        }
        confirmLabel={togglingType?.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
};

export default LeaveTypesPage;
