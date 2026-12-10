export const CardSkeleton = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-white p-4 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="h-7 w-7 rounded-lg bg-slate-100" />
          </div>
          <div className="mt-3 h-7 w-16 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-28 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
};

export const TableSkeleton = ({ rows = 5, columns = 5 }) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 flex gap-6">
        {Array.from({ length: columns }).map((_, idx) => (
          <div key={idx} className="h-3 w-20 rounded bg-slate-200" />
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-5 py-3.5 flex items-center gap-6">
            {Array.from({ length: columns }).map((__, cIdx) => (
              <div
                key={cIdx}
                className="h-3.5 flex-1 rounded bg-slate-100"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
