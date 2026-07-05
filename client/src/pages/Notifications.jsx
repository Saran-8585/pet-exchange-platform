import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../services/notification.service';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Pagination } from '../components/common/Pagination';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
import { formatRelativeTime } from '../utils/helpers';
import { NOTIFICATION_TYPES_MAP } from '../utils/constants';
import './Notifications.css';

export const Notifications = () => {
  const navigate = useNavigate();
  const { success } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const fetchNotifs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await notificationService.list({ page, limit: 20 });
      setNotifications(data.data || []);
      setPagination(data.pagination);
    } catch (e) {
      setNotifications([]);
    }
    setLoading(false);
  }, [page]);

  useEffect(() => { fetchNotifs(); }, [fetchNotifs]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (e) { /* ignore */ }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      success('All marked as read');
    } catch (e) { /* ignore */ }
  };

  const handleClick = (notif) => {
    if (!notif.isRead) handleMarkRead(notif._id);
    if (notif.relatedType === 'CareRequest' || notif.relatedType === 'Review') {
      navigate(`/requests/${notif.relatedId}`);
    } else if (notif.type === 'BADGE_AWARDED') {
      navigate('/profile/me');
    } else {
      navigate('/requests');
    }
  };

  const getIcon = (type) => {
    const icons = {
      NEW_OFFER: '📩', OFFER_ACCEPTED: '✅', OFFER_DECLINED: '❌',
      REQUEST_CANCELLED: '🚫', EXCHANGE_COMPLETED: '🎉', NEW_REVIEW: '⭐',
      BADGE_AWARDED: '🏆', ACCOUNT_LOCKED: '🔒', ACCOUNT_SUSPENDED: '⛔'
    };
    return icons[type] || '🔔';
  };

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="notif-header">
          <h1 className="page-title">Notifications</h1>
          {notifications.some(n => !n.isRead) && (
            <Button variant="ghost" size="sm" onClick={handleMarkAllRead}>Mark All Read</Button>
          )}
        </div>

        {loading ? (
          <Spinner size="lg" />
        ) : notifications.length === 0 ? (
          <EmptyState title="No notifications" description="You're all caught up!" />
        ) : (
          <div className="notif-list">
            {notifications.map(n => (
              <Card key={n._id} className={`notif-item-card ${!n.isRead ? 'notif-unread-card' : ''}`} onClick={() => handleClick(n)}>
                <div className="notif-icon">{getIcon(n.type)}</div>
                <div className="notif-body">
                  <div className="notif-title">{n.title}</div>
                  <div className="notif-message">{n.message}</div>
                  <div className="notif-time">{formatRelativeTime(n.createdAt)}</div>
                </div>
                {!n.isRead && <div className="notif-dot" />}
              </Card>
            ))}
          </div>
        )}

        {pagination && (
          <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} limit={20} onPageChange={setPage} />
        )}
      </div>
    </div>
  );
};

export default Notifications;
