import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, isAdmin, isAuthenticated, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">3D</span>
          <span className="logo-text">SplatVerse</span>
        </Link>
      </div>

      {isAuthenticated && (
        <div className="navbar-center">
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              placeholder="搜索素材..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
            <button type="submit" className="search-btn">搜索</button>
          </form>
        </div>
      )}

      <div className="navbar-right">
        {isAuthenticated ? (
          <>
            <Link to="/upload" className="nav-btn upload-btn">上传素材</Link>
            <Link to="/editor" className="nav-btn editor-btn">编辑器</Link>
            <div className="user-menu-wrapper">
              <button className="user-avatar-btn" onClick={() => setShowUserMenu(!showUserMenu)}>
                <div className="avatar-circle">{user?.username?.charAt(0).toUpperCase()}</div>
              </button>
              {showUserMenu && (
                <div className="user-dropdown">
                  <div className="dropdown-header">
                    <strong>{user?.username}</strong>
                    <span className="role-badge">{isAdmin ? '管理员' : '用户'}</span>
                  </div>
                  <Link to="/profile" onClick={() => setShowUserMenu(false)}>个人主页</Link>
                  <Link to="/favorites" onClick={() => setShowUserMenu(false)}>我的收藏</Link>
                  {isAdmin && <Link to="/admin" onClick={() => setShowUserMenu(false)}>管理面板</Link>}
                  <button onClick={() => { logout(); setShowUserMenu(false); navigate('/login'); }}>退出登录</button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-btn">登录</Link>
            <Link to="/register" className="nav-btn accent-btn">注册</Link>
          </>
        )}
      </div>
    </nav>
  );
}
