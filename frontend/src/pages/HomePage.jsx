import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, AlertCircle, Server } from 'lucide-react';
import { checkApiHealth } from '../services/healthService';

const HomePage = () => {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadHealth = async () => {
      try {
        const res = await checkApiHealth();
        if (isMounted) {
          setHealth(res.data);
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to reach backend API');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadHealth();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-sm p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {import.meta.env.VITE_APP_NAME || 'BLEN People'}
            </h1>
            <p className="text-sm text-slate-500">
              Employee Leave &amp; Attendance Management System
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
            <Activity className="h-4 w-4 text-indigo-600" />
            <span>System Foundation Status</span>
          </div>

          {loading && (
            <p className="text-sm text-slate-500">Checking backend connectivity...</p>
          )}

          {!loading && error && (
            <div className="flex items-start gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && health && (
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-emerald-700 font-medium">
                <CheckCircle2 className="h-4 w-4" />
                <span>API Connected ({health.status})</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-600">
                <div>
                  <span className="font-medium text-slate-800">Environment:</span>{' '}
                  {health.environment}
                </div>
                <div>
                  <span className="font-medium text-slate-800">Database:</span>{' '}
                  {health.database}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default HomePage;
