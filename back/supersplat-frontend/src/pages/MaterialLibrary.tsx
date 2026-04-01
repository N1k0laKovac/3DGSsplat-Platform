import { useState, useEffect } from 'react';
import axios from 'axios';

interface Asset {
  id: number;
  name: string;
  thumbnail_path: string;
  is_public: boolean;
  is_locked: boolean;
}

export default function MaterialLibrary({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/assets', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAssets(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredAssets = assets.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleUse = (asset: Asset) => {
    if (asset.is_locked) {
      alert('该素材需要申请，管理员审核通过后即可使用');
      return;
    }
    // 跳转到 SuperSplat 并传递素材下载链接（实际项目中可优化为直接打开）
    window.open(`http://localhost:3000/editor?asset=${asset.id}`, '_blank');
  };

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1>素材库</h1>
        <div>
          <button onClick={onLogout} style={{ marginRight: 10 }}>退出登录</button>
          <button onClick={() => window.open('http://localhost:3000', '_blank')}>
            打开 SuperSplat 编辑器
          </button>
        </div>
      </div>

      <input
        type="text"
        placeholder="搜索素材..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ width: '100%', padding: 10, marginBottom: 20 }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 20 }}>
        {filteredAssets.map(asset => (
          <div key={asset.id} style={{ border: '1px solid #ddd', borderRadius: 8, overflow: 'hidden' }}>
            <img
              src={`http://localhost:3000${asset.thumbnail_path}`}
              alt={asset.name}
              style={{ width: '100%', height: 180, objectFit: 'cover' }}
            />
            <div style={{ padding: 12 }}>
              <h3>{asset.name}</h3>
              <button
                onClick={() => handleUse(asset)}
                style={{ width: '100%', padding: 8, marginTop: 8 }}
              >
                {asset.is_locked ? '申请使用' : '使用素材'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}