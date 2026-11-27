const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const TOKEN_KEY = 'smartpark.token';

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

export async function api(path, { method = 'GET', body, token, onUnauthorized } = {}) {
  const authToken = token ?? localStorage.getItem(TOKEN_KEY);
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new ApiError('Could not reach the API. Check that the backend is running.', 0);
  }
  const raw = await response.text();
  let payload = null;
  try { payload = raw ? JSON.parse(raw) : null; } catch { payload = { error: { message: raw } }; }
  if (!response.ok) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    if (response.status === 401 && authToken) onUnauthorized?.();
    throw new ApiError(message, response.status, payload);
  }
  return payload;
}

export function apiBaseUrl() { return API_BASE; }
