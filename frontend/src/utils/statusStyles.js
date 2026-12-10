const STATUS_STYLE_MAP = {
  Present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Late: 'bg-amber-50 text-amber-700 border-amber-200',
  'Half Day': 'bg-sky-50 text-sky-700 border-sky-200',
  Absent: 'bg-rose-50 text-rose-700 border-rose-200',
  'Not Checked In': 'bg-slate-100 text-slate-600 border-slate-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const getStatusBadgeStyle = (status) => {
  return (
    STATUS_STYLE_MAP[status] ||
    'bg-slate-100 text-slate-700 border-slate-200'
  );
};
