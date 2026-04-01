import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import AssetCard from '../components/AssetCard';
import { PendingRequests, MyRequests } from '../components/AccessRequests';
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

export default function Profile() {
  const { id } = useParams();
  const { user: currentUser, isAuthenticated } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats>({ asset_count: 0, total_likes: 0 });
  const [assets, setAssets] = useState<any[]>([]);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [activeTab, setActiveTab] = useState<'assets' | 'pending' | 'my-requests'>('assets');

  const isOwnProfile = !id || (currentUser && currentUser.id === parseInt(id));
  const userId = id || currentUser?.id;

  useEffect(() => {
    if (!userId) return;
    const endpoint = isOwnProfile && isAuthenticated ? '/users/me' : `/users/${userId}`;
    Promise.all([
      api.get(endpoint),
      api.get(`/users/${userId}/stats`),
      api.get(`/users/${userId}/assets?limit=20`),
    ]).then(([profileRes, statsRes, assetsRes]) => {
      setProfile(profileRes.data);
      setStats(statsRes.data);
      setAssets(assetsRes.data.items);
      setBio(profileRes.data.bio || '');
      setEmail(profileRes.data.email || '');
    }).catch(console.error);
  }, [userId]);

  const handleSaveProfile = async () => {
    try {
      const res = await api.put('/users/me', { bio, email });
      setProfile(res.data);
      setEditing(false);
    } catch (err) { console.error(err); }
  };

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
            <div className="profile-stat">
              <strong>{stats.asset_count}</strong>
              <span>素材</span>
            </div>
            <div className="profile-stat">
              <strong>{stats.total_likes}</strong>
              <span>获赞</span>
            </div>
          </div>
          {isOwnProfile && isAuthenticated && (
            <button className="edit-profile-btn" onClick={() => setEditing(!editing)}>
              {editing ? '取消编辑' : '编辑资料'}
            </button>
          )}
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

      {/* 选项卡 */}
      {isOwnProfile && isAuthenticated && (
        <div className="profile-tabs">
          <button className={`profile-tab ${activeTab === 'assets' ? 'active' : ''}`} onClick={() => setActiveTab('assets')}>
            我的素材
          </button>
          <button className={`profile-tab ${activeTab === 'pending' ? 'active' : ''}`} onClick={() => setActiveTab('pending')}>
            待审核申请
          </button>
          <button className={`profile-tab ${activeTab === 'my-requests' ? 'active' : ''}`} onClick={() => setActiveTab('my-requests')}>
            我的申请
          </button>
        </div>
      )}

      {activeTab === 'assets' && (
        <div className="profile-assets">
          {!isOwnProfile && <h2>{`${profile.username} 的素材`}</h2>}
          {assets.length > 0 ? (
            <div className="assets-grid">
              {assets.map(asset => <AssetCard key={asset.id} {...asset} />)}
            </div>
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

      {activeTab === 'my-requests' && isOwnProfile && (
        <div className="profile-section">
          <h2>我提交的申请</h2>
          <p className="section-desc">你申请访问其他用户非公开素材的记录</p>
          <MyRequests />
        </div>
      )}
    </div>
  );
}
