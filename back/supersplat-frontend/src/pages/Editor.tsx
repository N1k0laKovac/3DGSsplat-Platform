import { useSearchParams } from 'react-router-dom';
import './Editor.css';

const BACKEND_URL = 'http://localhost:3000';

export default function Editor() {
  const [searchParams] = useSearchParams();
  const assetId = searchParams.get('asset');
  const load = searchParams.get('load');
  const filename = searchParams.get('filename');

  // 编辑器直接从后端服务加载，避免 Vite 代理 + Service Worker 冲突
  let editorUrl = `${BACKEND_URL}/editor/index.html`;

  if (load) {
    // 如果 load 是相对路径，转为后端绝对路径
    const absoluteLoad = load.startsWith('http') ? load : `${BACKEND_URL}${load.replace(/^\/api/, '')}`;
    editorUrl += `?load=${encodeURIComponent(absoluteLoad)}`;
    if (filename) editorUrl += `&filename=${encodeURIComponent(filename)}`;
  } else if (assetId) {
    const downloadUrl = `${BACKEND_URL}/assets/${assetId}/download`;
    editorUrl += `?load=${encodeURIComponent(downloadUrl)}&filename=model.ply`;
  }

  return (
    <div className="editor-page">
      <div className="editor-toolbar">
        <h2>SplatVerse 编辑器</h2>
        <a href={editorUrl} target="_blank" rel="noopener" className="fullscreen-btn">
          全屏打开
        </a>
      </div>
      <iframe
        src={editorUrl}
        className="editor-frame"
        title="SplatVerse Editor"
        allow="clipboard-read; clipboard-write"
      />
    </div>
  );
}
