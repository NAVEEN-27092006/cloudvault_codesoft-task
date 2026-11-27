import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fileService } from '../services/fileService.js';

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}

function fileIcon(mime) {
  if (mime?.startsWith('image/')) return '🖼️';
  if (mime?.startsWith('video/')) return '🎬';
  if (mime?.startsWith('audio/')) return '🎵';
  if (mime === 'application/pdf') return '📄';
  if (mime?.includes('zip')) return '🗜️';
  if (mime?.startsWith('text/')) return '📝';
  return '📁';
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef();
  const [uploadProgress, setUploadProgress] = useState(null);
  const [uploading, setUploading] = useState(false);

  function load() {
    fileService.getDashboard()
      .then(setData)
      .catch((e) => {
        if (e.message?.includes('session')) { sessionStorage.clear(); navigate('/login'); }
        else setError(e.message);
      });
  }

  useEffect(() => { load(); }, []);

  async function handleUpload(files) {
    if (!files?.length) return;
    const file = files[0];
    setUploading(true); setUploadProgress(0);
    try {
      await fileService.uploadFile(file, setUploadProgress);
      load();
    } catch (e) { setError(e.message); }
    finally { setUploading(false); setUploadProgress(null); }
  }

  function logout() { sessionStorage.removeItem('cloudvault_access_token'); navigate('/login'); }

  const usedPct = data ? Math.min(100, (data.usedBytes / data.quotaBytes) * 100) : 0;

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div className="brand"><span className="brand-mark">C</span>CloudVault</div>
        <nav className="dash-nav">
          <Link to="/dashboard" className="nav-item active">📊 Dashboard</Link>
          <Link to="/files" className="nav-item">📁 My Files</Link>
          <Link to="/account" className="nav-item">👤 Account</Link>
        </nav>
        <button className="secondary-button" style={{marginTop:'auto'}} onClick={logout}>Log out</button>
      </aside>

      <main className="dash-main">
        <header className="dash-header">
          <h2>Dashboard</h2>
        </header>

        {error && <p className="alert alert-error">{error}</p>}

        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-icon">📁</div>
            <div className="stat-info"><span className="stat-value">{data?.totalFiles ?? '—'}</span><span className="stat-label">Total Files</span></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">☁️</div>
            <div className="stat-info"><span className="stat-value">{data ? formatBytes(data.usedBytes) : '—'}</span><span className="stat-label">Used Storage</span></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📤</div>
            <div className="stat-info"><span className="stat-value">{data?.uploadedThisWeek ?? '—'}</span><span className="stat-label">Uploaded This Week</span></div>
          </div>
        </div>

        <div className="storage-bar-wrap">
          <div className="storage-bar-label">
            <span>Storage Used</span>
            <span>{data ? `${formatBytes(data.usedBytes)} / ${formatBytes(data.quotaBytes)}` : '…'}</span>
          </div>
          <div className="storage-bar"><div className="storage-bar-fill" style={{width:`${usedPct}%`}}></div></div>
        </div>

        <div className="upload-zone"
          onClick={() => !uploading && fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleUpload(e.dataTransfer.files); }}>
          <input ref={fileInputRef} type="file" style={{display:'none'}} onChange={(e) => handleUpload(e.target.files)} />
          {uploading ? (
            <div className="upload-progress-wrap">
              <div className="upload-progress-bar"><div style={{width:`${uploadProgress}%`}}></div></div>
              <span>{uploadProgress}% uploading…</span>
            </div>
          ) : (
            <>
              <span className="upload-icon">📤</span>
              <p><strong>Click or drag &amp; drop</strong> to upload a file</p>
              <span className="upload-hint">Images, PDF, video, text, ZIP and more • Max 50 MB</span>
            </>
          )}
        </div>

        <section className="recent-section">
          <h3>Recent Files</h3>
          {data?.recentFiles?.length === 0 && <p className="empty-msg">No files yet. Upload your first file above!</p>}
          <ul className="file-list">
            {data?.recentFiles?.map((f) => (
              <li key={f.id} className="file-item">
                <span className="file-item-icon">{fileIcon(f.mime_type)}</span>
                <span className="file-item-name">{f.original_name}</span>
                <span className="file-item-size">{formatBytes(f.size_bytes)}</span>
                <Link to="/files" className="file-item-link">View all →</Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
