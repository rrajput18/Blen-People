import { useCallback, useEffect, useState } from 'react';
import AttendanceFilters from '../../components/attendance/AttendanceFilters';
import AttendanceTable from '../../components/attendance/AttendanceTable';
import { getAllAttendanceRequest } from '../../services/attendanceService';
import { getDepartmentsRequest } from '../../services/departmentService';
import useDebounce from '../../hooks/useDebounce';

const INITIAL_FILTERS = {
  search: '',
  department: '',
  date: '',
  startDate: '',
  endDate: '',
  status: '',
};

const AttendanceManagementPage = ({ mode = 'admin' }) => {
  const isAdmin = mode === 'admin';
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 350);
  const [page, setPage] = useState(1);
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    getDepartmentsRequest(true)
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, [isAdmin]);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAllAttendanceRequest({
        search: debouncedSearch,
        department: isAdmin ? filters.department : '',
        date: filters.date,
        startDate: filters.startDate,
        endDate: filters.endDate,
        status: filters.status,
        page,
        limit: 10,
      });
      setRecords(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    filters.department,
    filters.date,
    filters.startDate,
    filters.endDate,
    filters.status,
    isAdmin,
    page,
  ]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleFilterChange = (nextFilters) => {
    setFilters(nextFilters);
    setPage(1);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {isAdmin ? 'Organization Attendance' : 'Team Attendance'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isAdmin
            ? 'Monitor and filter attendance across all employees and departments.'
            : 'Track daily check-ins, working hours, and statuses for your assigned team.'}
        </p>
      </div>

      <AttendanceFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
        showEmployeeSearch
        showDepartmentFilter={isAdmin}
        departments={departments}
      />

      <AttendanceTable
        records={records}
        pagination={pagination}
        loading={loading}
        error={error}
        onPageChange={setPage}
        showEmployeeColumn
      />
    </div>
  );
};

export default AttendanceManagementPage;
