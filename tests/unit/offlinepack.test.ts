/**
 * The offline pack: which files it stores, and that asking to warm it without
 * the Cache API (e.g. a very old browser, or a test environment) fails gracefully.
 */
import { describe, expect, it } from 'vitest';
import { fontSources, offlinePackFiles, warmOfflinePack } from '../../src/lib/offlinepack';

describe('offlinePackFiles (hafṣ 1421, default)', () => {
  const files = offlinePackFiles('v2', 'light', 'hafs', '1421');
  const urls = files.flatMap((f) => (Array.isArray(f.url) ? f.url : [f.url]));
  const count = (pred: (u: string) => boolean) => urls.filter(pred).length;

  it('stores every Hafs page of the Quran text, the search index and both page layouts', () => {
    expect(count((u) => /^\/data\/quran\/text\/\d+\.json$/.test(u))).toBe(114);
    expect(urls).toContain('/data/quran/lines.json');
    expect(urls).toContain('/data/quran/search.json');
    expect(count((u) => /^\/data\/mushaf\/\d+\.json$/.test(u))).toBe(604);
  });

  it('stores the small local files that make adhkar and hadith work offline', () => {
    for (const u of ['/data/hisn.json', '/data/riyad.json', '/data/asma.json']) expect(urls).toContain(u);
  });

  it('stores one entry per page font, tried from the CDN with fallbacks', () => {
    const fonts = files.filter((f) => f.cache === 'taratil-mushaf-fonts-v1');
    expect(fonts).toHaveLength(604);
    expect(Array.isArray(fonts[0].url)).toBe(true);
  });

  it('points the page data at the cache the service worker serves', () => {
    const dataCaches = new Set(files.filter((f) => typeof f.url === 'string' && f.url.startsWith('/data/')).map((f) => f.cache));
    expect(dataCaches).toEqual(new Set(['taratil-quran-data-v2']));
  });
});

describe('offlinePackFiles (print and narration variants)', () => {
  it('uses the 1405 print layouts when edition 1405 is on', () => {
    const urls = offlinePackFiles('v1', 'light', 'hafs', '1405').flatMap((f) => f.url as string);
    expect(urls).toContain('/data/mushaf-1405/1.json');
    expect(urls).not.toContain('/data/mushaf/1.json');
  });

  it('packs Warsh pages and the Complex font instead of the Hafs CDN fonts', () => {
    const files = offlinePackFiles('v2', 'light', 'warsh', '1421');
    const urls = files.flatMap((f) => (Array.isArray(f.url) ? f.url : [f.url]));
    expect(urls).toContain('/data/riwayat/warsh/604.json');
    expect(urls).toContain('/data/riwayat/warsh/index.json');
    expect(urls).toContain('/fonts/riwayat/warsh.ttf');
    expect(urls).not.toContain('/data/quran/text/1.json');
    expect(files.some((f) => f.cache === 'taratil-mushaf-fonts-v1')).toBe(false);
    expect(files.some((f) => f.cache === 'taratil-riwayat-v1')).toBe(true);
    expect(files.some((f) => f.cache === 'taratil-riwayat-fonts-v1')).toBe(true);
  });
});

describe('fontSources', () => {
  it('tries qurancdn first and verses.quran.foundation as the fallback', () => {
    const [a, b] = fontSources(7, 'v2', 'light');
    expect(a).toBe('https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p7.woff2');
    expect(b).toBe('https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p7.woff2');
  });

  it('uses the colrv1 colour font for a tajweed mushaf off Firefox', () => {
    expect(fontSources(12, 'tajweed', 'dark')[0]).toContain('/hafs/v4/colrv1/');
  });
});

describe('warmOfflinePack without the Cache API', () => {
  it('resolves false instead of throwing', async () => {
    // jsdom has no `caches`: the pack must refuse gracefully.
    await expect(warmOfflinePack()).resolves.toBe(false);
  });
});
