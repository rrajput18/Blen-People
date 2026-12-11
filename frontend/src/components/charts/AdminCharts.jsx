import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const PIE_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#64748B', '#EF4444'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md text-xs">
      {label && <p className="font-semibold text-slate-900 mb-1">{label}</p>}
      <div className="space-y-0.5">
        {payload.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4 text-slate-600"
          >
            <span className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || entry.payload?.fill }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const ChartCard = ({ title, subtitle, children, heightClass = 'h-60' }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    <div className={`${heightClass} w-full`}>{children}</div>
  </div>
);

const EmptyChart = ({ label = 'No recorded data yet' }) => (
  <div className="h-full flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/40 text-xs text-slate-400">
    {label}
  </div>
);

export const MonthlyAttendanceChart = ({ data = [] }) => (
  <ChartCard
    title="Monthly Attendance"
    subtitle="Recorded check-ins grouped by month and status"
  >
    {data.length === 0 ? (
      <EmptyChart />
    ) : (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={18}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
          <Bar dataKey="present" name="Present" fill="#4F46E5" radius={[3, 3, 0, 0]} />
          <Bar dataKey="late" name="Late" fill="#F59E0B" radius={[3, 3, 0, 0]} />
          <Bar dataKey="halfDay" name="Half Day" fill="#94A3B8" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);

export const DepartmentEmployeesChart = ({ data = [] }) => (
  <ChartCard
    title="Department Headcount"
    subtitle="Active employees assigned per department"
    heightClass="h-64"
  >
    {data.length === 0 ? (
      <EmptyChart />
    ) : (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={24} margin={{ bottom: 16, left: -12, right: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
          <XAxis
            dataKey="name"
            interval={0}
            height={42}
            tickFormatter={(val) =>
              val.length > 14 ? `${val.slice(0, 12)}...` : val
            }
            tick={{ fontSize: 10, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar
            dataKey="employees"
            name="Active Employees"
            fill="#4F46E5"
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);

export const LeaveDistributionChart = ({ data = [] }) => (
  <ChartCard
    title="Leave Distribution"
    subtitle="Share of requests by leave policy"
  >
    {data.length === 0 ? (
      <EmptyChart />
    ) : (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="48%"
            innerRadius={48}
            outerRadius={76}
            paddingAngle={3}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={PIE_COLORS[idx % PIE_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);

export const AttendanceStatusChart = ({ data = [] }) => (
  <ChartCard
    title="Attendance Status"
    subtitle="Current month check-in classification"
  >
    {data.length === 0 ? (
      <EmptyChart />
    ) : (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="48%"
            innerRadius={48}
            outerRadius={76}
            paddingAngle={3}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={PIE_COLORS[idx % PIE_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);

export const LeaveUsageChart = ({ data = [] }) => (
  <ChartCard
    title="Leave Usage vs Allocation"
    subtitle="Allocated vs utilized days across active policies"
    heightClass="h-64"
  >
    {data.length === 0 ? (
      <EmptyChart />
    ) : (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={16} margin={{ bottom: 8, left: -12, right: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
          <XAxis
            dataKey="name"
            interval={0}
            tickFormatter={(val) => val.replace(/\s+Leave$/i, '')}
            tick={{ fontSize: 10, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
          <Bar dataKey="allocated" name="Allocated Days" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
          <Bar dataKey="used" name="Used Days" fill="#4F46E5" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);
