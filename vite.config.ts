import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * dist/404.html: the app again, which Vercel serves with status 404 for any address
 * outside its sections (vercel.json rewrites only those to index.html), so a wrong
 * address or a missing file is a real «not found» rather than the home page.
 */
const notFoundPage = () => ({
  name: 'taratil-404',
  apply: 'build' as const,
  writeBundle(options: { dir?: string }) {
    const dir = options.dir ?? 'dist';
    copyFileSync(join(dir, 'index.html'), join(dir, '404.html'));
    // GitHub Pages must serve the files as they are (no Jekyll pass), or the
    // site build fails on paths like /data with underscore-less but dot-prefixed
    // files. public/.nojekyll carries to dist through Vite's copy step.
  },
});

/**
 * Three deployments, one code base:
 *   npm run build           → Vercel / any origin root (site at /)
 *   npm run build:pages     → GitHub Pages at the project site's root
 *                             (https://khalidjakani.github.io/jakani/)
 *   npm run build:pages:sub → GitHub Pages beside another app, under
 *                             /jakani/taratil/ (set PAGES_BASE to change it)
 * The Pages copies need no rewrites: they are a 404.html SPA and every asset
 * and data path is relative to BASE_URL.
 */
const PAGES_BASE = process.env.PAGES_BASE ?? ''; // '' = root deployment
const PAGES = PAGES_BASE !== '';
const BASE = PAGES ? (PAGES_BASE.endsWith('/') ? PAGES_BASE : `${PAGES_BASE}/`) : '/';

/** root-relative URLs in index.html (favicon, splash screens, manifest, preloads) */
const baseUrls = () => ({
  name: 'taratil-base-urls',
  apply: 'build' as const,
  transformIndexHtml(html: string) {
    // Vite already prefixes what it recognizes; only stray root paths need it.
    if (!PAGES) return html;
    const escaped = BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return html.replace(new RegExp(`(href|content|src)="\\/(?!\\/)(?!${escaped.slice(1)})`, 'g'), `$1="${BASE}`);
  },
});

/** public/manifest.webmanifest is hand-written: same treatment. */
const baseManifest = () => ({
  name: 'taratil-base-manifest',
  apply: 'build' as const,
  writeBundle(options: { dir?: string }) {
    if (!PAGES) return;
    const dir = options.dir ?? 'dist';
    const file = join(dir, 'manifest.webmanifest');
    const m = JSON.parse(readFileSync(file, 'utf8'));
    const fix = (u: string) => (u.startsWith('/') && !u.startsWith('//') ? BASE + u.slice(1) : u);
    m.start_url = fix(m.start_url);
    m.scope = BASE;
    m.id = BASE;
    for (const icon of m.icons ?? []) icon.src = fix(icon.src);
    for (const sc of m.shortcuts ?? []) {
      sc.url = fix(sc.url);
      for (const icon of sc.icons ?? []) icon.src = fix(icon.src);
    }
    writeFileSync(file, JSON.stringify(m, null, 2) + '\n');
  },
});

export default defineConfig({
  base: BASE,
  plugins: [
    preact(),
    notFoundPage(),
    baseUrls(),
    baseManifest(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      // Same URL as the legacy worker so existing installs pick up the new one.
      injectRegister: false,
      registerType: 'prompt',
      manifest: false, // public/manifest.webmanifest is hand-written
      injectManifest: {
        globPatterns: [
          '**/*.{js,css,html,webmanifest}',
          'icons/icon.svg',
          'icons/favicon.svg',
          'favicon.ico',
          'icons/icon-192.png',
          'fonts/*.woff2',
          'assets/readex-pro-arabic-wght-*.woff2',
          'assets/readex-pro-latin-wght-*.woff2',
          'assets/reem-kufi-arabic-wght-*.woff2',
          'assets/amiri-arabic-*.woff2',
        ],
        globIgnores: ['data/**', '404.html'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      devOptions: { enabled: false },
    }),
  ],
  // The push server (push/, `npm run dev` there) behind the same path as on Vercel.
  server: {
    allowedHosts: true,
    proxy: { '/api/push': 'http://127.0.0.1:8787', '/api/sync': 'http://127.0.0.1:8787' },
  },
  preview: {
    allowedHosts: true,
    proxy: { '/api/push': 'http://127.0.0.1:8787', '/api/sync': 'http://127.0.0.1:8787' },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    modulePreload: { polyfill: false },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
  },
});
