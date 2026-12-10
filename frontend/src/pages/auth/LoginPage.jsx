import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, Mail, LogIn } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import ErrorAlert from '../../components/common/ErrorAlert';

const getLandingPath = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'manager') return '/manager/dashboard';
  return '/dashboard';
};

const DEMO_ACCOUNTS = [
  { label: 'Employee', email: 'employee@blenpeople.com', password: 'Employee@123' },
  { label: 'Manager', email: 'manager@blenpeople.com', password: 'Manager@123' },
  { label: 'Admin', email: 'admin@blenpeople.com', password: 'Admin@123' },
];

const LoginPage = () => {
  const { login, isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated && user) {
    return <Navigate to={getLandingPath(user.role)} replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const loggedUser = await login(values);
      showToast(`Welcome back, ${loggedUser.name}`, 'success');
      navigate(getLandingPath(loggedUser.role), { replace: true });
    } catch (err) {
      setServerError(err.message || 'Invalid email or password');
    }
  };

  const fillDemo = (acct) => {
    setValue('email', acct.email, { shouldValidate: true });
    setValue('password', acct.password, { shouldValidate: true });
    setServerError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)] p-7">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <rect x="4" y="4" width="7" height="7" rx="1.5" />
              <rect x="13" y="4" width="7" height="7" rx="1.5" />
              <rect x="4" y="13" width="16" height="7" rx="1.5" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900">
              Sign in to BLEN People
            </h1>
            <p className="text-xs text-slate-500">
              Workforce attendance &amp; leave workspace
            </p>
          </div>
        </div>

        {serverError && (
          <div className="mb-4">
            <ErrorAlert message={serverError} />
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            type="email"
            label="Work Email"
            icon={Mail}
            placeholder="you@blenpeople.com"
            error={errors.email?.message}
            {...register('email', {
              required: 'Email is required',
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Enter a valid email address',
              },
            })}
          />

          <Input
            type="password"
            label="Password"
            icon={Lock}
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required',
            })}
          />

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            <LogIn className="h-4 w-4" />
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-200">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
            Demo Credentials
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acct) => (
              <Button
                key={acct.label}
                variant="secondary"
                size="sm"
                onClick={() => fillDemo(acct)}
              >
                {acct.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
