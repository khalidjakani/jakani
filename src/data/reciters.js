// Famous Quran reciters. `src(ayah)` builds the per-ayah mp3 URL (global ayah 1-6236).
const cdn = (bitrate, id) => (g) => `https://cdn.islamic.network/quran/audio/${bitrate}/${id}/${g}.mp3`;
const everyayah = (folder) => (g, surah, ayah) =>
  `https://everyayah.com/data/${folder}/${String(surah).padStart(3, '0')}${String(ayah).padStart(3, '0')}.mp3`;

export const reciters = [
  { id: 'ar.husary', name: 'محمود خليل الحصري', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.husary') },
  { id: 'ar.mahermuaiqly', name: 'ماهر المعيقلي', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.mahermuaiqly') },
  { id: 'yasser', name: 'ياسر الدوسري', style: 'مرتل', bitrate: 128, src: everyayah('Yasser_Ad-Dussary_128kbps') },
  { id: 'ar.sudais', name: 'عبد الرحمن السديس', style: 'مرتل', bitrate: 192, src: cdn(192, 'ar.sudais') },
  { id: 'ar.shuraim', name: 'سعود الشريم', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.shuraim') },
  { id: 'ar.abdulbasit', name: 'عبد الباسط عبد الصمد', style: 'مرتل', bitrate: 192, src: cdn(192, 'ar.abdulbasit') },
  { id: 'ar.abdulbasitmujawwad', name: 'عبد الباسط (مجوّد)', style: 'مجوّد', bitrate: 192, src: cdn(192, 'ar.abdulbasitmujawwad') },
  { id: 'ar.minshawi', name: 'محمد صديق المنشاوي', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.minshawi') },
  { id: 'ar.minshawimujawwad', name: 'المنشاوي (مجوّد)', style: 'مجوّد', bitrate: 64, src: cdn(64, 'ar.minshawimujawwad') },
  { id: 'ar.alafasy', name: 'مشاري راشد العفاسي', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.alafasy') },
  { id: 'ar.ajamy', name: 'أحمد العجمي', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.ajamy') },
  { id: 'ar.muhammadjibreel', name: 'محمد جبريل', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.muhammadjibreel') },
  { id: 'ar.muhammadayoub', name: 'محمد أيوب', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.muhammadayoub') },
  { id: 'ar.hudhaify', name: 'علي الحذيفي', style: 'مرتل', bitrate: 128, src: cdn(128, 'ar.hudhaify') },
  { id: 'ar.parhizgar', name: 'الحصري (تعليمي)', style: 'معلّم', bitrate: 64, src: cdn(64, 'ar.parhizgar') },
];

// alternate bitrates to try if the primary URL fails
export const altBitrates = [64, 128, 192, 48];
