import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, Pencil, Plus, Power, Users } from 'lucide-react';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Department Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create, organize, and manage company departments.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Department
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {error && (
          <div className="p-4">
            <ErrorAlert message={error} />
          </div>
        )}

        {loading ? (
          <Loader label="Loading departments..." />
        ) : departments.length === 0 ? (
          <EmptyState
            title="No departments yet"
            description="Create a department to assign employees."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Employees</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {departments.map((dept) => (
                  <tr key={dept._id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">
                        {dept.name}
                      </div>
                      {dept.description && (
                        <div className="text-xs text-slate-500">
                          {dept.description}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                      {dept.code || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {dept.activeEmployees ?? 0} active ({dept.totalEmployees ?? 0} total)
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        status={dept.isActive ? 'active' : 'inactive'}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewDepartment(dept)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(dept)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setTogglingDept(dept)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                            dept.isActive
                              ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {dept.isActive ? 'Deactivate' : 'Activate'}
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

      {/* Add/Edit Department Modal */}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Department Name *
              </label>
              <input
                type="text"
                {...register('name', {
                  required: 'Department name is required',
                  minLength: { value: 2, message: 'At least 2 characters' },
                })}
                placeholder="Engineering"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Code
              </label>
              <input
                type="text"
                {...register('code')}
                placeholder="ENG"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              {...register('description')}
              placeholder="Department responsibilities..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : editingDept ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Department Modal */}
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
              <span className="text-xs text-slate-500">
                {viewingDept.activeEmployees} active / {viewingDept.totalEmployees} total members
              </span>
            </div>

            {viewingDept.description && (
              <p className="text-sm text-slate-600">{viewingDept.description}</p>
            )}

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Assigned Employees
              </h4>
              {viewingDept.employees?.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No employees assigned to this department yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {viewingDept.employees.map((emp) => (
                    <div
                      key={emp._id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {emp.name}
                        </p>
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

      {/* Toggle Status Confirm */}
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
