import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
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
  const [tab, setTab] = useState<'stats' | 'users' | 'assets' | 'reports' | 'announcements'>('stats');
  const [stats, setStats] = useState<StatsData | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 举报处理表单
  const [handleId, setHandleId] = useState<number | null>(null);
  const [handleReply, setHandleReply] = useState('');

  // 公告表单
  const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<any>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annType, setAnnType] = useState('info');
  const [annPinned, setAnnPinned] = useState(false);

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
      } else if (tab === 'reports') {
        const res = await api.get('/reports');
        setReports(res.data.items || res.data);
      } else if (tab === 'announcements') {
        const res = await api.get('/announcements/all');
        setAnnouncements(res.data);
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

  // 举报处理
  const handleReport = async (reportId: number, status: 'resolved' | 'dismissed') => {
    try {
      await api.put(`/reports/${reportId}/handle`, { status, admin_reply: handleReply || undefined });
      setHandleId(null);
      setHandleReply('');
      loadData();
    } catch (err) { console.error(err); }
  };

  // 删除被举报素材
  const handleDeleteAsset = async (assetId: number, reportId: number) => {
    if (!confirm('确定要删除此素材吗？')) return;
    try {
      await api.delete(`/assets/${assetId}`);
      await api.put(`/reports/${reportId}/handle`, { status: 'resolved', admin_reply: '素材已被删除' });
      loadData();
    } catch (err) { console.error(err); }
  };

  // 公告管理
  const openAnnouncementForm = (ann?: any) => {
    if (ann) {
      setEditingAnnouncement(ann);
      setAnnTitle(ann.title);
      setAnnContent(ann.content);
      setAnnType(ann.type || 'info');
      setAnnPinned(ann.is_pinned || false);
    } else {
      setEditingAnnouncement(null);
      setAnnTitle('');
      setAnnContent('');
      setAnnType('info');
      setAnnPinned(false);
    }
    setShowAnnouncementForm(true);
  };

  const handleSaveAnnouncement = async () => {
    try {
      if (editingAnnouncement) {
        await api.put(`/announcements/${editingAnnouncement.id}`, { title: annTitle, content: annContent, type: annType, is_pinned: annPinned });
      } else {
        await api.post('/announcements', { title: annTitle, content: annContent, type: annType, is_pinned: annPinned });
      }
      setShowAnnouncementForm(false);
      loadData();
    } catch (err) { console.error(err); }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    if (!confirm('确定要删除此公告吗？')) return;
    try {
      await api.delete(`/announcements/${id}`);
      loadData();
    } catch (err) { console.error(err); }
  };

  const handleToggleAnnouncementActive = async (ann: any) => {
    try {
      await api.put(`/announcements/${ann.id}`, { is_active: !ann.is_active });
      loadData();
    } catch (err) { console.error(err); }
  };

  const reportStatusLabel: Record<string, string> = { pending: '待处理', resolved: '已处理', dismissed: '已驳回' };
  const reportReasonLabel: Record<string, string> = { inappropriate: '内容不当', copyright: '版权侵犯', spam: '垃圾内容', other: '其他' };
  const annTypeLabel: Record<string, string> = { info: '通知', warning: '警告', update: '更新', maintenance: '维护' };

  return (
    <div className="admin-page">
      <h1>管理面板</h1>

      <div className="admin-tabs">
        <button className={`admin-tab ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>数据统计</button>
        <button className={`admin-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>用户管理</button>
        <button className={`admin-tab ${tab === 'assets' ? 'active' : ''}`} onClick={() => setTab('assets')}>素材管理</button>
        <button className={`admin-tab ${tab === 'reports' ? 'active' : ''}`} onClick={() => setTab('reports')}>举报管理</button>
        <button className={`admin-tab ${tab === 'announcements' ? 'active' : ''}`} onClick={() => setTab('announcements')}>公告管理</button>
      </div>

      {loading ? (
        <div className="home-loading"><div className="spinner"></div></div>
      ) : (
        <>
          {tab === 'stats' && stats && (
            <div className="stats-grid">
              <div className="stat-card"><h3>{stats.userCount}</h3><p>总用户数</p></div>
              <div className="stat-card"><h3>{stats.assetCount}</h3><p>总素材数</p></div>
              <div className="stat-card"><h3>{stats.commentCount}</h3><p>总评论数</p></div>
              <div className="recent-section">
                <h3>最近注册用户</h3>
                <ul>{stats.recentUsers.map(u => <li key={u.id}>{u.username} - {new Date(u.created_at).toLocaleDateString()}</li>)}</ul>
              </div>
              <div className="recent-section">
                <h3>最新上传素材</h3>
                <ul>{stats.recentAssets.map(a => <li key={a.id}>{a.name} - {a.uploader?.username}</li>)}</ul>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <table className="admin-table">
              <thead><tr><th>ID</th><th>用户名</th><th>邮箱</th><th>角色</th><th>状态</th><th>注册时间</th><th>操作</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.id}</td><td>{u.username}</td><td>{u.email || '-'}</td>
                    <td><select value={u.role} onChange={(e) => handleUpdateRole(u.id, e.target.value)} className="role-select"><option value="user">用户</option><option value="admin">管理员</option></select></td>
                    <td><span className={`status-badge ${u.is_active ? 'active' : 'inactive'}`}>{u.is_active ? '正常' : '禁用'}</span></td>
                    <td>{new Date(u.created_at).toLocaleDateString()}</td>
                    <td><button className="table-btn" onClick={() => handleToggleUserActive(u.id)}>{u.is_active ? '禁用' : '启用'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'assets' && (
            <table className="admin-table">
              <thead><tr><th>ID</th><th>名称</th><th>上传者</th><th>公开</th><th>锁定</th><th>浏览/点赞</th><th>上传时间</th><th>操作</th></tr></thead>
              <tbody>
                {assets.map(a => (
                  <tr key={a.id}>
                    <td>{a.id}</td>
                    <td><Link to={`/asset/${a.id}`}>{a.name}</Link></td>
                    <td>{a.uploader?.username || '-'}</td>
                    <td>{a.is_public ? '是' : '否'}</td>
                    <td>{a.is_locked ? '是' : '否'}</td>
                    <td>{a.view_count}/{a.like_count}</td>
                    <td>{new Date(a.upload_time).toLocaleDateString()}</td>
                    <td>
                      <button className="table-btn" onClick={() => handleTogglePublic(a.id)}>{a.is_public ? '设私密' : '设公开'}</button>
                      <button className="table-btn" onClick={() => handleToggleLock(a.id)}>{a.is_locked ? '解锁' : '锁定'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'reports' && (
            <div className="reports-admin">
              {reports.length === 0 ? (
                <p className="no-assets">暂无举报</p>
              ) : (
                <div className="reports-list">
                  {reports.map((r: any) => (
                    <div key={r.id} className={`report-card ${r.status}`}>
                      <div className="report-header">
                        <span className={`report-status-badge ${r.status}`}>{reportStatusLabel[r.status] || r.status}</span>
                        <span className="report-reason-badge">{reportReasonLabel[r.reason] || r.reason}</span>
                        <span className="report-time">{new Date(r.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="report-body">
                        <p><strong>举报人:</strong> {r.reporter?.username}</p>
                        <p><strong>被举报素材:</strong> <Link to={`/asset/${r.asset?.id}`}>{r.asset?.name || '已删除'}</Link> (上传者: {r.asset?.uploader?.username || '未知'})</p>
                        {r.description && <p><strong>补充说明:</strong> {r.description}</p>}
                        {r.admin_reply && <p><strong>处理回复:</strong> {r.admin_reply}</p>}
                      </div>

                      {r.status === 'pending' && (
                        <>
                          {handleId === r.id ? (
                            <div className="report-handle-form">
                              <input type="text" placeholder="处理回复（可选）..." value={handleReply} onChange={e => setHandleReply(e.target.value)} className="handle-input" />
                              <div className="report-handle-actions">
                                <button className="table-btn resolve-btn" onClick={() => handleReport(r.id, 'resolved')}>标为已处理</button>
                                <button className="table-btn dismiss-btn" onClick={() => handleReport(r.id, 'dismissed')}>驳回</button>
                                {r.asset?.id && <button className="table-btn delete-asset-btn" onClick={() => handleDeleteAsset(r.asset.id, r.id)}>删除素材</button>}
                                <button className="table-btn" onClick={() => setHandleId(null)}>取消</button>
                              </div>
                            </div>
                          ) : (
                            <button className="table-btn" onClick={() => setHandleId(r.id)}>处理</button>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'announcements' && (
            <div className="announcements-admin">
              <button className="table-btn add-ann-btn" onClick={() => openAnnouncementForm()}>发布新公告</button>

              {showAnnouncementForm && (
                <div className="ann-form">
                  <h3>{editingAnnouncement ? '编辑公告' : '发布新公告'}</h3>
                  <input type="text" placeholder="公告标题" value={annTitle} onChange={e => setAnnTitle(e.target.value)} className="handle-input" />
                  <textarea placeholder="公告内容..." value={annContent} onChange={e => setAnnContent(e.target.value)} rows={4} className="ann-textarea" />
                  <div className="ann-form-row">
                    <select value={annType} onChange={e => setAnnType(e.target.value)} className="role-select">
                      <option value="info">通知</option>
                      <option value="warning">警告</option>
                      <option value="update">更新</option>
                      <option value="maintenance">维护</option>
                    </select>
                    <label className="ann-checkbox"><input type="checkbox" checked={annPinned} onChange={e => setAnnPinned(e.target.checked)} /> 置顶</label>
                  </div>
                  <div className="ann-form-actions">
                    <button className="table-btn resolve-btn" onClick={handleSaveAnnouncement} disabled={!annTitle || !annContent}>保存</button>
                    <button className="table-btn" onClick={() => setShowAnnouncementForm(false)}>取消</button>
                  </div>
                </div>
              )}

              {announcements.length === 0 ? (
                <p className="no-assets">暂无公告</p>
              ) : (
                <div className="ann-list">
                  {announcements.map((ann: any) => (
                    <div key={ann.id} className={`ann-card ${ann.is_active ? '' : 'inactive'}`}>
                      <div className="ann-card-header">
                        {ann.is_pinned && <span className="ann-pinned">置顶</span>}
                        <span className={`ann-type-badge ${ann.type}`}>{annTypeLabel[ann.type] || ann.type}</span>
                        <h4>{ann.title}</h4>
                        <span className="ann-time">{new Date(ann.created_at).toLocaleDateString()}</span>
                        {!ann.is_active && <span className="ann-inactive-badge">已隐藏</span>}
                      </div>
                      <p className="ann-content">{ann.content}</p>
                      <div className="ann-actions">
                        <button className="table-btn" onClick={() => openAnnouncementForm(ann)}>编辑</button>
                        <button className="table-btn" onClick={() => handleToggleAnnouncementActive(ann)}>{ann.is_active ? '隐藏' : '显示'}</button>
                        <button className="table-btn" onClick={() => handleDeleteAnnouncement(ann.id)}>删除</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
