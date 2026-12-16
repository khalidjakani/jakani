/**
 * التفاسير المتاحة — تُحمَّل عند الاستخدام من موسوعة quran-api (fawazahmed0)
 * النص التفسيري للمصنّفين المذكورين (التفسير الميسّر لمجمع الملك فهد — تفسير الجلالين).
 */
export const tafsirs = [
  {
    code: 'off',
    name: 'بدون تفسير',
    edition: null,
    info: '',
  },
  {
    code: 'muyassar',
    name: 'التفسير الميسّر',
    edition: 'ara-kingfahadquranc',
    info: 'مجمع الملك فهد لطباعة المصحف الشريف',
  },
  {
    code: 'jalalayn',
    name: 'تفسير الجلالين',
    edition: 'ara-jalaladdinalmah',
    info: 'الجلال المحلي والجلال السيوطي',
  },
];
