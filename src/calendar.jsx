import React, { useState, useMemo } from 'react';
import { CalendarDays, Star, ChevronLeft, ChevronRight } from 'lucide-react';

const HIJRI_FMT = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const HIJRI_SHORT = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', {
  day: 'numeric',
  month: 'long',
});
const G_FMT = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });

// مناسبات هجرية ثابتة (يوم + شهر هجري)
const OCCASIONS = [
  { m: 1, d: 1, name: 'رَأْسُ السَّنَةِ الْهِجْرِيَّة' },
  { m: 1, d: 10, name: 'يَوْمُ عَاشُورَاء' },
  { m: 3, d: 12, name: 'الْمَوْلِدُ النَّبَوِيّ (تَقْوِيبًا)' },
  { m: 7, d: 27, name: 'لَيْلَةُ الْإِسْرَاءِ وَالْمِعْرَاج' },
  { m: 8, d: 15, name: 'لَيْلَةُ النِّصْفِ مِنْ شَعْبَان' },
  { m: 9, d: 1, name: 'أَوَّلُ يَوْمٍ مِنْ رَمَضَان' },
  { m: 9, d: 27, name: 'لَيْلَةُ الْقَدْرِ (تَقْرِيبًا)' },
  { m: 10, d: 1, name: 'عِيدُ الْفِطْر' },
  { m: 12, d: 9, name: 'يَوْمُ عَرَفَة' },
  { m: 12, d: 10, name: 'عِيدُ الْأَضْحَى' },
];

const VIRTUES = [
  { t: 'يَوْمُ عَرَفَة', d: 'صِيَامُ يَوْمِ عَرَفَةَ يُكَفِّرُ السَّنَتَيْنِ الْمَاضِيَةَ وَالْمُقْبِلَةَ (مُتَّفَقٌ عَلَيْه).' },
  { t: 'يَوْمُ عَاشُورَاء', d: 'صِيَامُ يَوْمِ عَاشُورَاءَ يُكَفِّرُ السَّنَةَ الْمَاضِيَةَ، وَيُسَنُّ مَعَهُ صَوْمُ التَّاسُوع (٩ مُحَرَّم).' },
  { t: 'الْأَيَّامُ الْبِيض', d: 'صِيَامُ أَيَّامِ الْبِيض (١٣ وَ١٤ وَ١٥ مِنْ كُلِّ هِجْرِيٍّ) كَصَوْمِ الدَّهْر.' },
  { t: 'الِاثْنَيْنِ وَالْخَمِيس', d: 'يُسَنُّ صَوْمُ يَوْمَيِ الِاثْنَيْنِ وَالْخَمِيس؛ فَتُعْرَضُ الْأَعْمَالُ فِيهِمَا.' },
  { t: 'شَهْرُ رَمَضَان', d: 'مَنْ قَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِه.' },
  { t: 'سِتُّ مِنْ شَوَّال', d: 'مَنْ صَامَ رَمَضَانَ ثُمَّ أَتْبَعَهُ سِتًّا مِنْ شَوَّالٍ كَانَ كَصِيَامِ الدَّهْر.' },
];

function hijriParts(date) {
  // إرجاع {d, m} هجريين تقريبيين عبر Intl
  const s = HIJRI_SHORT.format(date);
  const m = s.match(/(\d+)\s+(\S+)/);
  if (!m) return null;
  return { d: +m[1], monthName: m[2] };
}

function hijriMonthIndex(date) {
  // رقم الشهر الهجري عبر صيغة قصيرة رقمية
  const f = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' });
  const s = f.format(date);
  return parseInt(s, 10);
}

export function CalendarPage({ go }) {
  const [cursor, setCursor] = useState(() => new Date());
  const today = new Date();

  const grid = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const first = new Date(y, m, 1);
    const startPad = (first.getDay() + 1) % 7; // السبت أول الأسبوع
    const days = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startPad; i++) cells.push(null);
    for (let d = 1; d <= days; d++) cells.push(new Date(y, m, d));
    return cells;
  }, [cursor]);

  const upcoming = useMemo(() => {
    const out = [];
    for (let i = 0; i < 150 && out.length < 8; i++) {
      const d = new Date(today.getTime() + i * 86400000);
      const hm = hijriMonthIndex(d);
      const hp = hijriParts(d);
      if (!hp) continue;
      const occ = OCCASIONS.find((o) => o.m === hm && o.d === hp.d);
      if (occ) out.push({ date: d, name: occ.name, inDays: i });
    }
    return out;
  }, []);

  return (
    <div className="page">
      <div className="page-head">
        <h1>التَّقْوِيمُ الْهِجْرِي</h1>
        <p>{HIJRI_FMT.format(today)} — {G_FMT.format(today)}</p>
      </div>

      <div className="cal-card">
        <div className="cal-head">
          <button className="icon-btn" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
            <ChevronRight size={17} />
          </button>
          <strong>
            {cursor.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })}
          </strong>
          <button className="icon-btn" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
            <ChevronLeft size={17} />
          </button>
        </div>
        <div className="cal-week">
          {['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="cal-grid">
          {grid.map((d, i) => {
            if (!d) return <span key={i} className="cal-day empty" />;
            const isToday = d.toDateString() === today.toDateString();
            const hp = hijriParts(d);
            return (
              <span key={i} className={'cal-day ' + (isToday ? 'today' : '')}>
                <b>{d.getDate()}</b>
                <small>{hp ? hp.d : ''}</small>
              </span>
            );
          })}
        </div>
      </div>

      <h2 className="section-title"><CalendarDays size={18} /> مُنَاسَبَاتٌ قَادِمَة</h2>
      <div className="occ-list">
        {upcoming.map((o, i) => (
          <div className="occ-row" key={i}>
            <div>
              <strong>{o.name}</strong>
              <small>{G_FMT.format(o.date)}</small>
            </div>
            <span className="occ-days">{o.inDays === 0 ? 'اليوم' : `بعد ${o.inDays} يومًا`}</span>
          </div>
        ))}
      </div>

      <h2 className="section-title"><Star size={18} /> فَضَائِلُ الْأَيَّام</h2>
      <div className="virtues-list">
        {VIRTUES.map((v, i) => (
          <div className="virtue-row" key={i}>
            <strong>{v.t}</strong>
            <p>{v.d}</p>
          </div>
        ))}
      </div>

      <button className="back-btn" onClick={() => go('home')}>
        <ChevronLeft size={16} /> الْقَائِمَة الرَّئِيسِيَّة
      </button>
    </div>
  );
}
