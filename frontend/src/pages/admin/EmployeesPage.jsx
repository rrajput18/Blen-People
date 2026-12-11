import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Pencil, Plus, Power, RotateCcw, Search } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import useToast from '../../hooks/useToast';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/common/DataTable';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmployeeDetailModal from '../../components/employees/EmployeeDetailModal';
import {
  getEmployeeByIdRequest,
  getEmployeesRequest,
  updateEmployeeStatusRequest,
} from '../../services/employeeService';
import { getDepartmentsRequest } from '../../services/departmentService';

const INITIAL_FILTERS = {
  search: '',
  department: '',
  role: '',
  status: '',
};

const EmployeesPage = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 350);
  const [page, setPage] = useState(1);

  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [togglingEmployee, setTogglingEmployee] = useState(null);
  const [toggleLoading, setToggleLoading] = useState(false);

  useEffect(() => {
    getDepartmentsRequest(false)
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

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
      await fetchEmployees();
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

  const columns = [
    {
      key: 'name',
      header: 'Employee',
      render: (emp) => (
        <div className="min-w-0 max-w-[210px]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-medium text-slate-900 truncate">{emp.name}</span>
            <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium capitalize text-slate-600">
              {emp.role}
            </span>
          </div>
          <div className="text-xs text-slate-500 truncate">{emp.email}</div>
          {emp.designation && (
            <div className="text-[11px] text-slate-400 truncate">{emp.designation}</div>
          )}
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Dept & Manager',
      cellClassName: 'text-xs text-slate-700',
      render: (emp) => (
        <div>
          <div className="font-medium text-slate-800 whitespace-nowrap">
            {emp.department?.name || '-'}
          </div>
          <div className="text-[11px] text-slate-500 whitespace-nowrap">
            Mgr: {emp.manager?.name || '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'joiningDate',
      header: 'Joined',
      cellClassName: 'text-xs text-slate-600 whitespace-nowrap',
      render: (emp) =>
        emp.joiningDate
          ? new Intl.DateTimeFormat('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              timeZone: 'UTC',
            }).format(new Date(emp.joiningDate))
          : '-',
    },
    {
      key: 'status',
      header: 'Status',
      render: (emp) => <StatusBadge status={emp.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (emp) => {
        const isSelf = emp._id === currentUser?._id;
        return (
          <div className="inline-flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="px-2"
              onClick={() => handleViewDetails(emp)}
            >
              <Eye className="h-3.5 w-3.5" />
              View
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="px-2"
              onClick={() => navigate(`/admin/employees/${emp._id}/edit`)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            {!isSelf && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTogglingEmployee(emp)}
                className={`px-2 ${
                  emp.status === 'active'
                    ? 'text-rose-700 border-rose-200 hover:bg-rose-50'
                    : 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                {emp.status === 'active' ? 'Deactivate' : 'Activate'}
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Management"
        subtitle="Directory, role assignments, reporting lines, and active status."
        actions={
          <Link to="/admin/employees/new">
            <Button size="md">
              <Plus className="h-4 w-4" />
              Add Employee
            </Button>
          </Link>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="lg:col-span-2">
            <Input
              label="Search"
              icon={Search}
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search by name or email..."
            />
          </div>

          <Select
            label="Department"
            value={filters.department}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </Select>

          <Select
            label="Role"
            value={filters.role}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </Select>

          <Select
            label="Status"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>

        <div className="mt-3 flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFilters(INITIAL_FILTERS);
              setPage(1);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={employees}
        loading={loading}
        error={error}
        pagination={pagination}
        onPageChange={setPage}
        emptyTitle="No employees found"
        emptyDescription="Adjust your search or filters, or add a new employee."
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
