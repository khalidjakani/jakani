#!/usr/bin/env python3
"""Derive every raster icon from the emblem master (public/img/brand/emblem.webp).

   Usage:  python3 scripts/make-icons.py
   Requires: pillow (pip install pillow)
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MASTER = Image.open(ROOT / 'public' / 'img' / 'brand' / 'emblem.webp').convert('RGB')
ICONS = ROOT / 'public' / 'icons'
ICONS.mkdir(parents=True, exist_ok=True)

MASTER.resize((192, 192), Image.LANCZOS).save(ICONS / 'icon-192.png')
MASTER.resize((512, 512), Image.LANCZOS).save(ICONS / 'icon-512.png')
MASTER.resize((180, 180), Image.LANCZOS).save(ICONS / 'apple-touch-icon.png')

# Maskable: emblem at 78% on the emblem's near-black ground (safe zone is 80%)
mask = Image.new('RGB', (512, 512), (2, 3, 3))
inner = int(512 * 0.78)
mask.paste(MASTER.resize((inner, inner), Image.LANCZOS), ((512 - inner) // 2, (512 - inner) // 2))
mask.save(ICONS / 'icon-maskable-512.png')

# Badge: white silhouette — gold/bright pixels kept, background dropped
rgb = MASTER.resize((512, 512), Image.LANCZOS)
px = rgb.load()
sil = Image.new('L', (512, 512))
sp = sil.load()
for y in range(512):
    for x in range(512):
        r, g, b = px[x, y]
        lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
        sp[x, y] = max(0, min(255, int((lum - 58) * 2.6)))
sil = sil.resize((96, 96), Image.LANCZOS)
badge = Image.new('RGBA', (96, 96), (255, 255, 255, 0))
badge.putalpha(sil)
badge = Image.composite(Image.new('RGBA', (96, 96), (255, 255, 255, 255)), badge, sil)
badge.save(ICONS / 'badge-96.png')

# Favicon
MASTER.save(ROOT / 'public' / 'favicon.ico', sizes=[(32, 32), (16, 16)])

# Small embedded master for icon.svg / favicon.svg
import base64
small = MASTER.resize((256, 256), Image.LANCZOS)
small.save('/tmp/emblem-256.webp', 'WEBP', quality=88, method=6)
b64 = base64.b64encode(Path('/tmp/emblem-256.webp').read_bytes()).decode()
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><image width="256" height="256" href="data:image/webp;base64,{b64}"/></svg>\n'
(ICONS / 'icon.svg').write_text(svg, encoding='utf-8')
(ICONS / 'favicon.svg').write_text(svg, encoding='utf-8')

for p in ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'icon-maskable-512.png', 'badge-96.png']:
    print('✓', p)
