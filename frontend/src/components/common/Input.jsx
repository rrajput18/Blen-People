import { forwardRef } from 'react';

const Input = forwardRef(
  ({ label, error, hint, className = '', icon: Icon, ...rest }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            {label}
          </label>
        )}
        <div className="relative">
          {Icon && (
            <Icon className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          )}
          <input
            ref={ref}
            className={`w-full h-9 rounded-lg border border-slate-200 bg-white ${
              Icon ? 'pl-9 pr-3' : 'px-3'
            } text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:bg-slate-50 disabled:text-slate-500 ${
              error ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15' : ''
            } ${className}`}
            {...rest}
          />
        </div>
        {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
