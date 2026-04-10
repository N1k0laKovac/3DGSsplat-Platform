import { Link } from 'react-router-dom';
import './AssetCard.css';

interface AssetCardProps {
  id: number;
  name: string;
  thumbnail_path?: string;
  description?: string;
  like_count: number;
  view_count: number;
  download_count: number;
  is_public?: boolean;
  uploader?: { id: number; username: string };
  tags?: { id: number; name: string }[];
  upload_time: string;
  accessStatus?: string; // 'public' | 'owner' | 'approved' | 'pending' | 'revoked' | 'none'
}

export default function AssetCard({ id, name, thumbnail_path, description, like_count, view_count, is_public, uploader, tags, accessStatus }: AssetCardProps) {
  const getBadge = () => {
    if (is_public !== false) return null;
    // 非公开素材根据授权状态显示不同badge
    switch (accessStatus) {
      case 'owner':
      case 'approved':
        return <div className="private-badge authorized">已授权</div>;
      case 'pending':
        return <div className="private-badge pending-badge">审核中</div>;
      case 'revoked':
        return <div className="private-badge revoked-badge">已撤销</div>;
      default:
        return <div className="private-badge">需申请</div>;
    }
  };

  return (
    <Link to={`/asset/${id}`} className="asset-card">
      <div className="asset-thumb">
        {thumbnail_path ? (
          <img src={thumbnail_path} alt={name} />
        ) : (
          <div className="thumb-placeholder">
            <span>3D</span>
          </div>
        )}
        {getBadge()}
      </div>
      <div className="asset-info">
        <h3 className="asset-name">{name}</h3>
        {description && <p className="asset-desc">{description.slice(0, 60)}{description.length > 60 ? '...' : ''}</p>}
        <div className="asset-tags">
          {tags?.slice(0, 3).map(tag => (
            <span key={tag.id} className="tag-chip">{tag.name}</span>
          ))}
        </div>
        <div className="asset-meta">
          <span className="meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            {like_count}
          </span>
          <span className="meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            {view_count}
          </span>
          {uploader && <span className="meta-uploader">@{uploader.username}</span>}
        </div>
      </div>
    </Link>
  );
}
