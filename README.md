# نُورُ الْأَذْكَارِ (Noor Al-Azkar)

موقع أذكار وأدعية بالعربية (RTL) — مبني بـ React + Vite.

## المزايا

- **أقسام الأذكار**: 27 قسمًا (الصباح، المساء، بعد الصلاة، النوم، الوضوء، المسجد، الحج والعمرة…) مع عدّاد لكل ذكر وشريط تقدّم.
- **أدعية خاصة**: أكثر من 80 مواطنًا (عرفة، الكرب، السفر، الطعام، المريض…) من الكتاب والسنة.
- **من مكتبة الحديث**: أحاديث نبوية في فضل الذكر والقرآن والدعاء.
- **أذكارِي المفضلة**: نجمة على أي ذكر لحفظه في صفحة المفضلة (localStorage).
- **أذكارِي الخاصة**: أضف أذكارك الشخصية وعدّدها.
- **إعدادات القراءة**: حجم الخط، تباعد السطور، التشكيل، المرجع، العدّ التلقائي، الانتقال للذكر التالي، الأرقام العربية، الفاصل بين التكرارات.
- بحث في الأقسام، حفظ التقدّم تلقائيًا، واجهة متجاوبة مع شريط تنقّل سفلي على الجوال.

## التشغيل

```bash
npm install
npm run dev        # خادم التطوير
npm run build      # بناء الإنتاج
npm run build:data # إعادة توليد بيانات الأذكار
```

## النشر على Cloudflare

المشروع جاهز للنشر مباشرة (Vite + ملفات ثابتة بدون أي إعداد إضافي):

**المسار الأول — Workers (Import a repository):**
1. افتح [Cloudflare Dashboard](https://dash.cloudflare.com) ← **Workers & Pages** ← **Create** ← **Worker** ← **Connect a Git repository**.
2. إعدادات البناء:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Deploy command (اختياري للحسم):** `npx wrangler deploy --assets=./dist`
3. **Deploy** — ستحصل على رابط `https://noor-al-azkar.<حسابك>.workers.dev`.

**المسار الثاني — Pages (Connect to Git):**
1. **Workers & Pages** ← **Create** ← تبويب **Pages** ← **Connect to Git**.
2. إعدادات البناء:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. **Save and Deploy** — ستحصل على رابط `https://<اسم-المشروع>.pages.dev`.
4. من تبويب **Custom domains** يمكنك ربط نطاقك الخاص.

كل دفع إلى الفرع المربوط ينشر تلقائيًا. نسخة Node تُضبط تلقائيًا عبر `.nvmrc` (Node 22).

**النشر بسطر الأوامر (CLI):**
```bash
npm run build
npx wrangler login
npx wrangler pages deploy dist        # لمشاريع Pages
npx wrangler deploy --assets=./dist   # لمشاريع Workers
```

## البيانات والمصادر

- النص القرآني: **رواية ورش عن نافع** (قراءة أهل المغرب والمذهب الملكي) — من موسوعة
  [fawazahmed0/quran-api](https://github.com/fawazahmed0/quran-api) (نص القرآن الكريم نفسه)، بُني بنسخة مبسّطة
  (خط عادي بدون علامات الترقيم العثماني) عبر `scripts/build-quran.py`.
- التلاوات الصوتية: قرّاء **رواية ورش** من [mp3quran.net](https://mp3quran.net) (بثّ وتحميل عبر روابطهم العامة).
- الترجمات: تُحمَّل عند الاستخدام من موسوعة quran-api مع تخزينها للعمل دون إنترنت.
- الأذكار والأدعية: **حِصْنِ الْمُسْلِمِ** (سعيد بن علي بن وهف القحطاني) عبر مجموعة
  [asellam/HisnElMuslim](https://github.com/asellam/HisnElMuslim) المرخّصة بـ MIT، والمتوفرة في
  `data/hisn.json`. النصوص نفسها من القرآن والسنة.
- أدعية الأنبياء والأدعية القرآنية: آيات من القرآن الكريم مع مواضعها.
- أحاديث الفضائل: من الصحيحين والسنن، مع تخريج مختصر.
- الأيقونات: [lucide-react](https://lucide.dev) (MIT). التصميم والكود أصليان بالكامل.
