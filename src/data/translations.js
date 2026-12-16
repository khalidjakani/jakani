// Translations are loaded lazily at runtime from the openly published
// fawazahmed0/quran-api CDN (jsDelivr) and cached for offline use.
// Arabic text always remains the primary language of the reader.
export const translations = [
  { code: 'off', name: 'بدون ترجمة', edition: null, dir: 'rtl' },
  { code: 'en', name: 'الإنجليزية', edition: 'eng-abdelhaleem', dir: 'ltr', credit: 'M.A.S. Abdel Haleem' },
  { code: 'fr', name: 'الفرنسية', edition: 'fra-muhammadhamidul', dir: 'ltr', credit: 'Muhammad Hamidullah' },
  { code: 'id', name: 'الإندونيسية', edition: 'ind-indonesianislam', dir: 'ltr', credit: 'Bahasa Indonesia' },
  { code: 'es', name: 'الإسبانية', edition: 'spa-juliocortes', dir: 'ltr', credit: 'Julio Cortés' },
  { code: 'de', name: 'الألمانية', edition: 'deu-asfbubenheimand', dir: 'ltr', credit: 'Bubenheim & Elyas' },
  { code: 'ru', name: 'الروسية', edition: 'rus-elmirkuliev', dir: 'ltr', credit: 'Эльмир Кулиев' },
];

export const translationUrl = (edition, surah, min = true) =>
  `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/${edition}/${surah}${min ? '.min' : ''}.json`;

// normalize chapter-file payloads of quran-api into { verse: text }
export function normalizeTranslation(payload) {
  const out = {};
  if (!payload || typeof payload !== 'object') return out;
  // quran-api shape: { "chapter": [ { "chapter": 1, "verse": 1, "text": "..." } ] }
  const list = Array.isArray(payload.chapter)
    ? payload.chapter
    : Array.isArray(payload.verses)
      ? payload.verses
      : null;
  if (list) {
    for (const row of list) {
      if (row && (row.verse || row.ayah) && row.text != null) out[String(row.verse || row.ayah)] = row.text;
    }
    return out;
  }
  let rows = payload.quran || payload.data || payload.surahs || payload;
  if (rows && !Array.isArray(rows) && typeof rows === 'object') {
    // map form: { "1": "text" } or { "1": { "text": ... } } or { "1:1": "text" }
    const mapped = {};
    let mapHits = 0;
    for (const [k, v] of Object.entries(rows)) {
      if (typeof v === 'string') {
        const parts = String(k).split(':');
        mapped[parts[parts.length - 1]] = v;
        mapHits++;
      } else if (v && typeof v === 'object' && typeof v.text === 'string') {
        mapped[String(v.verse ?? k)] = v.text;
        mapHits++;
      }
    }
    if (mapHits) return mapped;
    rows = Object.values(rows);
  }
  if (Array.isArray(rows)) {
    for (const row of rows) {
      if (row && (row.verse || row.ayah) && row.text != null) out[String(row.verse || row.ayah)] = row.text;
    }
  }
  return out;
}
