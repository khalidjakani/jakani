import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft, ChevronRight, Loader2, WifiOff, BookOpen, Layers, BookMarked,
} from 'lucide-react';
import { surahs, globalAyah } from './data/surahs.js';
import { loadKhatmah } from './khatmah.jsx';

/* حدود الأجزاء الثلاثين (بداية كل جزء: [سورة، آية]) — الترقيم المعتمد عالميًا */
const JUZ_STARTS = [
  [1, 1], [2, 142], [2, 253], [3, 92], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

const load = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};

export function MushafPage({ go }) {
  const [tab, setTab] = useState('pages');
  const [page, setPage] = useState(1);
  const [map, setMap] = useState(null);
  const [text, setText] = useState(null);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  // نص ورش — مرة واحدة
  useEffect(() => {
    if (text) return;
    fetch('quran/quran.json')
      .then((r) => r.json())
      .then(setText)
      .catch(() => setErr(true));
  }, [text]);

  // ترقيم الصفحة: تخزين مؤقت محلي + واجهة quran.com المفتوحة
  useEffect(() => {
    if (tab !== 'pages' || !text) return;
    let alive = true;
    const key = 'noor:pgmap:' + page;
    const cached = load(key, null);
    if (cached) {
      setMap(cached);
      setErr(false);
      return undefined;
    }
    setBusy(true);
    setErr(false);
    setMap(null);
    fetch(`https://api.quran.com/api/v4/verses/by_page/${page}?fields=chapter_number,verse_number`)
      .then((r) => {
        if (!r.ok) throw new Error('fail');
        return r.json();
      })
      .then((d) => {
        const rows = (d.verses || []).map((v) => [v.chapter_number, v.verse_number]);
        try {
          localStorage.setItem(key, JSON.stringify(rows));
        } catch { /* ignore */ }
        if (alive) setMap(rows);
      })
      .catch(() => alive && setErr(true))
      .finally(() => alive && setBusy(false));
    return () => {
      alive = false;
    };
  }, [page, tab, text]);

  // تجميع الآيات حسب السورة مع أسماءها
  const groups = [];
  if (map && text) {
    let cur = null;
    for (const [s, a] of map) {
      const ayahText = (text[String(s)] || [])[a - 1];
      if (ayahText == null) continue;
      if (!cur || cur.s !== s) {
        cur = { s, ayahs: [] };
        groups.push(cur);
      }
      cur.ayahs.push({ a, t: ayahText });
    }
  }

  const khatmah = loadKhatmah();
  const todayJuz = Math.min(30, Math.floor((globalAyah(khatmah.lastS, khatmah.lastA) / 6236) * 30) + 1);

  return (
    <div className="page mushaf-page">
      <div className="page-head">
        <h1>الْمُصْحَف</h1>
        <p>تَصَفَّحْ الْقُرْآنَ صَفْحَةً بِصَفْحَةٍ (٦٠٤ صَفَحَات) أَوِ انْتَقِلْ بَيْنَ الْأَجْزَاء</p>
      </div>

      <div className="quran-links">
        <button className={tab === 'pages' ? 'active' : ''} onClick={() => setTab('pages')}>
          <BookOpen size={15} /> صَفَحَات
        </button>
        <button className={tab === 'juz' ? 'active' : ''} onClick={() => setTab('juz')}>
          <Layers size={15} /> الْأَجْزَاء
        </button>
      </div>

      {tab === 'pages' && (
        <>
          <div className="page-nav">
            <button className="tool-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronRight size={15} /> السَّابِقَة
            </button>
            <label className="page-jump">
              صَفْحَة
              <input
                type="number"
                min="1"
                max="604"
                value={page}
                onChange={(e) => {
                  const v = Math.min(604, Math.max(1, +e.target.value || 1));
                  setPage(v);
                }}
              />
              <span>/ 604</span>
            </label>
            <button className="tool-btn" disabled={page >= 604} onClick={() => setPage(page + 1)}>
              التَّالِيَة <ChevronLeft size={15} />
            </button>
          </div>

          {busy && (
            <div className="empty-box">
              <Loader2 size={32} className="spin" />
              <p>جارٍ تحميل الصفحة...</p>
            </div>
          )}
          {err && (
            <div className="empty-box">
              <WifiOff size={34} />
              <p>تعذّر جلب ترقيم الصفحة — تحقق من الاتصال (تُخزَّن الصفحات المفتوحة للعمل لاحقًا)</p>
            </div>
          )}

          {groups.length > 0 && (
            <div className="mushaf-sheet">
              {groups.map((g) => (
                <section key={g.s}>
                  <button className="mushaf-surah-tag" onClick={() => go('surah', { n: g.s })}>
                    سُورَةُ {surahs[g.s - 1].name} <ChevronLeft size={12} className="flip" />
                  </button>
                  {g.s !== 9 && g.ayahs[0]?.a === 1 && (
                    <div className="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
                  )}
                  <p className="mushaf-flow" dir="rtl">
                    {g.ayahs.map((ay) => (
                      <span key={ay.a}>
                        {ay.t}{' '}
                        <span className="ayah-mini">﴿{ay.a}﴾</span>{' '}
                      </span>
                    ))}
                  </p>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'juz' && (
        <div className="juz-grid">
          {JUZ_STARTS.map(([s, a], i) => {
            const [ns, na] = JUZ_STARTS[i + 1] || [114, 7];
            const startG = globalAyah(s, a);
            const endG = i < 29 ? globalAyah(ns, na) - 1 : 6236;
            return (
              <button key={i} className="juz-card" onClick={() => go('surah', { n: s })}>
                <span className="juz-num">{i + 1}</span>
                <span>
                  <strong>الْجُزْءُ {i + 1}</strong>
                  <small>
                    مِنْ {surahs[s - 1].name} {a} إِلَى {surahs[ns - 1].name} {i < 29 ? na - 1 : 6}
                  </small>
                  <small className="juz-ayahs">{(endG - startG + 1).toLocaleString('ar-EG')} آية</small>
                </span>
                {i + 1 === todayJuz && <em className="juz-today">وِرْدُك</em>}
              </button>
            );
          })}
        </div>
      )}

      <button className="back-btn" onClick={() => go('quran')}>
        <ChevronLeft size={16} /> فَهْرِسُ السُّوَر
      </button>
    </div>
  );
}
