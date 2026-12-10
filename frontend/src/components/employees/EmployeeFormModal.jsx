import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal';
import ErrorAlert from '../common/ErrorAlert';
import {
  createEmployeeRequest,
  updateEmployeeRequest,
} from '../../services/employeeService';
import useToast from '../../hooks/useToast';

const toDateInput = (value) => {
  if (!value) return new Date().toISOString().slice(0, 10);
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

const EmployeeFormModal = ({
  isOpen,
  onClose,
  onSuccess,
  initialEmployee = null,
  departments = [],
  managers = [],
}) => {
  const isEdit = Boolean(initialEmployee);
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
      department: '',
      designation: '',
      role: 'employee',
      manager: '',
      joiningDate: new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError('');
    if (initialEmployee) {
      reset({
        name: initialEmployee.name || '',
        email: initialEmployee.email || '',
        password: '',
        phone: initialEmployee.phone || '',
        department:
          initialEmployee.department?._id || initialEmployee.department || '',
        designation: initialEmployee.designation || '',
        role: initialEmployee.role || 'employee',
        manager: initialEmployee.manager?._id || initialEmployee.manager || '',
        joiningDate: toDateInput(initialEmployee.joiningDate),
      });
    } else {
      reset({
        name: '',
        email: '',
        password: '',
        phone: '',
        department: '',
        designation: '',
        role: 'employee',
        manager: '',
        joiningDate: new Date().toISOString().slice(0, 10),
      });
    }
  }, [isOpen, initialEmployee, reset]);

  const availableManagers = managers.filter(
    (m) =>
      m.status === 'active' &&
      ['manager', 'admin'].includes(m.role) &&
      (!initialEmployee || m._id !== initialEmployee._id)
  );

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      department: values.department || null,
      designation: values.designation.trim(),
      role: values.role,
      manager: values.manager || null,
      joiningDate: values.joiningDate || undefined,
    };

    if (!isEdit) {
      payload.password = values.password;
    }

    try {
      if (isEdit) {
        const res = await updateEmployeeRequest(initialEmployee._id, payload);
        showToast(res.message || 'Employee updated successfully', 'success');
      } else {
        const res = await createEmployeeRequest(payload);
        showToast(res.message || 'Employee created successfully', 'success');
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setServerError(err.message || 'Failed to save employee');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Employee' : 'Add Employee'}
      subtitle={
        isEdit
          ? 'Update profile details, department, manager, or role.'
          : 'Create a new employee account with initial leave balances.'
      }
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <ErrorAlert message={serverError} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              {...register('name', {
                required: 'Name is required',
                minLength: { value: 2, message: 'At least 2 characters' },
              })}
              placeholder="Karthik Nair"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Work Email *
            </label>
            <input
              type="email"
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address',
                },
              })}
              placeholder="name@blenpeople.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!isEdit && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Initial Password *
              </label>
              <input
                type="password"
                {...register('password', {
                  required: 'Password is required',
                  minLength: {
                    value: 6,
                    message: 'Password must be at least 6 characters',
                  },
                })}
                placeholder="Min 6 characters"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.password.message}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phone
            </label>
            <input
              type="text"
              {...register('phone')}
              placeholder="+91 9876543210"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Joining Date
            </label>
            <input
              type="date"
              {...register('joiningDate')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Department
            </label>
            <select
              {...register('department')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">Unassigned</option>
              {departments
                .filter((d) => d.isActive || d._id === initialEmployee?.department?._id)
                .map((dept) => (
                  <option key={dept._id} value={dept._id}>
                    {dept.name} {!dept.isActive ? '(Inactive)' : ''}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Designation
            </label>
            <input
              type="text"
              {...register('designation')}
              placeholder="Software Engineer"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Role
            </label>
            <select
              {...register('role')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Reporting Manager
            </label>
            <select
              {...register('manager')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">No Manager</option>
              {availableManagers.map((mgr) => (
                <option key={mgr._id} value={mgr._id}>
                  {mgr.name} ({mgr.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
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
              ? 'Saving...'
              : isEdit
              ? 'Update Employee'
              : 'Create Employee'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EmployeeFormModal;
