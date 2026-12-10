import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { CardSkeleton } from '../../components/common/Skeleton';
import {
  AttendanceStatusChart,
  DepartmentEmployeesChart,
  LeaveDistributionChart,
  LeaveUsageChart,
  MonthlyAttendanceChart,
} from '../../components/charts/AdminCharts';
import { getAdminDashboardRequest } from '../../services/dashboardService';
import { getAllAttendanceRequest } from '../../services/attendanceService';
import { getLeavesRequest } from '../../services/leaveService';
import useToast from '../../hooks/useToast';

const downloadCsv = (filename, headers, rows) => {
  const escapeCell = (val) =>
    `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const ReportsAnalyticsPage = () => {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminDashboardRequest()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message || 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  const fetchAllPages = async (fetcher) => {
    const first = await fetcher({ limit: 100, page: 1 });
    const all = [...(first.data || [])];
    const totalPages = first.pagination?.totalPages || 1;
    for (let p = 2; p <= totalPages; p += 1) {
      const next = await fetcher({ limit: 100, page: p });
      all.push(...(next.data || []));
    }
    return all;
  };

  const handleExportAttendance = async () => {
    setExporting('attendance');
    try {
      const items = await fetchAllPages(getAllAttendanceRequest);
      const rows = items.map((r) => [
        r.employee?.name || '',
        r.employee?.email || '',
        r.employee?.department?.name || '',
        r.date,
        r.checkInTime ? new Date(r.checkInTime).toISOString() : '',
        r.checkOutTime ? new Date(r.checkOutTime).toISOString() : '',
        r.workingMinutes ?? 0,
        r.status,
      ]);
      downloadCsv(
        `blen-attendance-report-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Employee', 'Email', 'Department', 'Date', 'Check In', 'Check Out', 'Working Minutes', 'Status'],
        rows
      );
      showToast('Attendance CSV exported', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to export attendance', 'error');
    } finally {
      setExporting('');
    }
  };

  const handleExportLeaves = async () => {
    setExporting('leaves');
    try {
      const items = await fetchAllPages(getLeavesRequest);
      const rows = items.map((l) => [
        l.employee?.name || '',
        l.employee?.email || '',
        l.leaveType?.name || '',
        new Date(l.startDate).toISOString().slice(0, 10),
        new Date(l.endDate).toISOString().slice(0, 10),
        l.totalDays,
        l.status,
        l.reason,
      ]);
      downloadCsv(
        `blen-leave-report-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Employee', 'Email', 'Leave Type', 'Start Date', 'End Date', 'Total Days', 'Status', 'Reason'],
        rows
      );
      showToast('Leave report CSV exported', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to export leaves', 'error');
    } finally {
      setExporting('');
    }
  };

  const charts = data?.charts;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organization-wide attendance trends, leave usage, and CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportAttendance}
            disabled={exporting === 'attendance'}
          >
            <Download className="h-3.5 w-3.5" />
            {exporting === 'attendance' ? 'Exporting...' : 'Export Attendance CSV'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportLeaves}
            disabled={exporting === 'leaves'}
          >
            <Download className="h-3.5 w-3.5" />
            {exporting === 'leaves' ? 'Exporting...' : 'Export Leaves CSV'}
          </Button>
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MonthlyAttendanceChart data={charts?.monthlyAttendance || []} />
            <LeaveUsageChart data={charts?.leaveUsage || []} />
            <DepartmentEmployeesChart data={charts?.departmentEmployees || []} />
            <LeaveDistributionChart data={charts?.leaveDistribution || []} />
          </div>
          <AttendanceStatusChart data={charts?.attendanceStatus || []} />
        </div>
      )}
    </div>
  );
};

export default ReportsAnalyticsPage;
