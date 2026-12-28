// ---------- كشف Panic ----------
// المساعد بيقرا صورة الـ panic-full (شوف «مساعد الـ Panic» تحت)، ولو مش متاح بتتقرا على الجهاز نفسه
// المصادر: iFixit (iPhone SMC Panic Assert)، nopowerfix، irepairrimini، checkpanicfull، vccboardrepairs. مش من أبل، فالنتيجة ترشيح مش حكم نهائي
const OCR_LIB = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
const OCR_HASH = 'sha256-qOKZGNCYsrBuEBK9rv+0rsBEXF1WVHCQI+C9H0QqgOg=';

const iphoneIds = {
  '8,1': 'iPhone 6s', '8,2': 'iPhone 6s Plus', '8,4': 'iPhone SE 1', '9,1': 'iPhone 7', '9,3': 'iPhone 7', '9,2': 'iPhone 7 Plus', '9,4': 'iPhone 7 Plus',
  '10,1': 'iPhone 8', '10,4': 'iPhone 8', '10,2': 'iPhone 8 Plus', '10,5': 'iPhone 8 Plus', '10,3': 'iPhone X', '10,6': 'iPhone X',
  '11,2': 'iPhone XS', '11,4': 'iPhone XS Max', '11,6': 'iPhone XS Max', '11,8': 'iPhone XR', '12,1': 'iPhone 11', '12,3': 'iPhone 11 Pro', '12,5': 'iPhone 11 Pro Max', '12,8': 'iPhone SE 2',
  '13,1': 'iPhone 12 mini', '13,2': 'iPhone 12', '13,3': 'iPhone 12 Pro', '13,4': 'iPhone 12 Pro Max',
  '14,4': 'iPhone 13 mini', '14,5': 'iPhone 13', '14,2': 'iPhone 13 Pro', '14,3': 'iPhone 13 Pro Max', '14,6': 'iPhone SE 3',
  '14,7': 'iPhone 14', '14,8': 'iPhone 14 Plus', '15,2': 'iPhone 14 Pro', '15,3': 'iPhone 14 Pro Max',
  '15,4': 'iPhone 15', '15,5': 'iPhone 15 Plus', '16,1': 'iPhone 15 Pro', '16,2': 'iPhone 15 Pro Max',
  '17,3': 'iPhone 16', '17,4': 'iPhone 16 Plus', '17,1': 'iPhone 16 Pro', '17,2': 'iPhone 16 Pro Max', '17,5': 'iPhone 16e',
  '18,3': 'iPhone 17', '18,1': 'iPhone 17 Pro', '18,2': 'iPhone 17 Pro Max', '18,4': 'iPhone Air'
};

// خطة الشغل لكل عطل: يجرّب إيه، يكشف على إيه، الحل، وقطع الغيار اللي يحضّرها للتجربة
const plan = (test, check, fix, parts) => ({ test, check, fix, parts });
const watch = 'سيب الجهاز شغال 10 دقايق بعد كل تجربة، عطل الحساس غالبًا بيعيد التشغيل كل 3 دقايق تقريبًا';

// القطع: [الاسم, خطة الشغل]
const panicParts = {
  port: ['فلاتة الشحن', plan(
    ['افصل فلاتة الشحن وركّبها تاني كويس', 'ركّب فلاتة سليمة مجرّبة من غير ما تثبّتها', watch],
    ['سوكت الفلاتة على البوردة: سنّة مكسورة أو صدأ', 'أثر مياه أو قطع في الفلاتة نفسها', 'قياس دايود على سوكت الفلاتة وقارنه ببوردة سليمة'],
    ['لو ثبت بالفلاتة السليمة: غيّر فلاتة الشحن', 'لو السوكت متضرر: نضّفه أو غيّره', 'لو مفيش فرق: صلّح خط الحساس على البوردة'],
    ['فلاتة شحن لنفس الموديل، أصلي أو خلع فيها الحساس. التقليد ممكن يكون من غيره'])],
  front: ['فلاتة السينسور الأمامي (حساس المكالمة)', plan(
    ['افصل فلاتة السينسور الأمامي وركّبها تاني كويس', 'ركّب فلاتة سليمة للتجربة', watch],
    ['قطع أو تنية في الفلاتة، خصوصًا لو الشاشة اتغيّرت قبل كده', 'أثر مياه عند السماعة اللي فوق', 'سوكت الفلاتة على البوردة وقياس دايود عليه'],
    ['لو ثبت بالفلاتة السليمة: صلّح الفلاتة الأصلية أو انقل أجزاءها الأصلية', 'لو هتغيّرها: عرّف العميل إن True Tone أو Face ID ممكن يقفوا', 'لو مفيش فرق: صلّح الخط على البوردة'],
    ['فلاتة سينسور أمامي لنفس الموديل'])],
  power: ['فلاتة زرار الباور (وفيها الفلاش والمايك الخلفي)', plan(
    ['افصل فلاتة الباور وركّبها تاني كويس', 'ركّب فلاتة سليمة للتجربة', 'جرّب الزرار والفلاش والمايك الخلفي', watch],
    ['قطع أو تنية في الفلاتة، خصوصًا بعد تغيير الضهر', 'أثر مياه حوالين الكاميرا والفلاش', 'سوكت الفلاتة على البوردة وقياس دايود عليه'],
    ['لو ثبت بالفلاتة السليمة: غيّر فلاتة الباور', 'لو مفيش فرق: صلّح السوكت أو الخط على البوردة'],
    ['فلاتة باور وفلاش لنفس الموديل'])],
  coil: ['فلاتة الشحن اللاسلكي (في الضهر)', plan(
    ['اسأل العميل لو الضهر اتغيّر قبل كده', 'افصل فلاتة الشحن اللاسلكي وركّبها تاني كويس', 'ركّب ملف شحن لاسلكي أصلي للتجربة', watch],
    ['قطع في فلاتة الملف، خصوصًا بعد تغيير الضهر', 'سوكت الملف على البوردة وقياس دايود عليه'],
    ['لو الملف الأصلي موجود: رجّعه أو صلّح فلاتته', 'لو هتغيّره: لازم أصلي، الحساس مرتبط بالجهاز والتقليد ممكن يطلّع نفس الخطأ', 'لو مفيش فرق: صلّح الخط على البوردة'],
    ['ملف شحن لاسلكي أصلي لنفس الموديل، أو ضهر أصلي بالملف'])],
  battery: ['البطارية أو سوكت البطارية', plan(
    ['افصل البطارية ونضّف السوكت وركّبها تاني', 'ركّب بطارية سليمة للتجربة', 'شوف صحة البطارية بتظهر في الإعدادات ولا لأ', watch],
    ['انتفاخ أو صدأ على سوكت البطارية. لو منفوخة ماتضغطش عليها وغيّرها', 'سوكت البطارية على البوردة: سنّة مكسورة', 'خط بيانات البطارية على البوردة'],
    ['لو ثبت بالبطارية السليمة: غيّر البطارية', 'لو السوكت متضرر: غيّر السوكت', 'لو مفيش فرق: صلّح خط البيانات على البوردة'],
    ['بطارية سليمة لنفس الموديل', 'سوكت بطارية للبوردة لو القديم متضرر'])],
  board: ['البوردة: فصل بين الطبقتين (الساندوتش)', plan(
    ['اسأل عن وقعة أو خبطة قديمة', 'جرّب الشبكة والجيروسكوب', 'لو ضغطة خفيفة على البوردة بتغيّر حالة الجهاز، ده بيقوّي احتمال الفصل'],
    ['تعويج في البوردة أو الفريم', 'أثر شغل بوردة قديم', 'النقط بين الطبقتين بعد الفصل'],
    ['فصل الطبقتين وريبولنج وتركيبهم تاني', 'صلّح أي نقطة مخلوعة قبل التركيب'],
    ['استنسل ريبولنج لنفس الموديل', 'قصدير وفلاكس'])]
};

// كود sensor array لكل موديل. نفس الرقم معناه بيختلف من موديل للتاني
const smcGroups = [
  [/^iPhone 13( Pro| Pro Max)?$/, { 0x800: 'port', 0x1000: 'front', 0x4000: 'battery' }],
  [/^iPhone 13 mini$/, { 0x400: 'board', 0x800: 'port', 0x1000: 'front', 0x4000: 'battery' }],
  [/^iPhone 14( Plus)?$/, { 0x100000: 'port', 0x200000: 'front', 0x400000: 'coil' }, { 0x500000: 'المصادر مختلفة في الكود ده: بعضها بيقول البطارية، وبعضها بيقول فلاتة الشحن والشحن اللاسلكي مع بعض. جرّب البطارية الأول.' }],
  [/^iPhone 14 Pro( Max)?$/, { 0x41: 'battery', 0x20000: 'board', 0x40000: 'port', 0x80000: 'front', 0x100000: 'power' }],
  [/^iPhone 15( Plus)?$/, { 0xa1: 'battery', 0x80000: 'port', 0x100000: 'front', 0x200000: 'coil' }],
  [/^iPhone 15 Pro( Max)?$/, { 0xa1: 'battery', 0x300000: 'port', 0x100000: 'port', 0x200000: 'front', 0x400000: 'coil' }, { 0x200000: 'المصادر مختلفة في الكود ده على 15 Pro، فاتأكد بفلاتة سليمة قبل ما تغيّر.' }],
  [/^iPhone 16( Plus)?$/, { 0xa9: 'battery', 0x80000: 'port', 0x180000: 'port', 0x200000: 'coil', 0x380000: 'board' }],
  [/^iPhone 16 Pro( Max)?$/, { 0x300000: 'port' }],
  [/^iPhone 17 Pro( Max)?$/, { 0x600000: 'port', 0x800000: 'coil' }],
  [/^iPhone Air$/, { 0x3800000: 'port', 0x2000000: 'coil' }]
];

const soft = plan(
  ['خد نسخة من البيانات', 'حدّث السوفت وير', 'اعمل Restore وجرّب الجهاز فاضي قبل ما ترجّع النسخة'],
  ['المساحة الفاضية في الجهاز', 'آخر تطبيق أو تحديث نزل قبل المشكلة', 'لو رجع بعد الـ Restore: افصل الفلاتات واحدة واحدة'],
  ['لو ثبت بعد الـ Restore: المشكلة كانت سوفت وير', 'لو رجع: اتعامل معاه كعطل بوردة، وهات panic جديد'],
  ['مفيش قطع دلوقتي', 'كابل سليم وكمبيوتر للـ Restore']);
const nand = plan(
  ['خد نسخة من البيانات فورًا قبل أي تجربة', 'جرّب Restore واكتب رقم الخطأ لو وقف', 'اتأكد إن المساحة بتظهر صح في الإعدادات'],
  ['فولتات تغذية الـ NAND وقارنها ببوردة سليمة', 'شورت أو سخونية حوالين الـ NAND', 'أثر مياه أو وقعة أو شغل بوردة قديم'],
  ['لو التغذية ناقصة: صلّح خط الباور الأول', 'لو اللحام ضعيف: ريبولنج للـ NAND', 'لو الـ NAND تالفة: تغييرها ونقل بيانات الجهاز ليها'],
  ['NAND متوافقة', 'مبرمجة NAND', 'استنسل وقصدير']);
const sep = plan(
  ['خد نسخة من البيانات لو الجهاز لسه بيفتح', 'جرّب Face ID أو البصمة', 'جرّب تحديث من غير مسح'],
  ['أثر وقعة أو شغل بوردة قديم حوالين الـ CPU', 'الـ EEPROM الخاص بالـ SEP وخطوطه', 'لحام الـ CPU'],
  ['صلّح خطوط الـ EEPROM أو لحامه', 'ريبولنج للـ CPU لو اللحام هو السبب', 'الـ CPU والـ EEPROM مرتبطين ببعض، ماتبدّلش واحد لوحده'],
  ['أدوات ريبولنج للـ CPU', 'مفيش قطعة جاهزة للتجربة، ده شغل بوردة']);
const cpu = plan(
  ['خد نسخة من البيانات لو الجهاز بيفتح', 'جرّب Restore علشان تستبعد السوفت وير', 'راقب هل بيعيد مع السخونية أو الضغط'],
  ['تعويج أو وقعة قديمة', 'لحام الـ CPU والرام', 'فولتات الـ CPU وأي شورت عليها'],
  ['صلّح خط الباور لو فيه شورت', 'ريبولنج للـ CPU والرام لو اللحام ضعيف'],
  ['استنسل CPU لنفس الموديل', 'قصدير وفلاكس']);
const wifi = plan(
  ['اقفل الواي فاي والبلوتوث وشوف الجهاز هيثبت ولا لأ', 'اتأكد إن عنوان الواي فاي ظاهر في الإعدادات', 'جرّب إعادة ضبط الشبكة'],
  ['سوكت وفلاتة الأنتنا', 'شورت أو سخونية على IC الواي فاي', 'فولتات تغذية الـ IC'],
  ['لو الـ IC عليه شورت أو مش مقروء: غيّره', 'لو اللحام ضعيف: ريبولنج للـ IC'],
  ['فلاتة أنتنا الواي فاي للتجربة', 'IC واي فاي لنفس الموديل']);
const charge = plan(
  ['جرّب شاحن وكابل سليمين', 'ركّب فلاتة شحن سليمة', 'قيس سحب الأمبير وقت الشحن'],
  ['سوكت فلاتة الشحن على البوردة', 'أثر مياه أو سخونية حوالين IC الشحن', 'فولتات IC الشحن'],
  ['لو ثبت بالفلاتة السليمة: غيّرها', 'لو لأ: غيّر IC الشحن أو صلّح خطه'],
  ['فلاتة شحن لنفس الموديل', 'IC شحن لنفس الموديل']);

// [الكلام اللي في الـ panic, العنوان, القطعة, خطة الشغل]. الأدق الأول
const panicRules = [
  [['AOP PANIC', 'PressureController'], 'حساس الضغط (البارومتر)', 'فلاتة الشحن', panicParts.port[1]],
  [['AOP PANIC', 'prox'], 'حساس المكالمة', panicParts.front[0], panicParts.front[1]],
  [['AOP', 'NMI POWER'], 'فلاتة الباور أو الكاميرا الأمامية', 'فلاتة زرار الباور، وبعدها الكاميرا الأمامية', plan(
    ['افصل فلاتة الباور وجرّب الجهاز من غيرها', 'رجّعها وافصل الكاميرا الأمامية وجرّب', 'اللي الجهاز يثبت من غيرها هي العطل'],
    ['قطع أو مياه في فلاتة الباور', 'سوكت الكاميرا الأمامية'],
    ['غيّر القطعة اللي وقفت المشكلة', 'لو الكاميرا الأمامية: Face ID مرتبط بالأصلية، فصلّحها لو ينفع'],
    ['فلاتة باور لنفس الموديل', 'كاميرا أمامية للتجربة بس'])],
  [['Bosch'], 'اتصال الحساسات على فلاتة الشحن', 'فلاتة الشحن', panicParts.port[1]],
  [['No pulse'], 'موتور الهزاز (Taptic Engine)', 'الهزاز وسوكته، وبعده IC الصوت', plan(
    ['افصل الهزاز وجرّب الجهاز من غيره', 'ركّب هزاز سليم', 'جرّب الصوت والمايك'],
    ['صدأ على سوكت الهزاز', 'فلاتة الشحن لو الهزاز بيوصل عن طريقها', 'IC الصوت وخطوطه'],
    ['لو ثبت من غير الهزاز: غيّر الهزاز', 'لو مفيش فرق: صلّح السوكت أو IC الصوت'],
    ['هزاز (Taptic Engine) لنفس الموديل', 'فلاتة شحن للتجربة'])],
  [['AOP DATA ABORT'], 'البوردة: المعالج أو الرام', 'لحام الـ CPU أو الرام', cpu],
  [['AOP PANIC'], 'حساس من الحساسات أو فلاتته', 'السينسور الأمامي أو فلاتة الشحن أو الهزاز أو الصوت', plan(
    ['افصل فلاتة السينسور الأمامي وجرّب', 'بعدها جرّب فلاتة شحن سليمة', 'بعدها افصل الهزاز', 'اللي الجهاز يثبت من غيرها هي العطل'],
    ['أثر مياه على كل السوكتات', 'قطع في الفلاتات', 'لو مفيش فرق: خطوط الحساسات على البوردة'],
    ['غيّر القطعة اللي وقفت المشكلة', 'لو مفيش قطعة فرقت: شغل بوردة'],
    ['فلاتة شحن', 'فلاتة سينسور أمامي', 'هزاز'])],
  [['ANS2'], 'الذاكرة (NAND)', 'الـ NAND أو خطوطها على البوردة', nand],
  [['nvme'], 'الذاكرة (NAND)', 'الـ NAND أو خطوطها على البوردة', nand],
  [['apcie', 's3e'], 'الذاكرة (NAND)', 'الـ NAND أو خطوطها على البوردة', nand],
  [['SEP ROM'], 'Secure Enclave (الـ SEP)', 'المعالج أو الـ EEPROM على البوردة', sep],
  [['SEP PANIC'], 'Secure Enclave (الـ SEP)', 'المعالج أو الـ EEPROM على البوردة', sep],
  [['sks request timeout'], 'Secure Enclave (الـ SEP)', 'المعالج أو الـ EEPROM على البوردة', sep],
  [['AppleSocHot'], 'سخونية المعالج', 'خط باور الـ CPU، وبعده الواي فاي أو الصوت', cpu],
  [['AppleBCMWLAN'], 'الواي فاي والبلوتوث', 'IC الواي فاي على البوردة', wifi],
  [['apcie', 'wlan'], 'الواي فاي والبلوتوث', 'IC الواي فاي على البوردة', wifi],
  [['baseband'], 'الشبكة (Baseband)', 'IC الشبكة على البوردة', plan(
    ['شغّل وضع الطيران وشيل الشريحة وشوف الجهاز هيثبت ولا لأ', 'اتأكد إن Modem Firmware والـ IMEI ظاهرين في الإعدادات', 'جرّب شريحة تانية'],
    ['فصل بين طبقتين البوردة في الموديلات الساندوتش', 'تغذية IC الشبكة', 'وقعة أو شغل بوردة قديم'],
    ['لو فيه فصل: ريبولنج للطبقتين', 'لو التغذية ناقصة: صلّح خط الباور', 'IC الشبكة مرتبط بالبوردة، ماتبدّلوش من جهاز تاني لوحده'],
    ['استنسل ريبولنج لنفس الموديل', 'فلاتات أنتنا للتجربة'])],
  [['dart-disp0'], 'الكاميرا الخلفية', 'الكاميرا الخلفية أو سوكتها', plan(
    ['افصل الكاميرا الخلفية وجرّب الجهاز من غيرها', 'ركّب كاميرا سليمة', 'جرّب التصوير بكل العدسات'],
    ['سوكت الكاميرا: صدأ أو سنّة مكسورة', 'أثر مياه أو خبطة على الكاميرا'],
    ['لو ثبت من غيرها: غيّر الكاميرا', 'لو مفيش فرق: صلّح السوكت أو الخط على البوردة'],
    ['كاميرا خلفية لنفس الموديل'])],
  [['tristar'], 'دايرة الشحن', 'IC الشحن (Tristar / Hydra)', charge],
  [['hydra'], 'دايرة الشحن', 'IC الشحن (Tristar / Hydra)', charge],
  [['Sleepwake hang'], 'IC الصوت أو باور الـ CPU', 'IC الصوت، وبعده باور الـ CPU', plan(
    ['جرّب التسجيل والسماعة ومكالمة بالسبيكر', 'لاحظ لو علامة السبيكر رمادي في المكالمة', 'افصل فلاتة الشحن والهزاز وجرّب'],
    ['لحام IC الصوت والنقط اللي تحته', 'فولتات IC الصوت والـ CPU'],
    ['ريبولنج أو تغيير IC الصوت', 'لو الصوت سليم: صلّح خط باور الـ CPU'],
    ['IC صوت لنفس الموديل', 'فلاتة شحن للتجربة'])],
  [['Kernel data abort'], 'سوفت وير أو منطقة المعالج', 'السوفت وير الأول، وبعده IC الشحن والـ CPU', soft],
  [['Undefined kernel instruction'], 'سوفت وير أو الرام', 'السوفت وير الأول، وبعده الرام أو الذاكرة', soft],
  [['Kernel instruction fetch abort'], 'المعالج', 'الـ CPU على البوردة', cpu]
];

// بيوحّد الحروف اللي القراءة من الصورة بتلخبط فيها (O و 0، l و 1، B و 8، S و 5)
const fold = text => String(text).toLowerCase().replace(/[^a-z0-9|]/g, '').replace(/o/g, '0').replace(/[il|]/g, '1').replace(/b/g, '8').replace(/s/g, '5');

// أول قيمة مش صفر في sensor array (بتتكتب عشري أو hex)
function sensorCodes(raw) {
  const text = raw.replace(/\\n/g, ' ').replace(/([SF5])\s*[.,]?\s*(sensor\s*array)/gi, ' # $2').replace(/[\r\n]+/g, '')
    .replace(/[Oo][xX×](?=[0-9a-fOo])/g, '0x');
  const token = '(?:0\\s?[xX]\\s?[0-9a-fOo]+|[0-9Oo]+)';
  const list = new RegExp(`sensor\\s*array\\s*[0-9OoIl]\\s*[-–—~]?\\s*[0-9OoIl]\\s*[il1]s\\s*(${token}(?:\\s*[,.]\\s*${token})+)`, 'gi');
  for (const m of text.matchAll(list)) {
    // الحروف الكبيرة بتبقى بداية كلمة تانية، مش جزء من الرقم
    const values = m[1].split(/\s*[,.]\s*/).map(v => v.replace(/\s/g, '').replace(/[Oo]/g, '0')).map(v => /^0x/i.test(v) ? parseInt((v.slice(2).match(/^[0-9a-f]+/) || ['0'])[0], 16) : parseInt(v, 10));
    const found = values.filter(v => v > 0);
    if (found.length) return found;
  }
  return [];
}

function analyzePanic(raw, chosenModel = '') {
  const one = v => +v.replace(/[lI|i!\]]/g, '1').replace(/[Oo]/g, '0').replace(/[Ss]/g, '5');
  const idMatch = raw.match(/[il1I|]Phone\s*([\dlI|i!\]OoSs]{1,3})\s*[,.]\s*([\dlI|i!\]Ss])(?![\dA-Za-z])/i);
  const model = chosenModel || (idMatch && iphoneIds[`${String(one(idMatch[1])).slice(-2)},${one(idMatch[2])}`]) || '';
  // بندوّر في رسالة الـ panic بس، لأن باقي الملف فيه أسماء كل حاجة في الجهاز
  const start = raw.search(/pan[il1]c\s*\(\s*cpu/i);
  let scope = start >= 0 ? raw.slice(start, start + 1600) : raw.slice(0, 4000);
  const end = scope.search(/Debugger\s*message/i);
  if (end > 40) scope = scope.slice(0, end);
  const flat = fold(scope), has = words => words.every(w => flat.includes(fold(w)));
  const out = { model, known: false, notes: [], results: [] };
  const add = (title, part, steps, seen, note = '', key = '') => {
    if (!out.results.some(r => r.title === title)) out.results.push({ title, part, steps, seen, note, key });
  };
  const addPart = (key, seen, note) => add(panicParts[key][0], '', panicParts[key][1], seen, note, key);

  // 1) حساس مش مقروء بالاسم
  const at = flat.indexOf(fold('Missing sensor'));
  if (at >= 0) {
    const near = flat.slice(at + fold('Missing sensor').length, at + 90).split(fold('service'))[0];
    const names = [['mic1', 'port'], ['prs0', 'port'], ['mic2', 'power'], ['TG0B', 'battery'], ['TG0V', 'battery'], ['TB0T', 'battery'], ['TB0V', 'battery']];
    const seen = {};
    names.forEach(([name, part]) => { if (near.includes(fold(name))) (seen[part] = seen[part] || []).push(name); });
    Object.entries(seen).forEach(([part, list]) => addPart(part, `Missing sensor: ${list.join(', ')}`,
      part === 'battery' && /11 Pro/.test(model) ? 'على 11 Pro و 11 Pro Max جرّب فلاتة الشحن كمان.' : ''));
    if (!Object.keys(seen).length) out.notes.push('فيه حساس مش بيرد، بس اسمه مش واضح. صوّر سطر Missing sensor من قريب.');
  }

  // 2) كود SMC
  const codes = sensorCodes(scope);
  if (codes.length) {
    const group = smcGroups.find(([test]) => test.test(model));
    codes.forEach(code => {
      const hex = '0x' + code.toString(16), seen = `sensor array: ${hex} (${code})`;
      if (!model) return out.notes.push(`اتقرا الكود ${hex}، بس معناه بيختلف حسب الموديل. اختار الموديل من فوق.`);
      if (!group) return out.notes.push(`اتقرا الكود ${hex}، ومفيش عندي جدول مؤكد لموديل ${model}.`);
      const [, table, special = {}] = group;
      if (special[code] && !table[code]) return add('كود محتاج تأكيد', special[code], panicParts.battery[1], seen);
      // الكود ممكن يكون مجموع أكتر من قطعة، فبنفكّه
      let rest = code;
      const bits = n => n.toString(2).replace(/0/g, '').length;
      Object.keys(table).map(Number).sort((x, y) => bits(y) - bits(x)).forEach(value => {
        if ((rest & value) === value && (value !== 0x41 && value !== 0xa1 && value !== 0xa9 || rest === value)) {
          rest -= value;
          addPart(table[value], seen, special[value] || '');
        }
      });
      if (rest === code) out.notes.push(`الكود ${hex} مش في الجدول لموديل ${model}. راجع الرقم مع الصورة، ممكن يكون اتقرا غلط.`);
      else if (rest) out.notes.push(`فيه جزء من الكود مش معروف (0x${rest.toString(16)}).`);
    });
  } else if (has(['sensor array']) || has(['BSC failure'])) {
    out.notes.push('دي مشكلة حساس (SMC)، بس الكود مش واضح. صوّر سطر sensor array من قريب، أو صلّح النص تحت وحلّل تاني.');
  }

  // 3) باقي الرسايل
  if (!out.results.length) {
    const rule = panicRules.find(([words]) => has(words));
    if (rule) add(rule[1], rule[2], rule[3], rule[0].join(' + '));
  }
  if (!out.results.length && has(['no successful checkins'])) {
    if (has(['thermalmonitord'])) out.notes.push(out.notes.length ? '' : 'thermalmonitord معناها إن فيه حساس مش بيرد. صوّر الجزء اللي فيه Missing sensor علشان أحدد القطعة.');
    else {
      const service = (scope.replace(/\s+/g, ' ').match(/check\s?ins\s*from\s*([\w.]+)/i) || [])[1] || '';
      add('غالبًا سوفت وير', 'خدمة في النظام وقفت، مش قطعة بعينها', soft, `no successful checkins from ${service}`);
    }
  }
  out.notes = out.notes.filter(Boolean);
  out.known = out.results.length > 0;
  out.isPanic = start >= 0 || at >= 0 || codes.length > 0 || out.known || /panic/i.test(raw);
  return out;
}

function planHtml(p) {
  const block = (title, list, tag) => `<b>${title}</b><${tag}>${list.map(s => `<li>${esc(s)}</li>`).join('')}</${tag}>`;
  return block('جرّب بالترتيب', p.test, 'ol') + block('اكشف على', p.check, 'ul') + block('الحل', p.fix, 'ul')
    + `<div class="plan-parts">${block('قطع الغيار اللي تحضّرها للتجربة', p.parts, 'ul')}</div>`;
}

function showPanic(aiPart = '') {
  const raw = $('panicText').value;
  if (!raw.trim()) return panicSay('صوّر الـ panic أو الصق النص الأول.', 'bad');
  const r = analyzePanic(raw, $('panicModel').value);
  if (r.model && !$('panicModel').value) $('panicModel').value = r.model;
  panicSay('');
  // المساعد والجدول لازم يتفقوا على القطعة
  if (aiPart && aiPart !== 'unknown' && r.results.length && r.results.every(x => x.key) && !r.results.some(x => x.key === aiPart)) {
    r.notes.push('المساعد رشّح قطعة مختلفة عن الجدول. قارن الكود بالصورة قبل ما تفك حاجة.');
  }
  const notes = r.notes.map(n => `<p class="panic-note">${esc(n)}</p>`).join('');
  const cards = r.results.map((x, i) => `<article class="card panic-card">
      <small>${i ? 'ومعاه كمان' : 'العطل المحتمل'}</small>
      <h3>${esc(x.title)}</h3>
      ${x.part ? `<p>${esc(x.part)}</p>` : ''}
      ${x.note ? `<p class="panic-note">${esc(x.note)}</p>` : ''}
      ${planHtml(x.steps)}
      <p class="panic-seen">اتقرا من الصورة: <bdi dir="ltr">${esc(x.seen)}</bdi></p>
    </article>`).join('');
  const empty = r.known || r.notes.length ? '' : `<div class="card"><p>${r.isPanic
    ? 'الرسالة دي مش من الأنواع المعروفة عندي. راجع النص تحت، أو صوّر أول الملف من عند panicString.'
    : 'مالقيتش كلام panic في الصورة. صوّر الملف اللي اسمه بيبدأ بـ panic-full، من أول panicString.'}</p></div>`;
  // الشخصية بتطلع فوق النتيجة لما يبقى فيه حل بس
  const solved = r.known || Boolean(aiPart && aiPart !== 'unknown');
  $('panicResult').innerHTML = (r.model ? `<h2 class="sec">نتيجة <bdi>${esc(r.model)}</bdi></h2>` : '<h2 class="sec">النتيجة</h2>')
    + (solved ? '<div id="panicHero" aria-hidden="true"></div>' : '')
    + cards + (notes ? `<div class="card">${notes}</div>` : '') + empty
    + (r.known ? '<p class="panic-foot">دي ترشيحات من تجارب ورش صيانة، مش من أبل. افصل البطارية قبل ما تفك أو تركّب أي فلاتة.</p>' : '');
  if (solved) intro.host.open($('panicHero'));
  $('panicResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function panicSay(text, state = '') {
  $('panicMsg').textContent = text;
  if (text && !state) $('shotStep').textContent = text;
  else shotsDone(); // النتيجة ظهرت أو حصل خطأ
  $('panicMsg').className = `scan-msg ${state}`;
}

// يكبّر الصورة الصغيرة، ويخليها أبيض وأسود، ويقلب الوضع الداكن
async function prepShot(file) {
  const small = await resizeImage(file, 2400);
  const scale = small.width < 1400 ? 2 : 1;
  const canvas = document.createElement('canvas');
  canvas.width = small.width * scale;
  canvas.height = small.height * scale;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height), d = image.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] = d[i + 1] = d[i + 2] = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  if (sum / (d.length / 4) < 115) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
  ctx.putImageData(image, 0, 0);
  return canvas;
}

let ocrWorker = null;
async function getOcr() {
  if (ocrWorker) return ocrWorker;
  await loadScript(OCR_LIB, () => window.Tesseract, OCR_HASH);
  const worker = await Tesseract.createWorker('eng', 1, OCR_OPTIONS);
  await worker.setParameters({ tessedit_pageseg_mode: '6' });
  return ocrWorker = worker;
}
async function readShots(files) {
  $('panicResult').innerHTML = '';
  $('panicModel').value = '';
  panicSay('بنجهّز القراءة... أول مرة بتاخد وقت أطول شوية.');
  try {
    await getOcr();
  } catch (e) {
    return panicSay(window.claude ? 'المساعد مافتحش هنا. اقفل الصفحة وافتحها تاني ودوس سماح، أو الصق نص الـ panic تحت.' : navigator.onLine ? 'قراءة الصور مش متاحة في النسخة دي، والنت عندك شغال. افتح صفحة JOE Tech اللي فيها المساعد، أو الصق نص الـ panic تحت.' : 'مفيش إنترنت دلوقتي. اتأكد من النت، أو الصق النص تحت.', 'bad');
  }
  const pages = [];
  try {
    for (const [i, file] of files.entries()) {
      panicSay(files.length > 1 ? `بنقرا صورة ${i + 1} من ${files.length}...` : 'بنقرا الصورة...');
      pages.push((await ocrWorker.recognize(await prepShot(file))).data.text);
    }
  } catch (e) {
    return panicSay('الصورة ماتقرتش. جرّب صورة أوضح، أو سكرين شوت من الجهاز.', 'bad');
  }
  $('panicText').value = pages.join('\n');
  showPanic();
}
