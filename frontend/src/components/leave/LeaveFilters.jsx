import { RotateCcw, Search } from 'lucide-react';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';

const LEAVE_STATUS_OPTIONS = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

const LeaveFilters = ({
  filters,
  onChange,
  onReset,
  leaveTypes = [],
  showEmployeeSearch = false,
}) => {
  const handleField = (key, value) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        {showEmployeeSearch && (
          <Input
            label="Employee"
            icon={Search}
            value={filters.search || ''}
            onChange={(e) => handleField('search', e.target.value)}
            placeholder="Name or email..."
          />
        )}

        <Select
          label="Leave Type"
          value={filters.leaveType || ''}
          onChange={(e) => handleField('leaveType', e.target.value)}
        >
          <option value="">All Leave Types</option>
          {leaveTypes.map((lt) => (
            <option key={lt._id} value={lt._id}>
              {lt.name}
            </option>
          ))}
        </Select>

        <Select
          label="Status"
          value={filters.status || ''}
          onChange={(e) => handleField('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {LEAVE_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </Select>

        <Input
          type="date"
          label="On Date"
          value={filters.date || ''}
          onChange={(e) => handleField('date', e.target.value)}
        />

        <div>
          <Button variant="secondary" size="md" onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LeaveFilters;
