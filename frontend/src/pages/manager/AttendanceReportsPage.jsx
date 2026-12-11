import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ErrorAlert from '../../components/common/ErrorAlert';
import { CardSkeleton } from '../../components/common/Skeleton';
import useToast from '../../hooks/useToast';
import {
  exportManagerAttendanceExcelRequest,
  getManagerAttendanceReportRequest,
} from '../../services/attendanceService';
import { formatAttendanceDate } from '../../utils/formatDate';

const STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Half Day'];

const getDefaultDateRange = () => {
  const now = new Date();
  const ymdParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const startDate = `${ymdParts.slice(0, 7)}-01`;
  return {
    startDate,
    endDate: ymdParts,
  };
};

const createInitialFilters = () => {
  const { startDate, endDate } = getDefaultDateRange();
  return {
    startDate,
    endDate,
    employeeId: '',
    departmentId: '',
    status: '',
  };
};

const AttendanceReportsPage = () => {
  const { showToast } = useToast();
  const [draftFilters, setDraftFilters] = useState(() => createInitialFilters());
  const [appliedFilters, setAppliedFilters] = useState(() =>
    createInitialFilters()
  );
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [teamEmployees, setTeamEmployees] = useState([]);
  const [teamDepartments, setTeamDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [error, setError] = useState('');

  const showDepartmentFilter = teamDepartments.length > 1;

  const hasPendingFilterChanges = useMemo(() => {
    return (
      draftFilters.startDate !== appliedFilters.startDate ||
      draftFilters.endDate !== appliedFilters.endDate ||
      draftFilters.employeeId !== appliedFilters.employeeId ||
      draftFilters.departmentId !== appliedFilters.departmentId ||
      draftFilters.status !== appliedFilters.status
    );
  }, [draftFilters, appliedFilters]);

  const validateDateFilters = (filters) => {
    if (!filters.startDate || !filters.endDate) {
      return 'Both Start Date and End Date are required.';
    }
    if (filters.endDate < filters.startDate) {
      return 'End Date cannot be earlier than Start Date.';
    }
    return '';
  };

  const fetchPreview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getManagerAttendanceReportRequest({
        ...appliedFilters,
        sortBy,
        sortOrder,
        page,
        limit: 15,
      });

      const payload = res.data || {};
      setRecords(payload.records || []);
      setSummary(payload.summary || null);
      setTeamEmployees(payload.filters?.teamEmployees || []);
      setTeamDepartments(payload.filters?.teamDepartments || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to generate attendance report preview');
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  const handleFieldChange = (key, value) => {
    setValidationError('');
    setDraftFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'departmentId' && value && prev.employeeId) {
        const selectedEmp = teamEmployees.find((e) => e._id === prev.employeeId);
        if (selectedEmp?.department?._id !== value) {
          next.employeeId = '';
        }
      }
      return next;
    });
  };

  const handleGenerateReport = (e) => {
    e.preventDefault();
    const errMsg = validateDateFilters(draftFilters);
    if (errMsg) {
      setValidationError(errMsg);
      showToast(errMsg, 'error');
      return;
    }
    setValidationError('');
    setPage(1);
    setAppliedFilters({ ...draftFilters });
  };

  const handleResetFilters = () => {
    const initial = createInitialFilters();
    setValidationError('');
    setDraftFilters(initial);
    setAppliedFilters(initial);
    setSortBy('date');
    setSortOrder('desc');
    setPage(1);
  };

  const handleSortFieldChange = (nextSortBy) => {
    setSortBy(nextSortBy);
    setSortOrder(nextSortBy === 'employeeName' ? 'asc' : 'desc');
    setPage(1);
  };

  const handleToggleSortOrder = () => {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    setPage(1);
  };

  const handleDownloadExcel = async () => {
    const activeFilters = hasPendingFilterChanges ? draftFilters : appliedFilters;
    const errMsg = validateDateFilters(activeFilters);
    if (errMsg) {
      setValidationError(errMsg);
      showToast(errMsg, 'error');
      return;
    }

    if (hasPendingFilterChanges) {
      setPage(1);
      setAppliedFilters({ ...draftFilters });
    }

    setDownloading(true);
    try {
      const { blob, filename } = await exportManagerAttendanceExcelRequest({
        ...activeFilters,
        sortBy,
        sortOrder,
      });

      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);

      showToast(`Downloaded ${filename}`, 'success');
    } catch (err) {
      showToast(
        err.message || 'Failed to download Excel attendance report',
        'error'
      );
    } finally {
      setDownloading(false);
    }
  };

  const filteredEmployeeOptions = useMemo(() => {
    if (!draftFilters.departmentId) return teamEmployees;
    return teamEmployees.filter(
      (emp) => emp.department?._id === draftFilters.departmentId
    );
  }, [teamEmployees, draftFilters.departmentId]);

  const columns = [
    {
      key: 'employeeCode',
      header: 'Employee ID',
      cellClassName: 'whitespace-nowrap font-mono text-xs text-slate-600',
      render: (row) => (
        <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
          {row.employeeCode}
        </span>
      ),
    },
    {
      key: 'employeeName',
      header: 'Employee Name',
      cellClassName: 'whitespace-nowrap font-medium text-slate-900',
    },
    {
      key: 'email',
      header: 'Email',
      cellClassName: 'text-xs text-slate-600',
    },
    {
      key: 'departmentName',
      header: 'Department',
      cellClassName: 'whitespace-nowrap text-xs text-slate-700',
    },
    {
      key: 'designation',
      header: 'Designation',
      cellClassName: 'whitespace-nowrap text-xs text-slate-600',
    },
    {
      key: 'date',
      header: 'Date',
      cellClassName: 'whitespace-nowrap text-xs font-medium text-slate-900 tabular-nums',
      render: (row) => formatAttendanceDate(row.date),
    },
    {
      key: 'checkInDisplay',
      header: 'Check-in Time',
      cellClassName: 'whitespace-nowrap text-xs tabular-nums',
      render: (row) =>
        row.checkInTime ? (
          <span className="text-slate-700">{row.checkInDisplay}</span>
        ) : (
          <span className="text-slate-400">{row.checkInDisplay}</span>
        ),
    },
    {
      key: 'checkOutDisplay',
      header: 'Check-out Time',
      cellClassName: 'whitespace-nowrap text-xs tabular-nums',
      render: (row) =>
        row.checkOutTime ? (
          <span className="text-slate-700">{row.checkOutDisplay}</span>
        ) : (
          <span className="text-slate-400">{row.checkOutDisplay}</span>
        ),
    },
    {
      key: 'workingHoursDisplay',
      header: 'Working Hours',
      cellClassName: 'whitespace-nowrap text-xs font-medium text-slate-800 tabular-nums',
    },
    {
      key: 'status',
      header: 'Attendance Status',
      cellClassName: 'whitespace-nowrap',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const summaryItems = [
    {
      label: 'Employees',
      value: summary?.totalEmployeesIncluded ?? 0,
      tone: 'text-slate-900',
    },
    {
      label: 'Matching Records',
      value: summary?.totalRecords ?? 0,
      tone: 'text-slate-900',
    },
    {
      label: 'Present',
      value: summary?.presentCount ?? 0,
      tone: 'text-emerald-700',
    },
    {
      label: 'Late',
      value: summary?.lateCount ?? 0,
      tone: 'text-amber-700',
    },
    {
      label: 'Half Day',
      value: summary?.halfDayCount ?? 0,
      tone: 'text-sky-700',
    },
    {
      label: 'Absent',
      value: summary?.absentCount ?? 0,
      tone: 'text-rose-700',
    },
    {
      label: 'Attendance %',
      value: `${summary?.attendancePercentage ?? 0}%`,
      tone: 'text-indigo-700',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Reports"
        subtitle="Preview your assigned team's attendance across custom date ranges and export formatted Excel workbooks."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={handleDownloadExcel}
            disabled={downloading}
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloading ? 'Preparing Excel...' : 'Download Excel Report'}
          </Button>
        }
      />

      {/* Report Filter Controls */}
      <form
        noValidate
        onSubmit={handleGenerateReport}
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <Filter className="h-3.5 w-3.5 text-indigo-600" />
            Report Filters
          </div>
          {hasPendingFilterChanges && (
            <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5">
              Filters modified - click Generate Report to update preview
            </span>
          )}
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            showDepartmentFilter ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
          } gap-3`}
        >
          <Input
            type="date"
            label="Start Date"
            value={draftFilters.startDate}
            onChange={(e) => handleFieldChange('startDate', e.target.value)}
            required
          />

          <Input
            type="date"
            label="End Date"
            value={draftFilters.endDate}
            min={draftFilters.startDate || undefined}
            onChange={(e) => handleFieldChange('endDate', e.target.value)}
            error={validationError}
            required
          />

          {showDepartmentFilter && (
            <Select
              label="Department"
              value={draftFilters.departmentId}
              onChange={(e) => handleFieldChange('departmentId', e.target.value)}
            >
              <option value="">All Team Departments</option>
              {teamDepartments.map((dept) => (
                <option key={dept._id} value={dept._id}>
                  {dept.name}
                </option>
              ))}
            </Select>
          )}

          <Select
            label="Employee"
            value={draftFilters.employeeId}
            onChange={(e) => handleFieldChange('employeeId', e.target.value)}
          >
            <option value="">All Team Members</option>
            {filteredEmployeeOptions.map((emp) => (
              <option key={emp._id} value={emp._id}>
                {emp.name} ({emp.employeeCode})
              </option>
            ))}
          </Select>

          <Select
            label="Attendance Status"
            value={draftFilters.status}
            onChange={(e) => handleFieldChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Covers Mon-Fri working days through today within your assigned team.
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
            <Button type="submit" variant="secondary" size="md" disabled={loading}>
              <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
              Generate Report
            </Button>
          </div>
        </div>
      </form>

      {error && <ErrorAlert message={error} />}

      {/* Summary Strip */}
      {loading && !summary ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            {summaryItems.map((item) => (
              <div key={item.label} className="px-4 py-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  {item.label}
                </p>
                <p
                  className={`mt-1 text-xl font-semibold tabular-nums ${item.tone}`}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>
          {summary && (
            <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
              <span>
                Period: <strong className="text-slate-700">{summary.startDate}</strong> to{' '}
                <strong className="text-slate-700">{summary.endDate}</strong> ({summary.timezone})
              </span>
              <span>
                Denominator: {summary.applicableWorkingDays} applicable working day(s) |{' '}
                {summary.formulaDescription}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Sort & Preview Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            Showing preview of{' '}
            <span className="font-semibold text-slate-900">
              {summary?.totalRecords ?? 0}
            </span>{' '}
            matching record(s) across{' '}
            <span className="font-semibold text-slate-900">
              {summary?.totalEmployeesIncluded ?? 0}
            </span>{' '}
            employee(s)
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Sort by:</span>
            <select
              aria-label="Sort report by"
              value={sortBy}
              onChange={(e) => handleSortFieldChange(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="date">Attendance Date</option>
              <option value="employeeName">Employee Name</option>
            </select>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleToggleSortOrder}
            >
              <ArrowDownUp className="h-3.5 w-3.5" />
              {sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            </Button>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={records}
          rowKey="rowId"
          loading={loading}
          pagination={pagination}
          onPageChange={setPage}
          emptyTitle="No attendance records match your report criteria"
          emptyDescription="Adjust the date range, employee, department, or status filters and click Generate Report."
        />
      </div>
    </div>
  );
};

export default AttendanceReportsPage;
