import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import Pagination from '../../components/common/Pagination';
import { TableSkeleton } from '../../components/common/Skeleton';
import { useNotifications } from '../../context/NotificationContext';
import {
  getNotificationsRequest,
  markAllNotificationsReadRequest,
  markNotificationReadRequest,
} from '../../services/notificationService';
import useToast from '../../hooks/useToast';

const NotificationsPage = () => {
  const { showToast } = useToast();
  const { fetchNotifications: refreshTopbar } = useNotifications();

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getNotificationsRequest({
        page,
        limit: 12,
        unreadOnly: unreadOnly ? 'true' : undefined,
      });
      setItems(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationReadRequest(id);
      await Promise.all([loadNotifications(), refreshTopbar()]);
    } catch (err) {
      showToast(err.message || 'Failed to mark notification read', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsReadRequest();
      showToast('All notifications marked as read', 'success');
      await Promise.all([loadNotifications(), refreshTopbar()]);
    } catch (err) {
      showToast(err.message || 'Failed to update notifications', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={
          loading
            ? 'Loading notifications...'
            : `${unreadCount} unread notification${
                unreadCount === 1 ? '' : 's'
              } across your workspace.`
        }
        actions={
          <>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => {
                  setUnreadOnly(false);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  !unreadOnly
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnreadOnly(true);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  unreadOnly
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Unread
              </button>
            </div>

            {unreadCount > 0 && (
              <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </Button>
            )}
          </>
        }
      />

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <TableSkeleton rows={5} columns={3} />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="No notifications"
            description={
              unreadOnly
                ? 'You have no unread notifications.'
                : 'Activity updates for attendance and leaves will appear here.'
            }
          />
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="divide-y divide-slate-100">
            {items.map((item) => (
              <div
                key={item._id}
                className={`px-5 py-4 flex items-start justify-between gap-4 ${
                  item.isRead ? 'bg-white' : 'bg-indigo-50/35'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      item.isRead
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900">
                        {item.title}
                      </p>
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-indigo-600" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {item.message}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {!item.isRead && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="whitespace-nowrap shrink-0"
                    onClick={() => handleMarkRead(item._id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark read
                  </Button>
                )}
              </div>
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
