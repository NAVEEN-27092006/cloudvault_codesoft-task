import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fileService } from '../services/fileService.js';

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B','KB','MB','GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024,i)).toFixed(i>0?1:0)} ${units[i]}`;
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

function isPreviewable(mime) {
  return mime?.startsWith('image/') || mime === 'application/pdf' || mime?.startsWith('text/') || mime?.startsWith('video/') || mime?.startsWith('audio/');
}

export default function Files() {
  const navigate = useNavigate();
  const fileInputRef = useRef();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [preview, setPreview] = useState(null); // { name, url, mime }
  const [shareInfo, setShareInfo] = useState(null); // { token, expiresAt, url }
  const [actionMsg, setActionMsg] = useState('');

  function load() {
    fileService.listFiles()
      .then((d) => setFiles(d.files))
      .catch((e) => { if (e.message?.includes('session')) { sessionStorage.clear(); navigate('/login'); } else setError(e.message); })
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function handleUpload(fileList) {
    if (!fileList?.length) return;
    setUploading(true); setUploadProgress(0); setError('');
    try {
      await fileService.uploadFile(fileList[0], setUploadProgress);
      load();
    } catch (e) { setError(e.message); }
    finally { setUploading(false); setUploadProgress(null); }
  }

  async function handleDownload(f) {
    try { await fileService.downloadFile(f.id, f.original_name); }
    catch (e) { setError(e.message); }
  }

  async function handlePreview(f) {
    if (!isPreviewable(f.mime_type)) { setError('This file type cannot be previewed.'); return; }
    try {
      const url = await fileService.viewFile(f.id, f.mime_type);
      setPreview({ name: f.original_name, url, mime: f.mime_type });
    } catch (e) { setError(e.message); }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await fileService.deleteFile(deleteTarget.id);
      setFiles((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      setActionMsg('File deleted.');
    } catch (e) { setError(e.message); }
    finally { setDeleteTarget(null); }
  }

  async function handleShare(f) {
    try {
      const { token, expiresAt } = await fileService.createShareLink(f.id);
      setShareInfo({ token, expiresAt, url: fileService.getSharedUrl(token) });
    } catch (e) { setError(e.message); }
  }

  function closePreview() {
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview(null);
  }

  function logout() { sessionStorage.removeItem('cloudvault_access_token'); navigate('/login'); }

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div className="brand"><span className="brand-mark">C</span>CloudVault</div>
        <nav className="dash-nav">
          <Link to="/dashboard" className="nav-item">📊 Dashboard</Link>
          <Link to="/files" className="nav-item active">📁 My Files</Link>
          <Link to="/account" className="nav-item">👤 Account</Link>
        </nav>
        <button className="secondary-button" style={{marginTop:'auto'}} onClick={logout}>Log out</button>
      </aside>

      <main className="dash-main">
        <header className="dash-header">
          <h2>My Files</h2>
          <button className="primary-button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? `Uploading ${uploadProgress}%…` : '📤 Upload File'}
          </button>
          <input ref={fileInputRef} type="file" style={{display:'none'}} onChange={(e) => handleUpload(e.target.files)} />
        </header>

        {error && <p className="alert alert-error" style={{marginBottom:'1rem'}}>{error}</p>}
        {actionMsg && <p className="alert alert-success" style={{marginBottom:'1rem'}}>{actionMsg}</p>}

        {uploading && (
          <div className="upload-progress-wrap" style={{marginBottom:'1rem'}}>
            <div className="upload-progress-bar"><div style={{width:`${uploadProgress}%`}}></div></div>
            <span>{uploadProgress}% uploading…</span>
          </div>
        )}

        {loading ? <p>Loading files…</p> : files.length === 0 ? (
          <div className="empty-state">
            <span>☁️</span>
            <p>No files yet. Upload your first file!</p>
          </div>
        ) : (
          <div className="file-table-wrap">
            <table className="file-table">
              <thead><tr><th>File</th><th>Type</th><th>Size</th><th>Uploaded</th><th>Actions</th></tr></thead>
              <tbody>
                {files.map((f) => (
                  <tr key={f.id}>
                    <td className="file-name-cell"><span>{fileIcon(f.mime_type)}</span> {f.original_name}</td>
                    <td><span className="mime-badge">{f.mime_type.split('/')[1]?.toUpperCase() ?? f.mime_type}</span></td>
                    <td>{formatBytes(f.size_bytes)}</td>
                    <td>{new Date(f.created_at).toLocaleDateString()}</td>
                    <td className="file-actions">
                      {isPreviewable(f.mime_type) && (
                        <button className="action-btn view-btn" title="Preview" onClick={() => handlePreview(f)}>👁️</button>
                      )}
                      <button className="action-btn dl-btn" title="Download" onClick={() => handleDownload(f)}>📥</button>
                      <button className="action-btn share-btn" title="Share" onClick={() => handleShare(f)}>🔗</button>
                      <button className="action-btn del-btn" title="Delete" onClick={() => setDeleteTarget(f)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Delete File?</h3>
            <p>Are you sure you want to delete <strong>{deleteTarget.original_name}</strong>? This cannot be undone.</p>
            <div className="modal-actions">
              <button className="secondary-button" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="danger-button" onClick={confirmDelete}>🗑️ Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Share Link Modal */}
      {shareInfo && (
        <div className="modal-overlay" onClick={() => setShareInfo(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>🔗 Share Link</h3>
            <p>This link expires on <strong>{new Date(shareInfo.expiresAt).toLocaleString()}</strong>.</p>
            <div className="share-url-wrap">
              <input readOnly value={shareInfo.url} className="share-url-input" onClick={(e) => e.target.select()} />
              <button className="primary-button" onClick={() => { navigator.clipboard.writeText(shareInfo.url); }}>Copy</button>
            </div>
            <div className="modal-actions" style={{marginTop:'1rem'}}>
              <button className="secondary-button" onClick={() => setShareInfo(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {preview && (
        <div className="modal-overlay" onClick={closePreview}>
          <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="preview-header">
              <span>{preview.name}</span>
              <button className="close-btn" onClick={closePreview}>✕</button>
            </div>
            <div className="preview-body">
              {preview.mime?.startsWith('image/') && <img src={preview.url} alt={preview.name} />}
              {preview.mime === 'application/pdf' && <iframe src={preview.url} title={preview.name} />}
              {preview.mime?.startsWith('video/') && <video src={preview.url} controls />}
              {preview.mime?.startsWith('audio/') && <audio src={preview.url} controls />}
              {preview.mime?.startsWith('text/') && <TextViewer url={preview.url} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TextViewer({ url }) {
  const [text, setText] = useState('');
  useEffect(() => { fetch(url).then((r) => r.text()).then(setText); }, [url]);
  return <pre className="text-preview">{text}</pre>;
}
