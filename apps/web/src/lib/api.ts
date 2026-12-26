/// <reference types="vite/client" />

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') || '/api';

export interface ApiError extends Error {
  status?: number;
  data?: unknown;
}

async function request(input: string, opts: RequestInit = {}): Promise<unknown> {
  const url = input.startsWith('http') ? input : `${API}${input}`;
  const headers: Record<string, string> = {};
  if (opts.body && !(opts.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, {
    credentials: 'include',
    headers,
    ...opts,
  } as RequestInit);
  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  if (!res.ok) {
    const err: ApiError = new Error((data as { error?: string })?.error || `Request failed ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (path: string) => request(path),
  post: (path: string, body?: unknown) => request(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: (path: string, body?: unknown) => request(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  patch: (path: string, body?: unknown) => request(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  del: (path: string) => request(path, { method: 'DELETE' }),
  upload: (path: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    return request(path, { method: 'POST', body: form });
  },
};

export function currency(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}
