import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, UserPlus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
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
import { formatAttendanceDate } from '../../utils/formatDate';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminDashboardRequest()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message || 'Failed to load admin dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const summary = data?.summary;
  const charts = data?.charts;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Overview"
        subtitle={
          data?.todayDate
            ? `${formatAttendanceDate(data.todayDate)} · Executive attendance & leave analytics`
            : 'Executive attendance and leave analytics'
        }
        actions={
          <>
            <Link to="/admin/reports">
              <Button variant="secondary" size="md">
                <BarChart3 className="h-4 w-4" />
                Reports
              </Button>
            </Link>
            <Link to="/admin/employees/new">
              <Button size="md">
                <UserPlus className="h-4 w-4" />
                Add Employee
              </Button>
            </Link>
          </>
        }
      />

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <>
          {/* Two-Panel Executive KPI Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Workforce Today
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                <div className="px-4 py-3.5">
                  <p className="text-xs text-slate-500">Total Active</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                    {summary?.totalEmployees ?? 0}
                  </p>
                </div>
                <div className="px-4 py-3.5">
                  <p className="text-xs text-slate-500">Present</p>
                  <p className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums">
                    {summary?.presentToday ?? 0}
                  </p>
                </div>
                <div className="px-4 py-3.5">
                  <p className="text-xs text-slate-500">Late</p>
                  <p className="mt-1 text-xl font-semibold text-amber-700 tabular-nums">
                    {summary?.lateToday ?? 0}
                  </p>
                </div>
                <div className="px-4 py-3.5">
                  <p className="text-xs text-slate-500">Absent</p>
                  <p className="mt-1 text-xl font-semibold text-rose-700 tabular-nums">
                    {summary?.absentToday ?? 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Leave Pipeline
              </div>
              <div className="grid grid-cols-3 divide-x divide-slate-200">
                <Link
                  to="/admin/leaves?status=Pending"
                  className="px-4 py-3.5 hover:bg-slate-50/70 transition-colors"
                >
                  <p className="text-xs text-slate-500">Pending</p>
                  <p className="mt-1 text-xl font-semibold text-indigo-700 tabular-nums">
                    {summary?.pendingLeaves ?? 0}
                  </p>
                </Link>
                <div className="px-4 py-3.5">
                  <p className="text-xs text-slate-500">Approved</p>
                  <p className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums">
                    {summary?.approvedLeaves ?? 0}
                  </p>
                </div>
                <div className="px-4 py-3.5">
                  <p className="text-xs text-slate-500">Rejected</p>
                  <p className="mt-1 text-xl font-semibold text-rose-700 tabular-nums">
                    {summary?.rejectedLeaves ?? 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Charts (2-col) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MonthlyAttendanceChart data={charts?.monthlyAttendance || []} />
            <DepartmentEmployeesChart data={charts?.departmentEmployees || []} />
          </div>

          {/* Secondary Analytics Row (3-col) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <AttendanceStatusChart data={charts?.attendanceStatus || []} />
            <LeaveDistributionChart data={charts?.leaveDistribution || []} />
            <LeaveUsageChart data={charts?.leaveUsage || []} />
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
