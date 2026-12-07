function resolveApiBase(): string {
  const fallback = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
  if (typeof window === 'undefined') return fallback;
  const params = new URLSearchParams(window.location.search);
  const override = params.get('api');
  if (override) {
    localStorage.setItem('joya_api_url', override);
    return override;
  }
  return localStorage.getItem('joya_api_url') || fallback;
}

const API_BASE = resolveApiBase();

export const UPLOADS_BASE = API_BASE.replace(/\/api$/, '');

export function formatUsd(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  return `$${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(isNaN(num) ? 0 : num)}`;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('joya_access_token') || localStorage.getItem('joya_access_token');
}

export function setTokens(accessToken: string, refreshToken: string, sessionId: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('joya_access_token', accessToken);
  localStorage.setItem('joya_refresh_token', refreshToken);
  localStorage.setItem('joya_session_id', sessionId);
}

export function clearTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('joya_access_token');
  localStorage.removeItem('joya_refresh_token');
  localStorage.removeItem('joya_session_id');
  sessionStorage.removeItem('joya_access_token');
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && typeof window !== 'undefined') {
    const refreshToken = localStorage.getItem('joya_refresh_token');
    const sessionId = localStorage.getItem('joya_session_id');
    if (refreshToken && sessionId && !path.includes('/auth/')) {
      const r = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, refreshToken }),
      });
      if (r.ok) {
        const data = await r.json();
        localStorage.setItem('joya_access_token', data.accessToken);
        headers['Authorization'] = `Bearer ${data.accessToken}`;
        const retry = await fetch(`${API_BASE}${path}`, { ...options, headers });
        if (!retry.ok) {
          const err = await retry.json().catch(() => ({ message: 'Error de servidor' }));
          throw new Error(err.message || 'Error en la solicitud');
        }
        return retry.json();
      }
    }
    clearTokens();
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Error de servidor' }));
    throw new Error(Array.isArray(err.message) ? err.message.join(', ') : err.message || 'Error en la solicitud');
  }

  return res.json();
}

export async function apiDownload(path: string, filename: string) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('No se pudo descargar el archivo');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
