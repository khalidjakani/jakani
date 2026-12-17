# الرفع على Cloudflare — ماذا يمكن، وماذا لا، وكيف

الجواب المختصر: **نعم**، وثلاثة من مشاريعنا الأربعة تناسبه تمامًا. والرابع (نظام سلامة الأطفال المنزلي) لا يُرفَع إلى أي مكان عام — لا Cloudflare ولا غيرها.

| ما تريد رفعه | Cloudflare؟ | الخدمة | ملاحظة |
|---|---|---|---|
| تطبيق «نُور» (React + Vite) | ✅ نعم | **Pages** | مبني بنجاح: `dist` بـ 260 kB |
| مختبر الطاقة `energy-lab` | ✅ نعم، مثالي | **Pages** | صفحات ساكنة بلا خادم |
| `family/` (خطة السلامة + YAML) | ⚠️ فقط مع **Access** | Pages + Zero Trust | يحتوي أسماء كاميرات وحسّاسات = معلومة أمنية |
| Home Assistant نفسه | ❌ لا | — | يحتاج جهازًا في بيتك + مفتاح Zigbee |

---

## ١) تطبيق «نُور» عبر Pages

**الطريقة الأسهل (ربط Git):** Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git → اختر المستودع والفرع `arena/900894f5-jakani`، ثم:

```
Framework preset : Vite
Build command    : npm run build
Build output dir : dist
Node version     : 22   (Environment variable: NODE_VERSION=22)
```

**أو من الطرفية (رفع مباشر بعد البناء):**

```bash
npm install
npm run build
npx wrangler pages deploy dist --project-name noor
```

> تحقّقت من البناء هنا: `✓ built in 358ms` — `dist/index.html` + `assets/` + `mosque.png`. لا مشاكل.

---

## ٢) مختبر الطاقة عبر Pages

```bash
npx wrangler pages deploy energy-lab --project-name energy-lab
```

سيعمل مباشرة على:
- `/bench/index.html` — الحاسبة التفاعلية (ملف واحد، بلا اعتماديات)
- `/solar-air/BUILD.md` — دليل البناء (يُخدَم كنص)

ملاحظة: `README.md` وملفات `.py` ستكون **قابلة للتنزيل للعامة**. لا ضرر — لكن إن أردت عرض الحاسبة وحدها، ارفع مجلدًا مؤقتًا يحتوي `bench/` فقط.

**ترويسات موصى بها** — ضع ملفًا باسم `_headers` **داخل المجلد المرفوع**:

```
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: SAMEORIGIN

/bench/*
  Cache-Control: public, max-age=3600
```

---

## ٣) `family/` — هنا الحذر واجب

هذا المجلد يصف: أين الكاميرات، أسماء الحسّاسات، أوقات الدوام، وأسماء كيانات Home Assistant. في يد شخص سيئ النية، هذه **خطة بيت**. لذلك:

**لا ترفعه عامًّا.** إن أردته على Cloudflare، فأمامه **Cloudflare Access** (Zero Trust):

1. Zero Trust → Access → Applications → Add → Self-hosted
2. النطاق: `family.example.com`
3. Policy: `Allow` حيث `Emails = بريدك فقط`
4. ربط النطاق بالمشروع Pages من Custom domains

النتيجة: الرابط يعمل لك بعد تسجيل دخول، ويظهر 403 لكل من سواه. مجاني حتى 50 مستخدمًا.

أو الأبسط والأكثر أمانًا: **اتركة محليًا** على جهازك. لا حاجة لأن يكون على الإنترنت أصلًا.

---

## ٤) Home Assistant لا يُرفَع — لكن يمكن الوصول إليه بأمان

Home Assistant **ليس موقعًا**، بل خدمة تعمل باستمرار، تقرأ مفتاح Zigbee موصولًا فيزيائيًا، وتكتب على قرص. لا يصلح لـ Pages ولا Workers.

الصحيح:

```
راسبيري باي 4 (أو mini-PC) في بيتك  ←  Home Assistant OS
        ↓
Cloudflare Tunnel (cloudflared)  ←  بلا فتح أي منفذ في الراوتر
        ↓
https://ha.example.com  +  Cloudflare Access
```

هذا هو **الاستخدام الحقيقي** لـ Cloudflare في نظامك: نفق مشفّر يمنحك الوصول من هاتفك في أي مكان، دون Port Forwarding، ودون تعريض الشبكة المنزلية للإنترنت. مثال الإعداد في `deploy/cloudflared-ha.yml.example`.

---

## ٥) ما تحتاجه قبل أي أمر

```bash
npm install -D wrangler     # أو npx wrangler مباشرة
npx wrangler login          # يفتح متصفحًا لتأكيد حسابك
npx wrangler whoami         # تحقّق
```

`wrangler login` يفتح صفحة في المتصفح — **هذه الخطوة لك وحدك**، لا أستطيع تنفيذها بدلًا عنك (ولا يجب أن تُشارك بيانات دخولك مع أي أداة، بما فيها أنا).

---

## ٦) التكلفة والحدود (الخطة المجانية)

| البند | المجاني |
|---|---|
| Pages: طلبات | غير محدودة |
| Pages: بناء | 500 عملية بناء شهريًا |
| النطاق الفرعي | `*.pages.dev` مجانًا |
| نطاق مخصّص + HTTPS | مجاني |
| Cloudflare Access | حتى 50 مستخدمًا |
| Tunnel | مجاني |

---

## ٧) قبل النشر — فحص سريع

- [ ] لا يوجد ملف `.env` ولا مفاتيح في المستودع (`git status` نظيف).
- [ ] `family/` محمي بـ Access أو غير منشور.
- [ ] الحاسبة تعمل بعد الرفع (افتح `/bench/index.html` وحرّك المؤشرات).
- [ ] جرّب الرابط في نافذة تصفّح خاص (incognito) — هذا اختبار «هل يراه الغرباء؟».
