import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import LeaveFilters from '../../components/leave/LeaveFilters';
import LeaveTable from '../../components/leave/LeaveTable';
import LeaveReviewModal from '../../components/leave/LeaveReviewModal';
import { getLeavesRequest } from '../../services/leaveService';
import { getLeaveTypesRequest } from '../../services/leaveTypeService';

const LeaveManagementPage = ({ mode = 'admin' }) => {
  const isAdmin = mode === 'admin';
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState(() => ({
    search: '',
    leaveType: '',
    status: searchParams.get('status') || '',
    date: '',
  }));
  const debouncedSearch = useDebounce(filters.search, 350);
  const [page, setPage] = useState(1);
  const [leaves, setLeaves] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reviewState, setReviewState] = useState({
    open: false,
    leave: null,
    actionType: 'approve',
  });

  useEffect(() => {
    getLeaveTypesRequest(!isAdmin)
      .then((res) => setLeaveTypes(res.data || []))
      .catch(() => {});
  }, [isAdmin]);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getLeavesRequest({
        search: debouncedSearch,
        leaveType: filters.leaveType,
        status: filters.status,
        date: filters.date,
        scope: isAdmin ? 'all' : 'team',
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
  }, [
    debouncedSearch,
    filters.leaveType,
    filters.status,
    filters.date,
    isAdmin,
    page,
  ]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {isAdmin ? 'All Leave Requests' : 'Team Leave Requests'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isAdmin
            ? 'Review, approve, or reject leave requests across the entire organization.'
            : 'Review and respond to leave requests from your assigned team.'}
        </p>
      </div>

      <LeaveFilters
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        onReset={() => {
          setFilters({ search: '', leaveType: '', status: '', date: '' });
          setPage(1);
        }}
        leaveTypes={leaveTypes}
        showEmployeeSearch
      />

      <LeaveTable
        leaves={leaves}
        pagination={pagination}
        loading={loading}
        error={error}
        onPageChange={setPage}
        mode="review"
        currentUserId={user?._id}
        onApprove={(leave) =>
          setReviewState({ open: true, leave, actionType: 'approve' })
        }
        onReject={(leave) =>
          setReviewState({ open: true, leave, actionType: 'reject' })
        }
      />

      <LeaveReviewModal
        isOpen={reviewState.open}
        onClose={() =>
          setReviewState({ open: false, leave: null, actionType: 'approve' })
        }
        onSuccess={fetchLeaves}
        leave={reviewState.leave}
        actionType={reviewState.actionType}
      />
    </div>
  );
};

export default LeaveManagementPage;
