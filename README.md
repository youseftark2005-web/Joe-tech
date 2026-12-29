# JOE Tech

موقع لفنيين صيانة أجهزة أبل: تسجيل الأجهزة، كشف Panic، كشف جهاز، ومتجر قطع غيار.

- `index.html` الصفحة، و`css/style.css` الشكل، و`js/` الكود (كل قسم في ملف)، و`img/` صور الأيفون، و`img/real/` الصور الواقعية لكل الأجهزة (`js/real-photos.js`).
- `js/config.js` فيه رابط Supabase والمفتاح العام. ممنوع أي مفتاح سري يتحط هنا.
- `supabase/schema.sql` قاعدة البيانات كاملة، ومعاها خطوة تحديد صاحب التطبيق.
- `supabase/functions/panic-ai` مساعد الـ Panic (محتاج `ANTHROPIC_API_KEY`). من غيره الصورة بتتقرا على الجهاز وتتحلل من الجدول.

- `supabase/functions/new-tech` إشعار لصاحب التطبيق بكل فني جديد (`verify_jwt` مقفول، ومفاتيحه في جدول `push_config`).

المفاتيح السرية مكانها Supabase > Edge Functions > Secrets.

## التنزيل على الموبايل

التطبيق بيتنزّل من الرابط بتاعه على أيفون (Safari ← مشاركة ← إضافة إلى الشاشة الرئيسية) وأندرويد (زرار «نزّل التطبيق»).
ملفاته: `manifest.webmanifest` و`sw.js` و`js/install.js` و`icons/`.
