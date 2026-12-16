import { Coordinates, CalculationMethod, PrayerTimes as PT, Madhab } from 'adhan';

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

const load = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};

export const PRAYER_LABELS = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

/** مواقيت اليوم من الإعدادات المحفوظة (الموقع + طريقة الحساب) */
export function todayPrayerTimes() {
  const loc = load('noor:loc', { name: 'مكة المكرمة', country: 'السعودية', lat: 21.39, lng: 39.86 });
  const methodKey = load('noor:method', 'umm');
  const hanafi = load('noor:hanafi', false);
  const params = (methodFactory[methodKey] || methodFactory.umm)();
  params.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
  const coords = new Coordinates(loc.lat, loc.lng);
  const pt = new PT(coords, new Date(), params);
  return {
    fajr: pt.fajr,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
  };
}
