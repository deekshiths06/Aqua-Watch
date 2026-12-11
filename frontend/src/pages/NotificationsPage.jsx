import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BellRing,
  CheckCheck,
  ClipboardList,
  Info,
  Megaphone,
  RefreshCw,
} from 'lucide-react';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { SectionLoader } from '../components/Loaders';
import { notificationApi, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime, timeAgo } from '../utils/format';

const TYPE_ICONS = {
  complaint: ClipboardList,
  status: BellRing,
  priority: BellRing,
  update: Info,
  resolved: CheckCheck,
  announcement: Megaphone,
  system: Info,
};

const TYPE_LABELS = {
  complaint: 'Complaint',
  status: 'Status',
  priority: 'Priority',
  update: 'Update',
  resolved: 'Resolved',
  announcement: 'Admin announcement',
  system: 'System',
};

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
];

const NotificationsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({
    notifications: [],
    unreadCount: 0,
    pagination: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const complaintBase =
    user?.role === 'admin' ? '/admin/complaints' : '/app/complaints';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 8 };
      if (filter === 'unread') params.unread = true;
      if (filter === 'read') params.read = true;
      const response = await notificationApi.list(params);
      setData({
        notifications: response.data.data.notifications,
        unreadCount: response.data.data.unreadCount,
        pagination: response.data.data.pagination,
      });
    } catch (err) {
      const message = getErrorMessage(err, 'Could not load notifications.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [filter, page, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFilter = (value) => {
    setFilter(value);
    setPage(1);
  };

  const notifyUnreadChanged = () => {
    window.dispatchEvent(new Event('aquawatch:notifications-changed'));
  };

  const markRead = async (id) => {
    try {
      await notificationApi.markRead(id);
      setData((current) => ({
        ...current,
        unreadCount: Math.max(0, current.unreadCount - 1),
        notifications: current.notifications.map((item) =>
          item._id === id ? { ...item, isRead: true } : item
        ),
      }));
      notifyUnreadChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update notification.'));
    }
  };

  const getComplaintLink = (notification) => {
    const complaint = notification?.complaint;
    const complaintId = typeof complaint === 'object' ? complaint?._id : complaint;
    if (!complaintId) return null;
    return `${complaintBase}/${complaintId}`;
  };

  const markAllRead = async () => {
    setBusy(true);
    try {
      await notificationApi.markAllRead();
      toast.success('All notifications marked as read.');
      await load();
      notifyUnreadChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update notifications.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Notifications</h1>
          <p>
            {data.unreadCount > 0
              ? `You have ${data.unreadCount} unread notification${
                  data.unreadCount === 1 ? '' : 's'
                }.`
              : 'You are all caught up.'}
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-ghost" onClick={load} disabled={loading}>
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={markAllRead}
            disabled={busy || data.unreadCount === 0}
          >
            <CheckCheck size={16} /> Mark all as read
          </button>
        </div>
      </div>

      <div className="tabs">
        {FILTERS.map((option) => (
          <button
            key={option.key}
            type="button"
            className={`tab${filter === option.key ? ' active' : ''}`}
            onClick={() => handleFilter(option.key)}
          >
            {option.label}
            {option.key === 'unread' && data.unreadCount > 0
              ? ` (${data.unreadCount})`
              : ''}
          </button>
        ))}
      </div>

      {error ? <div className="notice warning">{error}</div> : null}

      {loading ? (
        <SectionLoader message="Loading notifications..." />
      ) : data.notifications.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bell}
            title={
              filter === 'unread'
                ? 'No unread notifications'
                : filter === 'read'
                ? 'No read notifications'
                : 'No notifications yet'
            }
            message="Updates about your complaints will appear here."
          />
        </div>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {data.notifications.map((notification) => {
            const Icon = TYPE_ICONS[notification.type] || Info;
            const complaint = notification.complaint;
            const complaintLabel =
              typeof complaint === 'object' && complaint
                ? complaint.trackingId || 'Related complaint'
                : null;
            const complaintLink = getComplaintLink(notification);
            const complaintUnavailable = notification.complaint && !complaintLink;

            const isAnnouncement = notification.type === 'announcement';
            const isUrgent = ['High', 'Critical'].includes(notification.announcementPriority);
            return (
              <div
                key={notification._id}
                className={`notification-item${notification.isRead ? '' : ' unread'}${isAnnouncement && isUrgent ? ' urgent' : ''}`}
              >
                <div className="notif-icon">
                  <Icon size={18} />
                </div>
                <div className="notification-item-body">
                  <div className="row-between wrap" style={{ gap: 8 }}>
                    <div className="row wrap" style={{ gap: 8 }}>
                      <strong>{notification.title}</strong>
                      <span className="notif-type-pill">{TYPE_LABELS[notification.type] || 'System'}</span>
                      {isAnnouncement && notification.announcementCategory ? <span className="notif-ref">{notification.announcementCategory}</span> : null}
                      {isAnnouncement && notification.announcementPriority ? <span className={`badge ${isUrgent ? 'badge-rejected' : 'badge-neutral'}`}>{notification.announcementPriority}</span> : null}
                    </div>
                    {!notification.isRead ? <span className="unread-pill">Unread</span> : <span className="read-pill">Read</span>}
                  </div>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{notification.message}</p>
                  <div className="notification-meta">
                    <time dateTime={notification.createdAt} title={formatDateTime(notification.createdAt)}>
                      {timeAgo(notification.createdAt)} · {formatDateTime(notification.createdAt)}
                    </time>
                    {complaintLabel ? <span className="notif-ref">Ref: {complaintLabel}</span> : null}
                    {complaintUnavailable ? <span className="notif-ref muted">Related complaint unavailable</span> : null}
                  </div>
                </div>
                <div className="stack" style={{ gap: 8, alignItems: 'flex-end' }}>
                  {complaintLink ? (
                    <Link
                      to={complaintLink}
                      className="card-link"
                      onClick={() => !notification.isRead && markRead(notification._id)}
                    >
                      View complaint
                    </Link>
                  ) : null}
                  {!notification.isRead ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => markRead(notification._id)}
                    >
                      Mark read
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}

          <Pagination
            page={data.pagination?.page || 1}
            totalPages={data.pagination?.totalPages || 1}
            total={data.pagination?.total || 0}
            onChange={setPage}
          />
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;

