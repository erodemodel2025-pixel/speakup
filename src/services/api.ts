import {
  getStoredStudentToken,
  getStoredAdminToken,
} from '../utils/storage';

export interface ApiResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T;
  error?: string;
}

export async function apiFetch<T = Record<string, unknown>>(
  url: string,
  opts: RequestInit & { token?: string | null; isAdmin?: boolean; retries?: number } = {},
): Promise<ApiResult<T>> {
  const { token: explicitToken, isAdmin = false, retries = 0, headers: extraHeaders, ...rest } = opts;
  const token =
    explicitToken !== undefined
      ? explicitToken
      : isAdmin
        ? getStoredAdminToken()
        : getStoredStudentToken();

  const headers: Record<string, string> = {
    'X-Requested-With': 'SpeakUp',
    ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
    ...(extraHeaders as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let attempt = 0;
  while (true) {
    try {
      const res = await fetch(url, {
        ...rest,
        headers,
        credentials: 'include',
      });
      let json: Record<string, unknown> = {};
      try {
        json = (await res.json()) as Record<string, unknown>;
      } catch {
        json = {};
      }
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          data: json as T,
          error: typeof json.error === 'string' ? json.error : `Request failed (${res.status})`,
        };
      }
      return {
        ok: true,
        status: res.status,
        data: json as T,
      };
    } catch {
      if (attempt < retries) {
        attempt += 1;
        await new Promise((r) => setTimeout(r, 800 * attempt));
        continue;
      }
      return {
        ok: false,
        status: 0,
        data: {} as T,
        error: "Can't reach the server, retrying...",
      };
    }
  }
}
