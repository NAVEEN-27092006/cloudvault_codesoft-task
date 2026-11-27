const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

function getToken() {
  return sessionStorage.getItem('cloudvault_access_token');
}

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}` };
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(options.headers ?? {}) },
    ...options
  });
  const payload = await response.json().catch(() => ({ message: 'Unexpected server response.' }));
  if (!response.ok) throw new Error(payload.message ?? 'Request failed.');
  return payload;
}

export const fileService = {
  getDashboard: () => request('/files/dashboard'),
  listFiles: () => request('/files'),

  uploadFile: (file, onProgress) =>
    new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_URL}/files`);
      xhr.setRequestHeader('Authorization', `Bearer ${getToken()}`);
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      });
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300) resolve(data);
          else reject(new Error(data.message ?? 'Upload failed.'));
        } catch { reject(new Error('Upload failed.')); }
      };
      xhr.onerror = () => reject(new Error('Network error during upload.'));
      xhr.send(formData);
    }),

  downloadFile: (id, name) =>
    fetch(`${API_URL}/files/${id}/download`, { headers: authHeaders() })
      .then((r) => { if (!r.ok) throw new Error('Download failed.'); return r.blob(); })
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
      }),

  viewFile: (id, mimeType) =>
    fetch(`${API_URL}/files/${id}/view`, { headers: authHeaders() })
      .then((r) => { if (!r.ok) throw new Error('Preview failed.'); return r.blob(); })
      .then((blob) => URL.createObjectURL(new Blob([blob], { type: mimeType }))),

  deleteFile: (id) => request(`/files/${id}`, { method: 'DELETE' }),

  createShareLink: (id) => request(`/files/${id}/share`, { method: 'POST' }),

  getSharedUrl: (token) => `${API_URL}/files/shared/${token}`
};
