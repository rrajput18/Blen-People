import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import DataTable from '../../components/common/DataTable';
import Input from '../../components/common/Input';
import StatusBadge from '../../components/common/StatusBadge';
import useDebounce from '../../hooks/useDebounce';
import { getEmployeesRequest } from '../../services/employeeService';
import { formatAttendanceDate } from '../../utils/formatDate';

const TeamMembersPage = () => {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);
  const [members, setMembers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTeam = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getEmployeesRequest({
        search: debouncedSearch,
        page,
        limit: 10,
      });
      setMembers(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const columns = [
    {
      key: 'name',
      header: 'Employee',
      render: (emp) => (
        <div>
          <p className="font-medium text-slate-900">{emp.name}</p>
          <p className="text-xs text-slate-500">{emp.email}</p>
        </div>
      ),
    },
    {
      key: 'designation',
      header: 'Role / Designation',
      render: (emp) => (
        <span className="text-slate-700 text-xs">
          {emp.designation || emp.role}
        </span>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (emp) => (
        <span className="text-slate-700 text-xs">
          {emp.department?.name || '—'}
        </span>
      ),
    },
    {
      key: 'joiningDate',
      header: 'Joined',
      render: (emp) => (
        <span className="text-slate-600 text-xs">
          {formatAttendanceDate(emp.joiningDate)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (emp) => <StatusBadge status={emp.status} />,
    },
    {
      key: 'actions',
      header: 'Details',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (emp) => (
        <Link
          to={`/manager/team/${emp._id}`}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Eye className="h-3.5 w-3.5" />
          View Details
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Team Members
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View assigned team members, leave balances, and attendance history.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <Input
            icon={Search}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search team by name or email..."
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={members}
        loading={loading}
        error={error}
        pagination={pagination}
        onPageChange={setPage}
        emptyTitle="No team members found"
        emptyDescription="No employees assigned to your team match this search."
      />
    </div>
  );
};

export default TeamMembersPage;
