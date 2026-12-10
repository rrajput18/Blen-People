import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, Pencil, Plus, Power, Users } from 'lucide-react';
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
  createDepartmentRequest,
  getDepartmentByIdRequest,
  getDepartmentsRequest,
  toggleDepartmentStatusRequest,
  updateDepartmentRequest,
} from '../../services/departmentService';

const DepartmentsPage = () => {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [formError, setFormError] = useState('');
  const [viewingDept, setViewingDept] = useState(null);
  const [togglingDept, setTogglingDept] = useState(null);
  const [toggleLoading, setToggleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { name: '', code: '', description: '' },
  });

  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDepartmentsRequest(false);
      setDepartments(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const openCreateModal = () => {
    setEditingDept(null);
    setFormError('');
    reset({ name: '', code: '', description: '' });
    setFormOpen(true);
  };

  const openEditModal = (dept) => {
    setEditingDept(dept);
    setFormError('');
    reset({
      name: dept.name || '',
      code: dept.code || '',
      description: dept.description || '',
    });
    setFormOpen(true);
  };

  const handleViewDepartment = async (dept) => {
    try {
      const res = await getDepartmentByIdRequest(dept._id);
      setViewingDept(res.data);
    } catch (err) {
      showToast(err.message || 'Failed to load department details', 'error');
    }
  };

  const onSubmit = async (values) => {
    setFormError('');
    try {
      if (editingDept) {
        const res = await updateDepartmentRequest(editingDept._id, values);
        showToast(res.message || 'Department updated', 'success');
      } else {
        const res = await createDepartmentRequest(values);
        showToast(res.message || 'Department created', 'success');
      }
      setFormOpen(false);
      await fetchDepartments();
    } catch (err) {
      setFormError(err.message || 'Failed to save department');
    }
  };

  const handleConfirmToggle = async () => {
    if (!togglingDept) return;
    setToggleLoading(true);
    try {
      const nextState = !togglingDept.isActive;
      const res = await toggleDepartmentStatusRequest(togglingDept._id, nextState);
      showToast(res.message || 'Department status updated', 'info');
      setTogglingDept(null);
      await fetchDepartments();
    } catch (err) {
      showToast(err.message || 'Failed to update department status', 'error');
    } finally {
      setToggleLoading(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Department',
      render: (dept) => (
        <div>
          <div className="font-medium text-slate-900">{dept.name}</div>
          {dept.description && (
            <div className="text-xs text-slate-500">{dept.description}</div>
          )}
        </div>
      ),
    },
    {
      key: 'code',
      header: 'Code',
      cellClassName: 'font-mono text-xs text-slate-600',
      render: (dept) => dept.code || '-',
    },
    {
      key: 'employees',
      header: 'Headcount',
      render: (dept) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 tabular-nums">
          <Users className="h-3.5 w-3.5 text-slate-400" />
          {dept.activeEmployees ?? 0} active ({dept.totalEmployees ?? 0} total)
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (dept) => (
        <StatusBadge status={dept.isActive ? 'active' : 'inactive'} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (dept) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleViewDepartment(dept)}
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openEditModal(dept)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setTogglingDept(dept)}
            className={
              dept.isActive
                ? 'text-rose-700 border-rose-200 hover:bg-rose-50'
                : 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
            }
          >
            <Power className="h-3.5 w-3.5" />
            {dept.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        subtitle="Create, organize, and manage company departments."
        actions={
          <Button size="md" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add Department
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={departments}
        loading={loading}
        error={error}
        emptyTitle="No departments yet"
        emptyDescription="Create a department to assign employees."
      />

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingDept ? 'Edit Department' : 'Create Department'}
        subtitle="Configure department identity and description."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {formError && <ErrorAlert message={formError} />}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="Department Name *"
                placeholder="Engineering"
                error={errors.name?.message}
                {...register('name', {
                  required: 'Department name is required',
                  minLength: { value: 2, message: 'At least 2 characters' },
                })}
              />
            </div>

            <Input
              label="Code"
              placeholder="ENG"
              className="uppercase"
              {...register('code')}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              {...register('description')}
              placeholder="Department responsibilities..."
              className="w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : editingDept ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewingDept)}
        onClose={() => setViewingDept(null)}
        title={viewingDept?.name || 'Department'}
        subtitle={
          viewingDept?.code ? `Code: ${viewingDept.code}` : 'Department Overview'
        }
      >
        {viewingDept && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <StatusBadge
                status={viewingDept.isActive ? 'active' : 'inactive'}
              />
              <span className="text-xs text-slate-500 tabular-nums">
                {viewingDept.activeEmployees} active /{' '}
                {viewingDept.totalEmployees} total members
              </span>
            </div>

            {viewingDept.description && (
              <p className="text-xs text-slate-600">{viewingDept.description}</p>
            )}

            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Assigned Employees
              </h4>
              {viewingDept.employees?.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No employees assigned to this department yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {viewingDept.employees.map((emp) => (
                    <div
                      key={emp._id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{emp.name}</p>
                        <p className="text-slate-500">
                          {emp.designation || emp.role} · {emp.email}
                        </p>
                      </div>
                      <StatusBadge status={emp.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(togglingDept)}
        onClose={() => setTogglingDept(null)}
        onConfirm={handleConfirmToggle}
        loading={toggleLoading}
        variant={togglingDept?.isActive ? 'danger' : 'primary'}
        title={
          togglingDept?.isActive
            ? 'Deactivate Department'
            : 'Activate Department'
        }
        message={
          togglingDept?.isActive
            ? `Deactivating "${togglingDept?.name}" prevents assigning new employees to it while preserving existing historical records.`
            : `Activate "${togglingDept?.name}" so employees can be assigned to it?`
        }
        confirmLabel={togglingDept?.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
};

export default DepartmentsPage;
