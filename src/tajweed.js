/**
 * Rule-based tajweed colorizer for Uthmani Quran text (original implementation).
 * Marks: madd (orange), ghunnah (green), qalqalah (blue), ikhfa (purple),
 * idgham (gold), izhar (teal). Returns [{ t: text, c: class }] spans.
 */

const HARAQAT = /[\u064B-\u0652\u0670\u06E5\u06E6\u06DF\u06E1\u06ED\u0653-\u0655]/;
const BASE = /[\u0621-\u063A\u0641-\u064A\u066E\u066F\u0671-\u06D3\u06D5]/;
const SUKOON = '\u0652';
const SHADDA = '\u0651';
const SMALL_WAW = '\u06E5';
const SMALL_YEH = '\u06E6';

const QALQALAH = 'قطبجد';
const IZHAR_THROAT = 'ءهعحغخ';
const IKHFA = 'تثجدزسشصضطظفقك';
const IDGHAM_GH = 'ين'; // idgham with ghunnah
const IDGHAM_NO = 'رلومن'; // wait: م is idgham w/ ghunnah (ي ن م) vs without (ر ل و)

const MADDAH_LETTERS = 'اويآ';

function isBase(ch) {
  return !!ch && BASE.test(ch) && !HARAQAT.test(ch);
}

function hasSukoon(marks) {
  return marks.includes(SUKOON) || marks.includes('\u06E1');
}

export function colorize(text) {
  // 1) tokenize into units: { base, marks, raw }
  const units = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (HARAQAT.test(ch) || ch === SHADDA) {
      if (units.length) units[units.length - 1].marks += ch;
      else units.push({ base: '', marks: ch, raw: ch });
      i++;
      continue;
    }
    const u = { base: ch, marks: '', raw: ch };
    i++;
    while (i < text.length && (HARAQAT.test(text[i]) || text[i] === SHADDA)) {
      u.marks += text[i];
      u.raw += text[i];
      i++;
    }
    units.push(u);
  }

  const cls = new Array(units.length).fill('');
  const nextBase = (idx) => {
    for (let j = idx + 1; j < units.length; j++) if (units[j].base) return j;
    return -1;
  };

  for (let k = 0; k < units.length; k++) {
    const u = units[k];
    if (!u.base) continue;
    const b = u.base;
    const marks = u.marks;

    // madd: vowel-sound matching the letter, or small waw/yeh marks
    if (b === 'ا' && (marks.includes('\u064E') || marks.includes('\u0670'))) cls[k] = 'madd';
    else if (b === 'و' && marks.includes('\u064F')) cls[k] = 'madd';
    else if (b === 'ي' && marks.includes('\u0650')) cls[k] = 'madd';
    else if (marks.includes(SMALL_WAW) || marks.includes(SMALL_YEH)) cls[k] = 'madd';
    else if (b === 'آ') cls[k] = 'madd';

    // noon sakinah
    if (b === 'ن' && hasSukoon(marks)) {
      const j = nextBase(k);
      const nb = j >= 0 ? units[j].base : '';
      if (nb) {
        if (IDGHAM_GH.includes(nb)) {
          cls[k] = 'idgham';
          if (!cls[j]) cls[j] = 'idgham';
          continue;
        }
        if ('رلو'.includes(nb)) {
          cls[k] = 'idgham';
          if (!cls[j]) cls[j] = 'idgham';
          continue;
        }
        if (IKHFA.includes(nb)) {
          cls[k] = 'ikhfa';
          continue;
        }
        if (IZHAR_THROAT.includes(nb)) {
          cls[k] = 'izhar';
          continue;
        }
      }
      cls[k] = 'ghunnah';
      continue;
    }

    // meem sakinah
    if (b === 'م' && hasSukoon(marks)) {
      const j = nextBase(k);
      const nb = j >= 0 ? units[j].base : '';
      if (nb === 'ب') { cls[k] = 'ikhfa'; continue; }
      if (nb === 'م') {
        cls[k] = 'idgham';
        if (!cls[j]) cls[j] = 'idgham';
        continue;
      }
      cls[k] = 'ghunnah';
      continue;
    }

    // plain ghunnah letters carrying shadda on ن/م
    if ((b === 'ن' || b === 'م') && marks.includes(SHADDA) && !cls[k]) cls[k] = 'ghunnah';

    // qalqalah: letters with sukoon, or last letter of the ayah without a vowel
    if (QALQALAH.includes(b)) {
      const j = nextBase(k);
      if (hasSukoon(marks)) cls[k] = 'qalqalah';
      else if (j === -1 && !/[\u064B-\u0650\u0670]/.test(marks)) cls[k] = 'qalqalah';
    }
  }

  // build spans (merge adjacent same-class)
  const spans = [];
  for (let k = 0; k < units.length; k++) {
    const c = cls[k] || '';
    const raw = units[k].raw;
    const last = spans[spans.length - 1];
    if (last && last.c === c) last.t += raw;
    else spans.push({ t: raw, c });
  }
  return spans;
}

export const TJ_LABELS = {
  madd: 'مدّ',
  ghunnah: 'غُنَّة',
  qalqalah: 'قَلْقَلَة',
  ikhfa: 'إخفاء',
  idgham: 'إدغام',
  izhar: 'إظهار',
};
