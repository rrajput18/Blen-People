const MetricCard = ({ label, value, caption, icon: Icon, accent = 'slate' }) => {
  const accentMap = {
    slate: 'text-slate-600 bg-slate-100',
    indigo: 'text-indigo-600 bg-indigo-50',
    emerald: 'text-emerald-600 bg-emerald-50',
    amber: 'text-amber-600 bg-amber-50',
    rose: 'text-rose-600 bg-rose-50',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {Icon && (
          <span
            className={`h-7 w-7 rounded-lg flex items-center justify-center ${
              accentMap[accent] || accentMap.slate
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
        {value}
      </div>
      {caption && (
        <p className="mt-1 text-xs text-slate-500 truncate">{caption}</p>
      )}
    </div>
  );
};

export default MetricCard;
