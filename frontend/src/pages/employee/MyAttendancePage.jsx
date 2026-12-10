import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, Clock, Percent } from 'lucide-react';
import CheckInOutCard from '../../components/attendance/CheckInOutCard';
import MetricCard from '../../components/common/MetricCard';
import Button from '../../components/common/Button';
import { CardSkeleton } from '../../components/common/Skeleton';
import { getEmployeeDashboardRequest } from '../../services/dashboardService';

const MyAttendancePage = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await getEmployeeDashboardRequest();
      setSummary(res.data?.monthlyAttendance || null);
    } catch {
      // Handled gracefully inside CheckInOutCard
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            My Attendance
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Daily check-in console and current month summary.
          </p>
        </div>

        <Link to="/attendance/history">
          <Button variant="secondary" size="md">
            Full Attendance History
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      <CheckInOutCard onAttendanceUpdated={fetchSummary} />

      <div>
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          This Month at a Glance ({summary?.month || 'Current Month'})
        </h2>
        {loading ? (
          <CardSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Attendance Rate"
              value={`${summary?.percentage ?? 0}%`}
              caption={`${summary?.workingDaysElapsed ?? 0} working days elapsed`}
              icon={Percent}
              accent="indigo"
            />
            <MetricCard
              label="On-Time (Present)"
              value={summary?.presentCount ?? 0}
              caption="Checked in within grace window"
              icon={CalendarCheck2}
              accent="emerald"
            />
            <MetricCard
              label="Late Check-Ins"
              value={summary?.lateCount ?? 0}
              caption="Checked in after grace window"
              icon={Clock}
              accent="amber"
            />
            <MetricCard
              label="Half Days"
              value={summary?.halfDayCount ?? 0}
              caption="Worked under minimum shift hours"
              icon={Clock}
              accent="slate"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default MyAttendancePage;
