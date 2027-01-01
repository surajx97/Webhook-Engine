const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (
  configuredApiBase ||
  '/api/v1'
).replace(/\/+$/, '');

export function getKey(): string {
  return localStorage.getItem('whe_key') || '';
}

export function setKey(key: string) {
  localStorage.setItem('whe_key', key);
}

export function clearKey() {
  localStorage.removeItem('whe_key');
}

async function request(path: string, options: RequestInit = {}) {
  const key = localStorage.getItem('whe_key') || '';
  const res = await fetch(API_BASE_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({
    success: false,
    message: 'The server returned an invalid response.',
  }));

  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }

  return data;
}

export const api = {
  get: (path: string) => request(path),
  post: (path: string, body?: unknown) =>
    request(path, { method: 'POST', body: JSON.stringify(body) }),
  put: (path: string, body?: unknown) =>
    request(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (path: string) => request(path, { method: 'DELETE' }),
};