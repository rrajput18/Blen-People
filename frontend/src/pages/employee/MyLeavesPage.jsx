import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import LeaveBalanceCards from '../../components/leave/LeaveBalanceCards';
import LeaveFilters from '../../components/leave/LeaveFilters';
import LeaveTable from '../../components/leave/LeaveTable';
import LeaveFormModal from '../../components/leave/LeaveFormModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import {
  cancelLeaveRequest,
  getLeavesRequest,
} from '../../services/leaveService';
import { getLeaveTypesRequest } from '../../services/leaveTypeService';

const INITIAL_FILTERS = {
  leaveType: '',
  status: '',
  date: '',
};

const MyLeavesPage = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [leaves, setLeaves] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingLeave, setEditingLeave] = useState(null);
  const [cancellingLeave, setCancellingLeave] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  useEffect(() => {
    getLeaveTypesRequest(true)
      .then((res) => setLeaveTypes(res.data || []))
      .catch(() => {});
  }, []);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getLeavesRequest({
        ...filters,
        scope: 'my',
        page,
        limit: 10,
      });
      setLeaves(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const handleSuccess = async () => {
    await Promise.all([fetchLeaves(), refreshUser()]);
  };

  const handleConfirmCancel = async () => {
    if (!cancellingLeave) return;
    setCancelLoading(true);
    try {
      const res = await cancelLeaveRequest(cancellingLeave._id);
      showToast(res.message || 'Leave request cancelled', 'info');
      setCancellingLeave(null);
      await handleSuccess();
    } catch (err) {
      showToast(err.message || 'Failed to cancel leave request', 'error');
    } finally {
      setCancelLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Leaves"
        subtitle="Track your leave balances, submit requests, and monitor approval status."
        actions={
          <Button
            size="md"
            onClick={() => {
              setEditingLeave(null);
              setFormModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Apply for Leave
          </Button>
        }
      />

      <LeaveBalanceCards leaveBalances={user?.leaveBalances || []} />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Leave History</h2>

        <LeaveFilters
          filters={filters}
          onChange={(next) => {
            setFilters(next);
            setPage(1);
          }}
          onReset={() => {
            setFilters(INITIAL_FILTERS);
            setPage(1);
          }}
          leaveTypes={leaveTypes}
        />

        <LeaveTable
          leaves={leaves}
          pagination={pagination}
          loading={loading}
          error={error}
          onPageChange={setPage}
          mode="my"
          currentUserId={user?._id}
          onEdit={(leave) => {
            setEditingLeave(leave);
            setFormModalOpen(true);
          }}
          onCancel={(leave) => setCancellingLeave(leave)}
        />
      </div>

      <LeaveFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingLeave(null);
        }}
        onSuccess={handleSuccess}
        leaveTypes={leaveTypes}
        leaveBalances={user?.leaveBalances || []}
        initialLeave={editingLeave}
      />

      <ConfirmDialog
        isOpen={Boolean(cancellingLeave)}
        onClose={() => setCancellingLeave(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelLoading}
        title="Cancel Leave Request"
        message={
          cancellingLeave?.status === 'Approved'
            ? 'This approved leave has not started yet. Cancelling it will restore your deducted leave balance. Continue?'
            : 'Are you sure you want to cancel this pending leave request?'
        }
        confirmLabel="Yes, Cancel Leave"
      />
    </div>
  );
};

export default MyLeavesPage;
