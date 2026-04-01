import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import AssetCard from '../components/AssetCard';
import Pagination from '../components/Pagination';
import './Favorites.css';

export default function Favorites() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [assets, setAssets] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { navigate('/login'); return; }
    fetchFavorites();
  }, [page]);

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/favorites?page=${page}&limit=20`);
      setAssets(res.data.items);
      setTotalPages(Math.ceil(res.data.total / res.data.limit));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  return (
    <div className="favorites-page">
      <h1>我的收藏</h1>
      {loading ? (
        <div className="home-loading"><div className="spinner"></div></div>
      ) : assets.length > 0 ? (
        <>
          <div className="assets-grid">
            {assets.map(asset => <AssetCard key={asset.id} {...asset} />)}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      ) : (
        <div className="empty-favorites">
          <p>你还没有收藏任何素材</p>
          <a href="/search" className="hero-btn primary">去浏览素材</a>
        </div>
      )}
    </div>
  );
}
