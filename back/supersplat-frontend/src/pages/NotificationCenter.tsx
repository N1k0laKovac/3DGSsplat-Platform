import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Pagination from '../components/Pagination';
import './NotificationCenter.css';

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  content: string | null;
  related_id: number | null;
  related_type: string | null;
  is_read: boolean;
  sender: { id: number; username: string } | null;
  created_at: string;
}

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchNotifications(); }, [page]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications', { params: { page, limit: 20 } });
      setNotifications(res.data.items);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) { console.error(err); }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n.id !== id));
      setTotal(prev => prev - 1);
    } catch (err) { console.error(err); }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'access_requested': return '📩';
      case 'access_approved': return '✅';
      case 'access_rejected': return '❌';
      case 'access_revoked': return '🚫';
      case 'comment': return '💬';
      case 'like': return '❤️';
      case 'system': return '🔔';
      default: return '📢';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'access_requested': return '访问申请';
      case 'access_approved': return '授权通过';
      case 'access_rejected': return '授权拒绝';
      case 'access_revoked': return '授权撤销';
      case 'comment': return '评论';
      case 'like': return '点赞';
      case 'system': return '系统';
      default: return '通知';
    }
  };

  const getRelatedLink = (n: NotificationItem) => {
    if (n.related_type === 'asset' && n.related_id) return `/asset/${n.related_id}`;
    if (n.related_type === 'user' && n.related_id) return `/user/${n.related_id}`;
    return null;
  };

  const formatTime = (dt: string) => {
    const d = new Date(dt);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`;
    return d.toLocaleDateString('zh-CN');
  };

  if (loading) return <div className="home-loading"><div className="spinner"></div><p>加载中...</p></div>;

  return (
    <div className="notification-page">
      <div className="notification-header">
        <h1>通知中心</h1>
        <div className="notification-actions-top">
          <span className="notification-count">共 {total} 条通知</span>
          {notifications.some(n => !n.is_read) && (
            <button className="mark-all-read-btn" onClick={handleMarkAllRead}>全部已读</button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="empty-notifications">
          <div className="empty-icon-notif">🔔</div>
          <p>暂无通知</p>
        </div>
      ) : (
        <>
          <div className="notification-list">
            {notifications.map(n => {
              const link = getRelatedLink(n);
              return (
                <div key={n.id} className={`notification-item ${n.is_read ? '' : 'unread'}`} onClick={() => !n.is_read && handleMarkRead(n.id)}>
                  <div className="notif-icon">{getTypeIcon(n.type)}</div>
                  <div className="notif-body">
                    <div className="notif-top">
                      <span className={`notif-type-badge ${n.type}`}>{getTypeLabel(n.type)}</span>
                      <span className="notif-time">{formatTime(n.created_at)}</span>
                    </div>
                    <h3 className="notif-title">{n.title}</h3>
                    {n.content && <p className="notif-content">{n.content}</p>}
                    <div className="notif-footer">
                      {n.sender && <span className="notif-sender">来自 @{n.sender.username}</span>}
                      {link && <Link to={link} className="notif-link">查看详情</Link>}
                    </div>
                  </div>
                  <div className="notif-actions">
                    {!n.is_read && <button className="notif-action-btn read-btn" onClick={(e) => { e.stopPropagation(); handleMarkRead(n.id); }} title="标为已读">✓</button>}
                    <button className="notif-action-btn delete-btn" onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }} title="删除">×</button>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
