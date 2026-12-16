/**
 * Quran reciters — رواية ورش عن نافع (قراءة أهل المغرب / المذهب الملكي).
 * Source: mp3quran.net public API (per-surah mp3 files: {server}{surah:3}.mp3).
 */
export const reciters = [
  { id: 'mahmoud-husary', name: 'محمود خليل الحصري', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/' },
  { id: 'omar-kazabri', name: 'عمر القزابري', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1/' },
  { id: 'abdulbasit-abdulsamad', name: 'عبد الباسط عبد الصمد', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/' },
  { id: 'yassen-jazairi', name: 'القارئ ياسين', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/' },
  { id: 'laayoun-kouchi', name: 'العيون الكوشي', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/' },
  { id: 'ibrahim-dosari', name: 'إبراهيم الدوسري', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/ibrahim-dosari/r1/' },
  { id: 'hicham-lharraz', name: 'هشام الهراز', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/hicham-lharraz/r1/' },
  { id: 'rachid-belalia', name: 'رشيد بلعالية', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/rachid-belalia/r1/' },
  { id: 'abdelmoujib-benkirane', name: 'عبد المجيب بنكيران', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/abdelmoujib-benkirane/r1/' },
  { id: 'mustapha-gharbi', name: 'مصطفى غربي', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/mustapha-gharbi/r1/' },
  { id: 'muhammad-saayed', name: 'محمد سايد', style: 'ورش — مرتل', server: 'https://cdn.mp3quran.net/audio/muhammad-saayed/r1/' },
  { id: 'muhammad-iraoui', name: 'محمد الأيراوي', style: 'ورش (طريق الأزرق)', server: 'https://cdn.mp3quran.net/audio/muhammad-iraoui/r1/' },
  { id: 'rachid-ifrad', name: 'رشيد إفراد', style: 'ورش — مرتل (بعض السور)', server: 'https://cdn.mp3quran.net/audio/rachid-ifrad/r1/' },
  { id: 'younes-souilass', name: 'يونس اسويلص', style: 'ورش — مرتل (بعض السور)', server: 'https://cdn.mp3quran.net/audio/younes-souilass/r1/' },
];

export const surahAudioUrl = (reciter, surah) =>
  `${reciter.server}${String(surah).padStart(3, '0')}.mp3`;

// surahs available for the partial recordings above
export const partialSurahs = {
  'rachid-ifrad': [1, 12, 13, 14, 18, 20, 22, 23, 25, 26, 27, 28, 29, 30, 31, 33, 35, 36, 37, 38, 39, 40, 41, 42, 43, 46, 47, 48, 49, 67, 68, 69, 70, 71, 74, 75, 79, 82, 86, 87, 88, 89, 93, 94, 104, 109, 112],
  'younes-souilass': [1, 2, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 42, 43, 44, 45, 46, 47, 48, 50, 51, 52, 53, 54, 56, 57, 67, 71, 73, 76, 77, 78, 79, 80, 81, 82, 86, 89, 90, 91, 93, 95, 97, 112],
};

export const hasSurah = (reciter, surah) => {
  const list = partialSurahs[reciter.id];
  return !list || list.includes(surah);
};
