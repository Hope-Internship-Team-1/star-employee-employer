export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function readErrorBody(res: Response): Promise<{ message: string; code?: string }> {
  try {
    const data: unknown = await res.json();
    if (data && typeof data === 'object') {
      const record = data as Record<string, unknown>;
      const code = typeof record.code === 'string' ? record.code : undefined;
      if (typeof record.error === 'string') {
        return { message: record.error, code };
      }
      if (typeof record.message === 'string') {
        return { message: record.message, code };
      }
    }
  } catch {
    // Backend did not send JSON, fall through to the status text.
  }
  return { message: res.statusText || `Request failed with status ${res.status}` };
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const hasBody = options.body != null;

  if (hasBody && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const base = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    const { message, code } = await readErrorBody(res);
    throw new ApiError(res.status, message, code);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  return text.length > 0 ? (JSON.parse(text) as T) : (undefined as T);
}
