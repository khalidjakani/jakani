#!/usr/bin/env node
/**
 * Renders the social preview (og.png) with the mosque's emblem.
 * Icons are rasterized from the master by scripts/make-icons.py (Pillow).
 *   npm run icons        # python3 scripts/make-icons.py && node scripts/build-icons.mjs
 * Uses CHROMIUM_PATH when set (this sandbox), else the @playwright/test chromium.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ICONS = join(ROOT, 'public', 'icons');

const font = (pkg, file) =>
  `data:font/woff2;base64,${readFileSync(join(ROOT, 'node_modules', pkg, 'files', file)).toString('base64')}`;
const RUQAA = font('@fontsource/aref-ruqaa', 'aref-ruqaa-arabic-700-normal.woff2');
const READEX = font('@fontsource-variable/readex-pro', 'readex-pro-arabic-wght-normal.woff2');
const EMBLEM = `data:image/webp;base64,${readFileSync(join(ROOT, 'public', 'img', 'brand', 'emblem.webp')).toString('base64')}`;

const ARCH_SCALES =
  'M0 28C0 14 10 6 20 0C30 6 40 14 40 28M-20 14C-20 0 -10 -8 0 -14C10 -8 20 0 20 14M20 14C20 0 30 -8 40 -14C50 -8 60 0 60 14M-20 42C-20 28 -10 20 0 14C10 20 20 28 20 42M20 42C20 28 30 20 40 14C50 20 60 28 60 42';
const FIELD_SCALE = 1.6;

const og = `<!doctype html><html dir="rtl"><head><style>
@font-face{font-family:Ruqaa;src:url(${RUQAA}) format('woff2');font-weight:700}
@font-face{font-family:Readex;src:url(${READEX}) format('woff2');font-weight:200 700}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:radial-gradient(90% 90% at 68% 18%, #12291d 0%, #040d08 62%);color:#f4eee1;font-family:Readex,sans-serif}
.field{position:absolute;inset:0;width:1200px;height:630px;-webkit-mask-image:radial-gradient(120% 100% at 50% 40%, #000 40%, transparent 78%)}
.copy{position:absolute;inset-inline-start:96px;top:104px;width:600px}
h1{font-family:Ruqaa,serif;font-weight:700;font-size:92px;line-height:1.45;margin:0}
.city{font:700 24px 'Readex';letter-spacing:0.5em;text-indent:0.5em;color:#f0b94a;margin:16px 0 0}
.rule{display:flex;align-items:center;gap:14px;margin:26px 0 22px}
.rule i{flex:1;height:1.5px;background:#d9a032;opacity:.6}
.rule svg{flex:none}
p{font-size:26px;font-weight:500;margin:0;line-height:1.5;white-space:nowrap;color:#e9e3d2}
small{display:block;margin-top:16px;font-size:23px;font-weight:400;color:#a9a48d}
.emblem{position:absolute;left:88px;top:118px;width:392px;height:392px;object-fit:cover;border-radius:26%;box-shadow:0 30px 70px rgba(0,0,0,.55),0 0 110px rgba(240,185,74,.3)}
</style></head><body>
<svg class="field" viewBox="0 0 1200 630"><defs><pattern id="arches" width="${40 * FIELD_SCALE}" height="${28 * FIELD_SCALE}" patternUnits="userSpaceOnUse"><path d="${ARCH_SCALES}" transform="scale(${FIELD_SCALE})" fill="none" stroke="#d9a032" stroke-width="${1.5 / FIELD_SCALE}"/></pattern></defs><rect width="1200" height="630" fill="url(#arches)" opacity=".16"/></svg>
<div class="copy">
  <h1>جامع باب سيدي<br />عبد الوهاب</h1>
  <div class="city">و ج د ة</div>
  <div class="rule"><i></i><svg width="26" height="26" viewBox="-13 -13 26 26"><path d="M-8.49 -8.49H8.49V8.49H-8.49Z M0 -12L12 0L0 12L-12 0Z" fill="#f0b94a"/></svg><i></i></div>
  <p>المصحف · التلاوة · التفسير · الأذكار · المواقيت</p>
  <small>مجاني، بلا إعلانات، ويعمل دون اتصال</small>
</div>
<img class="emblem" src="${EMBLEM}" alt="" />
</body></html>`;

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : undefined);
const page = await browser.newPage();
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(og);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
await page.screenshot({ path: join(ICONS, 'og.png') });
console.log('✓ og.png');
await browser.close();
