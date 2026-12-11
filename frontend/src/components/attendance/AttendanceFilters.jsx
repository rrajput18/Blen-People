import { RotateCcw, Search } from 'lucide-react';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';

const STATUS_OPTIONS = ['Present', 'Late', 'Half Day', 'Absent'];

const AttendanceFilters = ({
  filters,
  onChange,
  onReset,
  showEmployeeSearch = false,
  showDepartmentFilter = false,
  departments = [],
}) => {
  const handleField = (key, value) => {
    if (key === 'date' && value) {
      onChange({ ...filters, date: value, startDate: '', endDate: '' });
      return;
    }
    if ((key === 'startDate' || key === 'endDate') && value) {
      onChange({ ...filters, [key]: value, date: '' });
      return;
    }
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        {showEmployeeSearch && (
          <div className="lg:col-span-2">
            <Input
              label="Employee"
              icon={Search}
              value={filters.search || ''}
              onChange={(e) => handleField('search', e.target.value)}
              placeholder="Name or email..."
            />
          </div>
        )}

        {showDepartmentFilter && (
          <Select
            label="Department"
            value={filters.department || ''}
            onChange={(e) => handleField('department', e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept._id} value={dept._id}>
                {dept.name}
              </option>
            ))}
          </Select>
        )}

        <Input
          type="date"
          label="Exact Date"
          value={filters.date || ''}
          onChange={(e) => handleField('date', e.target.value)}
        />

        <Input
          type="date"
          label="From Date"
          value={filters.startDate || ''}
          onChange={(e) => handleField('startDate', e.target.value)}
        />

        <Input
          type="date"
          label="To Date"
          min={filters.startDate || undefined}
          value={filters.endDate || ''}
          onChange={(e) => handleField('endDate', e.target.value)}
        />

        <Select
          label="Status"
          value={filters.status || ''}
          onChange={(e) => handleField('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </Select>

        {!showEmployeeSearch && (
          <div>
            <Button variant="secondary" size="md" onClick={onReset} className="w-full sm:w-auto">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        )}
      </div>

      {showEmployeeSearch && (
        <div className="mt-3 flex justify-end">
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </Button>
        </div>
      )}
    </div>
  );
};

export default AttendanceFilters;
