import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import AssetCard from '../components/AssetCard';
import Pagination from '../components/Pagination';
import { PendingRequests, MyRequests, ApprovedRequests } from '../components/AccessRequests';
import '../components/AccessRequests.css';
import './Profile.css';

interface UserProfile {
  id: number;
  username: string;
  email?: string;
  avatar?: string;
  bio?: string;
  role: string;
  created_at: string;
}

interface UserStats {
  asset_count: number;
  total_likes: number;
}

type TabType = 'assets' | 'pending' | 'approved' | 'my-requests' | 'view-history' | 'download-history' | 'my-reports';

export default function Profile() {
  const { id } = useParams();
  const { user: currentUser, isAuthenticated } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats>({ asset_count: 0, total_likes: 0 });
  const [assets, setAssets] = useState<any[]>([]);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('assets');
  const [followCounts, setFollowCounts] = useState({ followers: 0, following: 0 });
  const [isFollowing, setIsFollowing] = useState(false);
  const [viewHistory, setViewHistory] = useState<any[]>([]);
  const [downloadHistory, setDownloadHistory] = useState<any[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(0);
  const [reports, setReports] = useState<any[]>([]);

  const isOwnProfile = !id || (currentUser && currentUser.id === parseInt(id));
  const userId = id || currentUser?.id;

  useEffect(() => {
    if (!userId) return;
    const endpoint = isOwnProfile && isAuthenticated ? '/users/me' : `/users/${userId}`;
    Promise.all([
      api.get(endpoint),
      api.get(`/users/${userId}/stats`),
      api.get(`/users/${userId}/assets?limit=20`),
      api.get(`/follows/${userId}/counts`).catch(() => ({ data: { followers: 0, following: 0 } })),
    ]).then(([profileRes, statsRes, assetsRes, followRes]) => {
      setProfile(profileRes.data);
      setStats(statsRes.data);
      setAssets(assetsRes.data.items);
      setBio(profileRes.data.bio || '');
      setEmail(profileRes.data.email || '');
      setFollowCounts(followRes.data);
    }).catch(console.error);

    if (!isOwnProfile && isAuthenticated && userId) {
      api.get(`/follows/${userId}/status`)
        .then(res => setIsFollowing(res.data.following))
        .catch(() => {});
    }
  }, [userId]);

  // 加载历史数据
  useEffect(() => {
    if (!isOwnProfile || !isAuthenticated) return;
    if (activeTab === 'view-history') {
      api.get(`/assets/history/views?page=${historyPage}`)
        .then(res => { setViewHistory(res.data.items); setHistoryTotalPages(res.data.totalPages); })
        .catch(console.error);
    } else if (activeTab === 'download-history') {
      api.get(`/assets/history/downloads?page=${historyPage}`)
        .then(res => { setDownloadHistory(res.data.items); setHistoryTotalPages(res.data.totalPages); })
        .catch(console.error);
    } else if (activeTab === 'my-reports') {
      api.get('/reports/my')
        .then(res => setReports(res.data))
        .catch(console.error);
    }
  }, [activeTab, historyPage]);

  const handleSaveProfile = async () => {
    try {
      const res = await api.put('/users/me', { bio, email });
      setProfile(res.data);
      setEditing(false);
    } catch (err) { console.error(err); }
  };

  const handleFollow = async () => {
    if (!isAuthenticated || !userId) return;
    try {
      const res = await api.post(`/follows/${userId}`);
      setIsFollowing(res.data.followed);
      setFollowCounts(prev => ({
        ...prev,
        followers: prev.followers + (res.data.followed ? 1 : -1),
      }));
    } catch (err) { console.error(err); }
  };

  const formatDate = (dt: string) => new Date(dt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const statusLabel: Record<string, string> = { pending: '处理中', resolved: '已处理', dismissed: '已驳回' };
  const statusClass: Record<string, string> = { pending: 'pending', resolved: 'approved', dismissed: 'rejected' };

  if (!profile) return <div className="home-loading"><div className="spinner"></div></div>;

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-avatar-large">
          {profile.username.charAt(0).toUpperCase()}
        </div>
        <div className="profile-info">
          <h1>{profile.username}</h1>
          <span className="role-badge-large">{profile.role === 'admin' ? '管理员' : '用户'}</span>
          {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          <div className="profile-stats">
            <div className="profile-stat"><strong>{stats.asset_count}</strong><span>素材</span></div>
            <div className="profile-stat"><strong>{stats.total_likes}</strong><span>获赞</span></div>
            <div className="profile-stat"><strong>{followCounts.followers}</strong><span>粉丝</span></div>
            <div className="profile-stat"><strong>{followCounts.following}</strong><span>关注</span></div>
          </div>
          <div className="profile-actions">
            {isOwnProfile && isAuthenticated && (
              <button className="edit-profile-btn" onClick={() => setEditing(!editing)}>
                {editing ? '取消编辑' : '编辑资料'}
              </button>
            )}
            {!isOwnProfile && isAuthenticated && (
              <button className={`follow-btn ${isFollowing ? 'following' : ''}`} onClick={handleFollow}>
                {isFollowing ? '已关注' : '关注'}
              </button>
            )}
          </div>
        </div>
      </div>

      {editing && (
        <div className="edit-form">
          <div className="form-group">
            <label>个人简介</label>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} className="upload-textarea" placeholder="介绍一下自己..." />
          </div>
          <div className="form-group">
            <label>邮箱</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="你的邮箱" />
          </div>
          <button className="auth-submit" onClick={handleSaveProfile}>保存</button>
        </div>
      )}

      {isOwnProfile && isAuthenticated && (
        <div className="profile-tabs">
          <button className={`profile-tab ${activeTab === 'assets' ? 'active' : ''}`} onClick={() => setActiveTab('assets')}>我的素材</button>
          <button className={`profile-tab ${activeTab === 'pending' ? 'active' : ''}`} onClick={() => setActiveTab('pending')}>待审核</button>
          <button className={`profile-tab ${activeTab === 'approved' ? 'active' : ''}`} onClick={() => setActiveTab('approved')}>已授权</button>
          <button className={`profile-tab ${activeTab === 'my-requests' ? 'active' : ''}`} onClick={() => setActiveTab('my-requests')}>我的申请</button>
          <button className={`profile-tab ${activeTab === 'view-history' ? 'active' : ''}`} onClick={() => { setActiveTab('view-history'); setHistoryPage(1); }}>浏览历史</button>
          <button className={`profile-tab ${activeTab === 'download-history' ? 'active' : ''}`} onClick={() => { setActiveTab('download-history'); setHistoryPage(1); }}>下载历史</button>
          <button className={`profile-tab ${activeTab === 'my-reports' ? 'active' : ''}`} onClick={() => setActiveTab('my-reports')}>我的举报</button>
        </div>
      )}

      {activeTab === 'assets' && (
        <div className="profile-assets">
          {!isOwnProfile && <h2>{`${profile.username} 的素材`}</h2>}
          {assets.length > 0 ? (
            <div className="assets-grid">{assets.map(asset => <AssetCard key={asset.id} {...asset} />)}</div>
          ) : (
            <p className="no-assets">还没有上传素材</p>
          )}
        </div>
      )}

      {activeTab === 'pending' && isOwnProfile && (
        <div className="profile-section">
          <h2>待审核的访问申请</h2>
          <p className="section-desc">其他用户申请访问你的非公开素材</p>
          <PendingRequests />
        </div>
      )}

      {activeTab === 'approved' && isOwnProfile && (
        <div className="profile-section">
          <h2>已授权管理</h2>
          <p className="section-desc">管理你已批准的访问授权，可以撤销授权</p>
          <ApprovedRequests />
        </div>
      )}

      {activeTab === 'my-requests' && isOwnProfile && (
        <div className="profile-section">
          <h2>我提交的申请</h2>
          <p className="section-desc">你申请访问其他用户非公开素材的记录</p>
          <MyRequests />
        </div>
      )}

      {activeTab === 'view-history' && isOwnProfile && (
        <div className="profile-section">
          <h2>浏览历史</h2>
          {viewHistory.length > 0 ? (
            <>
              <div className="history-list">
                {viewHistory.map((item: any) => (
                  <div key={item.id} className="history-item">
                    <Link to={`/asset/${item.asset?.id}`} className="history-asset-name">{item.asset?.name || '已删除的素材'}</Link>
                    <span className="history-uploader">@{item.asset?.uploader?.username || '未知'}</span>
                    <span className="history-time">{formatDate(item.viewed_at)}</span>
                  </div>
                ))}
              </div>
              <Pagination page={historyPage} totalPages={historyTotalPages} onPageChange={setHistoryPage} />
            </>
          ) : (
            <p className="no-assets">暂无浏览记录</p>
          )}
        </div>
      )}

      {activeTab === 'download-history' && isOwnProfile && (
        <div className="profile-section">
          <h2>下载历史</h2>
          {downloadHistory.length > 0 ? (
            <>
              <div className="history-list">
                {downloadHistory.map((item: any) => (
                  <div key={item.id} className="history-item">
                    <Link to={`/asset/${item.asset?.id}`} className="history-asset-name">{item.asset?.name || '已删除的素材'}</Link>
                    <span className="history-uploader">@{item.asset?.uploader?.username || '未知'}</span>
                    <span className="history-time">{formatDate(item.downloaded_at)}</span>
                  </div>
                ))}
              </div>
              <Pagination page={historyPage} totalPages={historyTotalPages} onPageChange={setHistoryPage} />
            </>
          ) : (
            <p className="no-assets">暂无下载记录</p>
          )}
        </div>
      )}

      {activeTab === 'my-reports' && isOwnProfile && (
        <div className="profile-section">
          <h2>我的举报</h2>
          <p className="section-desc">你提交的举报记录</p>
          {reports.length > 0 ? (
            <div className="requests-list">
              {reports.map((r: any) => (
                <div key={r.id} className="request-card">
                  <div className="request-header">
                    <span>举报素材: </span>
                    <Link to={`/asset/${r.asset?.id}`}>{r.asset?.name || '已删除'}</Link>
                    <span className={`request-status ${statusClass[r.status] || ''}`}>{statusLabel[r.status] || r.status}</span>
                  </div>
                  <p className="request-message">原因: {r.reason}{r.description ? ` - ${r.description}` : ''}</p>
                  {r.admin_reply && <p className="request-reply">管理员回复: "{r.admin_reply}"</p>}
                  <span className="request-time">{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-assets">暂无举报记录</p>
          )}
        </div>
      )}
    </div>
  );
}
