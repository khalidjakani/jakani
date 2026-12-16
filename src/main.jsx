import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Search, Heart, Plus, Trash2, Settings, Volume2, VolumeX, Play, Pause,
  RotateCcw, ChevronLeft, Star, X, BookOpen, Feather, Sparkles, Moon, Sunrise,
  BedDouble, AlarmClock, Landmark, Droplets, House, DoorOpen, UtensilsCrossed,
  Compass, Bell, Layers, ScrollText, BookMarked, CircleDot, Flower2, ShieldCheck,
  HandHeart, BookCheck, BookHeart, Quote, ArrowRight, Check, Minus, Eye, EyeOff,
  Hash, Clock, Bold, Type, ListOrdered, Zap,
} from 'lucide-react';
import './style.css';
import { categories, specials, hadiths, dailyVirtue } from './data/azkar.js';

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
};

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
function Header({ route, go, onSettings }) {
  const links = [
    { id: 'home', label: 'الْأَذْكَارُ' },
    { id: 'specials', label: 'أَدْعِيَةٌ خَاصَّةٌ' },
    { id: 'hadith', label: 'الْحَدِيث' },
    { id: 'favorites', label: 'الْمُفَضَّلَةُ' },
    { id: 'personal', label: 'أَذْكَارِي' },
  ];
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button className="brand" onClick={() => go('home')}>
          <span className="brand-mark"><Rosette size={34} /></span>
          <span className="brand-text">
            <strong>نُورُ الْأَذْكَارِ</strong>
            <small>الْأَذْكَارُ وَالْأَدْعِيَةُ</small>
          </span>
        </button>
        <nav className="topnav">
          {links.map((l) => (
            <button key={l.id} className={route.name === l.id ? 'active' : ''} onClick={() => go(l.id)}>
              {l.label}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <button className="icon-btn" onClick={() => go('favorites')} title="أذكارِي المفضلة">
            <Heart size={18} />
          </button>
          <button className="icon-btn" onClick={onSettings} title="إعدادات القراءة">
            <Settings size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}

/* ---------------- settings drawer ---------------- */
function SettingsDrawer({ open, onClose, settings, setSettings }) {
  const set = (k, v) => setSettings({ ...settings, [k]: v });
  const Toggle = ({ k, label, icon: I }) => (
    <button className={'toggle-row ' + (settings[k] ? 'on' : '')} onClick={() => set(k, !settings[k])}>
      <span>{I && <I size={16} />}{label}</span>
      <i className="switch" />
    </button>
  );
  return (
    <>
      {open && <div className="drawer-overlay" onClick={onClose} />}
      <aside className={'drawer ' + (open ? 'open' : '')}>
        <div className="drawer-head">
          <h3><Settings size={18} /> إِعْدَادَاتُ الْقِرَاءَةِ</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="drawer-body">
          <label className="slider-row">
            <span><Type size={15} /> حَجْمُ الْخَطِّ <b>{settings.fontSize}</b></span>
            <input type="range" min="18" max="46" value={settings.fontSize} onChange={(e) => set('fontSize', +e.target.value)} />
          </label>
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
            <Toggle k="autoAdvance" label="الِانْتِقَالُ لِلذِّكْرِ التَّالِي عِنْدَ الْإِتْمَام" icon={Zap} />
            <Toggle k="arabicNums" label="الْأَرْقَامُ الْعَرَبِيَّة" icon={Hash} />
          </div>
          <button className="reset-settings" onClick={() => setSettings({ ...DEFAULT_SETTINGS })}>
            <RotateCcw size={15} /> اسْتِعْادَةُ الِاضْبِطَاتِ الِافْتِرَاضِيَّة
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

/* ---------------- shared list view (category / special / favorites) ---------------- */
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

/* ---------------- home ---------------- */
function Home({ go, settings, arabic, query, setQuery }) {
  const q = normalize(query);
  const cats = q ? categories.filter((c) => normalize(c.name).includes(q)) : categories;
  const spec = q ? specials.filter((s) => normalize(s.name).includes(q)) : specials;

  return (
    <div className="home">
      <div className="quick-links">
        <button onClick={() => go('favorites')}><Heart size={16} /> أَذْكَارِي الْمُفَضَّلَةُ</button>
        <button onClick={() => go('personal')}><Plus size={16} /> أَذْكَارِي الْخَاصَّةُ</button>
      </div>

      <section className="hero">
        <div className="hero-ornament"><Rosette size={64} /></div>
        <h1>الْأَذْكَارُ وَالْأَدْعِيَةُ</h1>
        <p className="hero-lead">
          احْصُنْ نَفْسَكَ وَيَوْمَكَ بِأَذْكَارٍ مِنَ الْقُرْآنِ وَالسُّنَّةِ، تَطْمَئِنُّ لَهَا الْقُلُوبُ وَتَتَيَسَّرُ بِهَا الْأُمُورُ.
          اقْرَأْ بِهَدْوِءٍ، وَعُدَّ تَكْرَارَاتِكَ، وَاحْفَظْ تَقَدُّمَكَ فِي كُلِّ قِسْمٍ.
        </p>
        <div className="hero-chips">
          <button onClick={() => document.getElementById('cats')?.scrollIntoView({ behavior: 'smooth' })}>
            <BookOpen size={15} /> أَقْسَامُ الْأَذْكَارِ
          </button>
          <button onClick={() => go('hadith')}><Feather size={15} /> مِنْ مَكْتَبَةِ الْحَدِيث
          </button>
        </div>
      </section>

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
            وَمِائَةِ دُعَاءٍ آخَرَ... عَرْضُ الْكُلِّ <ChevronLeft size={15} />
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

  useEffect(() => save('noor:settings', settings), [settings]);
  useEffect(() => save('noor:progress', progress), [progress]);
  useEffect(() => save('noor:favs', favs), [favs]);
  useEffect(() => save('noor:personal', personal), [personal]);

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
      <Header route={route} go={go} onSettings={() => setDrawer(true)} />
      <SettingsDrawer open={drawer} onClose={() => setDrawer(false)} settings={settings} setSettings={setSettings} />

      <main className="content">
        {route.name === 'home' && (
          <Home go={go} settings={settings} arabic={arabic} query={query} setQuery={setQuery} />
        )}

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
            title="أَذْكَارِي الْمُفَضَّلَةُ"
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
              <h1>أَذْكَارِي الْخَاصَّةُ</h1>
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
          نُورُ الْأَذْكَارِ — أَذْكَارٌ وَأَدْعِيَةٌ مِنَ الْقُرْآنِ وَالسُّنَّةِ الصَّحِيحَة، مَعَ عَدَّادٍ وَمُفَضَّلَةٍ وَإِعْدَادَاتِ قِرَاءَةٍ مُتَكَامِلَة.
        </p>
        <p className="footer-src">
          النُّصُوصُ مِنْ حِصْنِ الْمُسْلِمِ (القَحْطَانِي) وَمُصَدَّرَاتِ الْقُرْآنِ وَالسُّنَّة — أَجْمَعْنَاهَا بِتَرْتِيبٍ سَهْلٍ لِلْقِرَاءَة
        </p>
      </footer>

      <nav className="mobile-nav">
        {[
          ['home', BookOpen, 'الْأَذْكَار'],
          ['specials', HandHeart, 'خَاصَّة'],
          ['hadith', Feather, 'الْحَدِيث'],
          ['favorites', Heart, 'الْمُفَضَّلَة'],
          ['personal', Star, 'أَذْكَارِي'],
        ].map(([id, I, label]) => (
          <button key={id} className={route.name === id ? 'active' : ''} onClick={() => go(id)}>
            <I size={19} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
