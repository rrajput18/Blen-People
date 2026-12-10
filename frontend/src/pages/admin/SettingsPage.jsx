import { useEffect, useState } from 'react';
import { Clock, Globe, ShieldCheck } from 'lucide-react';
import { getSystemSettingsRequest } from '../../services/authService';
import ErrorAlert from '../../components/common/ErrorAlert';
import { CardSkeleton } from '../../components/common/Skeleton';

const SettingsPage = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getSystemSettingsRequest()
      .then((res) => setSettings(res.data))
      .catch((err) => setError(err.message || 'Failed to load settings'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Workspace Settings
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Attendance policy thresholds and active backend configuration.
        </p>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <CardSkeleton count={3} />
      ) : settings ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-indigo-600" />
              Attendance Shift Policy
            </div>
            <div className="space-y-3 text-xs border-t border-slate-100 pt-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Shift Start Time</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {settings.shiftStart}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Late Grace Period</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {settings.lateGraceMinutes} minutes
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Half Day Threshold</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  &lt; {settings.halfDayMaxMinutes} minutes (
                  {Math.floor(settings.halfDayMaxMinutes / 60)} hrs)
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Globe className="h-4 w-4 text-indigo-600" />
              Environment &amp; Localization
            </div>
            <div className="space-y-3 text-xs border-t border-slate-100 pt-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Company Timezone</span>
                <span className="font-semibold text-slate-900">
                  {settings.companyTimezone}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Runtime Environment</span>
                <span className="font-semibold text-slate-900 capitalize">
                  {settings.environment}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 pt-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>
                  Managed via backend environment variables for security.
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default SettingsPage;
