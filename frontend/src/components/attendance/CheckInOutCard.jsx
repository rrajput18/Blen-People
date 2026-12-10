import { useEffect, useState } from 'react';
import {
  Clock,
  LogIn,
  LogOut,
  Calendar,
  Timer,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  checkInRequest,
  checkOutRequest,
  getMyTodayAttendanceRequest,
} from '../../services/attendanceService';
import useToast from '../../hooks/useToast';
import { useNotifications } from '../../context/NotificationContext';
import StatusBadge from '../common/StatusBadge';
import ErrorAlert from '../common/ErrorAlert';
import {
  formatAttendanceDate,
  formatMinutesToHours,
  formatTime,
} from '../../utils/formatDate';

const CheckInOutCard = ({
  onAttendanceUpdated,
  externalTodayData = undefined,
  externalLoading = false,
}) => {
  const { showToast } = useToast();
  const { fetchNotifications } = useNotifications();
  const hasExternalData = externalTodayData !== undefined;

  const [todayData, setTodayData] = useState(externalTodayData || null);
  const [loading, setLoading] = useState(hasExternalData ? externalLoading : true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [nowTick, setNowTick] = useState(Date.now());

  const fetchToday = async () => {
    try {
      setError('');
      const res = await getMyTodayAttendanceRequest();
      setTodayData(res.data);
    } catch (err) {
      setError(err.message || "Failed to load today's attendance");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hasExternalData) {
      setTodayData(externalTodayData);
      setLoading(externalLoading);
      return;
    }
    fetchToday();
  }, [hasExternalData, externalTodayData, externalLoading]);

  const record = todayData?.record || null;
  const timezone = todayData?.timezone || 'Asia/Kolkata';
  const isCheckedIn = Boolean(record?.checkInTime);
  const isCheckedOut = Boolean(record?.checkOutTime);

  // Live elapsed counter while checked in and not yet checked out
  useEffect(() => {
    if (!isCheckedIn || isCheckedOut) return undefined;
    const interval = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(interval);
  }, [isCheckedIn, isCheckedOut]);

  const liveMinutes =
    isCheckedIn && !isCheckedOut && record?.checkInTime
      ? Math.max(0, Math.floor((nowTick - new Date(record.checkInTime).getTime()) / 60000))
      : record?.workingMinutes || 0;

  const handleCheckIn = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await checkInRequest();
      showToast(res.message || 'Checked in successfully', 'success');
      if (!hasExternalData) {
        await fetchToday();
      }
      await Promise.all([
        onAttendanceUpdated?.(),
        fetchNotifications({ limit: 8, page: 1 }),
      ]);
    } catch (err) {
      const msg = err.message || 'Unable to check in';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await checkOutRequest();
      showToast(res.message || 'Checked out successfully', 'success');
      if (!hasExternalData) {
        await fetchToday();
      }
      await onAttendanceUpdated?.();
    } catch (err) {
      const msg = err.message || 'Unable to check out';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const todayStatus = record?.status || 'Not Checked In';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full px-3 py-1">
              <Calendar className="h-3.5 w-3.5" />
              {todayData?.date ? formatAttendanceDate(todayData.date) : 'Today'}
            </span>
            <StatusBadge status={todayStatus} />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Today&apos;s Attendance
          </h2>
          {todayData?.shiftRules && (
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              Shift starts at {todayData.shiftRules.shiftStart} ({timezone}) · Grace:{' '}
              {todayData.shiftRules.lateGraceMinutes}m · Half Day &lt;{' '}
              {Math.floor(todayData.shiftRules.halfDayMaxMinutes / 60)}h
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCheckIn}
            disabled={loading || submitting || isCheckedIn}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
          >
            <LogIn className="h-4 w-4" />
            {submitting && !isCheckedIn ? 'Checking In...' : 'Check In'}
          </button>

          <button
            type="button"
            onClick={handleCheckOut}
            disabled={loading || submitting || !isCheckedIn || isCheckedOut}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
          >
            <LogOut className="h-4 w-4" />
            {submitting && isCheckedIn && !isCheckedOut
              ? 'Checking Out...'
              : 'Check Out'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorAlert message={error} />
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Clock className="h-4 w-4 text-emerald-600" />
            Check-In Time
          </div>
          <p className="mt-1.5 text-lg font-semibold text-slate-900">
            {loading ? '...' : formatTime(record?.checkInTime, timezone)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-indigo-600" />
            Check-Out Time
          </div>
          <p className="mt-1.5 text-lg font-semibold text-slate-900">
            {loading ? '...' : formatTime(record?.checkOutTime, timezone)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Timer className="h-4 w-4 text-amber-600" />
            Working Hours
          </div>
          <p className="mt-1.5 text-lg font-semibold text-slate-900">
            {loading
              ? '...'
              : isCheckedIn
              ? `${formatMinutesToHours(liveMinutes)}${
                  !isCheckedOut ? ' (live)' : ''
                }`
              : '0h 0m'}
          </p>
        </div>
      </div>
    </section>
  );
};

export default CheckInOutCard;
