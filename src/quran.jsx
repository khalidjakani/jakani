import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Search, Play, Pause, SkipBack, SkipForward, Download, Trash2, Loader2,
  Volume2, ChevronLeft, BookOpen, Check, WifiOff,
} from 'lucide-react';
import { surahs, globalAyah } from './data/surahs.js';
import { reciters, altBitrates } from './data/reciters.js';
import { translations, translationUrl, normalizeTranslation } from './data/translations.js';
import { colorize, TJ_LABELS } from './tajweed.js';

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

function audioUrls(reciter, g, surah, ayah) {
  const primary = reciter.src(g, surah, ayah);
  if (reciter.id === 'yasser') return [primary];
  const list = [primary];
  for (const b of altBitrates) {
    if (b !== reciter.bitrate) list.push(`https://cdn.islamic.network/quran/audio/${b}/${reciter.id}/${g}.mp3`);
  }
  return list;
}

/* ================= Quran index ================= */
export function QuranIndex({ go, arabic }) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const n = q.trim();
    if (!n) return surahs;
    return surahs.filter(
      (s) => s.name.includes(n) || s.t.toLowerCase().includes(n.toLowerCase()) || String(s.n) === n
    );
  }, [q]);

  return (
    <div className="page">
      <div className="page-head">
        <h1>الْقُرْآنُ الْكَرِيمُ</h1>
        <p>اقرأ بخط عثماني واضح مع ألوان التجويد، واستمع بأصوات أشهر القرّاء، وحمّل السور للاستماع دون إنترنت</p>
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
export function SurahReader({ go, settings, arabic, n }) {
  const surah = surahs[n - 1];
  const [text, setText] = useState(null);
  const [err, setErr] = useState(false);
  const [reciterId, setReciterId] = useState(() => load('noor:reciter', reciters[0].id));
  const [trCode, setTrCode] = useState(() => load('noor:tr', 'off'));
  const [trMap, setTrMap] = useState({});
  const [trLoading, setTrLoading] = useState(false);
  const [playingIdx, setPlayingIdx] = useState(null); // 0-based ayah index
  const [audioErr, setAudioErr] = useState(false);
  const [dl, setDl] = useState({ state: 'idle', done: 0, total: 0 }); // idle|working|done
  const audioRef = useRef(null);
  const urlIdx = useRef(0);
  const listRef = useRef(null);

  const reciter = reciters.find((r) => r.id === reciterId) || reciters[0];
  const tr = translations.find((t) => t.code === trCode) || translations[0];

  useEffect(() => save('noor:reciter', reciterId), [reciterId]);
  useEffect(() => save('noor:tr', trCode), [trCode]);

  // load arabic text (cached by the service worker for offline use)
  useEffect(() => {
    let alive = true;
    setText(null);
    setErr(false);
    fetch('quran/uthmani.json')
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

  // check if surah audio is already downloaded
  useEffect(() => {
    let alive = true;
    setDl({ state: 'idle', done: 0, total: 0 });
    if (!window.caches || !text) return undefined;
    caches.open(AUDIO_CACHE).then(async (cache) => {
      let done = 0;
      for (let a = 1; a <= surah.a; a++) {
        const u = audioUrls(reciter, globalAyah(n, a), n, a)[0];
        if (await cache.match(u)) done++;
      }
      if (alive) setDl({ state: done >= surah.a ? 'done' : done > 0 ? 'working' : 'idle', done, total: surah.a });
    });
    return () => {
      alive = false;
    };
  }, [text, reciter, n, surah.a]);

  const playFrom = useCallback(
    (idx) => {
      if (!text) return;
      setAudioErr(false);
      urlIdx.current = 0;
      setPlayingIdx(idx);
    },
    [text]
  );

  // wire the audio element whenever the playing ayah changes
  useEffect(() => {
    if (playingIdx == null || !text) return undefined;
    const el = audioRef.current;
    if (!el) return undefined;
    const g = globalAyah(n, playingIdx + 1);
    const urls = audioUrls(reciter, g, n, playingIdx + 1);
    const tryLoad = () => {
      if (urlIdx.current >= urls.length) {
        setAudioErr(true);
        setPlayingIdx(null);
        return;
      }
      el.src = urls[urlIdx.current++];
      el.play().catch(() => tryLoad());
    };
    urlIdx.current = 0;
    tryLoad();
    const onEnd = () => {
      if (playingIdx + 1 < surah.a) setPlayingIdx(playingIdx + 1);
      else setPlayingIdx(null);
    };
    el.addEventListener('ended', onEnd);
    return () => el.removeEventListener('ended', onEnd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playingIdx, reciter, n]);

  const downloadSurah = async () => {
    if (!window.caches) return;
    setDl({ state: 'working', done: 0, total: surah.a });
    try {
      const cache = await caches.open(AUDIO_CACHE);
      let done = 0;
      const queue = [];
      for (let a = 1; a <= surah.a; a++) queue.push(a);
      const worker = async () => {
        while (queue.length) {
          const a = queue.shift();
          const u = audioUrls(reciter, globalAyah(n, a), n, a)[0];
          try {
            if (!(await cache.match(u))) {
              const res = await fetch(u);
              if (res.ok) await cache.put(u, res);
            }
            done++;
            setDl({ state: 'working', done, total: surah.a });
          } catch {
            done++;
            setDl({ state: 'working', done, total: surah.a });
          }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
      setDl({ state: 'done', done: surah.a, total: surah.a });
    } catch {
      setDl({ state: 'idle', done: 0, total: surah.a });
    }
  };

  const clearDownload = async () => {
    if (!window.caches) return;
    const cache = await caches.open(AUDIO_CACHE);
    for (let a = 1; a <= surah.a; a++) {
      const u = audioUrls(reciter, globalAyah(n, a), n, a)[0];
      const m = await cache.match(u);
      if (m) await cache.delete(u);
    }
    setDl({ state: 'idle', done: 0, total: 0 });
  };

  const pct = dl.total ? Math.round((dl.done / dl.total) * 100) : 0;

  return (
    <div className="reader-wrap quran-page">
      <div className="reader-head">
        <button className="back-btn" onClick={() => go('quran')}>
          <ChevronLeft size={16} /> فَهْرِسُ السُّوَر
        </button>
        <h1>سُورَةُ {surah.name}</h1>
        <p className="reader-sub">
          {surah.m === 1 ? 'مكية' : 'مدنية'} · {surah.a} آية · {surah.t}
        </p>

        <div className="quran-tools">
          <label className="tool-field">
            <span>الْقَارِئ</span>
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
          <div className="tool-actions">
            {dl.state === 'done' ? (
              <button className="tool-btn done" onClick={clearDownload} title="حذف التحميل">
                <Check size={16} /> مُحَمَّل <Trash2 size={13} />
              </button>
            ) : dl.state === 'working' ? (
              <button className="tool-btn" disabled>
                <Loader2 size={15} className="spin" /> {pct}%
              </button>
            ) : (
              <button className="tool-btn" onClick={downloadSurah} title="تحميل السورة للاستماع دون إنترنت">
                <Download size={16} /> تَحْمِيلُ السُّورَة
              </button>
            )}
          </div>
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

      {n !== 9 && text && (
        <div className="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
      )}

      {text && (
        <div className="ayah-list" ref={listRef}>
          {text.map((t, i) => {
            const spans = colorize(t);
            return (
              <article
                key={i}
                id={`ayah-${i + 1}`}
                className={'ayah-block ' + (playingIdx === i ? 'playing' : '')}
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
                <div className="ayah-actions">
                  <button onClick={() => (playingIdx === i ? (audioRef.current.pause(), setPlayingIdx(null)) : playFrom(i))}>
                    {playingIdx === i ? <Pause size={14} /> : <Play size={14} />}
                    {playingIdx === i ? 'إيقاف' : 'استماع'}
                  </button>
                  <button
                    onClick={() => {
                      const el = document.getElementById(`ayah-${i}`);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      if (i > 0) playFrom(i - 1);
                    }}
                    disabled={i === 0}
                  >
                    <SkipBack size={14} /> السابق
                  </button>
                  <button
                    onClick={() => {
                      const el = document.getElementById(`ayah-${i + 2}`);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      if (i + 1 < surah.a) playFrom(i + 1);
                    }}
                    disabled={i + 1 >= surah.a}
                  >
                    التالي <SkipForward size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {audioErr && (
        <div className="audio-toast">
          <Volume2 size={15} /> تعذّر تشغيل الصوت لهذا القارئ — جرّب قارئًا آخر أو تحقق من الاتصال
        </div>
      )}

      <audio ref={audioRef} preload="none" />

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
  // try min.json then .json (fallback per quran-api docs)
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
