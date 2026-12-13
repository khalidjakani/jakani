const inflight = new Map<string, Promise<unknown>>();
const memo = new Map<string, unknown>();

export class HttpError extends Error {
  constructor(
    public status: number,
    public url: string,
  ) {
    super(`HTTP ${status} for ${url}`);
  }
}

/**
 * Resolve an in-app URL against the app's base path: '/data/x' becomes
 * '/jakani/taratil/data/x' when the app is served from a sub-path (GitHub Pages),
 * and stays '/data/x' on Vercel. Absolute http(s) URLs pass through untouched.
 */
export function assetUrl(url: string): string {
  const base = import.meta.env.BASE_URL;
  if (base === '/' || !url.startsWith('/') || url.startsWith('//')) return url;
  return base.replace(/\/$/, '') + url;
}

interface FetchOptions {
  timeout?: number;
  retries?: number;
  /** Keep the parsed result in memory for the session (default true). */
  memo?: boolean;
  signal?: AbortSignal;
}

/**
 * fetch + JSON with timeout, retry on network/5xx errors, request de-duplication
 * and an in-memory cache. Offline persistence is the service worker's job.
 */
export async function fetchJSON<T>(rawUrl: string, opts: FetchOptions = {}): Promise<T> {
  const url = assetUrl(rawUrl);
  const { timeout = 15_000, retries = 2, memo: useMemo = true, signal } = opts;
  if (useMemo && memo.has(url)) return memo.get(url) as T;
  const pending = inflight.get(url);
  if (pending) return pending as Promise<T>;

  const run = (async () => {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeout);
      const onAbort = () => ctrl.abort();
      signal?.addEventListener('abort', onAbort, { once: true });
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) {
          lastErr = new HttpError(res.status, url);
          if (res.status < 500 && res.status !== 429) break;
        } else if (/text\/html/i.test(res.headers.get('content-type') ?? '')) {
          // A page instead of data (a host's fallback for a missing file): not found, no retry.
          lastErr = new HttpError(404, url);
          break;
        } else {
          const data = (await res.json()) as T;
          if (useMemo) memo.set(url, data);
          return data;
        }
      } catch (err) {
        lastErr = err;
        if (signal?.aborted) break;
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      }
      if (attempt < retries) await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
    throw lastErr;
  })();

  inflight.set(url, run);
  try {
    return await run;
  } finally {
    inflight.delete(url);
  }
}

export const isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine);
