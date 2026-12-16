import React, { useState, useEffect, useRef } from 'react';
import { Search, Loader2, Share2, ChevronLeft, BookOpen } from 'lucide-react';
import { surahs } from './data/surahs.js';
import { renderAyahCard, shareAyahCard } from './sharecard.js';

export function QuranSearch({ go }) {
  const [q, setQ] = useState('');
  const [all, setAll] = useState(null);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    fetch('quran/quran.json')
      .then((r) => r.json())
      .then(setAll)
      .catch(() => setAll({}));
  }, []);

  // jump reference like 2:255
  const jump = (() => {
    const m = q.trim().match(/^(\d{1,3})\s*[:：]\s*(\d{1,3})$/);
    if (!m) return null;
    const s = +m[1];
    const a = +m[2];
    if (s >= 1 && s <= 114 && all && all[String(s)] && a >= 1 && a <= all[String(s)].length) {
      return { s, a };
    }
    return null;
  })();

  useEffect(() => {
    clearTimeout(timer.current);
    if (!q.trim() || !all) {
      setResults([]);
      return;
    }
    setBusy(true);
    timer.current = setTimeout(() => {
      const needle = q.trim();
      const out = [];
      for (let s = 1; s <= 114 && out.length < 120; s++) {
        const ayahs = all[String(s)] || [];
        for (let a = 0; a < ayahs.length && out.length < 120; a++) {
          if (ayahs[a].includes(needle)) {
            out.push({ s, a: a + 1, text: ayahs[a] });
          }
        }
      }
      setResults(out);
      setBusy(false);
    }, 350);
    return () => clearTimeout(timer.current);
  }, [q, all]);

  const share = async (r) => {
    setShared(r.s + ':' + r.a);
    const card = await renderAyahCard({
      ayahText: r.text,
      surahName: surahs[r.s - 1].name,
      ayahNo: r.a,
    });
    await shareAyahCard(card);
    setTimeout(() => setShared(null), 2500);
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>الْبَحْثُ فِي الْقُرْآن</h1>
        <p>ابْحَثْ عَنْ كَلِمَةٍ أَوْ عِبَارَةٍ فِي آيَاتِ الْقُرْآن — أَوِ اكْتُبْ رَقْمَ الْآيَةِ نَحْوَ 2:255</p>
      </div>

      <div className="search-box">
        <Search size={18} />
        <input
          placeholder="مثال: الرحمن، الصابرين، 2:255..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
        {busy && <Loader2 size={16} className="spin" />}
      </div>

      {jump && (
        <div className="jump-card">
          <BookOpen size={18} />
          <span>
            الانتقال إلى سورة {surahs[jump.s - 1].name} — آية {jump.a}
          </span>
          <button className="primary-btn" onClick={() => go('surah', { n: jump.s })}>
            فَتْح
          </button>
        </div>
      )}

      {!q.trim() && (
        <div className="empty-box">
          <Search size={38} />
          <p>اكتب كلمة للبحث في 6236 آية</p>
        </div>
      )}

      {q.trim() && !busy && results.length === 0 && !jump && (
        <div className="empty-box">
          <p>لا توجد نتائج — جرّب كلمة أخرى</p>
        </div>
      )}

      <div className="ayah-list">
        {results.map((r) => (
          <article key={r.s + ':' + r.a} className="ayah-block">
            <div className="search-ref">
              <button onClick={() => go('surah', { n: r.s })}>
                سُورَةُ {surahs[r.s - 1].name} — آية {r.a} <ChevronLeft size={13} className="flip" />
              </button>
              <button
                className="tool-btn"
                onClick={() => share(r)}
                title="مشاركة كبطاقة"
              >
                <Share2 size={14} /> {shared === r.s + ':' + r.a ? 'جارٍ...' : 'بطاقة'}
              </button>
            </div>
            <p className="ayah-quran" style={{ fontSize: 23 }} dir="rtl">
              {r.text}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
