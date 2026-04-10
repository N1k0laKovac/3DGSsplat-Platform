import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import AssetCard from '../components/AssetCard';
import Pagination from '../components/Pagination';
import './Search.css';

interface Asset {
  id: number; name: string; thumbnail_path: string; description: string;
  like_count: number; view_count: number; download_count: number;
  is_public: boolean;
  uploader: { id: number; username: string };
  tags: { id: number; name: string }[];
  upload_time: string;
}

const SORT_OPTIONS = [
  { value: 'newest', label: '最新上传' },
  { value: 'popular', label: '最受欢迎' },
  { value: 'most_viewed', label: '最多浏览' },
  { value: 'most_downloaded', label: '最多下载' },
  { value: 'name_asc', label: '名称 A-Z' },
  { value: 'name_desc', label: '名称 Z-A' },
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [tags, setTags] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessMap, setAccessMap] = useState<Record<number, string>>({});

  const q = searchParams.get('q') || '';
  const tag = searchParams.get('tag') || '';
  const letter = searchParams.get('letter') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = parseInt(searchParams.get('page') || '1');

  useEffect(() => {
    api.get('/tags').then(res => setTags(res.data)).catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get('/assets', { params: { search: q || undefined, tag: tag || undefined, letter: letter || undefined, sort, page, limit: 20 } })
      .then(async (res) => {
        const items = res.data.items;
        setAssets(items);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);

        // 批量查询非公开素材的授权状态
        if (isAuthenticated) {
          const privateIds = items.filter((a: Asset) => !a.is_public).map((a: Asset) => a.id);
          if (privateIds.length > 0) {
            try {
              const accessRes = await api.post('/access-requests/batch-check', { asset_ids: privateIds });
              setAccessMap(accessRes.data);
            } catch { /* ignore */ }
          } else {
            setAccessMap({});
          }
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [q, tag, letter, sort, page]);

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) { params.set(key, value); } else { params.delete(key); }
    params.set('page', '1');
    setSearchParams(params);
  };

  return (
    <div className="search-page">
      <div className="search-sidebar">
        <div className="filter-section">
          <h3>搜索</h3>
          <input
            type="text"
            placeholder="输入关键词..."
            defaultValue={q}
            onKeyDown={(e) => { if (e.key === 'Enter') updateParam('q', (e.target as HTMLInputElement).value); }}
            className="filter-input"
          />
        </div>

        <div className="filter-section">
          <h3>排序</h3>
          <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="filter-select">
            {SORT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>

        <div className="filter-section">
          <h3>首字母</h3>
          <div className="alpha-filter">
            <button className={`alpha-item ${!letter ? 'active' : ''}`} onClick={() => updateParam('letter', '')}>全部</button>
            {ALPHABET.map(l => (
              <button key={l} className={`alpha-item ${letter === l ? 'active' : ''}`} onClick={() => updateParam('letter', l)}>{l}</button>
            ))}
          </div>
        </div>

        <div className="filter-section">
          <h3>标签</h3>
          <div className="tag-filter">
            <button className={`tag-item ${!tag ? 'active' : ''}`} onClick={() => updateParam('tag', '')}>全部</button>
            {tags.map(t => (
              <button key={t.id} className={`tag-item ${tag === t.name ? 'active' : ''}`} onClick={() => updateParam('tag', t.name)}>
                #{t.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="search-results">
        <div className="results-header">
          <h2>
            {q && `"${q}" 的搜索结果`}
            {tag && `标签: #${tag}`}
            {letter && `首字母: ${letter}`}
            {!q && !tag && !letter && '所有素材'}
          </h2>
          <span className="results-count">共 {total} 个结果</span>
        </div>

        {loading ? (
          <div className="home-loading"><div className="spinner"></div></div>
        ) : assets.length > 0 ? (
          <>
            <div className="assets-grid">
              {assets.map(asset => (
                <AssetCard key={asset.id} {...asset} accessStatus={accessMap[asset.id]} />
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={(p) => updateParam('page', String(p))} />
          </>
        ) : (
          <div className="no-results">
            <p>没有找到匹配的素材</p>
            <Link to="/search" className="hero-btn secondary">清除筛选</Link>
          </div>
        )}
      </div>
    </div>
  );
}
