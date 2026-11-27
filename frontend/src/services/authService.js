const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
    ...options
  });
  const payload = await response.json().catch(() => ({ message: 'The server returned an unexpected response.' }));
  if (!response.ok) throw new Error(payload.message ?? 'Request failed.');
  return payload;
}

export const authService = {
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: (token) => request('/auth/me', { headers: { Authorization: `Bearer ${token}` } }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyOtp: (body) => request('/auth/verify-otp', { method: 'POST', body: JSON.stringify(body) }),
  resetPassword: (password, resetToken) => request('/auth/reset-password', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resetToken}` },
    body: JSON.stringify({ password })
  })
};

