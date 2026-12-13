import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Base path is configurable so the same build works on Vercel (root)
// and on GitHub Pages (served from /<repo>/).
const base = process.env.VITE_BASE || '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // معرّف فريد: يضمن أن أي نسخة منشورة جديدة تحلّ محل القديمة في متصفحات الزوار
      injectRegister: process.env.VITE_APK ? false : 'auto',
      // في بناء APK لا نحتاج Service Worker (الأصول مضمّنة أصلاً)
      disable: !!process.env.VITE_APK,
      selfDestroying: false,
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'نُور | رفيقك في كل يوم',
        short_name: 'نُور',
        description: 'مساحتك الهادئة لتكون أقرب إلى الله: مواقيت الصلاة، القرآن الكريم، الأذكار، القبلة والمسبحة.',
        lang: 'ar',
        dir: 'rtl',
        theme_color: '#8a6a2f',
        background_color: '#f8f6f1',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: `${base}pwa-192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${base}pwa-512.png`, sizes: '512x512', type: 'image/png' },
          { src: `${base}pwa-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webp,svg,woff2}'],
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            // سور القرآن: تُخزَّن بعد أول قراءة وتعمل دون إنترنت
            urlPattern: /^https:\/\/api\.alquran\.cloud\/v1\/surah\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'quran-api',
              expiration: { maxEntries: 140, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // فهرس السور
            urlPattern: /^https:\/\/api\.alquran\.cloud\/v1\/surah$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'quran-index',
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // ملفات الصوت (التلاوة): الاحتفاظ بآخر 60 سورة مستمعة
            urlPattern: /^https:\/\/cdn\.islamic\.network\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'quran-audio',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 180 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
          {
            // خطوط Google Fonts
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: { host: '0.0.0.0', allowedHosts: true },
});
