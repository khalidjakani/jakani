import React, { useState, useEffect, useMemo } from 'react';
import {
  MapPin, Navigation, Sunrise, Sun, CloudSun, Sunset, Moon, Loader2, RefreshCw,
} from 'lucide-react';
import { Coordinates, CalculationMethod, PrayerTimes as PT, Madhab } from 'adhan';
import { cities, methodByCountry } from './data/cities.js';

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

export const METHODS = [
  ['umm', 'أم الْقُرَى'],
  ['mwl', 'رابطة العالم الإسلامي'],
  ['egypt', 'الهيئة المصرية'],
  ['karachi', 'جامعة كراتشي'],
  ['na', 'أمريكا الشمالية'],
  ['dubai', 'الإمارات (دبي)'],
  ['kuwait', 'الكويت'],
  ['qatar', 'قطر'],
  ['singapore', 'سنغافورة'],
  ['turkey', 'تركيا (ديانت)'],
  ['moonsight', 'الرؤية الشرعية'],
];

const methodFactory = {
  umm: () => CalculationMethod.UmmAlQura(),
  mwl: () => CalculationMethod.MuslimWorldLeague(),
  egypt: () => CalculationMethod.Egyptian(),
  karachi: () => CalculationMethod.Karachi(),
  na: () => CalculationMethod.NorthAmerica(),
  dubai: () => CalculationMethod.Dubai(),
  kuwait: () => CalculationMethod.Kuwait(),
  qatar: () => CalculationMethod.Qatar(),
  singapore: () => CalculationMethod.Singapore(),
  turkey: () => CalculationMethod.Turkey(),
  moonsight: () => CalculationMethod.MoonsightingCommittee(),
};

const fmt = (d) =>
  d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const AR = '٠١٢٣٤٥٦٧٨٩';
const num = (v, ar) => (ar ? String(v).replace(/\d/g, (d) => AR[d]) : String(v));

export function PrayerPage({ arabic }) {
  const [loc, setLoc] = useState(() =>
    load('noor:loc', { name: 'مكة المكرمة', country: 'السعودية', lat: 21.39, lng: 39.86 })
  );
  const [methodKey, setMethodKey] = useState(() => load('noor:method', 'umm'));
  const [hanafi, setHanafi] = useState(() => load('noor:hanafi', false));
  const [geoMsg, setGeoMsg] = useState('');
  const [geoBusy, setGeoBusy] = useState(false);
  const [now, setNow] = useState(new Date());
  const [cityFilter, setCityFilter] = useState('');

  useEffect(() => save('noor:loc', loc), [loc]);
  useEffect(() => save('noor:method', methodKey), [methodKey]);
  useEffect(() => save('noor:hanafi', hanafi), [hanafi]);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const filteredCities = useMemo(() => {
    const f = cityFilter.trim();
    if (!f) return cities;
    return cities.filter((c) => c[0].includes(f) || c[1].includes(f));
  }, [cityFilter]);

  const times = useMemo(() => {
    try {
      const params = (methodFactory[methodKey] || methodFactory.mwl)();
      params.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
      return new PT(new Coordinates(loc.lat, loc.lng), now, params);
    } catch {
      return null;
    }
  }, [loc, methodKey, hanafi, now]);

  const prayers = useMemo(() => {
    if (!times) return [];
    return [
      ['الْفَجْر', times.fajr, Moon],
      ['الشُّرُوق', times.sunrise, Sunrise],
      ['الظُّهْر', times.dhuhr, Sun],
      ['الْعَصْر', times.asr, CloudSun],
      ['الْمَغْرِب', times.maghrib, Sunset],
      ['الْعِشَاء', times.isha, Moon],
    ];
  }, [times]);

  const next = useMemo(() => {
    const up = prayers.find(([, t]) => t > now);
    return up || ['الْفَجْر', new Date(prayers[0][1].getTime() + 86400000), Moon];
  }, [prayers, now]);

  const diffMin = Math.max(0, Math.floor((next[1] - now) / 60000));
  const hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  const greg = new Intl.DateTimeFormat('ar', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const useGeo = () => {
    if (!navigator.geolocation) {
      setGeoMsg('تحديد الموقع غير مدعوم على هذا الجهاز');
      return;
    }
    setGeoBusy(true);
    setGeoMsg('جارٍ تحديد موقعك...');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLoc({ name: 'موقعك الحالي', country: 'حسب GPS', lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoMsg('تم تحديث الموقع بنجاح');
        setGeoBusy(false);
      },
      () => {
        setGeoMsg('تعذّر تحديد الموقع — اختر مدينتك من القائمة');
        setGeoBusy(false);
      },
      { timeout: 10000 }
    );
  };

  return (
    <div className="page prayer-page">
      <div className="page-head">
        <h1>مَوَاقِيتُ الصَّلَاة</h1>
        <p>مواقيت صحيحة لجميع البلدان — تعمل حتى دون إنترنت، مع إمكانية تحديد موقعك أو اختيار مدينتك</p>
      </div>

      <div className="prayer-hero">
        <div className="ph-left">
          <span className="ph-loc"><MapPin size={15} /> {loc.name} — {loc.country}</span>
          <p>الصَّلَاةُ الْقَادِمَة</p>
          <h2>{next[0]}</h2>
          <div className="ph-time">{fmt(next[1])}</div>
          <div className="ph-count">
            مُتَبَقٍّ: <b>{Math.floor(diffMin / 60)} س {diffMin % 60} د</b>
          </div>
        </div>
        <div className="ph-right">
          <div className="ph-date"><b>{hijri} هـ</b><span>{greg}</span></div>
          <button className="tool-btn" onClick={useGeo} disabled={geoBusy}>
            {geoBusy ? <Loader2 size={15} className="spin" /> : <Navigation size={15} />}
            تحديد موقعي
          </button>
          {geoMsg && <small className="ph-msg">{geoMsg}</small>}
        </div>
      </div>

      <div className="prayer-strip full">
        {prayers.map(([name, t, I]) => (
          <div key={name} className={'prayer-cell ' + (name === next[0] ? 'upcoming' : '')}>
            <I size={21} />
            <span>{name}</span>
            <b>{fmt(t)}</b>
            {name === next[0] && <small>القادمة</small>}
          </div>
        ))}
      </div>

      <div className="prayer-settings">
        <label className="tool-field">
          <span>طَرِيقَةُ الْحِسَاب</span>
          <select value={methodKey} onChange={(e) => setMethodKey(e.target.value)}>
            {METHODS.map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </label>
        <label className="tool-field">
          <span>الْمَذْهَب (العصر)</span>
          <select value={hanafi ? 'hanafi' : 'shafi'} onChange={(e) => setHanafi(e.target.value === 'hanafi')}>
            <option value="shafi">الشافعي والمالكية والحنبلي</option>
            <option value="hanafi">الحنفي</option>
          </select>
        </label>
        <label className="tool-field grow">
          <span>اخْتَرْ الْمَدِينَة ({cities.length}+ مدينة)</span>
          <input
            list="city-list"
            placeholder="ابحث عن مدينة أو بلد..."
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              const hit = cities.find((c) => c[0] === e.target.value);
              if (hit) {
                setLoc({ name: hit[0], country: hit[1], lat: hit[2], lng: hit[3] });
                setMethodKey(methodByCountry[hit[1]] || 'mwl');
              }
            }}
          />
          <datalist id="city-list">
            {filteredCities.slice(0, 60).map((c, i) => (
              <option key={i} value={c[0]}>{c[1]}</option>
            ))}
          </datalist>
        </label>
      </div>

      <div className="prayer-cards">
        {prayers.map(([name, t, I]) => (
          <div key={name} className={'prayer-card ' + (name === next[0] ? 'upcoming' : '')}>
            <div className="pc-icon"><I size={22} /></div>
            <b>{name}</b>
            <span className="pc-time">{fmt(t)}</span>
            {name === next[0] && <em>الصَّلَاةُ الْقَادِمَة</em>}
          </div>
        ))}
      </div>

      <p className="prayer-note">
        <RefreshCw size={13} /> تُحسَب الأوقات محليًا على جهازك بطريقة أُم القرى ورابطة العالم الإسلامي وغيرها — تعمل دون إنترنت بعد تثبيت الموقع على هاتفك.
      </p>
    </div>
  );
}
