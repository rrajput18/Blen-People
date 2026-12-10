import { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import useToast from '../../hooks/useToast';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmployeeFormModal from '../../components/employees/EmployeeFormModal';
import EmployeeDetailModal from '../../components/employees/EmployeeDetailModal';
import {
  getEmployeeByIdRequest,
  getEmployeesRequest,
  updateEmployeeStatusRequest,
} from '../../services/employeeService';
import { getDepartmentsRequest } from '../../services/departmentService';
import { formatAttendanceDate } from '../../utils/formatDate';

const INITIAL_FILTERS = {
  search: '',
  department: '',
  role: '',
  status: '',
};

const EmployeesPage = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 350);
  const [page, setPage] = useState(1);

  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [togglingEmployee, setTogglingEmployee] = useState(null);
  const [toggleLoading, setToggleLoading] = useState(false);

  const fetchReferenceData = useCallback(async () => {
    try {
      const [deptRes, mgrRes] = await Promise.all([
        getDepartmentsRequest(false),
        getEmployeesRequest({ status: 'active', limit: 100 }),
      ]);
      setDepartments(deptRes.data || []);
      setManagers(mgrRes.data || []);
    } catch {
      // Reference errors surfaced cleanly in main fetch if persistent
    }
  }, []);

  useEffect(() => {
    fetchReferenceData();
  }, [fetchReferenceData]);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getEmployeesRequest({
        search: debouncedSearch,
        department: filters.department,
        role: filters.role,
        status: filters.status,
        page,
        limit: 10,
      });
      setEmployees(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    filters.department,
    filters.role,
    filters.status,
    page,
  ]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleViewDetails = async (emp) => {
    try {
      const res = await getEmployeeByIdRequest(emp._id);
      setViewingEmployee(res.data);
    } catch (err) {
      showToast(err.message || 'Failed to load employee details', 'error');
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!togglingEmployee) return;
    setToggleLoading(true);
    try {
      const nextStatus =
        togglingEmployee.status === 'active' ? 'inactive' : 'active';
      const res = await updateEmployeeStatusRequest(
        togglingEmployee._id,
        nextStatus
      );
      showToast(res.message || 'Employee status updated', 'info');
      setTogglingEmployee(null);
      await Promise.all([fetchEmployees(), fetchReferenceData()]);
    } catch (err) {
      showToast(err.message || 'Failed to update employee status', 'error');
    } finally {
      setToggleLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Employee Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Add, update, assign departments/managers, and manage employee status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEmployee(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Employee
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Search Name or Email
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Search by name or email..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Department
            </label>
            <select
              value={filters.department}
              onChange={(e) => handleFilterChange('department', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Role
            </label>
            <select
              value={filters.role}
              onChange={(e) => handleFilterChange('role', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Roles</option>
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setFilters(INITIAL_FILTERS);
              setPage(1);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {error && (
          <div className="p-4">
            <ErrorAlert message={error} />
          </div>
        )}

        {loading ? (
          <Loader label="Loading employees..." />
        ) : employees.length === 0 ? (
          <EmptyState
            title="No employees found"
            description="Adjust your search or filters, or add a new employee."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Employee</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Manager</th>
                    <th className="px-5 py-3.5">Joined</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {employees.map((emp) => {
                    const isSelf = emp._id === currentUser?._id;
                    return (
                      <tr key={emp._id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-slate-900">
                            {emp.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {emp.email}
                          </div>
                          {emp.designation && (
                            <div className="text-[11px] text-slate-400">
                              {emp.designation}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-slate-700">
                          {emp.department?.name || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                            {emp.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-700 text-xs">
                          {emp.manager?.name || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 text-xs whitespace-nowrap">
                          {formatAttendanceDate(emp.joiningDate)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={emp.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleViewDetails(emp)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEmployee(emp);
                                setFormOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => setTogglingEmployee(emp)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                  emp.status === 'active'
                                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                <Power className="h-3.5 w-3.5" />
                                {emp.status === 'active'
                                  ? 'Deactivate'
                                  : 'Activate'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <EmployeeFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEmployee(null);
        }}
        onSuccess={async () => {
          await Promise.all([fetchEmployees(), fetchReferenceData()]);
        }}
        initialEmployee={editingEmployee}
        departments={departments}
        managers={managers}
      />

      <EmployeeDetailModal
        isOpen={Boolean(viewingEmployee)}
        onClose={() => setViewingEmployee(null)}
        employee={viewingEmployee}
      />

      <ConfirmDialog
        isOpen={Boolean(togglingEmployee)}
        onClose={() => setTogglingEmployee(null)}
        onConfirm={handleConfirmToggleStatus}
        loading={toggleLoading}
        variant={togglingEmployee?.status === 'active' ? 'danger' : 'primary'}
        title={
          togglingEmployee?.status === 'active'
            ? 'Deactivate Employee'
            : 'Reactivate Employee'
        }
        message={
          togglingEmployee?.status === 'active'
            ? `Deactivating "${togglingEmployee?.name}" revokes their login access while preserving all attendance and leave history.`
            : `Reactivate "${togglingEmployee?.name}" so they can sign in again?`
        }
        confirmLabel={
          togglingEmployee?.status === 'active' ? 'Deactivate' : 'Reactivate'
        }
      />
    </div>
  );
};

export default EmployeesPage;
