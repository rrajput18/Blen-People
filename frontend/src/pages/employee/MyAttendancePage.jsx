import { useCallback, useEffect, useState } from 'react';
import CheckInOutCard from '../../components/attendance/CheckInOutCard';
import AttendanceFilters from '../../components/attendance/AttendanceFilters';
import AttendanceTable from '../../components/attendance/AttendanceTable';
import { getMyAttendanceRequest } from '../../services/attendanceService';

const INITIAL_FILTERS = {
  date: '',
  startDate: '',
  endDate: '',
  status: '',
};

const MyAttendancePage = () => {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyAttendanceRequest({
        ...filters,
        page,
        limit: 10,
      });
      setRecords(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load attendance history');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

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
        <h1 className="text-2xl font-bold text-slate-900">My Attendance</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Check in/out daily and review your attendance history.
        </p>
      </div>

      <CheckInOutCard onAttendanceUpdated={fetchHistory} />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Attendance History
        </h2>
        <AttendanceFilters
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleReset}
        />
        <AttendanceTable
          records={records}
          pagination={pagination}
          loading={loading}
          error={error}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
};

export default MyAttendancePage;
