import { Inbox } from 'lucide-react';

const EmptyState = ({
  title = 'No records found',
  description = 'Try adjusting your filters or check back later.',
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="h-11 w-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-xs text-slate-500 max-w-sm">{description}</p>
    </div>
  );
};

export default EmptyState;
