import './Footer.css';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-content">
        <div className="footer-brand">
          <span className="footer-logo">3D</span>
          <span>SplatVerse</span>
        </div>
        <p className="footer-desc">3D Gaussian Splatting 素材分享与编辑平台</p>
        <div className="footer-links">
          <a href="https://github.com/N1k0laKovac/splatverse" target="_blank" rel="noopener">GitHub</a>
        </div>
        <p className="footer-copy">&copy; 2026 N1k0laKovac. All rights reserved.</p>
      </div>
    </footer>
  );
}
