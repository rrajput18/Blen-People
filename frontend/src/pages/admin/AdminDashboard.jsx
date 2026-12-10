import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Clock,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import MetricCard from '../../components/common/MetricCard';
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Organization Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data?.todayDate
              ? `Live workforce attendance and leave metrics for ${formatAttendanceDate(
                  data.todayDate
                )}`
              : 'Live workforce attendance and leave metrics'}
          </p>
        </div>

        <div className="flex items-center gap-2">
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
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <>
          {/* Primary Workforce & Today Attendance Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Total Employees"
              value={summary?.totalEmployees ?? 0}
              caption={`${summary?.inactiveEmployees ?? 0} deactivated`}
              icon={Users}
              accent="indigo"
            />
            <MetricCard
              label="Present Today"
              value={summary?.presentToday ?? 0}
              caption="On-time check-ins"
              icon={UserCheck}
              accent="emerald"
            />
            <MetricCard
              label="Late Today"
              value={summary?.lateToday ?? 0}
              caption="After grace window"
              icon={Clock}
              accent="amber"
            />
            <MetricCard
              label="Absent Today"
              value={summary?.absentToday ?? 0}
              caption="Not checked in yet"
              icon={AlertCircle}
              accent="rose"
            />
          </div>

          {/* Restrained Leave Status Summary Strip */}
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Leave Pipeline
            </span>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <Link
                to="/admin/leaves?status=Pending"
                className="flex items-center gap-2 hover:text-indigo-600"
              >
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="text-slate-600">Pending Leaves:</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {summary?.pendingLeaves ?? 0}
                </span>
              </Link>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-slate-600">Approved Leaves:</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {summary?.approvedLeaves ?? 0}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                <span className="text-slate-600">Rejected Leaves:</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {summary?.rejectedLeaves ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MonthlyAttendanceChart data={charts?.monthlyAttendance || []} />
            <DepartmentEmployeesChart data={charts?.departmentEmployees || []} />
            <LeaveDistributionChart data={charts?.leaveDistribution || []} />
            <AttendanceStatusChart data={charts?.attendanceStatus || []} />
          </div>

          <LeaveUsageChart data={charts?.leaveUsage || []} />
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
