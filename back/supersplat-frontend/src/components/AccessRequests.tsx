import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import './AccessRequests.css';

interface AccessRequestData {
  id: number;
  requester: { id: number; username: string };
  asset: { id: number; name: string };
  status: string;
  message: string | null;
  reply: string | null;
  created_at: string;
}

// 发布者视角 - 待审核的申请列表
export function PendingRequests() {
  const [requests, setRequests] = useState<AccessRequestData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchRequests(); }, []);

  const fetchRequests = async () => {
    try {
      const res = await api.get('/access-requests/pending');
      setRequests(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleReview = async (requestId: number, status: 'approved' | 'rejected', reply?: string) => {
    try {
      await api.put(`/access-requests/${requestId}/review`, { status, reply });
      fetchRequests();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="home-loading"><div className="spinner"></div></div>;
  if (requests.length === 0) return <p className="no-requests">没有待处理的申请</p>;

  return (
    <div className="requests-list">
      {requests.map(req => (
        <div key={req.id} className="request-card">
          <div className="request-header">
            <strong>{req.requester.username}</strong>
            <span> 申请访问 </span>
            <a href={`/asset/${req.asset.id}`}>{req.asset.name}</a>
          </div>
          {req.message && <p className="request-message">"{req.message}"</p>}
          <span className="request-time">{new Date(req.created_at).toLocaleDateString()}</span>
          <div className="request-actions">
            <button className="approve-btn" onClick={() => handleReview(req.id, 'approved', '已同意您的申请')}>
              同意
            </button>
            <button className="reject-btn" onClick={() => handleReview(req.id, 'rejected', '抱歉，暂时无法授权')}>
              拒绝
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// 用户视角 - 我提交的申请列表
export function MyRequests() {
  const [requests, setRequests] = useState<AccessRequestData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/access-requests/my')
      .then(res => setRequests(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="home-loading"><div className="spinner"></div></div>;
  if (requests.length === 0) return <p className="no-requests">没有提交过申请</p>;

  const statusLabel: Record<string, string> = { pending: '审核中', approved: '已通过', rejected: '已拒绝' };
  const statusClass: Record<string, string> = { pending: 'pending', approved: 'approved', rejected: 'rejected' };

  return (
    <div className="requests-list">
      {requests.map(req => (
        <div key={req.id} className="request-card">
          <div className="request-header">
            <a href={`/asset/${req.asset?.id}`}>{req.asset?.name}</a>
            <span className={`request-status ${statusClass[req.status]}`}>{statusLabel[req.status]}</span>
          </div>
          {req.message && <p className="request-message">我的申请: "{req.message}"</p>}
          {req.reply && <p className="request-reply">回复: "{req.reply}"</p>}
          <span className="request-time">{new Date(req.created_at).toLocaleDateString()}</span>
        </div>
      ))}
    </div>
  );
}

// 申请按钮组件 - 嵌入素材详情页
export function AccessRequestButton({ assetId, isOwner }: { assetId: number; isOwner: boolean }) {
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState<{ hasAccess: boolean; hasRequested: boolean; status: string | null; reply: string | null } | null>(null);
  const [message, setMessage] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      api.get(`/access-requests/status/${assetId}`)
        .then(res => setStatus(res.data))
        .catch(console.error);
    }
  }, [assetId, isAuthenticated]);

  if (isOwner || !isAuthenticated) return null;
  if (!status) return null;
  if (status.hasAccess) return <span className="access-granted">已获得授权</span>;

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await api.post('/access-requests', { asset_id: assetId, message: message || undefined });
      const res = await api.get(`/access-requests/status/${assetId}`);
      setStatus(res.data);
      setShowForm(false);
    } catch (err: any) {
      alert(err.response?.data?.message || '申请失败');
    } finally { setLoading(false); }
  };

  if (status.hasRequested && status.status === 'pending') {
    return <span className="access-pending">申请审核中...</span>;
  }

  if (status.hasRequested && status.status === 'rejected') {
    return (
      <div className="access-rejected">
        <span>申请被拒绝</span>
        {status.reply && <p>原因: {status.reply}</p>}
        <button className="action-button" onClick={() => setShowForm(true)}>重新申请</button>
      </div>
    );
  }

  return (
    <div className="access-request-section">
      {!showForm ? (
        <button className="action-button request-access-btn" onClick={() => setShowForm(true)}>
          申请访问权限
        </button>
      ) : (
        <div className="request-form">
          <textarea
            placeholder="说明申请理由（可选）..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            className="request-textarea"
          />
          <div className="request-form-actions">
            <button onClick={handleSubmit} disabled={loading} className="approve-btn">
              {loading ? '提交中...' : '提交申请'}
            </button>
            <button onClick={() => setShowForm(false)} className="cancel-btn">取消</button>
          </div>
        </div>
      )}
    </div>
  );
}
