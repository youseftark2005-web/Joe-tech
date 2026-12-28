# JOE Tech

موقع لفنيين صيانة أجهزة أبل: تسجيل الأجهزة، كشف Panic، كشف جهاز، متجر قطع غيار، وطلبات للمتخصص.

- `index.html` الصفحة، و`css/style.css` الشكل، و`js/` الكود (كل قسم في ملف)، و`img/` صور الأيفون.
- `js/config.js` فيه رابط Supabase والمفتاح العام. ممنوع أي مفتاح سري يتحط هنا.
- `supabase/schema.sql` قاعدة البيانات كاملة، ومعاها خطوة تحديد صاحب التطبيق.
- `supabase/functions/store-order` بيبعت طلبات المتجر لصاحب التطبيق على Telegram أو واتساب.
- `supabase/functions/panic-ai` مساعد الـ Panic (محتاج `ANTHROPIC_API_KEY`). من غيره الصورة بتتقرا على الجهاز وتتحلل من الجدول.

المفاتيح السرية مكانها Supabase > Edge Functions > Secrets.
