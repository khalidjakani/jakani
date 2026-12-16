/**
 * بطاقات مشاركة الآيات — تصميم أصلي مرسوم على Canvas
 * (نصوص الآيات من القرآن الكريم — تصميم الكود والبطاقة أصلي)
 */
const W = 1080;
const H = 1350;

function wrapLines(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderAyahCard({ ayahText, surahName, ayahNo }) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  try {
    await document.fonts.load('700 64px Amiri');
    await document.fonts.load('500 34px Tajawal');
    await document.fonts.load('700 40px Tajawal');
  } catch {
    /* fallback fonts */
  }

  // background gradient (brand greens)
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#12503e');
  g.addColorStop(0.55, '#1c7c40');
  g.addColorStop(1, '#0e3a2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // subtle pattern: soft circles
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 26; i++) {
    const r = 40 + ((i * 37) % 120);
    ctx.beginPath();
    ctx.arc((i * 163) % W, (i * 251) % H, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // gold frame
  ctx.strokeStyle = 'rgba(212,175,55,0.9)';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.lineWidth = 2;
  ctx.strokeRect(70, 70, W - 140, H - 140);

  // header ornament
  ctx.fillStyle = '#d4af37';
  ctx.font = '700 40px Tajawal, sans-serif';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillText('﴿ ﴾', W / 2, 165);

  // ayah text — RTL wrapped
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  let size = 64;
  let lines = [];
  while (size >= 34) {
    ctx.font = `700 ${size}px Amiri, serif`;
    lines = wrapLines(ctx, ayahText, W - 240);
    if (lines.length * (size * 1.7) <= 780) break;
    size -= 4;
  }
  const startY = 330 - Math.max(0, (lines.length - 6) * 8);
  lines.forEach((ln, i) => {
    ctx.fillText(ln, W / 2, startY + i * (size * 1.7));
  });

  // reference
  ctx.font = '700 40px Tajawal, sans-serif';
  ctx.fillStyle = '#d4af37';
  ctx.fillText(`سُورَةُ ${surahName} — آية ${ayahNo}`, W / 2, H - 235);

  // footer brand
  ctx.font = '500 34px Tajawal, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('نُورُ الْأَذْكَارِ', W / 2, H - 135);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export async function shareAyahCard(card) {
  const filename = 'noor-ayah.png';
  const file = new File([card], filename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'آية قرآنية' });
      return 'shared';
    } catch {
      /* fall through to download */
    }
  }
  // download fallback
  const a = document.createElement('a');
  a.href = URL.createObjectURL(card);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}
