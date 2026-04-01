import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import './Upload.css';

export default function Upload() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) selectFile(f);
  };

  const selectFile = (f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (!['ply', 'splat', 'spz', 'ksplat'].includes(ext || '')) {
      setError('仅支持 .ply, .splat, .spz, .ksplat 格式');
      return;
    }
    setFile(f);
    if (!name) setName(f.name.replace(/\.[^.]+$/, ''));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setError('请选择文件'); return; }
    if (!name.trim()) { setError('请输入素材名称'); return; }

    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    formData.append('description', description);
    formData.append('is_public', String(isPublic));
    if (tags.trim()) formData.append('tags', tags);

    try {
      const res = await api.post('/assets/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
        },
      });
      navigate(`/asset/${res.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="upload-page">
      <h1>上传素材</h1>
      <p className="upload-subtitle">分享你的 3D Gaussian Splatting 模型</p>

      {error && <div className="auth-error">{error}</div>}

      <form onSubmit={handleSubmit} className="upload-form">
        <div
          className={`drop-zone ${dragOver ? 'drag-over' : ''} ${file ? 'has-file' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleFileDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".ply,.splat,.spz,.ksplat"
            onChange={(e) => e.target.files?.[0] && selectFile(e.target.files[0])}
            hidden
          />
          {file ? (
            <div className="file-info">
              <div className="file-icon">3D</div>
              <div>
                <p className="file-name">{file.name}</p>
                <p className="file-size">{formatSize(file.size)}</p>
              </div>
            </div>
          ) : (
            <div className="drop-prompt">
              <div className="drop-icon">+</div>
              <p>拖拽文件到这里，或点击选择</p>
              <p className="drop-hint">支持 .ply, .splat, .spz, .ksplat 格式</p>
            </div>
          )}
        </div>

        <div className="form-group">
          <label>素材名称 *</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="给你的素材起个名字" required />
        </div>

        <div className="form-group">
          <label>描述</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="描述一下这个素材..." rows={4} className="upload-textarea" />
        </div>

        <div className="form-group">
          <label>标签（逗号分隔）</label>
          <input type="text" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="例如：建筑,室外,扫描" />
        </div>

        <div className="form-group checkbox-group">
          <label>
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            <span>公开素材（所有人可见）</span>
          </label>
        </div>

        {uploading && (
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            <span className="progress-text">{progress}%</span>
          </div>
        )}

        <button type="submit" disabled={uploading || !file} className="auth-submit">
          {uploading ? `上传中 ${progress}%...` : '上传素材'}
        </button>
      </form>
    </div>
  );
}
