const VARIANTS = {
  primary:
    'bg-indigo-600 text-white hover:bg-indigo-700 border-transparent shadow-[0_1px_2px_rgba(15,23,42,0.08)]',
  secondary:
    'bg-white text-slate-700 hover:bg-slate-50 border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 border-transparent shadow-[0_1px_2px_rgba(15,23,42,0.08)]',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 border-transparent',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-10 px-5 text-sm gap-2',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center rounded-lg border font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export default Button;
