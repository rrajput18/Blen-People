import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pencil, Plus, Power } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/common/DataTable';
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

  const columns = [
    {
      key: 'name',
      header: 'Leave Policy',
      render: (lt) => (
        <div>
          <div className="font-medium text-slate-900">{lt.name}</div>
          {lt.description && (
            <div className="text-xs text-slate-500">{lt.description}</div>
          )}
        </div>
      ),
    },
    {
      key: 'code',
      header: 'Code',
      cellClassName: 'font-mono text-xs text-slate-600',
      render: (lt) => lt.code || '-',
    },
    {
      key: 'yearlyLimit',
      header: 'Yearly Limit',
      cellClassName: 'font-medium text-slate-900 tabular-nums text-xs',
      render: (lt) =>
        lt.isPaid ? `${lt.yearlyLimit} days / year` : 'Unlimited (Unpaid)',
    },
    {
      key: 'isPaid',
      header: 'Type',
      render: (lt) => (
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
            lt.isPaid
              ? 'bg-indigo-50 text-indigo-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {lt.isPaid ? 'Paid' : 'Unpaid'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (lt) => (
        <StatusBadge status={lt.isActive ? 'active' : 'inactive'} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (lt) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openEditModal(lt)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setTogglingType(lt)}
            className={
              lt.isActive
                ? 'text-rose-700 border-rose-200 hover:bg-rose-50'
                : 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
            }
          >
            <Power className="h-3.5 w-3.5" />
            {lt.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Types"
        subtitle="Configure organization leave policies, yearly limits, and status."
        actions={
          <Button size="md" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add Leave Type
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={leaveTypes}
        loading={loading}
        error={error}
        emptyTitle="No leave types configured"
        emptyDescription="Create a leave type to get started."
      />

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
              <Input
                label="Name *"
                placeholder="e.g. Casual Leave"
                error={errors.name?.message}
                {...register('name', {
                  required: 'Leave type name is required',
                  minLength: { value: 2, message: 'At least 2 characters' },
                })}
              />
            </div>

            <Input
              label="Code"
              placeholder="CL"
              className="uppercase"
              {...register('code')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <Input
              type="number"
              label="Yearly Limit (Days)"
              min={0}
              max={365}
              error={errors.yearlyLimit?.message}
              {...register('yearlyLimit', {
                required: 'Yearly limit is required',
                min: { value: 0, message: 'Cannot be negative' },
                max: { value: 365, message: 'Cannot exceed 365' },
              })}
            />

            <label className="flex items-center gap-2.5 pt-5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                {...register('isPaid')}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Paid Leave Policy
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              {...register('description')}
              placeholder="Optional description..."
              className="w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : editingType ? 'Update' : 'Create'}
            </Button>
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
