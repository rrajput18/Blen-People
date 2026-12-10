import { useEffect, useState } from 'react';
import { Calendar, Clock, LogIn, LogOut, Timer } from 'lucide-react';
import {
  checkInRequest,
  checkOutRequest,
  getMyTodayAttendanceRequest,
} from '../../services/attendanceService';
import useToast from '../../hooks/useToast';
import { useNotifications } from '../../context/NotificationContext';
import Button from '../common/Button';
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

  useEffect(() => {
    if (!isCheckedIn || isCheckedOut) return undefined;
    const interval = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(interval);
  }, [isCheckedIn, isCheckedOut]);

  const liveMinutes =
    isCheckedIn && !isCheckedOut && record?.checkInTime
      ? Math.max(
          0,
          Math.floor((nowTick - new Date(record.checkInTime).getTime()) / 60000)
        )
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
    <section className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
      <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-indigo-600" />
              {todayData?.date ? formatAttendanceDate(todayData.date) : 'Today'}
            </span>
            <span className="text-slate-300">·</span>
            <StatusBadge status={todayStatus} />
          </div>
          {todayData?.shiftRules && (
            <p className="text-xs text-slate-500">
              Shift {todayData.shiftRules.shiftStart} ({timezone}) ·{' '}
              {todayData.shiftRules.lateGraceMinutes}m grace · Half day &lt;{' '}
              {Math.floor(todayData.shiftRules.halfDayMaxMinutes / 60)}h
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            onClick={handleCheckIn}
            disabled={loading || submitting || isCheckedIn}
            size="md"
          >
            <LogIn className="h-4 w-4" />
            {submitting && !isCheckedIn ? 'Checking In...' : 'Check In'}
          </Button>
          <Button
            variant="secondary"
            onClick={handleCheckOut}
            disabled={loading || submitting || !isCheckedIn || isCheckedOut}
            size="md"
          >
            <LogOut className="h-4 w-4" />
            {submitting && isCheckedIn && !isCheckedOut
              ? 'Checking Out...'
              : 'Check Out'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="px-5 pb-4">
          <ErrorAlert message={error} />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-t border-slate-200 bg-slate-50/50">
        <div className="px-5 py-3 flex items-center justify-between sm:block">
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            Check-In
          </span>
          <p className="sm:mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {loading ? '-' : formatTime(record?.checkInTime, timezone)}
          </p>
        </div>

        <div className="px-5 py-3 flex items-center justify-between sm:block">
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            Check-Out
          </span>
          <p className="sm:mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {loading ? '-' : formatTime(record?.checkOutTime, timezone)}
          </p>
        </div>

        <div className="px-5 py-3 flex items-center justify-between sm:block">
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5 text-slate-400" />
            Working Hours
          </span>
          <p className="sm:mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {loading
              ? '-'
              : isCheckedIn
              ? `${formatMinutesToHours(liveMinutes)}${
                  !isCheckedOut ? ' · Live' : ''
                }`
              : '0h 0m'}
          </p>
        </div>
      </div>
    </section>
  );
};

export default CheckInOutCard;
