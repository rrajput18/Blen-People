import { useCallback, useEffect, useState } from 'react';
import AttendanceFilters from '../../components/attendance/AttendanceFilters';
import AttendanceTable from '../../components/attendance/AttendanceTable';
import { getMyAttendanceRequest } from '../../services/attendanceService';

const INITIAL_FILTERS = {
  date: '',
  startDate: '',
  endDate: '',
  status: '',
};

const AttendanceHistoryPage = () => {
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Attendance History
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Filter and inspect your historical check-in, check-out, and working hours.
        </p>
      </div>

      <AttendanceFilters
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        onReset={() => {
          setFilters(INITIAL_FILTERS);
          setPage(1);
        }}
      />

      <AttendanceTable
        records={records}
        pagination={pagination}
        loading={loading}
        error={error}
        onPageChange={setPage}
      />
    </div>
  );
};

export default AttendanceHistoryPage;
