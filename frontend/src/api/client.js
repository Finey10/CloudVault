const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    let errorMessage = `Request failed (${res.status})`;
    let code = 'API_ERROR';
    if (contentType.includes('application/json')) {
      const payload = await res.json();
      errorMessage = payload.error || errorMessage;
      code = payload.code || code;
    }
    const err = new Error(errorMessage);
    err.status = res.status;
    err.code = code;
    throw err;
  }

  return contentType.includes('application/json') ? res.json() : res;
}

export const api = {
  getFiles: () => request('/files'),
  getAnalytics: () => request('/analytics'),
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/upload', {
      method: 'POST',
      body: formData,
    });
  },
  downloadFile: async (key, fileName) => {
    const encodedKey = encodeURIComponent(key);
    const res = await fetch(`${API_BASE}/download/${encodedKey}`);
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      const err = new Error(payload.error || `Download failed (${res.status})`);
      err.status = res.status;
      err.code = payload.code;
      throw err;
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || key.split('/').pop() || 'download';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  deleteFile: (key) =>
    request(`/files/${encodeURIComponent(key)}`, {
      method: 'DELETE',
    }),
};
