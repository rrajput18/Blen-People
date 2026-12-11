import { CalendarCheck2 } from 'lucide-react';

const LeaveBalanceCards = ({ leaveBalances = [] }) => {
  const currentYear = new Date().getUTCFullYear();
  const visibleBalances = leaveBalances.filter((bal) => {
    const type = bal.leaveType;
    const matchesYear = !bal.year || bal.year === currentYear;
    return type && type.isActive !== false && matchesYear;
  });

  if (visibleBalances.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {visibleBalances.map((bal) => {
        const type = bal.leaveType;
        const isPaid = type?.isPaid !== false;
        const remaining = Math.max(0, (bal.allocated || 0) - (bal.used || 0));

        return (
          <div
            key={type._id || type.name}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                {type.name}
              </span>
              <span className="h-7 w-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <CalendarCheck2 className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {isPaid ? remaining : '∞'}
              </span>
              <span className="text-xs text-slate-500">
                {isPaid
                  ? `${remaining === 1 ? 'day' : 'days'} available`
                  : 'unpaid'}
              </span>
            </div>

            {isPaid ? (
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                <span>Allocated: {bal.allocated}</span>
                <span>Used: {bal.used}</span>
              </div>
            ) : (
              <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                No yearly balance deduction
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default LeaveBalanceCards;
