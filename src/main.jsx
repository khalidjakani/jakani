import React, {useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Home, BookOpen, HandHeart, Compass, Settings, Search, Bell, MapPin, ChevronLeft, ChevronDown, Sun, Moon, Sunrise, Sunset, CloudSun, BookMarked, Heart, CalendarDays, CircleDot, ArrowLeft, RotateCcw, Plus, Minus, Check, Menu, X, Globe, Volume2, Pause, SkipBack, SkipForward, Play, Mic2, Bookmark, Star, Trash2, Navigation, Sparkles, Flame, Square, Download, ShieldCheck} from 'lucide-react';
import {Coordinates, CalculationMethod, PrayerTimes} from 'adhan';
import {azkar,tasbihPresets,reciters,dailyGoal as DEFAULT_GOAL} from './data.js';
import './style.css';

const nav=[['الرئيسية',Home],['القرآن الكريم',BookOpen],['الأذكار',HandHeart],['المسبحة',CircleDot],['القبلة',Compass],['تحميل التطبيق',Download],['الإعدادات',Settings]];
const verses=[['بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ','Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux.'],['الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ','Louange à Allah, Seigneur de l’univers.'],['الرَّحْمَٰنِ الرَّحِيمِ','Le Tout Miséricordieux, le Très Miséricordieux.'],['مَالِكِ يَوْمِ الدِّينِ','Maître du Jour de la rétribution.'],['إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ','C’est Toi que nous adorons, et c’est Toi dont nous implorons secours.'],['اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ','Guide-nous dans le droit chemin.'],['صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ','Le chemin de ceux que Tu as comblés de faveurs, non pas de ceux qui ont encouru Ta colère, ni des égarés.']];
// مسار الأصول (يعمل على GitHub Pages وVercel وAPK)
const BASE=import.meta.env.BASE_URL||'/';
const qpath=f=>`${BASE}quran/${f}`.replace(/\/+/g,'/');
const OFFLINE_URL='https://cdn.islamic.network/quran/audio/128/';
// رابط ملف APK المنشور على GitHub Releases
const APK_URL=(import.meta.env.VITE_APK_URL)||'https://github.com/khalidjakani/jakani/releases/latest/download/noor.apk';
const fmt=t=>t.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const ls=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const todayKey=()=>new Date().toISOString().slice(0,10);

function App(){
 const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('noor-theme')||'system'}catch(e){return 'system'}});
 const [page,setPage]=useState('الرئيسية'),[menu,setMenu]=useState(false),[showTranslation,setShowTranslation]=useState(true),[activeAzkar,setActiveAzkar]=useState(''),[search,setSearch]=useState(''),[surahs,setSurahs]=useState([]),[selected,setSelected]=useState(null),[ayahs,setAyahs]=useState(null),[loading,setLoading]=useState(false),[location,setLocation]=useState({lat:52.52,lng:13.405,name:'برلين، ألمانيا'}),[locMsg,setLocMsg]=useState(''),[now,setNow]=useState(new Date()),[font,setFont]=useState(28);

 // ===== الميزات الجديدة =====
 const [reciter,setReciter]=useState(()=>ls('noor-reciter','ar.alafasy'));
 const [goal,setGoal]=useState(()=>ls('noor-goal',DEFAULT_GOAL));
 const [auto,setAuto]=useState(false),[autoSpeed,setAutoSpeed]=useState(()=>ls('noor-autospeed',1));
 const [ayahQuery,setAyahQuery]=useState('');
 const [bookmarks,setBookmarks]=useState(()=>ls('noor-bookmarks',[]));           // [{n,name}]
 const [lastRead,setLastRead]=useState(()=>ls('noor-lastread',null));            // {n,name,ayah}
 const [dhikrCounts,setDhikrCounts]=useState(()=>ls('noor-dhikr',{}));           // {"set|idx": n}
 const [tasbih,setTasbih]=useState(()=>ls('noor-tasbih',{total:0,today:0,day:todayKey(),preset:0,custom:0}));
 const [playing,setPlaying]=useState(null); // ayah index
 const audioRef=useRef(null);

 useEffect(()=>{let t=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(t)},[]);
 useEffect(()=>{
  // فهرس السور من الحزمة المحلية — يعمل دون إنترنت دائماً
  fetch(qpath('index.json')).then(r=>r.json())
    // توحيد أسماء الحقول مع ما يتوقعه الواجهة
    .then(d=>setSurahs((d||[]).map(c=>({number:c.n,name:c.name,englishName:c.en,numberOfAyahs:c.count,type:c.type,start:c.start}))))
    .catch(()=>{});
 },[]);
 // الوضع الليلي
 useEffect(()=>{const mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');const apply=()=>{const dark=theme==='dark'||(theme==='system'&&!!(mq&&mq.matches));document.documentElement.dataset.theme=dark?'dark':'light';const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute('content',dark?'#121110':'#8a6a2f')};apply();try{localStorage.setItem('noor-theme',theme)}catch(e){}if(theme==='system'&&mq&&mq.addEventListener){mq.addEventListener('change',apply);return()=>mq.removeEventListener('change',apply)}},[theme]);
 useEffect(()=>{sv('noor-reciter',reciter)},[reciter]);
 useEffect(()=>{sv('noor-bookmarks',bookmarks)},[bookmarks]);
 useEffect(()=>{sv('noor-lastread',lastRead)},[lastRead]);
 useEffect(()=>{sv('noor-dhikr',dhikrCounts)},[dhikrCounts]);
 useEffect(()=>{sv('noor-tasbih',tasbih)},[tasbih]);
 // ===== التسبيح التلقائي =====
 useEffect(()=>{sv('noor-autospeed',autoSpeed)},[autoSpeed]);
 useEffect(()=>{
  if(!auto) return;
  // كل نبضة = نصف ثانية × معامل السرعة (١ = أسرع، ٤ = أبطأ)
  const ms=500*autoSpeed;
  const id=setInterval(()=>{
    setTasbih(t=>{
      const day=todayKey();
      return {...t,total:t.total+1,today:(t.day===day?t.today:0)+1,day};
    });
  },ms);
  return ()=>clearInterval(id);
 },[auto,autoSpeed]);

 const openSurah=async s=>{
  setSelected(s);setAyahs(null);setLoading(true);
  // 1) النص والترجمة من الحزمة المحلية (يعمل دون إنترنت)
  let local=null;
  try{const r=await fetch(qpath(s.number+'.json'));if(r.ok)local=await r.json()}catch(e){}
  if(local&&local.v){
   const start=local.start||1;
   setAyahs(local.v.map((v,i)=>({text:v.t,translation:v.f,audio:`${OFFLINE_URL}${reciter}/${start+i}.mp3`})));
   setLastRead({n:s.number,name:local.name,ayah:1});
   setLoading(false);
   return;
  }
  // 2) احتياطي: الشبكة
  try{let [a,b]=await Promise.all([
    fetch(`https://api.alquran.cloud/v1/surah/${s.number}/${reciter}`).then(r=>r.json()),
    fetch(`https://api.alquran.cloud/v1/surah/${s.number}/fr.hamidullah`).then(r=>r.json())]);
    setAyahs(a.data.ayahs.map((v,i)=>({text:v.text,translation:b.data.ayahs[i]?.text,audio:v.audio})));
    setLastRead({n:s.number,name:s.name,ayah:1});
  }catch(e){setAyahs(s.number===1?verses.map(v=>({text:v[0],translation:v[1]})):[])}
  finally{setLoading(false)}
 };
 const go=p=>{setPage(p);setMenu(false);setActiveAzkar('');setSelected(null);setPlaying(null);setAyahQuery('');window.scrollTo(0,0)};
 const useLocation=()=>{if(!navigator.geolocation){setLocMsg('الموقع غير متاح على هذا الجهاز');return}setLocMsg('جارٍ تحديد الموقع...');navigator.geolocation.getCurrentPosition(p=>{setLocation({lat:p.coords.latitude,lng:p.coords.longitude,name:'موقعك الحالي'});setLocMsg('تم تحديث الموقع')},()=>setLocMsg('تعذر تحديد الموقع، نعرض أوقات برلين'),{timeout:10000})};

 const pt=new PrayerTimes(new Coordinates(location.lat,location.lng),now,CalculationMethod.MuslimWorldLeague());
 const prayers=[['الفجر',pt.fajr,Sunrise],['الشروق',pt.sunrise,Sun],['الظهر',pt.dhuhr,Sun],['العصر',pt.asr,CloudSun],['المغرب',pt.maghrib,Sunset],['العشاء',pt.isha,Moon]];
 const next=prayers.find(x=>x[1]>now)||['الفجر',new Date(pt.fajr.getTime()+86400000),Sunrise];let diff=Math.max(0,Math.floor((next[1]-now)/60000));
 const hh=String(Math.floor(diff/60)).padStart(2,'0'),mm=String(diff%60).padStart(2,'0');
 const hijri=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'}).format(now);
 const greg=now.toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long'});

 // تطبيع النص العربي للبحث: إزالة التشكيل وتوحيد الألف/الياء
 const norm=t=>String(t||'').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[\u0622\u0623\u0625\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\s+/g,' ').trim();
 // تظليل نتيجة البحث داخل نص الآية
 const highlight=(text,q)=>{const t=String(text||'');if(!q)return t;
   const map=[];let nt='';
   for(let i=0;i<t.length;i++){const c=t[i];if(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\s]/.test(c))continue;
     let x=c==='\u0622'||c==='\u0623'||c==='\u0625'||c==='\u0671'?'\u0627':c==='\u0649'?'\u064A':c;
     nt+=x;map.push(i);}
   const nq=norm(q);if(!nq)return t;const p=nt.indexOf(nq);if(p<0)return t;
   const a=map[p],b=(p+nq.length-1<map.length?map[p+nq.length-1]:t.length-1)+1;
   return <>{t.slice(0,a)}<mark className="hit">{t.slice(a,b)}</mark>{t.slice(b)}</>;};
 const matchCount=ayahs?ayahs.filter(v=>norm(v.text).includes(norm(ayahQuery))||norm(v.translation||'').includes(norm(ayahQuery))).length:0;
 const filtered=surahs.filter(s=>s.name.includes(search)||s.englishName.toLowerCase().includes(search.toLowerCase())||String(s.number).includes(search));

 // ===== أدوات =====
 const isBookmarked=n=>bookmarks.some(b=>b.n===n);
 const toggleBookmark=s=>setBookmarks(bm=>isBookmarked(s.number)?bm.filter(b=>b.n!==s.number):[...bm,{n:s.number,name:s.name}]);
 const todayDone=tasbih.day===todayKey()?tasbih.today:0;
 const tapTasbih=()=>setTasbih(t=>({...t,total:t.total+1,today:(t.day===todayKey()?t.today:0)+1,day:todayKey()}));
 const resetTasbih=()=>setTasbih(t=>({...t,today:0,total:t.total}));
 const dhikrKey=(set,idx)=>set+'|'+idx;
 const dhikrDone=(set,idx)=>dhikrCounts[dhikrKey(set,idx)]||0;
 const tapDhikr=(set,idx,target)=>{
   const cur=dhikrDone(set,idx); if(cur>=target) return;
   setDhikrCounts(c=>({...c,[dhikrKey(set,idx)]:cur+1}));
   tapTasbih();
 };
 const resetAzkarSet=set=>{setDhikrCounts(c=>{const n={...c};Object.keys(n).forEach(k=>{if(k.startsWith(set+'|'))delete n[k]});return n})};
 const playAyah=(i)=>{setPlaying(i);const el=audioRef.current;if(el){el.src=ayahs[i].audio;el.play().catch(()=>{})}};

 return <div className="app" dir="rtl">
  <aside className={'sidebar '+(menu?'open':'')}>
   <div className="brand"><div className="brandmark">ن</div><div><strong>نُور</strong><small>رفيقك إلى الله</small></div></div>
   <div className="side-label">القائمة الرئيسية</div>
   <nav>{nav.map(([n,I])=><button className={page===n?'active':''} onClick={()=>go(n)} key={n}><I size={20}/><span>{n}</span>{page===n&&<i/>}</button>)}</nav>
   <div className="side-bottom"><div className="side-ornament">✦</div><p>﴿ وَاذْكُر رَّبَّكَ إِذَا نَسِيتَ ﴾</p><span>اجعل ذكر الله نور يومك</span></div>
   <div className="side-footer">صُنع بكل <Heart size={13} fill="currentColor"/> لنكون أقرب</div>
  </aside>
  <div className="main">
   <header className="topbar">
    <button className="mobile-menu iconbtn" onClick={()=>setMenu(!menu)} aria-label="القائمة">{menu?<X/>:<Menu/>}</button>
    <div className="top-title"><b>{page}</b><span> / {page==='الرئيسية'?'لوحة البداية':'استكشف'}</span></div>
    <div className="header-actions">
     <button className="theme-toggle iconbtn" onClick={()=>setTheme(t=>document.documentElement.dataset.theme==='dark'?'light':'dark')} aria-label="الوضع الليلي" title="الوضع الليلي">{document.documentElement.dataset.theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button>
     <button className="location" onClick={useLocation}><MapPin size={16}/><span>{location.name}</span><ChevronDown size={14}/></button>
     <button className="iconbtn bell" onClick={()=>go('الإعدادات')} aria-label="الإعدادات"><Bell size={19}/></button>
     <div className="avatar">ن</div>
    </div>
   </header>
   <main className="content">
    {page==='الرئيسية'&&<>
      <a className="apk-banner" href={APK_URL} target="_blank" rel="noopener noreferrer" download>
       <span className="apk-ico"><Download size={22}/></span>
       <span className="apk-txt"><b>حمّل تطبيق نُور للأندرويد (APK)</b><small>يعمل دون إنترنت · القرآن كاملاً والأذكار والمسبحة داخل التطبيق</small></span>
       <span className="apk-cta">تحميل <ChevronLeft size={15}/></span>
      </a>
     <div className="welcome"><div><div className="eyebrow"><span>✦</span> السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ</div><h1>أهلاً بك في <em>نُور</em> <span>✦</span></h1><p>مساحتك الهادئة لتكون أقرب إلى الله، كل يوم.</p></div><div className="date-box"><CalendarDays size={19}/><div><b>{hijri}</b><span>{greg} م</span></div></div></div>
     <section className="hero"><div className="hero-image"></div><div className="hero-content"><div className="hero-top"><span className="live-dot"></span> مواقيت الصلاة <span className="hero-location"><MapPin size={14}/> {location.name}</span></div><p>الصلاة القادمة</p><div className="next-prayer">{next[0]} <span>{fmt(next[1])}</span></div><div className="countdown">متبقي على الصلاة <b>{hh}:{mm}</b></div><button onClick={useLocation}>تحديث الموقع <ChevronLeft size={15}/></button></div><div className="hero-decoration">✧</div></section>{locMsg&&<div className="location-message">{locMsg}</div>}
     <div className="prayer-strip">{prayers.map(([n,t,I])=><div className={'prayer '+(n===next[0]?'upcoming':'')} key={n}><I size={21}/><span>{n}</span><b>{fmt(t)}</b>{n===next[0]&&<small>القادمة</small>}</div>)}</div>

     {/* بطاقة التقدم اليومي */}
     <section className="progress-card">
       <div className="progress-head"><div className="card-heading"><div className="mini-icon gold"><Flame size={17}/></div><div><b>تقدّمك اليوم</b><span>{todayDone} تسبيحة · الهدف {goal.toLocaleString('ar-EG')}</span></div></div><button className="outline" onClick={()=>go('المسبحة')}>تابع التسبيح <ChevronLeft size={13}/></button></div>
       <div className="bar"><span style={{width:Math.min(100,(todayDone/goal)*100)+'%'}}/></div>
       {lastRead&&<button className="resume" onClick={()=>{const s=surahs.find(x=>x.number===lastRead.n)||{number:lastRead.n,name:lastRead.name,numberOfAyahs:7,englishName:''};go('القرآن الكريم');openSurah(s)}}><BookMarked size={15}/> تابع القراءة من <b>{lastRead.name}</b><ChevronLeft size={14}/></button>}
     </section>

     <div className="section-head"><div><span className="kicker">كل ما تحتاجه في مكان واحد</span><h2>استكشف نُور <span>✦</span></h2></div><button onClick={()=>go('القرآن الكريم')}>عرض الكل <ArrowLeft size={15}/></button></div>
     <div className="feature-grid">
       {[['القرآن الكريم','١٨ قارئاً · ترجمة وتلاوة',BookOpen,'quran','القرآن الكريم'],['الأذكار','٥٥ ذكراً للصباح والمساء',HandHeart,'azkar','الأذكار'],['المسبحة','عدّاد بأرقام وهدف يومي',CircleDot,'beads','المسبحة'],['اتجاه القبلة','بوصلة الكعبة بدقة',Compass,'compass','القبلة'],['مواقيت الصلاة','أوقات دقيقة حسب موقعك',Sunrise,'prayer','مواقيت الصلاة'],['التقويم الهجري','تاريخك الهجري اليومي',CalendarDays,'calendar','التقويم الهجري']].map(([title,desc,I,type,to])=><button className="feature" key={title} onClick={()=>go(to)}><div className={'feature-icon '+type}><I size={25} strokeWidth={1.6}/></div><div><b>{title}</b><span>{desc}</span></div><ChevronLeft className="feature-arrow" size={17}/></button>)}
     </div>

     <div className="lower-grid"><div className="verse-card"><div className="card-heading"><div className="mini-icon"><BookOpen size={17}/></div><div><b>آية اليوم</b><span>تدبّر واطمئن</span></div><span className="sparkle">✧</span></div><p>﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾</p><div className="verse-foot"><span>سورة الرعد · آية 28</span><button onClick={()=>{go('القرآن الكريم');openSurah({number:13,name:'سُورَةُ الرَّعْدِ'})}}>اقرأ السورة <ArrowLeft size={14}/></button></div></div><div className="reminder"><div className="card-heading"><div className="mini-icon gold"><Sun size={17}/></div><div><b>لا تنسَ أذكارك</b><span>ابدأ يومك بذكر الله</span></div></div><p>﴿ فَاذْكُرُونِي أَذْكُرْكُمْ ﴾</p><button onClick={()=>{go('الأذكار');setActiveAzkar('أذكار الصباح')}}>قراءة أذكار الصباح <ArrowLeft size={15}/></button></div></div>
     <footer>جعل الله يومك مليئاً بالنور والطمأنينة <span>✦</span></footer>
    </>}

    {page!=='الرئيسية'&&<>
     <div className="page-heading"><div><div className="eyebrow"><span>✦</span> رفيقك في كل يوم</div><h1>{selected?selected.name:activeAzkar||page}</h1><p>{page==='القرآن الكريم'?'اقرأ وتدبر كلام الله أينما كنت':page==='الأذكار'?'بذكر الله تطمئن القلوب':page==='المسبحة'?'سبّح واحفظ عدّادك اليومي':'كل ما تحتاجه ليوم أقرب إلى الله'}</p></div>{(selected||activeAzkar)&&<button className="outline" onClick={()=>{setSelected(null);setActiveAzkar('')}}>العودة <ArrowLeft size={16}/></button>}</div>

     {page==='القرآن الكريم'&&(!selected?<>
       <div className="reciter-bar">
         <label><Mic2 size={16}/> القارئ</label>
         <select value={reciter} onChange={e=>setReciter(e.target.value)}>{reciters.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>
       </div>
       {bookmarks.length>0&&<div className="bm-strip"><Bookmark size={14}/>{bookmarks.map(b=><button key={b.n} onClick={()=>openSurah({number:b.n,name:b.name,numberOfAyahs:0,englishName:''})}>{b.name}</button>)}</div>}
       <div className="search"><Search size={19}/><input placeholder="ابحث عن سورة..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
       <div className="list-card"><div className="list-title">فهرس السور <span>{filtered.length} سورة</span></div>{(filtered.length?filtered:[{number:1,name:'سُورَةُ الْفَاتِحَةِ',englishName:'Al-Faatiha',numberOfAyahs:7}]).map(s=><div className="list-row-wrap" key={s.number}><button className="list-row" onClick={()=>openSurah(s)}><span className="number">{s.number}</span><div><b>{s.name}</b><small>{s.englishName} · {s.numberOfAyahs} آيات</small></div><ChevronLeft size={18}/></button><button className={'bm-btn '+(isBookmarked(s.number)?'on':'')} onClick={()=>toggleBookmark(s)} aria-label="إشارة مرجعية"><Bookmark size={15} fill={isBookmarked(s.number)?'currentColor':'none'}/></button></div>)}</div>
     </>:<div className="reader">
       <div className="reader-tools">
         <button onClick={()=>{setSelected(null);setPlaying(null);setAyahQuery('')}}><ArrowLeft size={15}/> الفهرس</button>
         <div><button onClick={()=>setShowTranslation(!showTranslation)}><Globe size={15}/> {showTranslation?'إخفاء':'إظهار'} الترجمة</button><button onClick={()=>setFont(Math.max(20,font-2))}><Minus size={15}/></button><button onClick={()=>setFont(Math.min(42,font+2))}><Plus size={15}/></button></div>
       </div>
       {ayahs&&ayahs.length>0&&<div className="player">
         <button className="play-main" onClick={()=>playing===null?playAyah(0):(()=>{const el=audioRef.current;el.paused?el.play().catch(()=>{}):el.pause()})()}>{playing!==null&&audioRef.current&&!audioRef.current.paused?<Pause size={20}/>:<Play size={20}/>}</button>
         <div className="player-info"><b>{reciters.find(r=>r.id===reciter)?.name}</b><span>{playing===null?'تشغيل السورة كاملة':`الآية ${playing+1}`}</span></div>
         <button onClick={()=>playAyah(Math.max(0,(playing??0)-1))}><SkipBack size={17}/></button>
         <button onClick={()=>playAyah(Math.min(ayahs.length-1,(playing??-1)+1))}><SkipForward size={17}/></button>
         <audio ref={audioRef} onEnded={()=>{if(playing!==null&&playing<ayahs.length-1)playAyah(playing+1)}} onPause={()=>setPlaying(p=>p)} controls={false}/>
       </div>}
       {ayahs&&ayahs.length>0&&<div className="search ayah-search"><Search size={17}/><input placeholder="ابحث داخل السورة..." value={ayahQuery} onChange={e=>setAyahQuery(e.target.value)}/>{ayahQuery&&<span className="search-count">{matchCount} نتيجة</span>}{ayahQuery&&<button className="clear-search" onClick={()=>setAyahQuery('')} aria-label="مسح"><X size={14}/></button>}</div>}
       <div className="bismillah">﷽</div>
       {loading?<p className="empty">جاري تحميل السورة...</p>:ayahs?.length?ayahs.map((v,i)=>({v,i})).filter(({v})=>!ayahQuery||norm(v.text).includes(norm(ayahQuery))||norm(v.translation||'').includes(norm(ayahQuery))).map(({v,i})=><div className={'ayah '+(playing===i?'playing':'')} key={i}><div className="ayah-ar" style={{fontSize:font}}>{highlight(v.text,ayahQuery)} <span>﴿{i+1}﴾</span></div>{showTranslation&&<p dir="ltr">{v.translation}</p>}<div className="ayah-actions">{v.audio&&<button onClick={()=>playAyah(i)}><Volume2 size={14}/> استمع</button>}</div></div>):<p className="empty">تعذر تحميل السورة. يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً.</p>}
     </div>)}

     {page==='الأذكار'&&(!activeAzkar?<>
       <div className="azkar-grid">{Object.keys(azkar).map((a,i)=>{let I=[Sun,Moon,BookMarked,Heart,Sparkles,Star][i]||Sparkles;const done=azkar[a].filter((z,idx)=>dhikrDone(a,idx)>=z.count).length;return <button className="feature azkar-card" key={a} onClick={()=>setActiveAzkar(a)}><div className="feature-icon azkar"><I size={24}/></div><div><b>{a}</b><span>{azkar[a].length} أذكار · أُنجز {done}</span></div><ChevronLeft className="feature-arrow"/></button>})}</div>
       <p className="hint"><Sparkles size={14}/> اضغط على الذكر لعدّه — يُحفظ تقدمك تلقائياً</p>
     </>:<div className="reader">
       <div className="reader-tools"><button onClick={()=>setActiveAzkar('')}><ArrowLeft size={15}/> رجوع</button><div><span className="pill">{azkar[activeAzkar].filter((z,idx)=>dhikrDone(activeAzkar,idx)>=z.count).length}/{azkar[activeAzkar].length} مكتمل</span><button onClick={()=>resetAzkarSet(activeAzkar)}><RotateCcw size={14}/> تصفير</button></div></div>
       {azkar[activeAzkar].map((z,i)=>{const done=dhikrDone(activeAzkar,i);const complete=done>=z.count;return <div className={'ayah dhikr '+(complete?'done':'')} key={i}><div className="ayah-ar">{z.text}</div><div className="dhikr-foot"><span className="pill">{done} / {z.count}</span>{complete?<span className="done-badge"><Check size={14}/> تم</span>:<button className="dhikr-count" onClick={()=>tapDhikr(activeAzkar,i,z.count)}><Plus size={15}/> سبّح</button>}</div></div>})}
     </div>)}

     {page==='المسبحة'&&<div className="tasbih-page">
       <div className={"auto-panel "+(auto?"on":"")}>
         <button className="auto-main" onClick={()=>setAuto(a=>!a)} aria-label={auto?"إيقاف":"تشغيل"}>{auto?<Square size={20}/>:<Play size={20}/>}</button>
         <div className="auto-info"><b>{auto?"جارٍ التسبيح التلقائي":"التسبيح التلقائي"}</b><span>{auto?`نبضة كل ${(autoSpeed*0.5).toFixed(1)} ثانية`:"اضغط للتشغيل وتُرصد التسبيحات تلقائياً"}</span></div>
         <label className="auto-speed"><span>السرعة {autoSpeed===1?"١":autoSpeed===2?"٢":autoSpeed===3?"٣":"٤"}</span><input type="range" min="1" max="4" step="1" value={autoSpeed} onChange={e=>setAutoSpeed(+e.target.value)} /><span className="hint-mini">{autoSpeed===1?"سريع":"بطيء"}</span></label>
       </div>
       <div className="preset-row">{tasbihPresets.map((p,i)=><button key={i} className={'preset '+(tasbih.preset===i?'on':'')} onClick={()=>setTasbih(t=>({...t,preset:i,today:0}))}>{p.label}</button>)}</div>
       <div className="simple-card tasbih">
         <div className="feature-icon beads"><CircleDot size={26}/></div>
         <h2>{tasbihPresets[tasbih.preset].label}</h2>
         <p>الهدف: {tasbihPresets[tasbih.preset].count} مرة</p>
         <button className="counter" onClick={tapTasbih}><span className="counter-num">{todayDone}</span><small>اضغط للتسبيح</small></button>
         <div className="ring"><span style={{width:Math.min(100,(todayDone/tasbihPresets[tasbih.preset].count)*100)+'%'}}/></div>
         <p className="stat-line">المجموع الكلي: <b>{tasbih.total.toLocaleString('ar-EG')}</b> · اليوم: <b>{todayDone}</b></p>
         <div className="btn-row"><button className="outline" onClick={resetTasbih}><RotateCcw size={16}/> تصفير اليوم</button><button className="outline" onClick={()=>setTasbih(t=>({...t,total:t.total+1,today:(t.day===todayKey()?t.today:0)+1,day:todayKey()}))}><Plus size={16}/> +١</button></div>
       </div>
     </div>}

     {page==='القبلة'&&<div className="simple-card"><div className="feature-icon compass"><Compass size={26}/></div><h2>اتجاه القبلة</h2><p>اتجاه القبلة من {location.name} بالنسبة إلى الشمال</p><div className="compass-face"><span>شمال</span><div style={{transform:`rotate(${(Math.atan2(Math.sin((39.8262-location.lng)*Math.PI/180),Math.cos(location.lat*Math.PI/180)*Math.tan(21.4225*Math.PI/180)-Math.sin(location.lat*Math.PI/180)*Math.cos((39.8262-location.lng)*Math.PI/180))*180/Math.PI+360)%360}deg)`}}>➤</div></div><div className="btn-row"><button className="outline" onClick={useLocation}><MapPin size={16}/> تحديث الموقع</button><button className="outline" onClick={()=>{if(!navigator.geolocation)return;navigator.geolocation.getCurrentPosition(p=>setLocation({lat:p.coords.latitude,lng:p.coords.longitude,name:'موقعك الحالي'}),()=>{})}}><Navigation size={16}/> موقعي</button></div><p>{locMsg}</p></div>}

     {page==='مواقيت الصلاة'&&<div className="simple-card"><h2>مواقيت الصلاة اليوم</h2><p>{greg} · {location.name}</p><div className="prayer-strip expanded">{prayers.map(([n,t,I])=><div className="prayer" key={n}><I size={22}/><span>{n}</span><b>{fmt(t)}</b></div>)}</div><button className="outline" onClick={useLocation}><MapPin size={16}/> تحديث الموقع</button><p>{locMsg}</p></div>}

     {page==='التقويم الهجري'&&<div className="simple-card"><CalendarDays size={35}/><h2>{hijri}</h2><p>{greg} م</p></div>}

     {page==='تحميل التطبيق'&&<div className="download-page">
       <div className="dl-hero">
         <div className="dl-icon"><Download size={34}/></div>
         <h2>تطبيق نُور للأندرويد</h2>
         <p className="dl-sub">نسخة كاملة تعمل <b>دون إنترنت</b> — القرآن الكريم كاملاً بترجمته، الأذكار، المسبحة والقبلة داخل التطبيق.</p>
         <a className="dl-btn" href={APK_URL} target="_blank" rel="noopener noreferrer" download><Download size={19}/> تحميل APK</a>
         <p className="dl-meta">الحجم ≈ ٦ ميجابايت · أندرويد ٦.٠ فأحدث · لا يحتاج متجر Play</p>
       </div>
       <div className="dl-grid">
         {[[BookOpen,'القرآن دون إنترنت','١١٤ سورة و٦٢٣٦ آية مع الترجمة الفرنسية مضمّنة داخل التطبيق'],
           [HandHeart,'٥٥ ذكراً','أذكار الصباح والمساء والنوم مع عدّاد لكل ذكر'],
           [CircleDot,'مسبحة رقمية','تسبيح يدوي وتلقائي مع سرعة قابلة للتغيير'],
           [Compass,'قبلة ومواقيت','اتجاه القبلة ومواقيت الصلاة تعمل دون إنترنت'],
           [Volume2,'التلاوة عند الحاجة','١٨ قارئاً — الصوت يحتاج إنترنت مرة واحدة فقط'],
           [ShieldCheck,'بلا إعلانات','لا تتبّع ولا إعلانات، وكل بياناتك على جهازك']].map(([I,t,d],i)=>
           <div className="dl-card" key={i}><span className="dl-card-ico"><I size={20}/></span><div><b>{t}</b><small>{d}</small></div></div>)}
       </div>
       <div className="dl-steps">
         <h3>طريقة التثبيت</h3>
         <ol>
           <li><b>اضغط زر التحميل</b> أعلاه — سيُنزَّل ملف APK.</li>
           <li>افتح الملف من إشعار التنزيل. إن ظهر تحذير، اختر <b>«تثبيت على أي حال»</b> ثم فعّل السماح من هذا المصدر.</li>
           <li>افتح التطبيق واستمتع — يعمل دون إنترنت من أول تشغيل.</li>
         </ol>
         <p className="dl-note">ملاحظة: بعض الأجهزة تُظهر «تحذير أمان» لأن التطبيق غير منشور على Google Play. هذا طبيعي للتطبيقات المثبّتة يدوياً.</p>
       </div>
     </div>}

     {page==='الإعدادات'&&<div className="list-card settings"><div className="list-title">تفضيلات التطبيق</div>
       <button className="list-row" onClick={()=>setShowTranslation(!showTranslation)}><Globe/><div><b>الترجمة الفرنسية</b><small>إظهار ترجمة مع آيات القرآن</small></div><span className={'switch '+(showTranslation?'on':'')}></span></button>
       <button className="list-row" onClick={()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark')}><Moon/><div><b>الوضع الليلي</b><small>مظهر داكن مريح للعين — الحالي: {theme==='system'?'حسب النظام':theme==='dark'?'داكن':'فاتح'}</small></div><span className={'switch '+(document.documentElement.dataset.theme==='dark'?'on':'')}></span></button>
       <button className="list-row" onClick={()=>setTheme('system')}><Settings/><div><b>اتباع إعداد النظام</b><small>يتغيّر تلقائياً مع وضع جهازك</small></div><span className={'switch '+(theme==='system'?'on':'')}></span></button>
       <div className="list-row static"><Mic2/><div><b>القارئ المفضّل</b><small>{reciters.find(r=>r.id===reciter)?.name}</small></div><select value={reciter} onChange={e=>setReciter(e.target.value)}>{reciters.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
       <div className="list-row static"><Flame/><div><b>الهدف اليومي</b><small>{todayDone} من {goal.toLocaleString('ar-EG')} تسبيحة اليوم</small></div><select value={goal} onChange={e=>{const v=+e.target.value;setGoal(v);sv('noor-goal',v)}}>{[50,100,200,500,1000].map(g=><option key={g} value={g}>{g.toLocaleString('ar-EG')}</option>)}</select></div>
       <button className="list-row" onClick={useLocation}><MapPin/><div><b>الموقع</b><small>{location.name} · اضغط لتحديث الموقع</small></div><ChevronLeft/></button>
       <button className="list-row" onClick={()=>{if(confirm('حذف جميع الإشارات المرجعية؟'))setBookmarks([])}}><Trash2/><div><b>حذف الإشارات المرجعية</b><small>{bookmarks.length} سورة محفوظة</small></div><ChevronLeft/></button>
       <p className="setting-note">{locMsg} مواقيت الصلاة محسوبة بطريقة رابطة العالم الإسلامي. قد تختلف عن المواقيت المحلية.</p>
     </div>}
    </>}
   </main>
   <div className="mobile-nav">{nav.slice(0,5).map(([n,I])=><button key={n} className={page===n?'active':''} onClick={()=>go(n)}><I size={20}/><span>{n==='القرآن الكريم'?'القرآن':n}</span></button>)}</div>
  </div>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
