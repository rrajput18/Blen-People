import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import LeaveBalanceCards from '../../components/leave/LeaveBalanceCards';

const LeaveBalancePage = () => {
  const { user, refreshUser } = useAuth();
  const currentYear = new Date().getUTCFullYear();

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const balances = (user?.leaveBalances || []).filter(
    (b) => b.leaveType && b.leaveType.isActive !== false && (!b.year || b.year === currentYear)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Leave Balance (${currentYear})`}
        subtitle="Annual leave allocation, utilized days, and remaining balance by policy."
        actions={
          <Link to="/leaves/apply">
            <Button size="md">
              <Plus className="h-4 w-4" />
              Apply for Leave
            </Button>
          </Link>
        }
      />

      <LeaveBalanceCards leaveBalances={user?.leaveBalances || []} />

      <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Detailed Balance Ledger
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Leave Type</th>
                <th className="px-5 py-3">Policy</th>
                <th className="px-5 py-3">Allocated</th>
                <th className="px-5 py-3">Used</th>
                <th className="px-5 py-3">Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {balances.map((bal) => {
                const lt = bal.leaveType;
                const isPaid = lt?.isPaid !== false;
                const remaining = Math.max(
                  0,
                  (bal.allocated || 0) - (bal.used || 0)
                );
                return (
                  <tr key={lt._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {lt.name}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {isPaid ? 'Paid Leave' : 'Unpaid Leave'}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-slate-700">
                      {isPaid
                        ? `${bal.allocated} ${bal.allocated === 1 ? 'day' : 'days'}`
                        : '-'}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-slate-700">
                      {isPaid
                        ? `${bal.used} ${bal.used === 1 ? 'day' : 'days'}`
                        : '-'}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums font-semibold text-slate-900">
                      {isPaid
                        ? `${remaining} ${remaining === 1 ? 'day' : 'days'}`
                        : 'Unlimited'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LeaveBalancePage;
