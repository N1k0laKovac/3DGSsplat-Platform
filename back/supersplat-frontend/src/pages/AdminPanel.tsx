import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import './AdminPanel.css';

interface StatsData {
  userCount: number;
  assetCount: number;
  commentCount: number;
  recentUsers: any[];
  recentAssets: any[];
}

export default function AdminPanel() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'stats' | 'users' | 'assets'>('stats');
  const [stats, setStats] = useState<StatsData | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) { navigate('/'); return; }
    loadData();
  }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'stats') {
        const res = await api.get('/admin/stats');
        setStats(res.data);
      } else if (tab === 'users') {
        const res = await api.get('/admin/users?limit=50');
        setUsers(res.data.items);
      } else if (tab === 'assets') {
        const res = await api.get('/admin/assets?limit=50');
        setAssets(res.data.items);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleToggleUserActive = async (userId: number) => {
    await api.put(`/admin/users/${userId}/toggle-active`);
    loadData();
  };

  const handleUpdateRole = async (userId: number, role: string) => {
    await api.put(`/admin/users/${userId}/role`, { role });
    loadData();
  };

  const handleToggleLock = async (assetId: number) => {
    await api.put(`/admin/assets/${assetId}/toggle-lock`);
    loadData();
  };

  const handleTogglePublic = async (assetId: number) => {
    await api.put(`/admin/assets/${assetId}/toggle-public`);
    loadData();
  };

  return (
    <div className="admin-page">
      <h1>管理面板</h1>

      <div className="admin-tabs">
        <button className={`admin-tab ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>数据统计</button>
        <button className={`admin-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>用户管理</button>
        <button className={`admin-tab ${tab === 'assets' ? 'active' : ''}`} onClick={() => setTab('assets')}>素材管理</button>
      </div>

      {loading ? (
        <div className="home-loading"><div className="spinner"></div></div>
      ) : (
        <>
          {tab === 'stats' && stats && (
            <div className="stats-grid">
              <div className="stat-card">
                <h3>{stats.userCount}</h3>
                <p>总用户数</p>
              </div>
              <div className="stat-card">
                <h3>{stats.assetCount}</h3>
                <p>总素材数</p>
              </div>
              <div className="stat-card">
                <h3>{stats.commentCount}</h3>
                <p>总评论数</p>
              </div>

              <div className="recent-section">
                <h3>最近注册用户</h3>
                <ul>
                  {stats.recentUsers.map(u => (
                    <li key={u.id}>{u.username} - {new Date(u.created_at).toLocaleDateString()}</li>
                  ))}
                </ul>
              </div>

              <div className="recent-section">
                <h3>最新上传素材</h3>
                <ul>
                  {stats.recentAssets.map(a => (
                    <li key={a.id}>{a.name} - {a.uploader?.username}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>用户名</th>
                  <th>邮箱</th>
                  <th>角色</th>
                  <th>状态</th>
                  <th>注册时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.username}</td>
                    <td>{u.email || '-'}</td>
                    <td>
                      <select value={u.role} onChange={(e) => handleUpdateRole(u.id, e.target.value)} className="role-select">
                        <option value="user">用户</option>
                        <option value="admin">管理员</option>
                      </select>
                    </td>
                    <td>
                      <span className={`status-badge ${u.is_active ? 'active' : 'inactive'}`}>
                        {u.is_active ? '正常' : '禁用'}
                      </span>
                    </td>
                    <td>{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      <button className="table-btn" onClick={() => handleToggleUserActive(u.id)}>
                        {u.is_active ? '禁用' : '启用'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'assets' && (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>名称</th>
                  <th>上传者</th>
                  <th>公开</th>
                  <th>锁定</th>
                  <th>浏览/点赞</th>
                  <th>上传时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {assets.map(a => (
                  <tr key={a.id}>
                    <td>{a.id}</td>
                    <td><a href={`/asset/${a.id}`}>{a.name}</a></td>
                    <td>{a.uploader?.username || '-'}</td>
                    <td>{a.is_public ? '是' : '否'}</td>
                    <td>{a.is_locked ? '是' : '否'}</td>
                    <td>{a.view_count}/{a.like_count}</td>
                    <td>{new Date(a.upload_time).toLocaleDateString()}</td>
                    <td>
                      <button className="table-btn" onClick={() => handleTogglePublic(a.id)}>
                        {a.is_public ? '设私密' : '设公开'}
                      </button>
                      <button className="table-btn" onClick={() => handleToggleLock(a.id)}>
                        {a.is_locked ? '解锁' : '锁定'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
