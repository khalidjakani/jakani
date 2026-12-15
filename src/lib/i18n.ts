/**
 * UI language for the app's core chrome: Arabic (default), French or English.
 * The deep screens stay Arabic; this covers the home cards, the top banners,
 * the in-app notifications and the prayer-time chrome — and it is picked once
 * from the visitor's country (see features/prayer/auto-location.ts) until they
 * choose one explicitly from the top bar.
 */
import { signal } from '@preact/signals';
import { read, write } from './storage';

export type Locale = 'ar' | 'fr' | 'en';
const KEY = 'locale';

const AR_COUNTRIES = new Set(['SA','AE','EG','MA','DZ','TN','LY','SD','SY','JO','LB','PS','IQ','KW','QA','BH','OM','YE','MR','SO','DJ','KM','ER']);
const FR_COUNTRIES = new Set(['FR','BE','CH','LU','MC','SN','CI','BF','ML','NE','TG','GA','CM','MG','MU']);

const stored = read<Locale | null>(KEY, null);

/**
 * The active language. Starts Arabic (the app's language); the first-visit
 * country detection swaps it to French/English for visitors outside the
 * Arabic-speaking world. A language the user picked themselves always wins.
 */
export const uiLocale = signal<Locale>(stored ?? 'ar');
/** True once the user picks a language themselves (auto-detection then stays off). */
export const localeChosen = signal(Boolean(stored));

function applyLang(l: Locale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  }
}
applyLang(uiLocale.value);

export function setLocale(l: Locale): void {
  uiLocale.value = l;
  localeChosen.value = true;
  write(KEY, l);
  applyLang(l);
}

/** Test-only: forget the user's explicit choice and go back to the Arabic default. */
export function resetLocaleForTests(): void {
  uiLocale.value = 'ar';
  localeChosen.value = false;
  applyLang('ar');
}

const ORDER: Locale[] = ['ar', 'fr', 'en'];
export function cycleLocale(): void {
  const i = ORDER.indexOf(uiLocale.value);
  setLocale(ORDER[(i + 1) % ORDER.length]);
}

/** Called after the first-visit country detection; no-op once the user chose. */
export function applyAutoLocale(countryCode?: string): void {
  if (localeChosen.value) return;
  const cc = (countryCode ?? '').toUpperCase();
  const l: Locale = AR_COUNTRIES.has(cc) ? 'ar' : FR_COUNTRIES.has(cc) ? 'fr' : 'en';
  if (l !== uiLocale.value) {
    uiLocale.value = l;
    applyLang(l);
  }
}

export const DICT: Record<Locale, Record<string, string>> = {
  ar: {
    'common.close': 'إغلاق',

    'nav.home': 'الرئيسية',
    'nav.mushaf': 'المصحف',
    'nav.listen': 'الاستماع',
    'nav.tafsir': 'التفسير والتسميع',
    'nav.learn': 'تعلّم القرآن',
    'nav.search': 'البحث في القرآن',
    'nav.azkar': 'الأذكار',
    'nav.azkar.hisn': 'حصن المسلم',
    'nav.azkar.ruqyah': 'الرقية الشرعية',
    'nav.prayer': 'مواقيت الصلاة',
    'nav.qibla': 'اتجاه القبلة',
    'nav.tasbeeh': 'السبحة',
    'nav.asma': 'أسماء الله الحسنى',
    'nav.werd': 'الورد والإنجازات',
    'nav.radio': 'إذاعات القرآن',
    'nav.library': 'المكتبة المرئية',
    'nav.hadith': 'الأحاديث',
    'nav.seerah': 'السيرة وقصص الأنبياء',
    'nav.sahaba': 'سير الصحابة',
    'nav.settings': 'الإعدادات',
    'navShort.listen': 'استماع',
    'navShort.tafsir': 'التفسير',
    'navShort.learn': 'تعلّم',
    'navShort.search': 'البحث',
    'navShort.azkar': 'أذكار',
    'navShort.azkar.ruqyah': 'الرقية',
    'navShort.prayer': 'المواقيت',
    'navShort.qibla': 'القبلة',
    'navShort.asma': 'الأسماء الحسنى',
    'navShort.werd': 'الورد',
    'navShort.radio': 'الإذاعة',
    'navShort.library': 'المرئيات',
    'navShort.seerah': 'السيرة',
    'navShort.sahaba': 'الصحابة',
    'navGroup.quran': 'القرآن',
    'navGroup.worship': 'العبادات',
    'navGroup.more': 'المكتبة',
    'nav.more': 'المزيد',
    'nav.allSections': 'كل الأقسام',
    'nav.mainNav': 'التنقل الرئيسي',
    'nav.tabs': 'التنقل',
    'skip.content': 'تخطَّ إلى المحتوى',    'greeting': 'السلام عليكم ورحمة الله وبركاته',
    'home.nextPrayer': 'الصلاة القادمة',
    'home.tomorrow': 'غدًا',
    'home.after': 'بعد',
    'home.tzLine': 'بتوقيت {name}، يوافق {time} بتوقيت جهازك',
    'home.hijriYear': 'هـ',
    'home.keepReading': 'تابع القراءة',
    'home.surah': 'سورة {name}',
    'home.pageJuz': 'صفحة {page}، الجزء {juz}',
    'home.openMushaf': 'افتح المصحف',
    'home.myWord': 'وردي',
    'home.werdToday': 'ورد اليوم {n} صفحات',
    'home.werdDone': 'أتممت ورد اليوم',
    'home.resumeListen': 'تابع الاستماع',
    'home.recitersMore': 'كل القرّاء والسور',
    'home.sections': 'أقسام إسلام وجدة',
    'hadith.today': 'حديث اليوم',
    'hadith.tag': '{book}، الحديث {n}',
    'hadith.more': 'اقرأ الحديث كاملًا',
    'werd.start': 'ابدأ',
    'werd.title': 'ورد اليوم: {read} من {target} صفحات',
    'werd.streakTitle': 'أيام متتالية من القراءة أو الذكر',
    'streak.unit.one': 'يوم',
    'streak.unit.two': 'يومان',
    'streak.unit.few': 'أيام',
    'streak.unit.many': 'يومًا',
    'azkar.evening': 'أذكار المساء',
    'azkar.morning': 'أذكار الصباح',
    'azkar.due': 'حان وقتها',
    'azkar.done': 'أتممتها اليوم، تقبّل الله',
    'azkar.progress': '{done} من {total}',
    'banner.updateReady': 'نسخة جديدة من إسلام وجدة جاهزة.',
    'banner.updateNow': 'تحديث الآن',
    'banner.offline': 'أنت غير متصل. المصحف والأذكار والمواقيت تعمل كالمعتاد.',
    'install.text': 'ثبّت إسلام وجدة على هاتفك كتطبيق — تظهر أيقونته في شاشتك الرئيسية ويعمل بدون إنترنت.',
    'install.ios': 'ثبّت إسلام وجدة على شاشتك الرئيسية كأي تطبيق: اضغط زر المشاركة بالأسفل ثم اختر «أضف إلى الشاشة الرئيسية».',
    'install.button': 'تثبيت',
    'install.later': 'لاحقاً، لا تظهر الآن',
    'prayer.title': 'مواقيت الصلاة',
    'prayer.pageTitle': 'مواقيت الصلاة',
    'prayer.subtitle': 'تُحسب على جهازك وتعمل دون اتصال',
    'prayer.monthTable': 'جدول الشهر',
    'prayer.settings': 'الإعدادات',
    'prayer.change': 'تغيير',
    'prayer.next': 'القادمة',
    'prayer.current': 'الوقت الحالي',
    'prayer.nextKicker': 'الصلاة القادمة',
    'prayer.nextKickerTomorrow': 'الصلاة القادمة، غدًا',
    'prayer.heroRemain': 'متبقٍّ على الأذان',
    'prayer.todayTimes': 'مواقيت اليوم',
    'prayer.setLocation': 'حدِّد موقعي',
    'prayer.defaultHint': 'تُعرض مواقيت {name} افتراضيًا. حدِّد موقعك لتحصل على مواقيت دقيقة لمدينتك.',
    'prayer.locationAria': 'الموقع: {name}. تغيير الموقع',
    'prayer.after': 'بعد',
    'prayer.timeNow': 'حان الآن وقت صلاة {prayer}',
    'prayer.sunrise': 'الشروق',
    'prayer.fajr': 'الفجر',
    'prayer.dhuhr': 'الظهر',
    'prayer.asr': 'العصر',
    'prayer.maghrib': 'المغرب',
    'prayer.isha': 'العشاء',
    'prayer.jumuah': 'الجمعة',
    'unit.byte': 'بايت',
    'unit.kb': 'ك.ب',
    'unit.mb': 'م.ب',
    'unit.gb': 'ج.ب',
  },
  fr: {
    'common.close': 'Fermer',

    'nav.home': 'Accueil',
    'nav.mushaf': 'Mushaf',
    'nav.listen': 'Écoute',
    'nav.tafsir': 'Tafsir et mémorisation',
    'nav.learn': 'Apprendre le Coran',
    'nav.search': 'Rechercher dans le Coran',
    'nav.azkar': 'Adhkar',
    'nav.azkar.hisn': 'Hisn al-Muslim',
    'nav.azkar.ruqyah': 'Rouqya',
    'nav.prayer': 'Heures de prière',
    'nav.qibla': 'Direction de la qibla',
    'nav.tasbeeh': 'Tasbih',
    'nav.asma': 'Les noms d’Allah',
    'nav.werd': 'Werd et objectifs',
    'nav.radio': 'Radios du Coran',
    'nav.library': 'Bibliothèque vidéo',
    'nav.hadith': 'Hadiths',
    'nav.seerah': 'Sîra et prophètes',
    'nav.sahaba': 'Les compagnons',
    'nav.settings': 'Réglages',
    'navShort.listen': 'Écoute',
    'navShort.tafsir': 'Tafsir',
    'navShort.learn': 'Apprendre',
    'navShort.search': 'Recherche',
    'navShort.azkar': 'Adhkar',
    'navShort.azkar.ruqyah': 'Rouqya',
    'navShort.prayer': 'Prière',
    'navShort.qibla': 'Qibla',
    'navShort.asma': 'Noms',
    'navShort.werd': 'Werd',
    'navShort.radio': 'Radio',
    'navShort.library': 'Vidéos',
    'navShort.seerah': 'Sîra',
    'navShort.sahaba': 'Sahaba',
    'navGroup.quran': 'Le Coran',
    'navGroup.worship': 'Adorations',
    'navGroup.more': 'La bibliothèque',
    'nav.more': 'Plus',
    'nav.allSections': 'Toutes les sections',
    'nav.mainNav': 'Navigation principale',
    'nav.tabs': 'Navigation',
    'skip.content': 'Aller au contenu',    'greeting': "Que la paix et la miséricorde d'Allah soient sur vous",
    'home.nextPrayer': 'Prochaine prière',
    'home.tomorrow': 'Demain',
    'home.after': 'dans',
    'home.tzLine': 'Heure de {name}: {time}, heure de votre appareil',
    'home.hijriYear': 'AH',
    'home.keepReading': 'Reprendre la lecture',
    'home.surah': 'Sourate {name}',
    'home.pageJuz': 'Page {page}, juz {juz}',
    'home.openMushaf': 'Ouvrir le mushaf',
    'home.myWord': 'Ma lecture',
    'home.werdToday': 'Lecture du jour: {n} pages',
    'home.werdDone': 'Lecture du jour terminée',
    'home.resumeListen': "Reprendre l'écoute",
    'home.recitersMore': 'Tous les récitateurs et sourates',
    'home.sections': 'Sections d’Islam Oujda',
    'hadith.today': 'Hadith du jour',
    'hadith.tag': '{book}, hadith {n}',
    'hadith.more': 'Lire le hadith en entier',
    'werd.start': 'Commencer',
    'werd.title': 'Lecture du jour: {read} sur {target} pages',
    'werd.streakTitle': 'Jours consécutifs de lecture ou de dhikr',
    'streak.unit.one': 'jour',
    'streak.unit.two': 'jours',
    'streak.unit.few': 'jours',
    'streak.unit.many': 'jours',
    'azkar.evening': "Dhikr du soir",
    'azkar.morning': 'Dhikr du matin',
    'azkar.due': "C'est le moment",
    'azkar.done': 'Accompli aujourd’hui, qu’Allah accepte',
    'azkar.progress': '{done} sur {total}',
    'banner.updateReady': 'Une nouvelle version d’Islam Oujda est prête.',
    'banner.updateNow': 'Mettre à jour',
    'banner.offline': 'Vous êtes hors ligne. Le mushaf, les adhkar et les heures de prière fonctionnent normalement.',
    'install.text': 'Installez Islam Oujda comme une application — son icône apparaîtra sur votre écran d’accueil et elle fonctionnera hors ligne.',
    'install.ios': 'Installez Islam Oujda comme une application : appuyez sur le bouton Partager en bas, puis « Sur l’écran d’accueil ».',
    'install.button': 'Installer',
    'install.later': 'Plus tard, ne pas afficher',
    'prayer.title': 'Heures de prière',
    'prayer.pageTitle': 'Heures de prière',
    'prayer.subtitle': 'Calculées sur votre appareil, fonctionnent hors ligne',
    'prayer.monthTable': 'Calendrier du mois',
    'prayer.settings': 'Réglages',
    'prayer.change': 'Changer',
    'prayer.next': 'Suivante',
    'prayer.current': 'En ce moment',
    'prayer.nextKicker': 'Prochaine prière',
    'prayer.nextKickerTomorrow': 'Prochaine prière, demain',
    'prayer.heroRemain': 'Avant l’adhan',
    'prayer.todayTimes': 'Heures du jour',
    'prayer.setLocation': 'Définir ma position',
    'prayer.defaultHint': 'Heures de {name} affichées par défaut. Définissez votre position pour des heures exactes.',
    'prayer.locationAria': 'Position : {name}. Changer de position',
    'prayer.after': 'dans',
    'prayer.timeNow': 'C’est l’heure de la prière de {prayer}',
    'prayer.sunrise': 'Chourouq',
    'prayer.fajr': 'Fajr',
    'prayer.dhuhr': 'Dhuhr',
    'prayer.asr': 'Asr',
    'prayer.maghrib': 'Maghreb',
    'prayer.isha': 'Isha',
    'prayer.jumuah': 'Joumou’a',
    'unit.byte': 'o',
    'unit.kb': 'Ko',
    'unit.mb': 'Mo',
    'unit.gb': 'Go',
  },
  en: {
    'common.close': 'Close',

    'nav.home': 'Home',
    'nav.mushaf': 'Mushaf',
    'nav.listen': 'Listen',
    'nav.tafsir': 'Tafsir & memorization',
    'nav.learn': 'Learn the Quran',
    'nav.search': 'Search the Quran',
    'nav.azkar': 'Adhkar',
    'nav.azkar.hisn': 'Hisn al-Muslim',
    'nav.azkar.ruqyah': 'Ruqyah',
    'nav.prayer': 'Prayer times',
    'nav.qibla': 'Qibla direction',
    'nav.tasbeeh': 'Tasbih',
    'nav.asma': 'Names of Allah',
    'nav.werd': 'Werd & goals',
    'nav.radio': 'Quran radios',
    'nav.library': 'Video library',
    'nav.hadith': 'Hadith',
    'nav.seerah': 'Seerah & prophets',
    'nav.sahaba': 'Companions',
    'nav.settings': 'Settings',
    'navShort.listen': 'Listen',
    'navShort.tafsir': 'Tafsir',
    'navShort.learn': 'Learn',
    'navShort.search': 'Search',
    'navShort.azkar': 'Adhkar',
    'navShort.azkar.ruqyah': 'Ruqyah',
    'navShort.prayer': 'Prayer',
    'navShort.qibla': 'Qibla',
    'navShort.asma': 'Names',
    'navShort.werd': 'Werd',
    'navShort.radio': 'Radio',
    'navShort.library': 'Videos',
    'navShort.seerah': 'Seerah',
    'navShort.sahaba': 'Sahaba',
    'navGroup.quran': 'The Quran',
    'navGroup.worship': 'Worship',
    'navGroup.more': 'Library',
    'nav.more': 'More',
    'nav.allSections': 'All sections',
    'nav.mainNav': 'Main navigation',
    'nav.tabs': 'Navigation',
    'skip.content': 'Skip to content',    'greeting': 'Peace and mercy of Allah be upon you',
    'home.nextPrayer': 'Next prayer',
    'home.tomorrow': 'Tomorrow',
    'home.after': 'in',
    'home.tzLine': 'Time in {name}: {time} (your device’s time)',
    'home.hijriYear': 'AH',
    'home.keepReading': 'Continue reading',
    'home.surah': 'Surah {name}',
    'home.pageJuz': 'Page {page}, juz {juz}',
    'home.openMushaf': 'Open the mushaf',
    'home.myWord': 'My portion',
    'home.werdToday': "Today's portion: {n} pages",
    'home.werdDone': "Today's portion done",
    'home.resumeListen': 'Resume listening',
    'home.recitersMore': 'All reciters and surahs',
    'home.sections': 'Islam Oujda sections',
    'hadith.today': 'Hadith of the day',
    'hadith.tag': '{book}, hadith {n}',
    'hadith.more': 'Read the full hadith',
    'werd.start': 'Start',
    'werd.title': "Today's portion: {read} of {target} pages",
    'werd.streakTitle': 'Consecutive days of reading or dhikr',
    'streak.unit.one': 'day',
    'streak.unit.two': 'days',
    'streak.unit.few': 'days',
    'streak.unit.many': 'days',
    'azkar.evening': 'Evening adhkar',
    'azkar.morning': 'Morning adhkar',
    'azkar.due': "It's time",
    'azkar.done': 'Done for today, may Allah accept it',
    'azkar.progress': '{done} of {total}',
    'banner.updateReady': 'A new version of Islam Oujda is ready.',
    'banner.updateNow': 'Update now',
    'banner.offline': 'You are offline. The mushaf, adhkar and prayer times work as usual.',
    'install.text': "Install Islam Oujda as an app — its icon will sit on your home screen and it works offline.",
    'install.ios': 'Install Islam Oujda like an app: tap the Share button at the bottom, then “Add to Home Screen”.',
    'install.button': 'Install',
    'install.later': 'Later, don’t show this',
    'prayer.title': 'Prayer times',
    'prayer.pageTitle': 'Prayer times',
    'prayer.subtitle': 'Computed on your device, works offline',
    'prayer.monthTable': 'Month calendar',
    'prayer.settings': 'Settings',
    'prayer.change': 'Change',
    'prayer.next': 'Next',
    'prayer.current': 'Current time',
    'prayer.nextKicker': 'Next prayer',
    'prayer.nextKickerTomorrow': 'Next prayer, tomorrow',
    'prayer.heroRemain': 'Until the adhan',
    'prayer.todayTimes': 'Today’s times',
    'prayer.setLocation': 'Set my location',
    'prayer.defaultHint': 'Showing {name} times by default. Set your location for accurate times.',
    'prayer.locationAria': 'Location: {name}. Change location',
    'prayer.after': 'in',
    'prayer.timeNow': 'It is time for {prayer} prayer',
    'prayer.sunrise': 'Sunrise',
    'prayer.fajr': 'Fajr',
    'prayer.dhuhr': 'Dhuhr',
    'prayer.asr': 'Asr',
    'prayer.maghrib': 'Maghrib',
    'prayer.isha': 'Isha',
    'prayer.jumuah': 'Jumu’ah',
    'unit.byte': 'B',
    'unit.kb': 'KB',
    'unit.mb': 'MB',
    'unit.gb': 'GB',
  },
};

/** Lookup with {var} interpolation; falls back to Arabic, then to the key. */
export function t(key: string, vars?: Record<string, string | number>): string {
  const d = DICT[uiLocale.value] ?? DICT.ar;
  let s = d[key] ?? DICT.ar[key] ?? key;
  if (vars) {
    for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  }
  return s;
}

/** Localized prayer name; Friday overrides Dhuhr («الجمعة»). */
export function prayerName(key: 'sunrise' | 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', friday: boolean): string {
  if (key === 'dhuhr' && friday) return t('prayer.jumuah');
  return t(`prayer.${key}`);
}
