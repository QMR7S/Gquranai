# AGENTS.md

دليل مختصر للمساعدين البرمجيين (وللبشر) الذين يعملون في هذا المشروع.
المرجع الكامل لواجهة SDK في [docs/tgcloud-sdk.md](docs/tgcloud-sdk.md).

## ما هذا المشروع

بوت تيليجرام للقرآن الكريم يعمل على **Telegram Serverless** (tgcloud). الكود
يعمل داخل V8 isolate على بنية تيليجرام، ولا يوجد سيرفر ولا `node_modules` وقت
التشغيل. الأداة `tgcloud` تزامن المشروع المحلي مع بيئة البوت السحابية.

## البنية

| المسار | الوظيفة |
| --- | --- |
| `tgcloud/schema.js` | جداول قاعدة البيانات، تصديرات مسماة |
| `tgcloud/lib/` | الوحدات المشتركة (البيانات، الواجهات، الراوتر) |
| `tgcloud/handlers/` | معالجات التحديثات، مستوى واحد فقط، الاسم = نوع التحديث |
| `tgcloud.jsonc` | إعدادات المشروع |
| `docs/` | مراجع محلية لا تُنشر |
| `test/` | اختبار محلي يبدّل `sdk` ببديل |

## القواعد التي تُخطئ فيها عادة

- استيراد وحدات المشروع بمسار نسبي **مع `.js`**: `from "../lib/quran.js"`.
- استيراد SDK بالاسم فقط: `from "sdk"` أو `from "sdk/db"`.
- لا حزم npm، لا نظام ملفات، لا شبكة إلا عبر `fetch` من `sdk`.
- `export default` في المعالج يستقبل **حمولة التحديث**: `handlers/message` تأخذ
  كائن `Message`، و`handlers/callback_query` تأخذ `CallbackQuery`.
- كل استعلام في قاعدة البيانات غير متزامن، ولا مفاتيح أجنبية.

## النشر

```sh
npx tgcloud status
npx tgcloud push
npx tgcloud migrate        # بعد أي تغيير في schema.js
npx tgcloud webhook sync   # إن انحرف الـwebhook
npx tgcloud run handlers/message '{ chat: { id: 123 }, text: "2:255" }'
```

`push` لا يطبّق تغييرات قاعدة البيانات أبدًا. الـwebhook يُدار تلقائيًا من
ملفات `handlers/` عند النشر.
