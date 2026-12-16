import React, { useState, useEffect } from 'react';
import { BookMarked, Play, TrendingUp, Target, Calendar, RefreshCw, ChevronLeft } from 'lucide-react';
import { surahs, globalAyah } from './data/surahs.js';

const TOTAL = 6236;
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

const todayISO = () => new Date().toISOString().slice(0, 10);

export const defaultKhatmah = () => ({
  days: 30,
  startDate: todayISO(),
  lastS: 1,
  lastA: 1,
});

export function loadKhatmah() {
  return load('noor:khatmah', defaultKhatmah());
}
export function saveKhatmah(k) {
  save('noor:khatmah', k);
}

export function KhatmahPage({ go }) {
  const [k, setK] = useState(loadKhatmah);
  const [edit, setEdit] = useState(false);

  useEffect(() => saveKhatmah(k), [k]);

  const readSoFar = Math.max(0, globalAyah(k.lastS, k.lastA));
  const progress = Math.min(100, Math.round((readSoFar / TOTAL) * 100));
  const dayMs = 86400000;
  const dayNum = Math.max(1, Math.floor((Date.now() - new Date(k.startDate).getTime()) / dayMs) + 1);
  const dailyTarget = Math.ceil(TOTAL / k.days);
  const expected = Math.min(TOTAL, dayNum * dailyTarget);
  const behindAhead = readSoFar - expected;

  return (
    <div className="page">
      <div className="page-head">
        <h1>خَتْمَةُ الْقُرْآن</h1>
        <p>وَضْعُ خُطَّةٍ لِخَتْمِ الْقُرْآنِ، وَتَتَبُّعُ تَقَدُّمِكَ، وَحِفْظُ آخِرِ مَوْضِعِ قِرَاءَة</p>
      </div>

      <div className="khatmah-card">
        <div className="khatmah-top">
          <BookMarked size={20} />
          <strong>خُطَّتِي</strong>
          {!edit && (
            <button className="tool-btn" onClick={() => setEdit(true)}>
              <RefreshCw size={14} /> تَعْدِيل
            </button>
          )}
        </div>

        {edit ? (
          <div className="khatmah-form">
            <label>
              <span>مُدَّةُ الْخَتْمَة</span>
              <select value={k.days} onChange={(e) => setK({ ...k, days: +e.target.value })}>
                <option value={7}>7 أيام</option>
                <option value={15}>15 يومًا</option>
                <option value={30}>شهر (30 يومًا)</option>
                <option value={60}>شهران</option>
                <option value={90}>ثلاثة أشهر</option>
              </select>
            </label>
            <label>
              <span>تَارِيخُ الْبِدَايَة</span>
              <input
                type="date"
                value={k.startDate}
                onChange={(e) => setK({ ...k, startDate: e.target.value })}
              />
            </label>
            <button className="tool-btn done" onClick={() => setEdit(false)}>
              حَفْظ
            </button>
          </div>
        ) : (
          <>
            <div className="khatmah-progress">
              <div className="kp-bar">
                <div className="kp-fill" style={{ width: progress + '%' }} />
              </div>
              <div className="kp-meta">
                <span><TrendingUp size={14} /> {progress}% مكتملة</span>
                <span><Calendar size={14} /> اليوم {dayNum} من {k.days}</span>
                <span><Target size={14} /> ~{dailyTarget} آية يوميًا</span>
              </div>
            </div>
            <div className="khatmah-pos">
              <p>
                آخر موضع قراءة: <strong>سُورَةُ {surahs[k.lastS - 1].name}</strong> — آية {k.lastA}
                {' · '}{readSoFar.toLocaleString('ar-EG')} من {TOTAL.toLocaleString('ar-EG')} آية
              </p>
              <p className={behindAhead >= 0 ? 'kp-ahead' : 'kp-behind'}>
                {behindAhead >= 0
                  ? `أنت متقدّم بـ ${behindAhead} آية عن الخطة — أحسنت!`
                  : `تحتاج ${-behindAhead} آية للحاق بالخطة`}
              </p>
            </div>
            <div className="khatmah-actions">
              <button className="primary-btn" onClick={() => go('surah', { n: k.lastS })}>
                <Play size={15} /> مُوَاصَلَةُ الْقِرَاءَة
              </button>
            </div>
          </>
        )}
      </div>

      <div className="khatmah-tip">
        <strong>طَرِيقَةُ الْعَمَل:</strong> اقرأ في صفحة السورة، ثم اضغط زر «حفظ موضع القراءة» لتحديث الختمة تلقائيًا.
        يمكنك تعديل الموضع يدويًا من هنا عند الحاجة.
      </div>

      <button className="back-btn" onClick={() => go('quran')}>
        <ChevronLeft size={16} /> فَهْرِسُ السُّوَر
      </button>
    </div>
  );
}
