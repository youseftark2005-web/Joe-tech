// إعدادات Supabase
// الرابط يكون من غير /rest/v1/ في الآخر
// المفتاح "publishable" آمن في المتصفح طالما RLS مفعّل (شوف supabase/schema.sql)
// ممنوع تحط هنا المفتاح السري (secret / service_role)
const SUPABASE_URL = 'https://wdtrmganassusghrafyw.supabase.co';
const SUPABASE_KEY = 'sb_publishable_3tyjGYBLedvifflWTh073Q_V2Fmsa1-';
// نسخة جوجل بلاي بتتبني بـ true: من غير أسعار ولا دفع جوه التطبيق (شروط المتجر)
const STORE_APP = false;
const OCR_OPTIONS = {};
const SITE = STORE_APP ? 'https://youseftark2005-web.github.io/Joe-tech/' : location.origin + location.pathname;
if (STORE_APP) document.documentElement.classList.add('store');
// صفحة متابعة العميل على عنوان محايد (نفس ملفات t.html). رقم الجهاز السري بييجي بعد الـ #
const TRACK_PAGE = 'https://gehazak-feen.github.io/#';
