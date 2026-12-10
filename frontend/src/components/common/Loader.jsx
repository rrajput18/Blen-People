import { Loader2 } from 'lucide-react';

const Loader = ({ label = 'Loading...' }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-2">
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
};

export default Loader;
