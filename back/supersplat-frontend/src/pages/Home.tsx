import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import AssetCard from '../components/AssetCard';
import './Home.css';

interface Asset {
  id: number;
  name: string;
  thumbnail_path: string;
  description: string;
  like_count: number;
  view_count: number;
  download_count: number;
  is_public: boolean;
  uploader: { id: number; username: string };
  tags: { id: number; name: string }[];
  upload_time: string;
}

interface TagItem {
  id: number;
  name: string;
  asset_count?: number;
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [hotAssets, setHotAssets] = useState<Asset[]>([]);
  const [recentAssets, setRecentAssets] = useState<Asset[]>([]);
  const [popularTags, setPopularTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessMap, setAccessMap] = useState<Record<number, string>>({});
  const [announcements, setAnnouncements] = useState<any[]>([]);

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  useEffect(() => {
    Promise.all([
      api.get('/assets/hot?limit=8'),
      api.get('/assets/recent?limit=12'),
      api.get('/tags/popular?limit=5'),
      api.get('/announcements').catch(() => ({ data: [] })),
    ]).then(async ([hotRes, recentRes, tagsRes, annRes]) => {
      const hot = hotRes.data;
      const recent = recentRes.data;
      setHotAssets(hot);
      setRecentAssets(recent);
      setPopularTags(tagsRes.data);
      setAnnouncements(annRes.data);

      // 批量查询非公开素材授权状态
      if (isAuthenticated) {
        const allAssets = [...hot, ...recent];
        const privateIds = allAssets.filter((a: Asset) => !a.is_public).map((a: Asset) => a.id);
        const uniqueIds = [...new Set(privateIds)];
        if (uniqueIds.length > 0) {
          try {
            const accessRes = await api.post('/access-requests/batch-check', { asset_ids: uniqueIds });
            setAccessMap(accessRes.data);
          } catch { /* ignore */ }
        }
      }
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="home-loading">
        <div className="spinner"></div>
        <p>加载中...</p>
      </div>
    );
  }

  return (
    <div className="home-page">
      {/* Hero Banner */}
      <section className="hero">
        <div className="hero-content">
          <h1>SplatVerse</h1>
          <p className="hero-subtitle">3D Gaussian Splatting 素材分享与编辑平台</p>
          <div className="hero-actions">
            <Link to="/search" className="hero-btn primary">浏览素材</Link>
            <Link to="/editor" className="hero-btn secondary">打开编辑器</Link>
          </div>
        </div>
      </section>

      {/* 系统公告 */}
      {announcements.length > 0 && (
        <section className="section announcements-section">
          {announcements.map((ann: any) => (
            <div key={ann.id} className={`announcement-bar ${ann.type}`}>
              {ann.is_pinned && <span className="ann-pin-icon">📌</span>}
              <span className="ann-bar-type">{ann.type === 'warning' ? '⚠️' : ann.type === 'maintenance' ? '🔧' : ann.type === 'update' ? '🆕' : '📢'}</span>
              <strong>{ann.title}</strong>
              <span className="ann-bar-content">{ann.content}</span>
              <span className="ann-bar-time">{new Date(ann.created_at).toLocaleDateString()}</span>
            </div>
          ))}
        </section>
      )}

      {/* 热门标签 */}
      {popularTags.length > 0 && (
        <section className="section">
          <h2 className="section-title">热门标签</h2>
          <div className="tags-cloud">
            {popularTags.map(tag => (
              <Link key={tag.id} to={`/search?tag=${tag.name}`} className="cloud-tag">
                #{tag.name}
                {tag.asset_count !== undefined && <span className="tag-count">{tag.asset_count}</span>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 首字母索引 */}
      <section className="section">
        <h2 className="section-title">按首字母浏览</h2>
        <div className="alphabet-index">
          {alphabet.map(letter => (
            <Link key={letter} to={`/search?letter=${letter}`} className="alpha-btn">{letter}</Link>
          ))}
          <Link to={`/search?letter=#`} className="alpha-btn">#</Link>
        </div>
      </section>

      {/* 热门素材 */}
      {hotAssets.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">热门素材</h2>
            <Link to="/search?sort=popular" className="see-all">查看全部 &rarr;</Link>
          </div>
          <div className="assets-grid">
            {hotAssets.map(asset => (
              <AssetCard key={asset.id} {...asset} accessStatus={accessMap[asset.id]} />
            ))}
          </div>
        </section>
      )}

      {/* 最新上传 */}
      {recentAssets.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">最新上传</h2>
            <Link to="/search?sort=newest" className="see-all">查看全部 &rarr;</Link>
          </div>
          <div className="assets-grid">
            {recentAssets.map(asset => (
              <AssetCard key={asset.id} {...asset} accessStatus={accessMap[asset.id]} />
            ))}
          </div>
        </section>
      )}

      {hotAssets.length === 0 && recentAssets.length === 0 && (
        <section className="empty-state">
          <div className="empty-icon">3D</div>
          <h2>素材库还是空的</h2>
          <p>成为第一个上传 3D Gaussian Splatting 素材的人吧！</p>
          <Link to="/upload" className="hero-btn primary">上传素材</Link>
        </section>
      )}
    </div>
  );
}
