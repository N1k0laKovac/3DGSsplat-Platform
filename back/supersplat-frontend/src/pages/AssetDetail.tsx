import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import CommentSection from '../components/CommentSection';
import './AssetDetail.css';

interface Asset {
  id: number;
  name: string;
  filename: string;
  thumbnail_path: string;
  description: string;
  like_count: number;
  view_count: number;
  download_count: number;
  file_size: number;
  is_public: boolean;
  is_locked: boolean;
  uploader: { id: number; username: string };
  tags: { id: number; name: string }[];
  upload_time: string;
}

interface AccessStatus {
  hasAccess: boolean;
  hasRequested: boolean;
  status: string | null;
  reply: string | null;
}

export default function AssetDetail() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [liked, setLiked] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accessStatus, setAccessStatus] = useState<AccessStatus | null>(null);
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [applyMessage, setApplyMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState('inappropriate');
  const [reportDesc, setReportDesc] = useState('');
  const [reporting, setReporting] = useState(false);
  const [avgRating, setAvgRating] = useState({ average: 0, count: 0 });
  const [myRating, setMyRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState(0);

  const isOwner = user?.id === asset?.uploader?.id;
  const isAdmin = user?.role === 'admin';
  // 是否有访问权限：公开素材 / 自己的素材 / 管理员 / 已获授权
  const canAccess = asset?.is_public || isOwner || isAdmin || accessStatus?.hasAccess;

  useEffect(() => {
    loadAsset();
  }, [id]);

  const loadAsset = async () => {
    try {
      const res = await api.get(`/assets/${id}`);
      setAsset(res.data);

      // 加载评分
      api.get(`/ratings/${id}/average`).then(r => setAvgRating(r.data)).catch(() => {});

      if (isAuthenticated) {
        const promises: Promise<any>[] = [
          api.get(`/likes/${id}/status`),
          api.get(`/favorites/${id}/status`),
        ];
        if (!res.data.is_public) {
          promises.push(api.get(`/access-requests/status/${id}`));
        }
        const results = await Promise.all(promises);
        setLiked(results[0].data.liked);
        setFavorited(results[1].data.favorited);
        if (results[2]) {
          setAccessStatus(results[2].data);
        }

        // 加载我的评分
        api.get(`/ratings/${id}/my`).then(r => { if (r.data.rating) setMyRating(r.data.rating.score); }).catch(() => {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    try {
      const res = await api.post(`/likes/${id}`);
      setLiked(res.data.liked);
      setAsset(prev => prev ? { ...prev, like_count: prev.like_count + (res.data.liked ? 1 : -1) } : null);
    } catch (err) { console.error(err); }
  };

  const handleFavorite = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    try {
      const res = await api.post(`/favorites/${id}`);
      setFavorited(res.data.favorited);
    } catch (err) { console.error(err); }
  };

  const handleDownload = () => {
    if (!canAccess) {
      setShowApplyDialog(true);
      return;
    }
    window.open(`/api/assets/${id}/download`, '_blank');
  };

  const handleOpenEditor = () => {
    if (!canAccess) {
      setShowApplyDialog(true);
      return;
    }
    const backendUrl = 'http://localhost:3000';
    const downloadUrl = `${backendUrl}/assets/${id}/download`;
    window.open(`${backendUrl}/editor/index.html?load=${encodeURIComponent(downloadUrl)}&filename=${encodeURIComponent(asset?.filename || 'model.ply')}`, '_blank');
  };

  const handleDelete = async () => {
    if (!confirm('确定要删除此素材吗？此操作不可撤销。')) return;
    try {
      await api.delete(`/assets/${id}`);
      navigate('/');
    } catch (err) { console.error(err); }
  };

  const handleApply = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    setApplying(true);
    try {
      await api.post('/access-requests', { asset_id: parseInt(id!), message: applyMessage || undefined });
      const res = await api.get(`/access-requests/status/${id}`);
      setAccessStatus(res.data);
      setShowApplyDialog(false);
      setApplyMessage('');
      alert('申请已提交，请等待发布者审核');
    } catch (err: any) {
      alert(err.response?.data?.message || '申请失败');
    } finally {
      setApplying(false);
    }
  };

  const handleReport = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    setReporting(true);
    try {
      await api.post('/reports', { asset_id: parseInt(id!), reason: reportReason, description: reportDesc || undefined });
      setShowReportDialog(false);
      setReportDesc('');
      alert('举报已提交，管理员将尽快处理');
    } catch (err: any) {
      alert(err.response?.data?.message || '举报失败');
    } finally {
      setReporting(false);
    }
  };

  const handleRate = async (score: number) => {
    if (!isAuthenticated) { navigate('/login'); return; }
    try {
      await api.post(`/ratings/${id}`, { score });
      setMyRating(score);
      const res = await api.get(`/ratings/${id}/average`);
      setAvgRating(res.data);
    } catch (err) { console.error(err); }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return '未知';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const formatDate = (dt: string) => new Date(dt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });

  if (loading) return <div className="home-loading"><div className="spinner"></div><p>加载中...</p></div>;
  if (!asset) return <div className="home-loading"><p>素材不存在</p></div>;

  return (
    <div className="detail-page">
      <div className="detail-main">
        <div className="detail-preview">
          {asset.thumbnail_path ? (
            <img src={asset.thumbnail_path} alt={asset.name} />
          ) : (
            <div className="preview-placeholder"><span>3D</span></div>
          )}
          {!asset.is_public && (
            <div className="detail-private-badge">
              {canAccess ? '已授权' : '需申请'}
            </div>
          )}
        </div>

        <div className="detail-info">
          <h1 className="detail-title">{asset.name}</h1>

          <div className="detail-uploader">
            <div className="uploader-avatar">{asset.uploader?.username?.charAt(0).toUpperCase()}</div>
            <Link to={`/user/${asset.uploader?.id}`} className="uploader-name">
              {asset.uploader?.username}
            </Link>
            <span className="upload-date">{formatDate(asset.upload_time)}</span>
          </div>

          {asset.description && <p className="detail-desc">{asset.description}</p>}

          <div className="detail-stats">
            <div className="stat-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <span>{asset.view_count} 浏览</span>
            </div>
            <div className="stat-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              <span>{asset.like_count} 点赞</span>
            </div>
            <div className="stat-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>{asset.download_count} 下载</span>
            </div>
            <div className="stat-item">
              <span>{formatSize(asset.file_size)}</span>
            </div>
          </div>

          {/* 评分 */}
          <div className="detail-rating">
            <div className="rating-display">
              <span className="rating-avg">{avgRating.average.toFixed(1)}</span>
              <div className="rating-stars-display">
                {[1,2,3,4,5].map(s => (
                  <span key={s} className={`star-display ${s <= Math.round(avgRating.average) ? 'filled' : ''}`}>★</span>
                ))}
              </div>
              <span className="rating-count">({avgRating.count} 人评分)</span>
            </div>
            <div className="rating-input">
              <span className="rating-label">你的评分:</span>
              <div className="rating-stars">
                {[1,2,3,4,5].map(s => (
                  <span
                    key={s}
                    className={`star ${s <= (hoverRating || myRating) ? 'active' : ''}`}
                    onClick={() => handleRate(s)}
                    onMouseEnter={() => setHoverRating(s)}
                    onMouseLeave={() => setHoverRating(0)}
                  >★</span>
                ))}
              </div>
            </div>
          </div>

          {asset.tags?.length > 0 && (
            <div className="detail-tags">
              {asset.tags.map(tag => (
                <Link key={tag.id} to={`/search?tag=${tag.name}`} className="detail-tag">#{tag.name}</Link>
              ))}
            </div>
          )}

          <div className="detail-actions">
            <button className={`action-button like-button ${liked ? 'active' : ''}`} onClick={handleLike}>
              {liked ? '已点赞' : '点赞'}
            </button>
            <button className={`action-button fav-button ${favorited ? 'active' : ''}`} onClick={handleFavorite}>
              {favorited ? '已收藏' : '收藏'}
            </button>
            <button className="action-button download-button" onClick={handleDownload}>下载</button>
            <button className="action-button editor-button" onClick={handleOpenEditor}>在编辑器中打开</button>
          </div>

          {/* 非公开素材的访问状态提示 */}
          {!asset.is_public && !isOwner && !isAdmin && isAuthenticated && accessStatus && (
            <div className="access-status-bar">
              {accessStatus.hasAccess && (
                <span className="access-status granted">已获得授权，可正常使用</span>
              )}
              {accessStatus.hasRequested && accessStatus.status === 'pending' && (
                <span className="access-status pending">申请审核中，请耐心等待发布者审批</span>
              )}
              {accessStatus.hasRequested && accessStatus.status === 'rejected' && (
                <div className="access-status rejected">
                  <span>申请已被拒绝</span>
                  {accessStatus.reply && <p className="reject-reason">原因: {accessStatus.reply}</p>}
                  <button className="action-button" onClick={() => setShowApplyDialog(true)}>重新申请</button>
                </div>
              )}
              {accessStatus.hasRequested && accessStatus.status === 'revoked' && (
                <div className="access-status rejected">
                  <span>授权已被撤销</span>
                  {accessStatus.reply && <p className="reject-reason">原因: {accessStatus.reply}</p>}
                  <button className="action-button" onClick={() => setShowApplyDialog(true)}>重新申请</button>
                </div>
              )}
              {!accessStatus.hasRequested && !accessStatus.hasAccess && (
                <button className="action-button request-access-btn" onClick={() => setShowApplyDialog(true)}>
                  申请访问权限
                </button>
              )}
            </div>
          )}

          {/* 未登录用户看到非公开素材 */}
          {!asset.is_public && !isAuthenticated && (
            <div className="access-status-bar">
              <span className="access-status pending">此素材为非公开，请<Link to="/login">登录</Link>后申请访问</span>
            </div>
          )}

          {(isOwner || isAdmin) && (
            <div className="detail-manage">
              <button className="manage-btn delete" onClick={handleDelete}>删除素材</button>
            </div>
          )}

          {/* 举报按钮 */}
          {isAuthenticated && !isOwner && (
            <div className="report-section">
              <button className="report-btn" onClick={() => setShowReportDialog(true)}>举报此素材</button>
            </div>
          )}
        </div>
      </div>

      {/* 申请弹窗 */}
      {showApplyDialog && (
        <div className="dialog-overlay" onClick={() => setShowApplyDialog(false)}>
          <div className="dialog-box" onClick={e => e.stopPropagation()}>
            <h3>申请访问此素材</h3>
            <p className="dialog-desc">此素材为非公开，需要发布者 @{asset.uploader?.username} 审批后才能使用。</p>
            <textarea
              placeholder="说明申请理由（可选）..."
              value={applyMessage}
              onChange={e => setApplyMessage(e.target.value)}
              rows={3}
              className="dialog-textarea"
            />
            <div className="dialog-actions">
              <button className="dialog-btn confirm" onClick={handleApply} disabled={applying}>
                {applying ? '提交中...' : '提交申请'}
              </button>
              <button className="dialog-btn cancel" onClick={() => setShowApplyDialog(false)}>取消</button>
            </div>
          </div>
        </div>
      )}

      {/* 举报弹窗 */}
      {showReportDialog && (
        <div className="dialog-overlay" onClick={() => setShowReportDialog(false)}>
          <div className="dialog-box" onClick={e => e.stopPropagation()}>
            <h3>举报素材</h3>
            <p className="dialog-desc">请选择举报原因，管理员会尽快处理。</p>
            <select
              value={reportReason}
              onChange={e => setReportReason(e.target.value)}
              className="dialog-select"
            >
              <option value="inappropriate">内容不当</option>
              <option value="copyright">版权侵犯</option>
              <option value="spam">垃圾内容</option>
              <option value="other">其他</option>
            </select>
            <textarea
              placeholder="补充说明（可选）..."
              value={reportDesc}
              onChange={e => setReportDesc(e.target.value)}
              rows={3}
              className="dialog-textarea"
            />
            <div className="dialog-actions">
              <button className="dialog-btn confirm" onClick={handleReport} disabled={reporting}>
                {reporting ? '提交中...' : '提交举报'}
              </button>
              <button className="dialog-btn cancel" onClick={() => setShowReportDialog(false)}>取消</button>
            </div>
          </div>
        </div>
      )}

      <div className="detail-comments">
        <CommentSection assetId={parseInt(id!)} />
      </div>
    </div>
  );
}
