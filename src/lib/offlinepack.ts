/**
 * «العمل دون إنترنت»: a one-tap pack that warms the exact runtime caches the
 * service worker serves from, so the mushaf — every page and its font — works
 * without a connection afterwards, not only the screens visited so far.
 *
 * Downloaded files land in the same caches the worker reads:
 *   /data/**          → taratil-quran-data-v2   (worker: StaleWhileRevalidate)
 *   /data/riwayat/**  → taratil-riwayat-v1      (worker: StaleWhileRevalidate)
 *   /fonts/riwayat/** → taratil-riwayat-fonts-v1 (worker: CacheFirst)
 *   QCF page fonts    → taratil-mushaf-fonts-v1 (worker: CacheFirst)
 */
import { signal } from '@preact/signals';
import { type FontKind, type TajweedLook } from '../features/mushaf/fonts';
import { TOTAL_PAGES } from '../quran/data';
import { prefs, resolvedTheme } from '../state/prefs';

const DATA_CACHE = 'taratil-quran-data-v2';
const RIWAYAT_CACHE = 'taratil-riwayat-v1';
const RIWAYAT_FONT_CACHE = 'taratil-riwayat-fonts-v1';
const FONT_CACHE = 'taratil-mushaf-fonts-v1';
const DONE_KEY = 'taratil:offline-pack';

export interface PackTarget {
  /** One URL, or fallbacks tried in order (the first one fetched wins). */
  url: string | string[];
  cache: string;
}

const pages = (): number[] => Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1);

const isFirefox = (): boolean => typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);

/** Candidate URLs for one page's font — the same sources the mushaf itself tries. */
export function fontSources(page: number, kind: FontKind, look: TajweedLook): string[] {
  if (kind === 'v1') {
    return [
      `https://static.qurancdn.com/fonts/quran/hafs/v1/woff2/p${page}.woff2`,
      `https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p${page}.woff2`,
    ];
  }
  if (kind === 'v2') {
    return [
      `https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${page}.woff2`,
      `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p${page}.woff2`,
    ];
  }
  const V4 = 'https://verses.quran.foundation/fonts/quran/hafs/v4';
  if (isFirefox()) return [`${V4}/ot-svg/${look}/woff2/p${page}.woff2`];
  return [`${V4}/colrv1/woff2/p${page}.woff2`, `${V4}/colrv1/woff/p${page}.woff`];
}

/**
 * Everything the pack stores, for the current mushaf settings. Pure — safe to
 * call anywhere. Hafs packs the 1421 (or 1405) pages and their QCF fonts;
 * a Warsh/Qalun reading packs its own pages and the Complex's local font.
 */
export function offlinePackFiles(kind: FontKind, look: TajweedLook, riwaya: string, edition: string): PackTarget[] {
  const files: PackTarget[] = [];
  const ps = pages();
  const local = ['/data/hisn.json', '/data/riyad.json', '/data/asma.json'];

  if (riwaya === 'hafs') {
    for (let s = 1; s <= 114; s++) files.push({ url: `/data/quran/text/${s}.json`, cache: DATA_CACHE });
    files.push({ url: '/data/quran/lines.json', cache: DATA_CACHE });
    files.push({ url: '/data/quran/search.json', cache: DATA_CACHE });
    const dir = edition === '1405' ? 'mushaf-1405' : 'mushaf';
    for (const p of ps) files.push({ url: `/data/${dir}/${p}.json`, cache: DATA_CACHE });
    for (const f of local) files.push({ url: f, cache: DATA_CACHE });
    // The 604 page fonts from the CDN — the part that only works offline when warmed.
    for (const p of ps) files.push({ url: fontSources(p, kind, look), cache: FONT_CACHE });
  } else {
    for (const p of ps) files.push({ url: `/data/riwayat/${riwaya}/${p}.json`, cache: RIWAYAT_CACHE });
    files.push({ url: `/data/riwayat/${riwaya}/index.json`, cache: RIWAYAT_CACHE });
    files.push({ url: `/fonts/riwayat/${riwaya}.ttf`, cache: RIWAYAT_FONT_CACHE });
    for (const f of local) files.push({ url: f, cache: DATA_CACHE });
  }
  return files;
}

export type PackStatus = 'idle' | 'running' | 'done' | 'error';

export interface PackState {
  status: PackStatus;
  /** Files finished (stored, skipped as already-cached, or failed). */
  done: number;
  total: number;
  failed: number;
}

function readInitial(): PackState {
  try {
    const raw = localStorage.getItem(DONE_KEY);
    if (raw && (JSON.parse(raw) as { ok?: boolean })?.ok) return { status: 'done', done: 0, total: 0, failed: 0 };
  } catch {
    /* private mode */
  }
  return { status: 'idle', done: 0, total: 0, failed: 0 };
}

export const packState = signal<PackState>(readInitial());

let abort = false;
export function cancelOfflinePack(): void {
  abort = true;
}

/** Store one target (trying each source URL). Already-cached files count as done. */
async function store(target: PackTarget): Promise<boolean> {
  const cands = Array.isArray(target.url) ? target.url : [target.url];
  let cache: Cache | null = null;
  try {
    cache = await caches.open(target.cache);
  } catch {
    return false;
  }
  for (const url of cands) {
    try {
      if (await cache.match(url)) return true;
    } catch {
      /* fall through to the network */
    }
    try {
      const res = await fetch(url, { mode: /^https?:\/\//.test(url) ? 'cors' : 'same-origin' });
      if (!res.ok) continue;
      await cache.put(url, res);
      return true;
    } catch {
      /* try the next source */
    }
  }
  return false;
}

/**
 * Warm the pack for the current settings. Resolves true when every file is in.
 * Safe to re-run: what is already cached is skipped, so it only fetches the missing ones.
 */
export async function warmOfflinePack(): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  const p = prefs.value;
  // Same resolution the mushaf uses to pick its page font (see PageView.tsx).
  const ed = p.mushafRiwaya === 'hafs' && p.mushafEdition === '1405' ? '1405' : '1421';
  const kind: FontKind = ed === '1405' ? 'v1' : p.mushafTajweed ? 'tajweed' : 'v2';
  const look: TajweedLook = resolvedTheme.value !== 'light' ? 'dark' : p.mushafTone === 'sepia' ? 'sepia' : 'light';
  const files = offlinePackFiles(kind, look, p.mushafRiwaya, p.mushafEdition);
  const total = files.length;
  abort = false;
  // The browser is more likely to keep this much data for an installed app.
  void navigator.storage?.persist?.();

  let done = 0;
  let failed = 0;
  packState.value = { status: 'running', done: 0, total, failed: 0 };
  const queue = [...files];
  const worker = async () => {
    for (;;) {
      if (abort) return;
      const target = queue.shift();
      if (!target) return;
      const ok = await store(target);
      if (!ok) failed++;
      done++;
      if (done % 4 === 0 || done === total) packState.value = { status: 'running', done, total, failed };
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));

  if (abort) {
    packState.value = { status: 'idle', done: 0, total: 0, failed: 0 };
    return false;
  }
  const ok = failed === 0;
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify({ ok, at: Date.now(), total, failed }));
  } catch {
    /* private mode */
  }
  packState.value = { status: ok ? 'done' : 'error', done, total, failed };
  return ok;
}
