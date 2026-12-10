import { Inbox } from 'lucide-react';

const EmptyState = ({
  title = 'No records found',
  description = 'Try adjusting your filters or check back later.',
  action = null,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="h-9 w-9 rounded-lg border border-slate-200 bg-slate-50 text-slate-400 flex items-center justify-center mb-2.5">
        <Inbox className="h-4 w-4" />
      </div>
      <h3 className="text-sm font-medium text-slate-900">{title}</h3>
      <p className="mt-0.5 text-xs text-slate-500 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};

export default EmptyState;
