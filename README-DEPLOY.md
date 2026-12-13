# نشر نُور (Noor) — خطوات التشغيل

التطبيق جاهز للنشر. المستودع يحتوي على نسخة مبنية بالكامل داخل مجلد `docs/`
تعمل على GitHub Pages دون أي إعداد إضافي عدا تفعيل Pages.

## الطريقة 1 — GitHub Pages (جاهزة، تحتاج تفعيلاً واحداً)

1. افتح: https://github.com/khalidjakani/jakani/settings/pages
2. في **Source** اختر: **Deploy from a branch**
3. الفرع: `arena/60d1c7ed-jakani` — المجلد: **/docs** — ثم **Save**
4. بعد دقيقة تقريباً سيعمل الرابط:
   **https://khalidjakani.github.io/jakani/**

> عند دمج هذا الفرع في `Jakani` لاحقاً: غيّر الفرع في الخطوة 3 إلى `Jakani`.

### بديل: GitHub Actions
الملف `.github/workflows/deploy-pages.yml` جاهز أيضاً. يحتاج فقط أن يكون
**Settings → Actions → Workflow permissions** على *Read and write*، ثم
**Settings → Pages → Source = GitHub Actions**.

## الطريقة 2 — Vercel

المشروع `noor` موجود بالفعل (prj_EmQgd6vdNmM2cjuat7IDTf2fAwaj) بإعدادات:
`install = npm install` · `build = npm run build` · `output = dist`.

لتفعيل النشر التلقائي من GitHub يجب أولاً ربط حساب GitHub في Vercel:
**https://vercel.com/account/settings/authentication** → *Login Connections* →
اربط GitHub. بعدها:
1. **https://vercel.com/jakanioujdamaroc-8301/noor/settings/git** → اربط المستودع
   `khalidjakani/jakani` والفرع `Jakani`.
2. كل `git push` إلى `Jakani` سيُنشر تلقائياً على `https://noor.vercel.app`.

أو ببساطة: اسحب مجلد المشروع إلى https://vercel.com/new (Import Third-Party Git /
drag & drop) — سيُبنى ويُنشر مباشرة.

## ملاحظات تقنية

- البناء يدعم مساراً فرعياً: `VITE_BASE=/jakani/ npm run build` لإنتاج نسخة
  تعمل داخل مجلد على GitHub Pages، و`npm run build` العادي لإنتاج نسخة تعمل
  من جذر النطاق (Vercel / نطاق خاص).
- PWA: ملف `manifest.webmanifest` + عامل خدمة Workbox يخزّن التطبيق، واجهة API
  القرآن، الصوت، والخطوط — التطبيق يعمل دون إنترنت بعد أول زيارة.
- ملف `vercel.json` يضبط رؤوس التخزين و`cleanUrls` وإعادة التوجيه إلى `index.html`.

## الوضع الليلي (جديد)

- زر تبديل في الشريط العلوي (قمر/شمس) يبدّل فوراً بين الفاتح والداكن.
- صفحة الإعدادات: مفتاح «الوضع الليلي» ومفتاح «اتباع إعداد النظام».
- الاختيار يُحفظ في `localStorage` (المفتاح `noor-theme`) ويُطبَّق قبل أول رسم
  للصفحة (لا وميض أبيض)، ويتغيّر تلقائياً مع وضع الجهاز عند اختيار «حسب النظام».
- يُحدَّث `theme-color` تلقائياً ليتناسب مع شريط المتصفح/الجوال.
