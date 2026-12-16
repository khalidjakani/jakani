import React, { useState, useRef, useEffect } from 'react';
import { Download, Trash2, Check, Loader2, WifiOff, ChevronLeft, HardDriveDownload } from 'lucide-react';
import { reciters, surahAudioUrl } from './data/reciters.js';
import { tafsirs } from './data/tafsirs.js';
import { translations, translationUrl } from './data/translations.js';

const AUDIO_CACHE = 'noor-audio-v1';
const TEXT_CACHE = 'noor-text-v1';

export function OfflinePage({ go }) {
  const [reciterId, setReciterId] = useState(reciters[0].id);
  const [tafsirCode, setTafsirCode] = useState('muyassar');
  const [trCode, setTrCode] = useState('off');
  const [phase, setPhase] = useState('idle'); // idle | audio | tafsir | tr | done | stopped
  const [doneCount, setDoneCount] = useState(0);
  const [errors, setErrors] = useState(0);
  const [stored, setStored] = useState({ audio: 0, text: 0 });
  const cancelRef = useRef(false);

  const reciter = reciters.find((r) => r.id === reciterId) || reciters[0];
  const tafsir = tafsirs.find((t) => t.code === tafsirCode) || tafsirs[0];
  const tr = translations.find((t) => t.code === trCode) || translations[0];

  const countStored = async () => {
    if (!window.caches) return;
    try {
      const a = await (await caches.open(AUDIO_CACHE)).keys();
      const t = await (await caches.open(TEXT_CACHE)).keys();
      setStored({ audio: a.length, text: t.length });
    } catch { /* ignore */ }
  };
  useEffect(() => {
    countStored();
  }, []);

  const phaseTotal = 114;

  const runPhase = async (label, cacheName, urlOf, indexDone) => {
    setPhase(label);
    const cache = await caches.open(cacheName);
    for (let n = 1; n <= 114; n++) {
      if (cancelRef.current) return false;
      const url = urlOf(n);
      try {
        const hit = await cache.match(url);
        if (!hit) {
          const res = await fetch(url);
          if (!res.ok) throw new Error('fail');
          await cache.put(url, res);
        }
      } catch {
        setErrors((e) => e + 1);
      }
      setDoneCount(indexDone(n));
    }
    return true;
  };

  const start = async () => {
    cancelRef.current = false;
    setErrors(0);
    setDoneCount(0);
    let ok = await runPhase('audio', AUDIO_CACHE, (n) => surahAudioUrl(reciter, n), (n) => n);
    if (ok && tafsir.edition) {
      ok = await runPhase('tafsir', TEXT_CACHE, (n) => translationUrl(tafsir.edition, n), (n) => n);
    }
    if (ok && tr.edition) {
      ok = await runPhase('tr', TEXT_CACHE, (n) => translationUrl(tr.edition, n), (n) => n);
    }
    setPhase(ok ? 'done' : 'stopped');
    countStored();
  };

  const clearAll = async () => {
    if (!window.caches) return;
    await caches.delete(AUDIO_CACHE);
    await caches.delete(TEXT_CACHE);
    countStored();
  };

  const phaseLabel = {
    idle: 'جاهز',
    audio: 'تحميل التلاوات الصوتية',
    tafsir: 'تحميل التفسير',
    tr: 'تحميل الترجمة',
    done: 'اكتمل التحميل',
    stopped: 'توقف التحميل',
  }[phase];

  return (
    <div className="page">
      <div className="page-head">
        <h1>التَّعْمِيلُ دُونَ إِنْتِرْنِت</h1>
        <p>حَمِّلِ الْقُرْآنَ كَامِلًا بِصَوْتِ قَارِئٍ مَعَ التَّفْسِير — لِتَسْتَمِعَ وَتَقْرَأَ فِي أَيِّ وَقْت</p>
      </div>

      <div className="khatmah-card">
        <div className="khatmah-top">
          <HardDriveDownload size={20} />
          <strong>مَاذَا تُرِيدُ تَحْمِيلَه؟</strong>
        </div>
        <div className="khatmah-form">
          <label>
            <span>الْقَارِئ</span>
            <select value={reciterId} onChange={(e) => setReciterId(e.target.value)}>
              {reciters.map((r) => (
                <option key={r.id} value={r.id}>{r.name} — {r.style}</option>
              ))}
            </select>
          </label>
          <label>
            <span>التَّفْسِير</span>
            <select value={tafsirCode} onChange={(e) => setTafsirCode(e.target.value)}>
              {tafsirs.filter((t) => t.edition).map((t) => (
                <option key={t.code} value={t.code}>{t.name}</option>
              ))}
              <option value="off">بدون</option>
            </select>
          </label>
          <label>
            <span>التَّرْجَمَة</span>
            <select value={trCode} onChange={(e) => setTrCode(e.target.value)}>
              {translations.filter((t) => t.edition).map((t) => (
                <option key={t.code} value={t.code}>{t.name}</option>
              ))}
              <option value="off">بدون</option>
            </select>
          </label>
        </div>

        <div className="khatmah-actions">
          {phase === 'audio' || phase === 'tafsir' || phase === 'tr' ? (
            <button className="tool-btn" onClick={() => { cancelRef.current = true; }}>
              إِيقَاف
            </button>
          ) : (
            <button className="primary-btn" onClick={start}>
              <Download size={16} /> ابْدَأِ التَّحْمِيل
            </button>
          )}
          <button className="tool-btn" onClick={clearAll}>
            <Trash2 size={14} /> مَسْحُ الْمُحَمَّل
          </button>
        </div>

        {phase !== 'idle' && (
          <div className="khatmah-progress" style={{ marginTop: 15 }}>
            <div className="kp-bar">
              <div
                className="kp-fill"
                style={{ width: Math.round((doneCount / phaseTotal) * 100) + '%' }}
              />
            </div>
            <div className="kp-meta">
              <span>
                {phase === 'audio' || phase === 'tafsir' || phase === 'tr' ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <Check size={14} />
                )}
                {phaseLabel}: {doneCount} / 114
              </span>
              {errors > 0 && <span>أَخْطَاء: {errors}</span>}
            </div>
          </div>
        )}

        <div className="kp-meta" style={{ marginTop: 12 }}>
          <span><WifiOff size={14} /> مُحَمَّل حَالِيًا: {stored.audio} مِلَفٌّ صَوْتِي — {stored.text} نَصّ</span>
        </div>
      </div>

      <div className="khatmah-tip">
        <strong>مَلَاحَظَة:</strong> تَحْمِيلُ الْقُرْآنِ كَامِلًا بِصَوْتِ قَارِئٍ وَاحِدٍ يَحْتَاجُ قُرْبَ 2 جِيجَابَايت
        (تَبِعًا لِجَوْدَةِ الْمِلَفّ). يُفَضَّلُ التَّحْمِيلُ عَبْرَ الشَّبَكَةِ الْوَيْ فَاي. التَّحْمِيلَاتُ تَبْقَى
        فِي الْمَتْجَرِّ الْمَحَلِّيّ حَتَّى تَمْسَحَهَا بِالزِّرِّ فَوْق.
      </div>

      <button className="back-btn" onClick={() => go('home')}>
        <ChevronLeft size={16} /> الْقَائِمَة الرَّئِيسِيَّة
      </button>
    </div>
  );
}
