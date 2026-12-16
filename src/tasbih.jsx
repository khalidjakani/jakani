import React, { useState, useEffect } from 'react';
import { CircleDot, RotateCcw, Vibrate, Target, ChevronLeft, Check } from 'lucide-react';

const PHRASES = [
  { id: 'sub', text: 'سُبْحَانَ اللَّه' },
  { id: 'ham', text: 'الْحَمْدُ لِلَّه' },
  { id: 'akb', text: 'اللَّهُ أَكْبَر' },
  { id: 'tah', text: 'لَا إِلَهَ إِلَّا اللَّه' },
  { id: 'ist', text: 'أَسْتَغْفِرُ اللَّه' },
  { id: 'haw', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّه' },
];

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

export function TasbihPage({ go }) {
  const [phrase, setPhrase] = useState('sub');
  const [target, setTarget] = useState(33);
  const [count, setCount] = useState(0);
  const [totals, setTotals] = useState(() => load('noor:tasbih', { total: 0, today: 0, date: todayISO() }));
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t = load('noor:tasbih', { total: 0, today: 0, date: todayISO() });
    if (t.date !== todayISO()) {
      t.today = 0;
      t.date = todayISO();
      save('noor:tasbih', t);
      setTotals({ ...t });
    }
  }, []);

  const tap = () => {
    const next = count + 1;
    setCount(next);
    const t = { ...totals, total: totals.total + 1, today: totals.today + 1, date: todayISO() };
    setTotals(t);
    save('noor:tasbih', t);
    if (navigator.vibrate) navigator.vibrate(15);
    if (target && next >= target) {
      setDone(true);
      if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
      setTimeout(() => setDone(false), 2600);
    }
  };

  const pct = target ? Math.min(100, (count / target) * 100) : 0;
  const phraseText = (PHRASES.find((p) => p.id === phrase) || PHRASES[0]).text;

  return (
    <div className="page tasbih-page">
      <div className="page-head">
        <h1>عَدَّادُ التَّسْبِيح</h1>
        <p>سَبِّحْ بِاللَّه — عَدَّادٌ رَقْمِيٌّ مَعَ اهْتِزَازٍ وَهَدَفٍ يَوْمِي</p>
      </div>

      <div className="tasbih-chips">
        {PHRASES.map((p) => (
          <button
            key={p.id}
            className={'chip ' + (phrase === p.id ? 'active' : '')}
            onClick={() => {
              setPhrase(p.id);
              setCount(0);
            }}
          >
            {p.text}
          </button>
        ))}
      </div>

      <div className="tasbih-target">
        <Target size={15} />
        {[[33, '33'], [99, '99'], [100, '100'], [0, 'بدون هدف']].map(([v, l]) => (
          <button
            key={v}
            className={'chip small ' + (target === v ? 'active' : '')}
            onClick={() => setTarget(v)}
          >
            {l}
          </button>
        ))}
      </div>

      <button className="tasbih-big" onClick={tap}>
        <svg viewBox="0 0 120 120" className="tasbih-ring">
          <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="7" />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="#d4af37"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * 327} 327`}
            transform="rotate(-90 60 60)"
          />
        </svg>
        <span className="tasbih-count">{count}</span>
        <span className="tasbih-phrase">{phraseText}</span>
      </button>

      {done && (
        <div className="tasbih-done">
          <Check size={16} /> تَمَّ الْهَدَف — تَقَبَّلَ اللَّه مِنْك
        </div>
      )}

      <div className="tasbih-meta">
        <span><Vibrate size={14} /> يَوْمَنَا: {totals.today}</span>
        <span><CircleDot size={14} /> الْإِجْمَالِي: {totals.total}</span>
        <button
          className="tool-btn"
          onClick={() => {
            setCount(0);
            setDone(false);
          }}
        >
          <RotateCcw size={13} /> تَصْفِيرُ الْعَدَّاد
        </button>
      </div>

      <button className="back-btn" onClick={() => go('home')}>
        <ChevronLeft size={16} /> الْقَائِمَة الرَّئِيسِيَّة
      </button>
    </div>
  );
}
