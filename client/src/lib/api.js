const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'jacquard_auth_token';
const CSRF_STORAGE_KEY = 'jacquard_csrf_token';

export function apiUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : '';
}

function getStored(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function setStored(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export async function apiFetch(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  const authToken = getStored(TOKEN_STORAGE_KEY);
  if (authToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCookie('jacquard_csrf') || getStored(CSRF_STORAGE_KEY);
    if (csrf) headers['x-csrf-token'] = csrf;
  }

  const res = await fetch(apiUrl(path), {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');

  if (path === '/api/auth/login') {
    if (data.token) setStored(TOKEN_STORAGE_KEY, data.token);
    if (data.csrfToken) setStored(CSRF_STORAGE_KEY, data.csrfToken);
  } else if (path === '/api/auth/me' && data.csrfToken) {
    setStored(CSRF_STORAGE_KEY, data.csrfToken);
  } else if (path === '/api/auth/logout') {
    setStored(TOKEN_STORAGE_KEY, '');
    setStored(CSRF_STORAGE_KEY, '');
  }

  return data;
}

export const api = {
  get: (path) => apiFetch(path),
  post: (path, body) => apiFetch(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: (path, body) => apiFetch(path, { method: 'PATCH', body: JSON.stringify(body) }),
  put: (path, body) => apiFetch(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (path) => apiFetch(path, { method: 'DELETE' }),
};
