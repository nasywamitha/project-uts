const RAW_BACKEND_URL =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'https://backend-uku.vercel.app';

/**
 * Normalizes backend URL whether provided with or without `/api` or trailing slash.
 */
export function getBackendOrigin(): string {
  const trimmed = RAW_BACKEND_URL.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed.slice(0, -4) : trimmed;
}

export const API_ORIGIN = getBackendOrigin();

/**
 * In the browser, route requests through the same-origin Next.js proxy (`/api`)
 * so requests to https://backend-uku.vercel.app never hit browser CORS blocks.
 * On the server (Server Actions / Route Handlers), call the backend directly.
 */
export function getApiBaseUrl(): string {
  if (
    typeof window !== 'undefined' &&
    process.env.NEXT_PUBLIC_USE_DIRECT_API !== 'true'
  ) {
    return '/api';
  }
  return `${getBackendOrigin()}/api`;
}

export const API_BASE_URL = getApiBaseUrl();

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;

  const raw =
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('authToken');

  if (!raw) return null;
  const cleaned = raw.replace(/^"|"$/g, '').replace(/^Bearer\s+/i, '').trim();
  return cleaned || null;
}

export function clearAuthStorage(): void {
  if (typeof window === 'undefined') return;

  localStorage.removeItem('token');
  localStorage.removeItem('accessToken');
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
  localStorage.removeItem('userName');
  localStorage.removeItem('userEmail');
  localStorage.removeItem('userRole');

  document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';
}

export function handleAuthErrorStatus(status: number, message?: string): void {
  if (typeof window === 'undefined') return;

  if (status === 401) {
    clearAuthStorage();
    const currentPath = window.location.pathname;
    if (
      currentPath !== '/login' &&
      currentPath !== '/register' &&
      currentPath !== '/lupa-sandi'
    ) {
      window.location.href = '/login';
    }
  } else if (status === 403) {
    window.dispatchEvent(
      new CustomEvent('auth-forbidden', {
        detail: {
          message:
            message ||
            'Akses ditolak. Akun Anda tidak memiliki hak akses admin.',
        },
      })
    );
  }
}

export function getAuthHeaders(extraHeaders?: HeadersInit): HeadersInit {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders,
  };
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  const token = getAuthToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    cache: options.cache ?? 'no-store',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMessage =
      (payload as { message?: string; error?: string } | null)?.message ||
      (payload as { message?: string; error?: string } | null)?.error ||
      `Permintaan gagal (HTTP ${response.status})`;
    handleAuthErrorStatus(response.status, errorMessage);
    throw new ApiError(errorMessage, response.status, payload);
  }

  return payload as T;
}

export async function apiFetchBlob(
  path: string,
  options: RequestInit = {}
): Promise<Blob> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  const token = getAuthToken();
  const headers = new Headers(options.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    cache: options.cache ?? 'no-store',
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const errorMessage =
      (payload as { message?: string } | null)?.message ||
      `Gagal mengunduh berkas (HTTP ${response.status})`;
    handleAuthErrorStatus(response.status, errorMessage);
    throw new ApiError(errorMessage, response.status, payload);
  }

  return response.blob();
}
