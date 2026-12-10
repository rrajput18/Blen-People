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

const ChartCard = ({ title, subtitle, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    <div className="h-64 w-full">{children}</div>
  </div>
);

const EmptyChart = ({ label = 'No data available yet' }) => (
  <div className="h-full flex items-center justify-center text-xs text-slate-400">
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
        <BarChart data={data} barSize={20}>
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
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Bar dataKey="present" name="Present" fill="#4F46E5" radius={[4, 4, 0, 0]} />
          <Bar dataKey="late" name="Late" fill="#F59E0B" radius={[4, 4, 0, 0]} />
          <Bar dataKey="halfDay" name="Half Day" fill="#94A3B8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);

export const DepartmentEmployeesChart = ({ data = [] }) => (
  <ChartCard
    title="Department-wise Employees"
    subtitle="Active headcount across departments"
  >
    {data.length === 0 ? (
      <EmptyChart />
    ) : (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={28}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
          <XAxis
            dataKey="name"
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
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
          />
          <Bar
            dataKey="employees"
            name="Active Employees"
            fill="#4F46E5"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);

export const LeaveDistributionChart = ({ data = [] }) => (
  <ChartCard
    title="Leave Distribution"
    subtitle="Share of leave requests by policy type"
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
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={PIE_COLORS[idx % PIE_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);

export const AttendanceStatusChart = ({ data = [] }) => (
  <ChartCard
    title="Attendance Status (Current Month)"
    subtitle="Breakdown of check-in classifications"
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
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={PIE_COLORS[idx % PIE_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);

export const LeaveUsageChart = ({ data = [] }) => (
  <ChartCard
    title="Leave Usage vs Allocation"
    subtitle="Organization-wide allocated vs utilized days this year"
  >
    {data.length === 0 ? (
      <EmptyChart />
    ) : (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={22}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
          <XAxis
            dataKey="name"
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
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Bar dataKey="allocated" name="Allocated Days" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
          <Bar dataKey="used" name="Used Days" fill="#4F46E5" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    )}
  </ChartCard>
);
