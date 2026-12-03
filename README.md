# Gquranai — بوت القرآن الكريم على Telegram Serverless

بوت عربي للقرآن الكريم يعمل بالكامل على استضافة تيليجرام الداخلية (tgcloud)، بلا سيرفر ولا VPS ولا توكن بوت داخل الكود. الكود منشور على GitHub، والنشر بأمر واحد من Termux.

## المزايا

- عرض أي آية بالنص العثماني مع الجزء والصفحة: `2:255` أو `البقرة 255` أو `آية الكرسي`.
- تلاوة صوتية لكل آية بعشرة قرّاء، ويُحفظ اختيار كل مستخدم في قاعدة البيانات المدمجة.
- تفسير الآية بأربعة تفاسير: الميسر، الجلالين، القرطبي، الوسيط.
- بحث نصي في المصحف كاملًا مع أزرار للانتقال إلى الآية.
- تصفح السور الـ114 من قائمة مرقّمة، وتنقّل بين الآيات.
- آية اليوم وآية عشوائية.
- الوضع المضمّن: `@اسم_بوتك الكهف 10` في أي محادثة.
- أمر `/reciters` و`/tafsir` لتغيير الافتراضيات.

## كيف يعمل

```
tgcloud/
├─ handlers/          معالج لكل نوع تحديث (رسالة، زر، استعلام مضمّن)
├─ lib/               البيانات والواجهات والراوتر والتفضيلات
└─ schema.js          جدول users في قاعدة SQLite المدمجة
```

المنصة تستقبل تحديثات تيليجرام بنفسها، وتوجّه كل تحديث إلى ملفه في `handlers/`. لا يوجد polling ولا webhook تديره أنت: `tgcloud push` يضبط الـwebhook وقائمة `allowed_updates` تلقائيًا من ملفات المعالجات المنشورة.

## قبل البدء

1. بوت من `@BotFather`.
2. `@BotFather` ← بوتك ← **Serverless** ← تشغيلها.
3. من نفس القائمة: **CLI Access** ← **Access token**. هذا توكن مختلف عن توكن البوت، وصيغته `app<id>:<secret>`.
4. Node.js 18 أو أحدث.

## أوامر Termux من الصفر

```bash
pkg update -y && pkg upgrade -y
pkg install -y nodejs git

node -v          # يجب أن يكون 18 أو أحدث
git clone https://github.com/QMR7S/Gquranai.git ~/Gquranai
cd ~/Gquranai
npm install
```

### ربط البوت بالمنصة (مرة واحدة)

```bash
cd ~/Gquranai
npx tgcloud login
# الصق CLI Access token من BotFather، ثم Enter
npx tgcloud status
```

### النشر الأول

```bash
cd ~/Gquranai
npx tgcloud push          # يرفع المعالجات ويضبط الـwebhook
npx tgcloud migrate       # ينشئ جدول users (تفاعلي، وافق على التغييرات)
npx tgcloud webhook       # تحقق من حالة الـwebhook
```

بعدها افتح البوت وأرسل `/start`.

### النشر بعد كل تعديل

```bash
cd ~/Gquranai
npm test                  # اختبار محلي سريع، بلا شبكة ولا توكن
npx tgcloud status
npx tgcloud push
npx tgcloud webhook sync --drop-pending
```

`migrate` تلزم فقط عند تغيير `tgcloud/schema.js`.

### المزامنة مع GitHub

```bash
cd ~/Gquranai
git pull --rebase
git add -A
git commit -m "تحديث البوت"
git push
```

للدفع من Termux أول مرة، أنشئ Personal Access Token في GitHub واستخدمه كلمة سر عند طلبها:

```bash
git config --global credential.helper store
git push    # اسم المستخدم: QMR7S — كلمة السر: التوكن
```

أو ثبّت GitHub CLI:

```bash
pkg install -y gh
gh auth login
```

### سكربت مختصر لليوم

```bash
cd ~/Gquranai && git pull --rebase && npm test && npx tgcloud push && npx tgcloud webhook sync
```

## الاختبار

```bash
npm test
```

يشغّل الاختبار معالجات البوت محليًا مع بديل لوحدة `sdk` (لا يلمس تيليجرام ولا الشبكة). لتجربة معالج على المنصة نفسها:

```bash
npx tgcloud run handlers/message '{ chat: { id: 123456789 }, text: "2:255" }'
```

ضع معرّف محادثتك الرقمي بدل `123456789` حتى يصلك الرد، ولا بد أن تكون قد أرسلت `/start` للبوت قبلها.

## الأوامر

| الأمر | الوظيفة |
| --- | --- |
| `/ayah 2:255` | عرض آية |
| `/surah الكهف` | فتح سورة |
| `/tafsir 2:255` | تفسير آية |
| `/search الصلاة` | بحث في المصحف |
| `/random` | آية عشوائية |
| `/daily` | آية اليوم |
| `/reciters` | اختيار القارئ |
| `/help` | المساعدة |
| `/about` | مصادر البيانات |

## قيود المنصة التي تؤثر على التصميم

- لا حزم npm ولا نظام ملفات وقت التشغيل، ولا شبكة إلا عبر `fetch` من `sdk`.
- التخزين المؤقت لاستجابات الواجهة في الذاكرة، وقد يبدأ فارغًا عند كل نسخة جديدة من الـisolate؛ هذا مقصود ولا يؤثر على الصحة.
- تفضيلات المستخدمين في قاعدة SQLite المدمجة، وتحتاج `npx tgcloud migrate` بعد نشر `schema.js`.
- لا مفاتيح أجنبية في قاعدة البيانات.
- إن أضفت معالجًا لنوع تحديث جديد، نشرُه يضيفه تلقائيًا إلى `allowed_updates`.

## الأمان

- لا يوجد توكن بوت في الكود أصلًا: المنصة تتصل بـBot API نيابة عنك.
- لا تُرسل CLI Access token في محادثة أو لقطة شاشة. إن انكشف، ولّد واحدًا جديدًا من BotFather.
- `.tgcloud/` و`node_modules/` مستثناة في `.gitignore`.
- إن سبق أن نشرت توكن البوت في مكان عام، أرسل `/revoke` إلى BotFather.

## المصادر

- النص القرآني والتلاوات والتفاسير من [Al Quran Cloud](https://alquran.cloud) عبر `api.alquran.cloud`، والمصحف العثماني `quran-uthmani`، والبحث على `quran-simple`.
- منصة الاستضافة: [Telegram Serverless](https://core.telegram.org/bots/serverless).

تحقّق دائمًا من الآيات في مصحف مطبوع معتمد قبل الاعتماد عليها في الحفظ أو النشر.

## الترخيص

MIT
