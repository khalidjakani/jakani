import React from 'react';
import { Flame, BookOpen, BookMarked, CircleDot, Award, ChevronLeft, TrendingUp } from 'lucide-react';
import { loadKhatmah } from './khatmah.jsx';

const load = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};
const todayISO = () => new Date().toISOString().slice(0, 10);

function calcStreak(dates) {
  const set = new Set(dates);
  let streak = 0;
  const d = new Date();
  if (!set.has(todayISO())) d.setDate(d.getDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function StatsPage({ go }) {
  const usage = load('noor:usage', []);
  const streak = calcStreak(usage);
  const tasbih = load('noor:tasbih', { total: 0, today: 0 });
  const khatmah = loadKhatmah();
  const progress = load('noor:progress', {});
  const azkarDone = Object.keys(progress).length;

  const khPct = (() => {
    // نسبة الختمة من الموضع المحفوظ
    return khatmah.lastS >= 1 && khatmah.lastS <= 114
      ? Math.min(100, Math.round(((khatmah.lastS - 1) / 114 + khatmah.lastA / (114 * 55)) * 100))
      : 0;
  })();

  const badges = [
    { id: 'first', label: 'أَوَّلُ خُطْوَة', desc: 'زُرْتَ الْمَوْقِع', ok: usage.length >= 1, icon: Award },
    { id: 'streak7', label: 'سَبْعَةُ أَيَّام', desc: '7 أيام متتالية', ok: streak >= 7, icon: Flame },
    { id: 'streak30', label: 'شَهْرٌ مُتَّصِل', desc: '30 يومًا متتاليًا', ok: streak >= 30, icon: Flame },
    { id: 'tas1000', label: 'أَلْفُ تَسْبِيحَة', desc: '1000 تسبيحة', ok: tasbih.total >= 1000, icon: CircleDot },
    { id: 'azkar10', label: 'عَشَرَةُ أَقْسَام', desc: 'عشرة أذكار مختلفة', ok: azkarDone >= 10, icon: BookOpen },
    { id: 'kh25', label: 'رُبْعُ خَتْمَة', desc: 'ربع القرآن في الختمة', ok: khPct >= 25, icon: BookMarked },
  ];
  const earned = badges.filter((b) => b.ok).length;

  return (
    <div className="page">
      <div className="page-head">
        <h1>إِحْصَائِيَّاتِي وَشَوَارِتِي</h1>
        <p>مُتَابَعَةُ اسْتِمْرَارِيَّتِك وَإِنْجَازَاتِك فِي الْقُرْآنِ وَالْأَذْكَار</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <Flame size={20} />
          <strong>{streak}</strong>
          <span>أَيَّامٌ مُتَّصِلَة</span>
        </div>
        <div className="stat-card">
          <CircleDot size={20} />
          <strong>{tasbih.total.toLocaleString('ar-EG')}</strong>
          <span>إِجْمَالِي التَّسْبِيح</span>
        </div>
        <div className="stat-card">
          <BookOpen size={20} />
          <strong>{azkarDone}</strong>
          <span>أَذْكَارٌ تَمَّتْ</span>
        </div>
        <div className="stat-card">
          <TrendingUp size={20} />
          <strong>{khPct}%</strong>
          <span>تَقَدُّمُ الْخَتْمَة</span>
        </div>
      </div>

      <h2 className="section-title"><Award size={18} /> الشَّوَارِت ({earned}/{badges.length})</h2>
      <div className="badges-grid">
        {badges.map((b) => {
          const I = b.icon;
          return (
            <div key={b.id} className={'badge-card ' + (b.ok ? 'earned' : '')}>
              <I size={22} />
              <strong>{b.label}</strong>
              <small>{b.desc}</small>
            </div>
          );
        })}
      </div>

      <button className="back-btn" onClick={() => go('home')}>
        <ChevronLeft size={16} /> الْقَائِمَة الرَّئِيسِيَّة
      </button>
    </div>
  );
}
