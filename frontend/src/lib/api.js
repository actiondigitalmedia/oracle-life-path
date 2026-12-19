const API = '';

export function getToken() {
  return localStorage.getItem('token');
}

export function getRefreshToken() {
  return localStorage.getItem('refreshToken');
}

export function setAuth({ userId, token, refreshToken }) {
  if (userId != null) localStorage.setItem('userId', String(userId));
  if (token) localStorage.setItem('token', token);
  if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('oracle-auth'));
}

export function clearAuth() {
  localStorage.removeItem('userId');
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('oracle-auth'));
}

async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  const res = await fetch(`${API}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) {
    clearAuth();
    return null;
  }
  const data = await res.json();
  setAuth({ token: data.token, refreshToken: data.refreshToken });
  return data.token;
}

export async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  let token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res = await fetch(`${API}${path}`, { ...options, headers });
  if (res.status === 401 && getRefreshToken()) {
    token = await refreshAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      res = await fetch(`${API}${path}`, { ...options, headers });
    }
  }
  return res;
}
