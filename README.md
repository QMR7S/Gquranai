# Gquranai — بوت القرآن الكريم على Telegram Serverless

بوت عربي للقرآن الكريم يعمل بالكامل على استضافة تيليجرام الداخلية (tgcloud)، بلا سيرفر ولا VPS ولا توكن بوت داخل الكود. الكود منشور على GitHub، والنشر بأمر واحد من Termux.

## المزايا

**القراءة والبحث**
- عرض أي آية بالنص العثماني مع الجزء والصفحة: `2:255` أو `البقرة 255` أو `آية الكرسي`.
- تفسير الآية بأربعة تفاسير: الميسر، الجلالين، القرطبي، الوسيط.
- بحث نصي في المصحف كاملًا مع تصفّح النتائج صفحة بصفحة.
- تصفح السور الـ114 من قائمة مرقّمة، وتنقّل بين الآيات.
- آية اليوم وآية عشوائية.

**الاستماع**
- تلاوة الآية آية آية بعشرة قرّاء، ويُحفظ اختيار كل مستخدم في قاعدة البيانات.
- استماع السورة كاملة كملف واحد بـ25 قارئًا، منهم **إسلام صبحي**، ياسر الدوسري، ماهر المعيقلي، فهد الكندري، رعد الكردي، منصور السالمي، خالد الجليل، عبدالرحمن العوسي، عبدالله الجهني، محمد اللحيدان، ناصر القطامي، عبدالولي الأركاني.
- اختيار قارئ السورة مستقل عن قارئ الآية، ويُحفظ لكل مستخدم.
- الملفات التي تتجاوز حد تيليجرام (20 م.ب) تُرسل كرابط مباشر مع زر تشغيل، بدل أن يفشل الإرسال.

**تجربة الاستخدام**
- محفوظات: حفظ أي آية والعودة إليها، مع حذف بضغطة.
- متابعة القراءة: زر و`/continue` يعيدانك إلى آخر آية عرضتها.
- `/settings` مركز واحد لقارئ الآية وقارئ السورة والتفسير.
- أزرار نسخ الآية ومشاركتها في أي محادثة (الوضع المضمّن).
- دعم مواضيع المجموعات (Forum Topics): الردود تُرسل داخل الموضوع نفسه.
- روابط بدء عميقة: `t.me/bot?start=2:255` أو `?start=الكهف`.
- `/setup` يسجّل أوامر البوت ووصفه في واجهة تيليجرام.
- الوضع المضمّن: `@اسم_بوتك الكهف 10` في أي محادثة.

## كيف يعمل

```
tgcloud/
├─ handlers/          معالج لكل نوع تحديث (رسالة، زر، استعلام مضمّن)
├─ lib/               البيانات والواجهات والراوتر والتفضيلات والصوت
└─ schema.js          جدولا users و bookmarks في قاعدة SQLite المدمجة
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
pkg install -y nodejs git gh npm

node -v          # يجب أن يكون 18 أو أحدث
npm -v           # إن لم يظهر، أعد تثبيت npm

# المصادقة على GitHub: المستودع خاص، وكلمة السر لم تعد مقبولة
gh auth login            # GitHub.com ← HTTPS ← Login with a web browser أو الصق PAT
gh auth setup-git

gh repo clone QMR7S/Gquranai ~/Gquranai
cd ~/Gquranai
npm install
npx --no-install tgcloud --version   # يجب أن يظهر 0.2.x
```

بدون `gh` استخدم توكن GitHub شخصيًا (PAT) في الاستنساخ مباشرة:

```bash
git clone https://<TOKEN>@github.com/QMR7S/Gquranai.git ~/Gquranai
git config --global credential.helper store
```

مهم: نفّذ أوامر `tgcloud` من داخل مجلد المشروع وبالنسخة المحلية `npx --no-install tgcloud`، وإلا فقد يحمّل npx حزمة أخرى باسم `tgcloud`.

### ربط البوت بالمنصة (مرة واحدة)

```bash
cd ~/Gquranai
npx --no-install tgcloud login
# الصق CLI Access token من BotFather، ثم Enter
npx --no-install tgcloud status
```

### النشر الأول

```bash
cd ~/Gquranai
npx --no-install tgcloud push          # يرفع المعالجات ويضبط الـwebhook
npx --no-install tgcloud migrate       # ينشئ جدولي users و bookmarks (تفاعلي، وافق على التغييرات)
npx --no-install tgcloud webhook       # تحقق من حالة الـwebhook
```

بعدها افتح البوت وأرسل `/start`، ثم `/setup` لتسجيل الأوامر في واجهة تيليجرام.

**الوضع المضمّن** يحتاج تفعيلًا من BotFather مرة واحدة: `/setinline` ثم اسم البوت. لاستخدام زر المشاركة داخل المجموعات فعّل أيضًا `/setinlinefeedback` إن رغبت.

### النشر بعد كل تعديل

```bash
cd ~/Gquranai
npm test                  # اختبار محلي سريع، بلا شبكة ولا توكن
npx --no-install tgcloud status
npx --no-install tgcloud push
npx --no-install tgcloud webhook sync --drop-pending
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
| `/listen` | الاستماع لآية أو لسورة كاملة |
| `/tafsir 2:255` | تفسير آية |
| `/search الصلاة` | بحث في المصحف |
| `/random` | آية عشوائية |
| `/daily` | آية اليوم |
| `/continue` | متابعة آخر موضع قراءة |
| `/save` | حفظ الآية المعروضة |
| `/bookmarks` | الآيات المحفوظة |
| `/settings` | قارئ الآية وقارئ السورة والتفسير |
| `/reciters` | اختيار قارئ الآية |
| `/setup` | تسجيل الأوامر والوصف في تيليجرام |
| `/help` | المساعدة |
| `/about` | مصادر البيانات |

## إضافة قرّاء

- **قارئ آية آية:** أضف عنصرًا إلى `RECITERS` في `tgcloud/lib/quran.js` بمعرّف القارئ من `api.alquran.cloud/v1/edition?format=audio`.
- **قارئ سورة كاملة:** أضف عنصرًا إلى `SURAH_RECITERS` في `tgcloud/lib/reciters.js`:

```js
{ id: 999, name: "اسم القارئ", server: "https://cdn.mp3quran.net/audio/<slug>/r1/", surahs: null },
```

`surahs: null` تعني 114 سورة، أو ضع أرقام السور المتاحة مثل `"1,2,3"`. الملفات يجب أن تكون باسم `001.mp3` … `114.mp3`.

**بخصوص عبد الرحمن مسعد:** لا وجود له في واجهات mp3quran ولا alquran.cloud ولا quran.com، وتلاواته على مواقع غير رسمية بلا روابط ثابتة قابلة للاعتماد. لم يُضف تجنّبًا لروابط تتعطل. عند توفر سيرفر مباشر له، أضفه بسطر واحد كما أعلاه.

## قيود المنصة التي تؤثر على التصميم

- لا حزم npm ولا نظام ملفات وقت التشغيل، ولا شبكة إلا عبر `fetch` من `sdk`.
- التخزين المؤقت لاستجابات الواجهة في الذاكرة، وقد يبدأ فارغًا عند كل نسخة جديدة من الـisolate؛ هذا مقصود ولا يؤثر على الصحة.
- تفضيلات المستخدمين وحالة القراءة في قاعدة SQLite المدمجة، وتحتاج `npx tgcloud migrate` بعد نشر `schema.js`.
- تيليجرام لا يجلب من رابط ملفًا أكبر من 20 م.ب؛ لذلك تُرسل السور الطويلة (مثل البقرة) كرابط مباشر مع زر تشغيل، ويُقاس الحجم بطلب `HEAD` قبل الإرسال.
- لا مفاتيح أجنبية في قاعدة البيانات.
- إن أضفت معالجًا لنوع تحديث جديد، نشرُه يضيفه تلقائيًا إلى `allowed_updates`.

## الأمان

- لا يوجد توكن بوت في الكود أصلًا: المنصة تتصل بـBot API نيابة عنك.
- لا تُرسل CLI Access token في محادثة أو لقطة شاشة. إن انكشف، ولّد واحدًا جديدًا من BotFather.
- `.tgcloud/` و`node_modules/` مستثناة في `.gitignore`.
- إن سبق أن نشرت توكن البوت في مكان عام، أرسل `/revoke` إلى BotFather.

## المصادر

- النص القرآني وتلاوات الآيات والتفاسير من [Al Quran Cloud](https://alquran.cloud) عبر `api.alquran.cloud`، والمصحف العثماني `quran-uthmani`، والبحث على `quran-simple`.
- تلاوات السور الكاملة من [MP3Quran](https://mp3quran.net) عبر `cdn.mp3quran.net`، وقائمة القرّاء مأخوذة من `mp3quran.net/api/v3/reciters`.
- منصة الاستضافة: [Telegram Serverless](https://core.telegram.org/bots/serverless).

تحقّق دائمًا من الآيات في مصحف مطبوع معتمد قبل الاعتماد عليها في الحفظ أو النشر.

## الترخيص

MIT
