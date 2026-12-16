import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Search, Heart, Plus, Trash2, Settings, Volume2, VolumeX, Play, Pause,
  RotateCcw, ChevronLeft, Star, X, BookOpen, Feather, Sparkles, Moon, Sunrise,
  BedDouble, AlarmClock, Landmark, Droplets, House, DoorOpen, UtensilsCrossed,
  Compass, Bell, Layers, ScrollText, BookMarked, CircleDot, Flower2, ShieldCheck,
  HandHeart, BookCheck, BookHeart, Quote, ArrowRight, Check, Minus, Eye, EyeOff,
  Hash, Clock, Bold, Type, ListOrdered, Zap, Palette, Download, Sun, MoonStar,
} from 'lucide-react';
import './style.css';
import { categories, specials, hadiths, dailyVirtue } from './data/azkar.js';
import { QuranIndex, SurahReader } from './quran.jsx';
import { PrayerPage } from './prayer.jsx';
import { KhatmahPage } from './khatmah.jsx';
import { QuranSearch } from './qsearch.jsx';
import { WarshPage } from './warsh.jsx';
import { QiblaPage } from './qibla.jsx';
import { MushafPage } from './mushaf.jsx';
import { TasbihPage } from './tasbih.jsx';
import { ZakatPage } from './zakat.jsx';
import { CalendarPage } from './calendar.jsx';
import { StatsPage } from './stats.jsx';
import { OfflinePage } from './offline.jsx';
import { MosquesPage } from './mosques.jsx';
import { TasbihIcon, MosqueIcon, KaabaIcon, MushafIcon, ZakatIcon, StatsIcon, QiblaIcon, HijriIcon, WhatsAppIcon } from './icons.jsx';
import { todayPrayerTimes, PRAYER_LABELS } from './notifyPrayer.js';

/* ---------------- helpers ---------------- */
const AR = '٠١٢٣٤٥٦٧٨٩';
const num = (v, ar) => (ar ? String(v).replace(/\d/g, (d) => AR[d]) : String(v));
const stripTashkeel = (t) => t.replace(/[\u064B-\u0652\u0670\u0653-\u0655\u0640]/g, '');
const normalize = (s) =>
  stripTashkeel(s)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ICONS = {
  sunrise: Sunrise, moon: Moon, pray: HandHeart, sparkles: Sparkles, bed: BedDouble,
  alarm: AlarmClock, mosque: Landmark, hands: HandHeart, feather: Feather,
  quran: BookOpen, scroll: ScrollText, layers: Layers, bell: Bell, landmark: Landmark,
  droplets: Droplets, home: House, door: DoorOpen, utensils: UtensilsCrossed,
  compass: Compass, bookcheck: BookCheck, heart: Heart, star: Star, bookmark: BookMarked,
  bookopen: BookOpen, circle: CircleDot, flower: Flower2, shield: ShieldCheck,
};
const Icon = ({ name, size = 22, ...p }) => {
  const C = ICONS[name] || BookOpen;
  return <C size={size} strokeWidth={1.7} {...p} />;
};

const TONE = ['t1', 't2', 't3', 't4', 't5', 't6'];
const tone = (id) => TONE[id % TONE.length];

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
  } catch {
    /* storage disabled */
  }
};

const DEFAULT_SETTINGS = {
  fontSize: 30,
  lineHeight: 140,
  bold: false,
  tashkeel: true,
  showRef: true,
  autoAdvance: true,
  arabicNums: true,
  gap: 0.5,
  tajweed: 'multi',
  notify: false,
  notifyMorning: '06:00',
  notifyEvening: '17:30',
  notifyPrayers: { fajr: true, dhuhr: true, asr: false, maghrib: true, isha: true },
};

export const THEMES = [
  ['green', 'زَيْتُونِي', '#12503e'],
  ['teal', 'بَحْرِي', '#0e6b6b'],
  ['blue', 'سَمَاوِي', '#1e4f8a'],
  ['plum', 'بَنَفْسَجِي', '#5b3a70'],
  ['rose', 'وَرْدِي', '#8a3a52'],
  ['dark', 'لَيْلِي', '#101c17'],
];

/* ---------------- rosette ornament (original svg) ---------------- */
const Rosette = ({ size = 46 }) => (
  <svg className="rosette" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.2">
      <circle cx="24" cy="24" r="21" />
      <circle cx="24" cy="24" r="15.5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse key={a} cx="24" cy="15" rx="5.4" ry="9.5" transform={`rotate(${a} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="4.6" fill="currentColor" stroke="none" />
    </g>
  </svg>
);

const Divider = () => (
  <div className="ornament-divider" aria-hidden="true">
    <span />
    <Rosette size={26} />
    <span />
  </div>
);

/* ---------------- header ---------------- */
function Header({ route, go, onSettings, onInstall, theme, setTheme }) {
  const links = [
    { id: 'home', label: 'الْأَذْكَار' },
    { id: 'quran', label: 'الْقُرْآن' },
    { id: 'mushaf', label: 'الْمُصْحَف' },
    { id: 'prayer', label: 'الصَّلَاة' },
    { id: 'qibla', label: 'الْقِبْلَة' },
    { id: 'khatmah', label: 'الْخَتْمَة' },
    { id: 'warsh', label: 'وَرْش' },
    { id: 'specials', label: 'دُعَاءٌ خَاصّ' },
    { id: 'hadith', label: 'الْحَدِيث' },
    { id: 'favorites', label: 'الْمُفَضَّلَة' },
    { id: 'personal', label: 'أَذْكَارِي' },
  ];
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button className="brand" onClick={() => go('home')}>
          <span className="brand-mark"><Rosette size={34} /></span>
          <span className="brand-text">
            <strong>نُورُ الْأَذْكَارِ</strong>
            <small>الْقُرْآنُ وَالْأَذْكَارُ وَالصَّلَاة</small>
          </span>
        </button>
        <nav className="topnav" aria-label="التنقل الرئيسي">
          {links.map((l) => (
            <button
              key={l.id}
              className={route.name === l.id || (l.id === 'quran' && route.name === 'surah') || (l.id === 'specials' && route.name === 'special') ? 'active' : ''}
              onClick={() => go(l.id)}
            >
              {l.label}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <button
            className="icon-btn"
            onClick={() => setTheme(theme === 'dark' ? 'green' : 'dark')}
            title="الوضع الليلي"
          >
            {theme === 'dark' ? <Sun size={18} /> : <MoonStar size={18} />}
          </button>
          <button className="icon-btn" onClick={onInstall} title="تثبيت التطبيق على الهاتف">
            <Download size={18} />
          </button>
          <button className="icon-btn" onClick={() => go('favorites')} title="أذكارِي المفضلة">
            <Heart size={18} />
          </button>
          <button className="icon-btn" onClick={onSettings} title="الإعدادات">
            <Settings size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}

/* ---------------- settings drawer ---------------- */
function SettingsDrawer({ open, onClose, settings, setSettings, theme, setTheme }) {
  const getK = (k) =>
    k.split('.').reduce((o, p) => (o ? o[p] : undefined), settings);
  const set = (k, v) => {
    if (k.includes('.')) {
      const [parent, child] = k.split('.');
      setSettings({ ...settings, [parent]: { ...settings[parent], [child]: v } });
    } else {
      setSettings({ ...settings, [k]: v });
    }
  };
  const Toggle = ({ k, label, icon: I }) => (
    <button className={'toggle-row ' + (getK(k) ? 'on' : '')} onClick={() => set(k, !getK(k))}>
      <span>{I && <I size={16} />}{label}</span>
      <i className="switch" />
    </button>
  );
  return (
    <>
      {open && <div className="drawer-overlay" onClick={onClose} />}
      <aside className={'drawer ' + (open ? 'open' : '')}>
        <div className="drawer-head">
          <h3><Settings size={18} /> الإِعْدَادَات</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="drawer-body">
          <div className="theme-row">
            <span className="theme-label"><Palette size={15} /> لَوْنُ الْوَاجِهَة</span>
            <div className="theme-swatches">
              {THEMES.map(([id, label, color]) => (
                <button
                  key={id}
                  title={label}
                  className={'swatch ' + (theme === id ? 'active' : '')}
                  style={{ background: color }}
                  onClick={() => setTheme(id)}
                />
              ))}
            </div>
          </div>
          <label className="slider-row">
            <span><Type size={15} /> حَجْمُ الْخَطِّ <b>{settings.fontSize}</b></span>
            <input type="range" min="18" max="46" value={settings.fontSize} onChange={(e) => set('fontSize', +e.target.value)} />
          </label>
          <div className="theme-row">
            <span className="theme-label"><Palette size={15} /> أَلْوَانُ التَّجْوِيد</span>
            <select
              className="tj-select"
              value={settings.tajweed}
              onChange={(e) => set('tajweed', e.target.value)}
            >
              <option value="multi">مُلَوَّن (الافتراضي)</option>
              <option value="green">أَخْضَر</option>
              <option value="gold">ذَهَبِي</option>
              <option value="none">بِدُون أَلْوَان</option>
            </select>
          </div>
          <div className="notify-block">
            <span className="theme-label"><Bell size={15} /> تَنْبِيهَاتُ الْأَذْكَار</span>
            <div className="toggle-list">
              <Toggle k="notify" label="تَنْبِيهُ الصَّبَاح وَالْمَسَاء" icon={Bell} />
            </div>
            <div className="notify-times">
              <label>
                الصَّبَاح
                <input
                  type="time"
                  value={settings.notifyMorning}
                  onChange={(e) => set('notifyMorning', e.target.value)}
                />
              </label>
              <label>
                الْمَسَاء
                <input
                  type="time"
                  value={settings.notifyEvening}
                  onChange={(e) => set('notifyEvening', e.target.value)}
                />
              </label>
            </div>
            <div className="prayer-notify">
              <span className="theme-label"><Clock size={15} /> تَنْبِيهَاتُ الْأَوْقَات</span>
              <div className="toggle-list">
                {Object.entries(PRAYER_LABELS).map(([key, label]) => (
                  <Toggle
                    key={key}
                    k={'notifyPrayers.' + key}
                    label={'تنبيه ' + label}
                    icon={Bell}
                  />
                ))}
              </div>
            </div>
          </div>
          <label className="slider-row">
            <span><ListOrdered size={15} /> تَبَاعُدُ السُّطُور <b>{settings.lineHeight}%</b></span>
            <input type="range" min="120" max="220" step="10" value={settings.lineHeight} onChange={(e) => set('lineHeight', +e.target.value)} />
          </label>
          <label className="slider-row">
            <span><Clock size={15} /> الْفَاصِلُ بَيْنَ التَّكْرَارَاتِ <b>{settings.gap}ث</b></span>
            <input type="range" min="0.5" max="3" step="0.5" value={settings.gap} onChange={(e) => set('gap', +e.target.value)} />
          </label>
          <div className="toggle-list">
            <Toggle k="tashkeel" label="إِظْهَارُ التَّشْكِيل" icon={Eye} />
            <Toggle k="bold" label="خَطٌّ عَرِيض" icon={Bold} />
            <Toggle k="showRef" label="إِظْهَارُ الْمَرْجِع" icon={BookMarked} />
            <Toggle k="autoAdvance" label="الِانْتِقَالُ لِلذِّكْرِ التَّالِي" icon={Zap} />
            <Toggle k="arabicNums" label="الْأَرْقَامُ الْعَرَبِيَّة" icon={Hash} />
          </div>
          <button className="reset-settings" onClick={() => setSettings({ ...DEFAULT_SETTINGS })}>
            <RotateCcw size={15} /> اسْتِعْادَةُ الِاضْبِطَاتِ
          </button>
        </div>
      </aside>
    </>
  );
}

/* ---------------- dhikr card with counter ---------------- */
function DhikrCard({ item, id, settings, progress, setProgress, favs, toggleFav, arabic, onDone, cardRef }) {
  const key = id;
  const count = progress[key] || 0;
  const done = count >= item.count;
  const [auto, setAuto] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearInterval(timer.current), []);

  const bump = useCallback(() => {
    setProgress((p) => {
      const cur = p[key] || 0;
      if (cur >= item.count) return p;
      const next = { ...p, [key]: cur + 1 };
      if (cur + 1 >= item.count) onDone && onDone();
      return next;
    });
  }, [key, item.count, setProgress, onDone]);

  const toggleAuto = () => {
    if (auto) {
      clearInterval(timer.current);
      setAuto(false);
    } else {
      setAuto(true);
      timer.current = setInterval(() => {
        setProgress((p) => {
          const cur = p[key] || 0;
          if (cur >= item.count) {
            clearInterval(timer.current);
            setAuto(false);
            return p;
          }
          const next = { ...p, [key]: cur + 1 };
          if (cur + 1 >= item.count) onDone && onDone();
          return next;
        });
      }, settings.gap * 1000);
    }
  };

  const favd = !!favs[key];
  const text = settings.tashkeel ? item.text : stripTashkeel(item.text);

  return (
    <article className={'dhikr-card ' + (done ? 'done' : '')} ref={cardRef}>
      <div className="dhikr-top">
        <button
          className={'fav-btn ' + (favd ? 'on' : '')}
          onClick={() => toggleFav(key, item)}
          title={favd ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
        >
          <Star size={17} fill={favd ? 'currentColor' : 'none'} />
        </button>
        {done && <span className="done-tag"><Check size={14} /> تَمَّ</span>}
      </div>
      <p
        className="dhikr-text"
        style={{ fontSize: settings.fontSize, lineHeight: settings.lineHeight / 100, fontWeight: settings.bold ? 700 : 400 }}
        onClick={bump}
      >
        {text}
      </p>
      {settings.showRef && item.reference && <p className="dhikr-ref">📖 {item.reference}</p>}
      <div className="dhikr-foot">
        <div className="counter">
          <button className="count-main" onClick={bump} disabled={done}>
            <span className="count-num">{num(count, arabic)}</span>
            <span className="count-of">/ {num(item.count, arabic)}</span>
          </button>
          <div className="count-side">
            <button className="mini-btn" onClick={toggleAuto} title="عدّ تلقائي">
              {auto ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button className="mini-btn" onClick={() => setProgress((p) => ({ ...p, [key]: 0 }))} title="إعادة">
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${Math.min(100, (count / item.count) * 100)}%` }} />
        </div>
      </div>
    </article>
  );
}

/* ---------------- shared reader view ---------------- */
function ReaderView({ title, subtitle, items, audio, settings, progress, setProgress, favs, toggleFav, arabic, onBack, backLabel, emptyHint }) {
  const refs = useRef([]);
  const [playing, setPlaying] = useState(false);
  const [audioErr, setAudioErr] = useState(false);
  const audioEl = useRef(null);

  const onDone = useCallback((i) => {
    if (!settings.autoAdvance) return;
    const next = refs.current[i + 1];
    if (next) next.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [settings.autoAdvance]);

  return (
    <div className="reader-wrap">
      <div className="reader-head">
        <button className="back-btn" onClick={onBack}>
          <ChevronLeft size={16} /> {backLabel || 'عُودَة'}
        </button>
        <h1>{title}</h1>
        {subtitle && <p className="reader-sub">{subtitle}</p>}
        {audio && !audioErr && (
          <button
            className="audio-btn"
            onClick={() => {
              if (!audioEl.current) return;
              if (playing) {
                audioEl.current.pause();
                setPlaying(false);
              } else {
                audioEl.current.play().then(() => setPlaying(true)).catch(() => setAudioErr(true));
              }
            }}
          >
            {playing ? <VolumeX size={16} /> : <Volume2 size={16} />}
            {playing ? 'إِيقَافُ التِّلَاوَةِ' : 'اسْتَمِعْ لِلْقِرَاءَةِ'}
            <audio ref={audioEl} src={audio} onError={() => setAudioErr(true)} preload="none" />
          </button>
        )}
      </div>
      {!items.length && <div className="empty-box">{emptyHint || 'لَا تُوجَدُ عَناصر بعد.'}</div>}
      <div className="dhikr-list">
        {items.map((it, i) => (
          <DhikrCard
            key={`${title}-${i}`}
            id={`${title}-${i}`}
            item={it}
            settings={settings}
            progress={progress}
            setProgress={setProgress}
            favs={favs}
            toggleFav={toggleFav}
            arabic={arabic}
            onDone={() => onDone(i)}
            cardRef={(el) => (refs.current[i] = el)}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------------- FAQ (SEO) ---------------- */
function Faq() {
  const items = [
    ['هل الموقع يعمل دون إنترنت؟', 'نعم — بعد أول زيارة يمكنك تثبيت التطبيق على هاتفك، ويعمل الأذكار ومواقيت الصلاة ونصوص القرآن دون إنترنت، مع إمكانية تحميل السور الصوتية للاستماع في أي وقت.'],
    ['من أين نصوص الأذكار؟', 'النصوص من حصن المسلم للقحطاني ومن القرآن والسنة الصحيحة، مع تخريج مختصر لكل ذكر.'],
    ['هل ألوان التجويد مضبوطة؟', 'نعم — يلوّن الموقع المدّ والغُنَّة والقَلْقَلَة والإخفاء والإدغام والإظهار بألوان واضحة قابلة للتبديل حسب حجم الخط.'],
    ['كم قارئًا متوفرًا للاستماع؟', 'أكثر من 14 قارئًا عالميًا مثل محمود خليل الحصري، وماهر المعيقلي، وعبد الرحمن السديس، وياسر الدوسري، وعبد الباسط عبد الصمد وغيرهم.'],
  ];
  return (
    <section className="faq" id="faq">
      <div className="section-head">
        <div className="section-title">
          <span className="section-icon violet"><Quote size={19} /></span>
          <h2>أَسْئِلَةٌ شَائِعَة</h2>
        </div>
      </div>
      <div className="faq-grid">
        {items.map(([q, a], i) => (
          <details key={i} className="faq-item">
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

const HOME_GROUPS = [
  {
    title: 'الْقُرْآنُ الْكَرِيم',
    items: [
      { go: 'quran', label: 'اقْرَأِ الْقُرْآن', icon: BookOpen, tone: 't-green' },
      { go: 'mushaf', label: 'تَصَفَّحِ الْمُصْحَف', icon: MushafIcon, tone: 't-gold' },
      { go: 'qsearch', label: 'الْبَحْثُ فِي الْآيَات', icon: Search, tone: 't-teal' },
      { go: 'khatmah', label: 'خَتْمَةُ الْقُرْآن', icon: BookMarked, tone: 't-plum' },
      { go: 'warsh', label: 'أَحْكَامُ وَرْش', icon: Feather, tone: 't-blue' },
      { go: 'offline', label: 'تَحْمِيلُ الْقُرْآن', icon: Download, tone: 't-rose' },
    ],
  },
  {
    title: 'الصَّلَاة وَالْعِبَادَة',
    items: [
      { go: 'prayer', label: 'مَوَاقِيتُ الصَّلَاة', icon: Clock, tone: 't-green' },
      { go: 'qibla', label: 'اتِّجَاهُ الْقِبْلَة', icon: QiblaIcon, tone: 't-teal' },
      { go: 'mosques', label: 'الْمَسَاجِدُ الْقَرِيبَة', icon: MosqueIcon, tone: 't-gold' },
      { go: 'calendar', label: 'التَّقْوِيمُ الْهِجْرِي', icon: HijriIcon, tone: 't-plum' },
    ],
  },
  {
    title: 'أَدَوَات',
    items: [
      { go: 'tasbih', label: 'عَدَّادُ التَّسْبِيح', icon: TasbihIcon, tone: 't-gold' },
      { go: 'zakat', label: 'حَاسِبَةُ الزَّكَاة', icon: ZakatIcon, tone: 't-green' },
      { go: 'stats', label: 'إِحْصَائِيَّاتِي', icon: StatsIcon, tone: 't-blue' },
    ],
  },
  {
    title: 'شَخْصِيّ',
    items: [
      { go: 'favorites', label: 'أَذْكَارِي الْمُفَضَّلَة', icon: Heart, tone: 't-rose' },
      { go: 'personal', label: 'أَذْكَارِي الْخَاصَّة', icon: Plus, tone: 't-teal' },
    ],
  },
];

/* ---------------- home ---------------- */
function Home({ go, settings, arabic, query, setQuery }) {
  const q = normalize(query);
  const cats = q ? categories.filter((c) => normalize(c.name).includes(q)) : categories;
  const spec = q ? specials.filter((s) => normalize(s.name).includes(q)) : specials;

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-ornament"><Rosette size={64} /></div>
        <h1>الْأَذْكَارُ وَالْأَدْعِيَةُ</h1>
        <p className="hero-lead">
          احْصُنْ نَفْسَكَ وَيَوْمَكَ بِأَذْكَارٍ مِنَ الْقُرْآنِ وَالسُّنَّةِ، وَاقْرَأِ الْقُرْآنَ الْكَرِيمَ بِرِوَايَةِ وَرْشٍ عَنْ نَافِع
          (قِرَاءَةُ أَهْلِ الْمَغْرِبِ) بِخَطٍّ وَاضِحٍ مُبَسَّطٍ، وَاسْتَمِعْ لِأَصْوَاتِ الْقُرَّاءِ الْمَشْهُورِينَ، وَاحْمِلْ كُلَّ شَيْءٍ لِتَعْمَلَ دُونَ إِنْتِرْنِت.
        </p>
        <div className="hero-chips">
          <button onClick={() => document.getElementById('cats')?.scrollIntoView({ behavior: 'smooth' })}>
            <BookOpen size={15} /> أَقْسَامُ الْأَذْكَارِ
          </button>
          <button onClick={() => go('quran')}><Sparkles size={15} /> الْقُرْآنُ بِرِوَايَةِ وَرْش</button>
          <button onClick={() => go('hadith')}><Feather size={15} /> مِنْ مَكْتَبَةِ الْحَدِيث</button>
        </div>
      </section>

      {HOME_GROUPS.map((g) => (
        <section className="feature-section" key={g.title}>
          <h2 className="feature-title">
            <span className="ft-ornament" aria-hidden="true" />
            {g.title}
          </h2>
          <div className="feature-grid">
            {g.items.map((it) => {
              const I = it.icon;
              return (
                <button key={it.go} className="feature-card" onClick={() => go(it.go)}>
                  <span className={'feature-ic ' + it.tone}>
                    <I size={23} />
                  </span>
                  <span className="feature-label">{it.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <section className="virtue-card">
        <div className="virtue-head">
          <span className="virtue-icon"><Sparkles size={19} /></span>
          <h2>{dailyVirtue.title}</h2>
          <span className="virtue-ref">{dailyVirtue.reference}</span>
        </div>
        <div className="virtue-verses">
          {dailyVirtue.verses.map((v, i) => (
            <p key={i}>﴿ {v} ﴾</p>
          ))}
        </div>
      </section>

      <section id="cats">
        <div className="section-head">
          <div className="section-title">
            <span className="section-icon"><BookOpen size={19} /></span>
            <h2>أَقْسَامُ الْأَذْكَارِ</h2>
          </div>
          <span className="section-count">{num(categories.length, arabic)} قِسْمًا</span>
        </div>
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="ابْحَثْ عَنْ قِسْمٍ أَوْ دُعَاءٍ..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && <button className="clear-search" onClick={() => setQuery('')}><X size={15} /></button>}
        </div>
        {!cats.length && <div className="empty-box">لَا تُوجَدُ أَقْسَامٌ مُطَابِقَةٌ لِلْبَحْث.</div>}
        <div className="cats-grid">
          {cats.map((c) => (
            <button key={c.id} className="cat-card" onClick={() => go('category', { id: c.id })}>
              <span className={'cat-icon ' + tone(c.id)}><Icon name={c.icon} size={26} /></span>
              <span className="cat-body">
                <strong>{c.name}</strong>
                <small>{c.label}</small>
              </span>
              <span className="cat-num">{num(c.id, arabic)}</span>
            </button>
          ))}
        </div>
      </section>

      <section id="specials-sec">
        <div className="section-head">
          <div className="section-title">
            <span className="section-icon gold"><HandHeart size={19} /></span>
            <h2>أَدْعِيَةٌ خَاصَّةٌ</h2>
          </div>
          <button className="section-more" onClick={() => go('specials')}>
            عَرْضُ الْكُلِّ <ChevronLeft size={15} />
          </button>
        </div>
        <div className="chips">
          {spec.slice(0, 42).map((s) => (
            <button key={s.id} className="chip" onClick={() => go('special', { id: s.id })}>
              {s.name}
            </button>
          ))}
        </div>
        {spec.length > 42 && (
          <button className="section-more solo" onClick={() => go('specials')}>
            وَالْبَاقِي... عَرْضُ الْكُلِّ <ChevronLeft size={15} />
          </button>
        )}
      </section>

      <section id="hadith-sec">
        <div className="section-head">
          <div className="section-title">
            <span className="section-icon violet"><Feather size={19} /></span>
            <h2>مِنْ مَكْتَبَةِ الْحَدِيث</h2>
          </div>
          <button className="section-more" onClick={() => go('hadith')}>
            الْحَدِيث <ChevronLeft size={15} />
          </button>
        </div>
        <div className="hadith-grid">
          {hadiths.slice(0, 2).map((h, i) => (
            <div className="hadith-card" key={i}>
              <Quote size={20} className="quote-mark" />
              <p className="hadith-text">{h.text}</p>
              <p className="hadith-src">{h.narrator} — {h.source}</p>
            </div>
          ))}
        </div>
      </section>

      <Faq />
      <Divider />
    </div>
  );
}

/* ---------------- app ---------------- */
function App() {
  const [route, setRoute] = useState({ name: 'home', params: {} });
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...load('noor:settings', {}) }));
  const [progress, setProgress] = useState(() => load('noor:progress', {}));
  const [favs, setFavs] = useState(() => load('noor:favs', {}));
  const [personal, setPersonal] = useState(() => load('noor:personal', []));
  const [drawer, setDrawer] = useState(false);
  const [query, setQuery] = useState('');
  const [pText, setPText] = useState('');
  const [pCount, setPCount] = useState(1);
  const [theme, setTheme] = useState(() => load('noor:theme', 'green'));
  const [installEvt, setInstallEvt] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => save('noor:settings', settings), [settings]);
  useEffect(() => save('noor:progress', progress), [progress]);
  useEffect(() => save('noor:favs', favs), [favs]);
  useEffect(() => save('noor:personal', personal), [personal]);
  useEffect(() => save('noor:theme', theme), [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-tj', settings.tajweed);
    const meta = document.querySelector('meta[name="theme-color"]');
    const entry = THEMES.find(([id]) => id === theme);
    if (meta && entry) meta.setAttribute('content', entry[2]);
  }, [theme, settings.tajweed]);

  // أذكار الصباح والمساء — تنبيهات المتصفح
  useEffect(() => {
    if (!settings.notify || !('Notification' in window)) return undefined;
    Notification.requestPermission().catch(() => {});
    const timers = [];
    const show = (title, body) => {
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready
            .then((reg) => reg.showNotification(title, { body, icon: 'icons/icon-512.png', tag: title }))
            .catch(() => {});
        } else {
          new Notification(title, { body, icon: 'icons/icon-512.png' });
        }
      } catch { /* ignore */ }
    };
    const schedule = (hhmm, title, body) => {
      const [h, m] = String(hhmm).split(':').map(Number);
      const t = new Date();
      t.setHours(h || 0, m || 0, 0, 0);
      if (t <= new Date()) t.setDate(t.getDate() + 1);
      const id = setTimeout(() => {
        show(title, body);
        schedule(hhmm, title, body);
      }, t - Date.now());
      timers.push(id);
    };
    schedule(settings.notifyMorning, 'أذكار الصباح', 'حَانَ وَقْتُ أَذْكَارِ الصَّبَاح — نُورُ الْأَذْكَار');
    schedule(settings.notifyEvening, 'أذكار المساء', 'حَانَ وَقْتُ أَذْكَارِ الْمَسَاء — نُورُ الْأَذْكَار');
    return () => timers.forEach((id) => clearTimeout(id));
  }, [settings.notify, settings.notifyMorning, settings.notifyEvening]);

  // PWA install prompt + service worker
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvt(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const onInstall = () => {
    if (installEvt) {
      installEvt.prompt();
      setInstallEvt(null);
    } else {
      setToast('للتثبيت: افتح قائمة المتصفح ← "إضافة إلى الشاشة الرئيسية" — وسيعمل التطبيق دون إنترنت');
      setTimeout(() => setToast(''), 5200);
    }
  };

  // تسجيل الاستخدام اليومي (للسلاسل والإحصائيات)
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const usage = load('noor:usage', []);
    if (!usage.includes(today)) {
      usage.push(today);
      save('noor:usage', usage.slice(-400));
    }
  }, []);

  // تنبيهات مواقيت الصلاة
  useEffect(() => {
    const np = settings.notifyPrayers || {};
    const anyOn = Object.values(np).some(Boolean);
    if (!anyOn || !('Notification' in window)) return undefined;
    Notification.requestPermission().catch(() => {});
    const timers = [];
    const show = (title, body) => {
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready
            .then((reg) => reg.showNotification(title, { body, icon: 'icons/icon-512.png', tag: title }))
            .catch(() => {});
        } else {
          new Notification(title, { body, icon: 'icons/icon-512.png' });
        }
      } catch { /* ignore */ }
    };
    const schedule = (date, title, body) => {
      const id = setTimeout(() => {
        show(title, body);
        const t2 = todayPrayerTimes();
        if (t2[title]) schedule(new Date(t2[title].getTime() + 86400000), title, body);
      }, date - Date.now());
      timers.push(id);
    };
    try {
      const t = todayPrayerTimes();
      for (const key of Object.keys(PRAYER_LABELS)) {
        if (!np[key]) continue;
        const at = t[key];
        if (at && at.getTime() > Date.now()) {
          schedule(at, key, `حَانَ وَقْتُ صَلَاةِ ${PRAYER_LABELS[key]} — نُورُ الْأَذْكَار`);
        } else if (at) {
          schedule(new Date(at.getTime() + 86400000), key, `حَانَ وَقْتُ صَلَاةِ ${PRAYER_LABELS[key]} — نُورُ الْأَذْكَار`);
        }
      }
    } catch { /* ignore */ }
    return () => timers.forEach((id) => clearTimeout(id));
  }, [settings.notifyPrayers]);

  const go = useCallback((name, params = {}) => {
    setRoute({ name, params });
    window.scrollTo({ top: 0 });
  }, []);

  const toggleFav = useCallback((key, item) => {
    setFavs((f) => {
      const next = { ...f };
      if (next[key]) delete next[key];
      else next[key] = item;
      return next;
    });
  }, []);

  const arabic = settings.arabicNums;
  const cat = route.name === 'category' ? categories.find((c) => c.id === +route.params.id) : null;
  const spec = route.name === 'special' ? specials.find((s) => s.id === +route.params.id) : null;

  const favItems = useMemo(() => Object.entries(favs).map(([id, item]) => ({ id, item })), [favs]);

  return (
    <div className="app" dir="rtl" lang="ar">
      <Header
        route={route}
        go={go}
        onSettings={() => setDrawer(true)}
        onInstall={onInstall}
        theme={theme}
        setTheme={setTheme}
      />
      <SettingsDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        settings={settings}
        setSettings={setSettings}
        theme={theme}
        setTheme={setTheme}
      />

      <main className="content">
        {route.name === 'home' && (
          <Home go={go} settings={settings} arabic={arabic} query={query} setQuery={setQuery} />
        )}

        {route.name === 'quran' && <QuranIndex go={go} arabic={arabic} />}

        {route.name === 'surah' && (
          <SurahReader go={go} settings={settings} arabic={arabic} n={+route.params.n} />
        )}

        {route.name === 'prayer' && <PrayerPage arabic={arabic} />}

        {route.name === 'qibla' && <QiblaPage go={go} />}

        {route.name === 'mosques' && <MosquesPage go={go} />}

        {route.name === 'khatmah' && <KhatmahPage go={go} />}

        {route.name === 'qsearch' && <QuranSearch go={go} />}

        {route.name === 'warsh' && <WarshPage go={go} />}

        {route.name === 'mushaf' && <MushafPage go={go} />}

        {route.name === 'tasbih' && <TasbihPage go={go} />}

        {route.name === 'zakat' && <ZakatPage go={go} />}

        {route.name === 'calendar' && <CalendarPage go={go} />}

        {route.name === 'stats' && <StatsPage go={go} />}

        {route.name === 'offline' && <OfflinePage go={go} />}

        {route.name === 'category' && cat && (
          <ReaderView
            title={cat.name}
            subtitle={`${num(cat.count, arabic)} ذِكْرًا وَدُعَاءً مِنَ الْكِتَابِ وَالسُّنَّة`}
            items={cat.items}
            audio={cat.audio}
            settings={settings}
            progress={progress}
            setProgress={setProgress}
            favs={favs}
            toggleFav={toggleFav}
            arabic={arabic}
            onBack={() => go('home')}
            backLabel="كُلُّ الْأَقْسَام"
          />
        )}

        {route.name === 'specials' && (
          <div className="page">
            <div className="page-head">
              <button className="back-btn" onClick={() => go('home')}><ChevronLeft size={16} /> الرَّئِيسِيَّة</button>
              <h1>أَدْعِيَةٌ خَاصَّةٌ</h1>
              <p>أَدْعِيَةٌ لِكُلِّ مَوْطِنٍ وَحَالٍ، مِنَ الْكِتَابِ وَالسُّنَّة</p>
            </div>
            <div className="chips big">
              {specials.map((s) => (
                <button key={s.id} className="chip" onClick={() => go('special', { id: s.id })}>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {route.name === 'special' && spec && (
          <ReaderView
            title={spec.name}
            subtitle={spec.label}
            items={spec.items}
            audio={spec.audio}
            settings={settings}
            progress={progress}
            setProgress={setProgress}
            favs={favs}
            toggleFav={toggleFav}
            arabic={arabic}
            onBack={() => go('specials')}
            backLabel="كُلُّ الْأَدْعِيَة"
          />
        )}

        {route.name === 'hadith' && (
          <div className="page">
            <div className="page-head">
              <button className="back-btn" onClick={() => go('home')}><ChevronLeft size={16} /> الرَّئِيسِيَّة</button>
              <h1>مِنْ مَكْتَبَةِ الْحَدِيث</h1>
              <p>أَحَادِيثُ نَبَوِيَّةٌ فِي فَضْلِ الذِّكْرِ وَالْقُرْآنِ وَالدُّعَاء</p>
            </div>
            <div className="hadith-grid full">
              {hadiths.map((h, i) => (
                <div className="hadith-card" key={i}>
                  <Quote size={20} className="quote-mark" />
                  <p className="hadith-text">{h.text}</p>
                  <p className="hadith-src">{h.narrator} — {h.source}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {route.name === 'favorites' && (
          <ReaderView
            title="أَذْكَارِي الْمُفَضَّلَة"
            subtitle={favItems.length ? `${num(favItems.length, arabic)} ذِكْرًا مُحَفَظًا` : ''}
            items={favItems.map((f) => f.item)}
            settings={settings}
            progress={progress}
            setProgress={setProgress}
            favs={favs}
            toggleFav={(key, item) => {
              toggleFav(favItems.find((f) => f.id === key)?.id ?? key, item);
            }}
            arabic={arabic}
            onBack={() => go('home')}
            backLabel="الرَّئِيسِيَّة"
            emptyHint={
              <div>
                <Heart size={38} />
                <p>لَا تُوجَدُ أَذْكَارٌ فِي الْمُفَضَّلَة بَعْد</p>
                <button className="solid-btn" onClick={() => go('home')}>اسْتَكْشِفُ الْأَقْسَام</button>
              </div>
            }
          />
        )}

        {route.name === 'personal' && (
          <div className="page">
            <div className="page-head">
              <button className="back-btn" onClick={() => go('home')}><ChevronLeft size={16} /> الرَّئِيسِيَّة</button>
              <h1>أَذْكَارِي الْخَاصَّة</h1>
              <p>أَضِفْ أَذْكَارَكَ وَأَدْعِيَتَكَ الْخَاصَّة وَعُدَّهَا كَمَا تُحِب</p>
            </div>
            <form
              className="personal-form"
              onSubmit={(e) => {
                e.preventDefault();
                const t = pText.trim();
                if (!t) return;
                setPersonal((p) => [...p, { text: t, count: Math.max(1, +pCount || 1), reference: '' }]);
                setPText('');
                setPCount(1);
              }}
            >
              <input
                value={pText}
                onChange={(e) => setPText(e.target.value)}
                placeholder="اكتب الذكر أو الدعاء..."
              />
              <input
                type="number"
                min="1"
                max="10000"
                value={pCount}
                onChange={(e) => setPCount(e.target.value)}
                title="عدد التكرار"
              />
              <button type="submit"><Plus size={16} /> إِضَافَة</button>
            </form>
            {!personal.length && (
              <div className="empty-box">
                <BookHeart size={38} />
                <p>لَمْ تُضِفْ أَذْكَارًا خَاصَّة بَعْد</p>
              </div>
            )}
            <div className="dhikr-list">
              {personal.map((it, i) => (
                <div key={i} className="personal-item">
                  <DhikrCard
                    id={`personal-${i}`}
                    item={it}
                    settings={settings}
                    progress={progress}
                    setProgress={setProgress}
                    favs={favs}
                    toggleFav={toggleFav}
                    arabic={arabic}
                  />
                  <button
                    className="delete-btn"
                    onClick={() => setPersonal((p) => p.filter((_, j) => j !== i))}
                    title="حذف"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <Divider />
        <p>
          نُورُ الْأَذْكَارِ — الْقُرْآنُ الْكَرِيمُ بِرِوَايَةِ وَرْشٍ عَنْ نَافِع بِخَطٍّ وَاضِحٍ، وَالْأَذْكَارُ وَالْأَدْعِيَةُ، وَمَوَاقِيتُ الصَّلَاةِ لِكُلِّ بَلَد.
        </p>
        <p className="footer-src">
          النَّصُّ الْقُرْآنِيُّ بِرِوَايَةِ وَرْشٍ عَنْ نَافِع — التِّلَاوَاتُ مِنْ مَصْدَرِ mp3quran الْمَفْتُوح — الْأَذْكَارُ مِنْ حِصْنِ الْمُسْلِمِ وَالسُّنَّةِ الصَّحِيحَة
        </p>
        <p className="copyright">
          © khalid jakani — جميع الحقوق محفوظة
          <a
            className="wa-link"
            href="https://wa.me/212659271604"
            target="_blank"
            rel="noreferrer"
            title="تواصل معي عبر واتساب"
            aria-label="تواصل عبر واتساب"
          >
            <WhatsAppIcon size={15} />
          </a>
        </p>
      </footer>

      {toast && <div className="install-toast">{toast}</div>}

      <nav className="mobile-nav">
        {[
          ['home', BookOpen, 'الْأَذْكَار'],
          ['quran', Sparkles, 'الْقُرْآن'],
          ['prayer', Clock, 'الصَّلَاة'],
          ['favorites', Heart, 'الْمُفَضَّلَة'],
          ['personal', Star, 'أَذْكَارِي'],
        ].map(([id, I, label]) => (
          <button
            key={id}
            className={route.name === id || (id === 'quran' && route.name === 'surah') ? 'active' : ''}
            onClick={() => go(id)}
          >
            <I size={19} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
