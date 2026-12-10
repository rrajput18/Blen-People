import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import ErrorAlert from '../../components/common/ErrorAlert';
import Loader from '../../components/common/Loader';
import {
  createEmployeeRequest,
  getEmployeeByIdRequest,
  getEmployeesRequest,
  updateEmployeeRequest,
} from '../../services/employeeService';
import { getDepartmentsRequest } from '../../services/departmentService';
import useToast from '../../hooks/useToast';

const toDateInput = (value) => {
  if (!value) return new Date().toISOString().slice(0, 10);
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

const EmployeeFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [serverError, setServerError] = useState('');
  const [currentDeptId, setCurrentDeptId] = useState('');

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
    let active = true;
    const load = async () => {
      try {
        const [deptRes, mgrRes, empRes] = await Promise.all([
          getDepartmentsRequest(false),
          getEmployeesRequest({ status: 'active', limit: 100 }),
          isEdit ? getEmployeeByIdRequest(id) : Promise.resolve(null),
        ]);

        if (!active) return;
        setDepartments(deptRes.data || []);
        setManagers(mgrRes.data || []);

        if (empRes?.data) {
          const emp = empRes.data;
          const deptVal = emp.department?._id || emp.department || '';
          setCurrentDeptId(deptVal);
          reset({
            name: emp.name || '',
            email: emp.email || '',
            password: '',
            phone: emp.phone || '',
            department: deptVal,
            designation: emp.designation || '',
            role: emp.role || 'employee',
            manager: emp.manager?._id || emp.manager || '',
            joiningDate: toDateInput(emp.joiningDate),
          });
        }
      } catch (err) {
        if (active) setServerError(err.message || 'Failed to load form data');
      } finally {
        if (active) setLoadingInit(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, isEdit, reset]);

  const availableManagers = managers.filter(
    (m) =>
      m.status === 'active' &&
      ['manager', 'admin'].includes(m.role) &&
      (!isEdit || m._id !== id)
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
        const res = await updateEmployeeRequest(id, payload);
        showToast(res.message || 'Employee updated successfully', 'success');
      } else {
        const res = await createEmployeeRequest(payload);
        showToast(res.message || 'Employee created successfully', 'success');
      }
      navigate('/admin/employees');
    } catch (err) {
      setServerError(err.message || 'Failed to save employee');
    }
  };

  if (loadingInit) {
    return <Loader label="Loading employee form..." />;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link
          to="/admin/employees"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Employees
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          {isEdit ? 'Edit Employee' : 'Add Employee'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isEdit
            ? 'Update employee details, reporting manager, department, and role.'
            : 'Create an employee record with initial yearly leave allocations.'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5"
      >
        {serverError && <ErrorAlert message={serverError} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name *"
            placeholder="Karthik Nair"
            error={errors.name?.message}
            {...register('name', {
              required: 'Name is required',
              minLength: { value: 2, message: 'At least 2 characters' },
            })}
          />
          <Input
            type="email"
            label="Work Email *"
            placeholder="name@blenpeople.com"
            error={errors.email?.message}
            {...register('email', {
              required: 'Email is required',
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Enter a valid email address',
              },
            })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!isEdit && (
            <Input
              type="password"
              label="Initial Password *"
              placeholder="Minimum 6 characters"
              error={errors.password?.message}
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Minimum 6 characters' },
              })}
            />
          )}
          <Input
            label="Phone Number"
            placeholder="+91 9876543210"
            {...register('phone')}
          />
          <Input
            type="date"
            label="Joining Date"
            {...register('joiningDate')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Department" {...register('department')}>
            <option value="">Unassigned</option>
            {departments
              .filter((d) => d.isActive || d._id === currentDeptId)
              .map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} {!d.isActive ? '(Inactive)' : ''}
                </option>
              ))}
          </Select>

          <Input
            label="Designation"
            placeholder="Software Engineer"
            {...register('designation')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Role" {...register('role')}>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </Select>

          <Select label="Reporting Manager" {...register('manager')}>
            <option value="">No Manager</option>
            {availableManagers.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} ({m.role})
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/employees')}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? 'Saving...'
              : isEdit
              ? 'Save Changes'
              : 'Create Employee'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EmployeeFormPage;
