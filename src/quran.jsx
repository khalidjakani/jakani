import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search, Play, Pause, Download, Trash2, Loader2,
  ChevronLeft, Check, WifiOff, SkipBack, SkipForward, Volume2,
  Share2, Bookmark,
} from 'lucide-react';
import { surahs } from './data/surahs.js';
import { reciters, surahAudioUrl, hasSurah } from './data/reciters.js';
import { translations, translationUrl, normalizeTranslation } from './data/translations.js';
import { tafsirs } from './data/tafsirs.js';
import { colorize, TJ_LABELS } from './tajweed.js';
import { renderAyahCard, shareAyahCard } from './sharecard.js';
import { loadKhatmah, saveKhatmah } from './khatmah.jsx';

const load = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch { /* ignore */ }
};

const AUDIO_CACHE = 'noor-audio-v1';
const fmtTime = (s) => {
  if (!isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};

/* ================= Quran index ================= */
export function QuranIndex({ go }) {
  const [q, setQ] = useState('');
  const filtered = surahs.filter((s) => {
    const n = q.trim();
    if (!n) return true;
    return s.name.includes(n) || s.t.toLowerCase().includes(n.toLowerCase()) || String(s.n) === n;
  });

  return (
    <div className="page">
      <div className="page-head">
        <h1>الْقُرْآنُ الْكَرِيمُ</h1>
        <p>رواية ورش عن نافع — قِرَاءَةُ أَهْلِ الْمَغْرِبِ وَالْمَذْهَبِ الْمَالِكِي — بِخَطٍّ وَاضِحٍ مُبَسَّطٍ مَعَ أَلْوَانِ التَّجْوِيد، وَتِلَاوَاتٍ لِأَشْهَرِ الْقُرَّاء</p>
      </div>
      <div className="quran-links">
        <button onClick={() => go('qsearch')}><Search size={15} /> الْبَحْث فِي الْآيَات</button>
        <button onClick={() => go('khatmah')}><Bookmark size={15} /> الْخَتْمَة</button>
        <button onClick={() => go('warsh')}><ChevronLeft size={15} className="flip" /> أَحْكَامُ وَرْش</button>
      </div>
      <div className="search-box">
        <Search size={18} />
        <input placeholder="ابحث باسم السورة أو رقمها..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="surah-grid">
        {filtered.map((s) => (
          <button key={s.n} className="surah-card" onClick={() => go('surah', { n: s.n })}>
            <span className="surah-num">{s.n}</span>
            <span className="surah-info">
              <strong>سُورَةُ {s.name}</strong>
              <small>{s.m === 1 ? 'مكية' : 'مدنية'} · {s.a} آية</small>
            </span>
            <span className="surah-en">{s.t}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ================= Surah reader ================= */
export function SurahReader({ go, settings, n }) {
  const surah = surahs[n - 1];
  const [text, setText] = useState(null);
  const [err, setErr] = useState(false);
  const [reciterId, setReciterId] = useState(() => load('noor:reciter', reciters[0].id));
  const [trCode, setTrCode] = useState(() => load('noor:tr', 'off'));
  const [trMap, setTrMap] = useState({});
  const [trLoading, setTrLoading] = useState(false);
  const [tafsirCode, setTafsirCode] = useState(() => load('noor:tafsir', 'off'));
  const [tafsirMap, setTafsirMap] = useState({});
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [sharedAyah, setSharedAyah] = useState(null);
  const [savedPos, setSavedPos] = useState(false);
  const [activeAyah, setActiveAyah] = useState(-1);
  const [follow, setFollow] = useState(true);
  const [hifz, setHifz] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [quiz, setQuiz] = useState(null);
  const weightsRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [audioErr, setAudioErr] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [dl, setDl] = useState('idle'); // idle | working | done
  const audioRef = useRef(null);

  const reciter = reciters.find((r) => r.id === reciterId) || reciters[0];
  const tr = translations.find((t) => t.code === trCode) || translations[0];
  const tafsir = tafsirs.find((t) => t.code === tafsirCode) || tafsirs[0];
  const available = hasSurah(reciter, n);
  const audioUrl = surahAudioUrl(reciter, n);

  useEffect(() => save('noor:reciter', reciterId), [reciterId]);
  useEffect(() => save('noor:tr', trCode), [trCode]);
  useEffect(() => save('noor:tafsir', tafsirCode), [tafsirCode]);

  // load tafsir (lazy + cached)
  useEffect(() => {
    let alive = true;
    setTafsirMap({});
    if (!tafsir.edition) return undefined;
    setTafsirLoading(true);
    translationFetcher(tafsir.edition, n)
      .then((map) => alive && setTafsirMap(map))
      .catch(() => alive && setTafsirMap({}))
      .finally(() => alive && setTafsirLoading(false));
    return () => {
      alive = false;
    };
  }, [tafsir.edition, n]);

  // load arabic text (cached by the service worker for offline use)
  useEffect(() => {
    let alive = true;
    setText(null);
    setErr(false);
    fetch('quran/quran.json')
      .then((r) => {
        if (!r.ok) throw new Error('fail');
        return r.json();
      })
      .then((all) => alive && setText(all[String(n)]))
      .catch(() => alive && setErr(true));
    return () => {
      alive = false;
    };
  }, [n]);

  // load translation (lazy + cached)
  useEffect(() => {
    let alive = true;
    setTrMap({});
    if (!tr.edition) return undefined;
    setTrLoading(true);
    translationFetcher(tr.edition, n)
      .then((map) => alive && setTrMap(map))
      .catch(() => alive && setTrMap({}))
      .finally(() => alive && setTrLoading(false));
    return () => {
      alive = false;
    };
  }, [tr.edition, n]);

  // reset player state when surah / reciter changes
  useEffect(() => {
    setPlaying(false);
    setCur(0);
    setDur(0);
    setAudioErr(false);
    setActiveAyah(-1);
    setRevealed({});
    setQuiz(null);
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
  }, [n, reciterId]);

  // أوزان الآيات للمزامنة التقديرية مع الصوت
  useEffect(() => {
    if (!text) {
      weightsRef.current = null;
      return;
    }
    const w = [];
    let acc = 0;
    for (const t of text) {
      acc += t.length;
      w.push(acc);
    }
    weightsRef.current = w;
  }, [text]);

  // تلوين الآية الجارية أثناء التلاوة
  const onTimeUpdateSync = (e) => {
    const t = e.target.currentTime;
    const d = e.target.duration;
    setCur(t);
    const w = weightsRef.current;
    if (!w || !d || !isFinite(d)) return;
    const frac = Math.min(0.999, t / d);
    const totalW = w[w.length - 1];
    let lo = 0;
    let hi = w.length - 1;
    const target = frac * totalW;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (w[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    setActiveAyah(lo);
  };

  // التمرير التلقائي للآية الجارية
  useEffect(() => {
    if (!follow || !playing || activeAyah < 0) return;
    const el = document.getElementById(`ayah-${activeAyah + 1}`);
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [activeAyah, follow, playing]);

  // اختبار الحفظ — فراغ من آية عشوائية مع بدائل
  const startQuiz = () => {
    if (!text || text.length < 4) return;
    const i = 1 + Math.floor(Math.random() * (text.length - 2));
    const words = text[i].split(/\s+/);
    const cut = Math.max(1, Math.floor(words.length * 0.55));
    const prompt = words.slice(0, cut).join(' ');
    const correct = words.slice(cut).join(' ');
    const decoys = [];
    for (let k = 0; k < 3; k++) {
      const j = 1 + Math.floor(Math.random() * (text.length - 2));
      const w2 = text[j].split(/\s+/);
      const c2 = Math.max(1, Math.floor(w2.length * 0.55));
      decoys.push(w2.slice(c2).join(' '));
    }
    const options = [correct, ...decoys]
      .map((t, idx) => ({ t, ok: idx === 0 }))
      .sort(() => Math.random() - 0.5);
    setQuiz({ i, prompt, options, picked: null, score: quiz ? quiz.score : 0 });
  };

  // check if this surah audio is downloaded
  useEffect(() => {
    let alive = true;
    setDl('idle');
    if (!window.caches) return undefined;
    caches.open(AUDIO_CACHE).then(async (cache) => {
      const hit = await cache.match(audioUrl);
      if (alive) setDl(hit ? 'done' : 'idle');
    });
    return () => {
      alive = false;
    };
  }, [audioUrl]);

  const togglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el || !available) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      setAudioErr(false);
      if (!el.src) el.src = audioUrl;
      el.play().then(() => setPlaying(true)).catch(() => setAudioErr(true));
    }
  }, [playing, available, audioUrl]);

  const onEnded = () => {
    setPlaying(false);
    if (n < 114) go('surah', { n: n + 1 });
  };

  const downloadSurah = async () => {
    if (!window.caches || !available) return;
    setDl('working');
    try {
      const cache = await caches.open(AUDIO_CACHE);
      const existing = await cache.match(audioUrl);
      if (!existing) {
        const res = await fetch(audioUrl);
        if (!res.ok) throw new Error('fail');
        await cache.put(audioUrl, res);
      }
      setDl('done');
    } catch {
      setDl('idle');
    }
  };

  const clearDownload = async () => {
    if (!window.caches) return;
    const cache = await caches.open(AUDIO_CACHE);
    await cache.delete(audioUrl);
    setDl('idle');
  };

  return (
    <div className="reader-wrap quran-page">
      <div className="reader-head">
        <button className="back-btn" onClick={() => go('quran')}>
          <ChevronLeft size={16} /> فَهْرِسُ السُّوَر
        </button>
        <h1>سُورَةُ {surah.name}</h1>
        <p className="reader-sub">
          {surah.m === 1 ? 'مكية' : 'مدنية'} · {surah.a} آية · رِوَايَةُ وَرْشٍ عَنْ نَافِع
        </p>

        <div className="quran-tools">
          <label className="tool-field">
            <span>الْقَارِئ (رواية ورش)</span>
            <select value={reciterId} onChange={(e) => setReciterId(e.target.value)}>
              {reciters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {r.style}
                </option>
              ))}
            </select>
          </label>
          <label className="tool-field">
            <span>التَّرْجَمَة</span>
            <select value={trCode} onChange={(e) => setTrCode(e.target.value)}>
              {translations.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="tool-field">
            <span>التَّفْسِير</span>
            <select value={tafsirCode} onChange={(e) => setTafsirCode(e.target.value)}>
              {tafsirs.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <div className="tool-actions">
            <button
              className={'tool-btn ' + (savedPos ? 'done' : '')}
              onClick={() => {
                const k = loadKhatmah();
                k.lastS = n;
                k.lastA = 1;
                saveKhatmah(k);
                setSavedPos(true);
                setTimeout(() => setSavedPos(false), 2200);
              }}
              title="حفظ السورة كموضع قراءة في الختمة"
            >
              <Bookmark size={15} /> {savedPos ? 'حُفِظ' : 'حِفْظُ الْمَوْضِع'}
            </button>
            {dl === 'done' ? (
              <button className="tool-btn done" onClick={clearDownload} title="حذف التحميل">
                <Check size={16} /> مُحَمَّل <Trash2 size={13} />
              </button>
            ) : dl === 'working' ? (
              <button className="tool-btn" disabled>
                <Loader2 size={15} className="spin" /> جارٍ التحميل
              </button>
            ) : (
              <button className="tool-btn" onClick={downloadSurah} disabled={!available} title="تحميل السورة للاستماع دون إنترنت">
                <Download size={16} /> تَحْمِيلُ السُّورَة
              </button>
            )}
          </div>
        </div>

        {/* surah-level audio player */}
        <div className={'surah-player ' + (playing ? 'playing' : '')}>
          <button className="sp-play" onClick={togglePlay} disabled={!available}>
            {playing ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <button
            className="sp-skip"
            disabled={n <= 1}
            onClick={() => go('surah', { n: n - 1 })}
            title="السورة السابقة"
          >
            <SkipForward size={16} />
          </button>
          <button
            className="sp-skip"
            disabled={n >= 114}
            onClick={() => go('surah', { n: n + 1 })}
            title="السورة التالية"
          >
            <SkipBack size={16} />
          </button>
          <input
            className="sp-seek"
            type="range"
            min="0"
            max={dur || 0}
            step="0.1"
            value={cur}
            onChange={(e) => {
              const el = audioRef.current;
              if (el) {
                el.currentTime = +e.target.value;
                setCur(+e.target.value);
              }
            }}
          />
          <span className="sp-time">
            {fmtTime(cur)} / {fmtTime(dur)}
          </span>
          <Volume2 size={16} className="sp-vol" />
          <button
            className={'tool-btn mini ' + (follow ? 'done' : '')}
            onClick={() => setFollow(!follow)}
            title="متابعة الآية الجارية بالتمرير"
          >
            مُتَابَعَة
          </button>
          <button
            className={'tool-btn mini ' + (hifz ? 'done' : '')}
            onClick={() => {
              setHifz(!hifz);
              setRevealed({});
            }}
            title="وضع الحفظ — إخفاء الآيات"
          >
            حِفْظ
          </button>
          <button className="tool-btn mini" onClick={startQuiz} title="اختبار الحفظ">
            اخْتِبَار
          </button>
          {!available && <small className="sp-note">هذه السورة غير متوفرة لهذا القارئ</small>}
        </div>

        <div className="tajweed-legend">
          {Object.entries(TJ_LABELS).map(([c, label]) => (
            <span key={c} className={'tj-' + c}>{label}</span>
          ))}
        </div>
      </div>

      {err && (
        <div className="empty-box">
          <WifiOff size={36} />
          <p>تعذّر تحميل نص السورة — تحقق من الاتصال أو حمّل القرآن للعمل دون إنترنت</p>
        </div>
      )}
      {!text && !err && (
        <div className="empty-box">
          <Loader2 size={34} className="spin" />
          <p>جارٍ تحميل السورة...</p>
        </div>
      )}

      {n !== 9 && text && <div className="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>}

      {text && (
        <div className="ayah-list">
          {text.map((t, i) => {
            const spans = colorize(t);
            return (
              <article
                key={i}
                id={`ayah-${i + 1}`}
                className={
                  'ayah-block' +
                  (activeAyah === i ? ' active' : '') +
                  (hifz && !revealed[i] ? ' hifz-hidden' : '')
                }
                onClick={hifz && !revealed[i] ? () => setRevealed({ ...revealed, [i]: true }) : undefined}
              >
                <p
                  className="ayah-quran"
                  style={{ fontSize: settings.fontSize + 6, lineHeight: settings.lineHeight / 100 + 0.25 }}
                  dir="rtl"
                >
                  {spans.map((s, j) =>
                    s.c ? (
                      <span key={j} className={'tj-' + s.c}>{s.t}</span>
                    ) : (
                      <span key={j}>{s.t}</span>
                    )
                  )}{' '}
                  <span className="ayah-end">
                    <svg viewBox="0 0 40 40" width="1.55em" height="1.55em" aria-hidden="true">
                      <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="1.4" />
                      <circle cx="20" cy="20" r="12.5" fill="none" stroke="currentColor" strokeWidth="0.9" />
                      <text x="20" y="25" textAnchor="middle" fontSize="13" fill="currentColor" fontFamily="Tajawal">
                        {i + 1}
                      </text>
                    </svg>
                  </span>
                </p>
                {tr.edition && (
                  <p className="ayah-tr" dir={tr.dir}>
                    {trLoading && !trMap[i + 1] ? '…' : trMap[i + 1] || ''}
                  </p>
                )}
                {tafsir.edition && (
                  <p className="ayah-tafsir" dir="rtl">
                    <span className="tafsir-tag">{tafsir.name}</span>
                    {tafsirLoading && !tafsirMap[i + 1] ? '…' : tafsirMap[i + 1] || ''}
                  </p>
                )}
                <button
                  className="ayah-share"
                  onClick={async () => {
                    setSharedAyah(i + 1);
                    const card = await renderAyahCard({
                      ayahText: t,
                      surahName: surah.name,
                      ayahNo: i + 1,
                    });
                    await shareAyahCard(card);
                    setTimeout(() => setSharedAyah(null), 2200);
                  }}
                  title="مشاركة الآية كبطاقة"
                >
                  <Share2 size={13} /> {sharedAyah === i + 1 ? 'جارٍ...' : 'مشاركة'}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {audioErr && (
        <div className="audio-toast">
          <Volume2 size={15} /> تعذّر تشغيل التلاوة — تحقق من الاتصال أو جرّب قارئًا آخر
        </div>
      )}

      <audio
        ref={audioRef}
        preload="none"
        src={available ? audioUrl : undefined}
        onTimeUpdate={onTimeUpdateSync}
        onLoadedMetadata={(e) => setDur(e.target.duration)}
        onEnded={onEnded}
        onError={() => {
          setAudioErr(true);
          setPlaying(false);
        }}
      />

      {quiz && (
        <div className="quiz-overlay" onClick={() => setQuiz(null)}>
          <div className="quiz-modal" onClick={(e) => e.stopPropagation()}>
            <h3>اِخْتِبَارُ الْحِفْظ</h3>
            <p className="quiz-prompt" dir="rtl">
              {quiz.prompt} ... <strong>؟</strong>
            </p>
            <div className="quiz-options">
              {quiz.options.map((o, j) => (
                <button
                  key={j}
                  className={
                    'quiz-opt' +
                    (quiz.picked != null && o.ok ? ' correct' : '') +
                    (quiz.picked === j && !o.ok ? ' wrong' : '')
                  }
                  disabled={quiz.picked != null}
                  onClick={() => {
                    const score = quiz.score + (o.ok ? 1 : 0);
                    setQuiz({ ...quiz, picked: j, score });
                  }}
                >
                  {o.t}
                </button>
              ))}
            </div>
            <div className="quiz-foot">
              <span>النَّتِيجَة: {quiz.score}</span>
              <button className="primary-btn" onClick={startQuiz}>
                آيَةٌ أُخْرَى
              </button>
              <button className="tool-btn" onClick={() => setQuiz(null)}>إِغْلَاق</button>
            </div>
          </div>
        </div>
      )}

      <div className="surah-nav">
        {n > 1 && (
          <button onClick={() => go('surah', { n: n - 1 })}>
            <ChevronLeft size={15} /> سُورَةُ {surahs[n - 2].name}
          </button>
        )}
        {n < 114 && (
          <button onClick={() => go('surah', { n: n + 1 })}>
            سُورَةُ {surahs[n].name} <ChevronLeft size={15} className="flip" />
          </button>
        )}
      </div>
    </div>
  );
}

async function translationFetcher(edition, surah) {
  for (const min of [true, false]) {
    try {
      const res = await fetch(translationUrl(edition, surah, min));
      if (res.ok) return normalizeTranslation(await res.json());
    } catch {
      /* try next */
    }
  }
  return {};
}
