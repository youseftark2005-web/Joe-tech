// الأجهزة وأنواع الصيانة: عدّل أو ضيف موديلات من هنا
const iphones = [
  'iPhone 6', 'iPhone 6 Plus', 'iPhone 6s', 'iPhone 6s Plus', 'iPhone SE 1',
  'iPhone 7', 'iPhone 7 Plus', 'iPhone 8', 'iPhone 8 Plus',
  'iPhone X', 'iPhone XR', 'iPhone XS', 'iPhone XS Max',
  'iPhone 11', 'iPhone 11 Pro', 'iPhone 11 Pro Max', 'iPhone SE 2',
  'iPhone 12 mini', 'iPhone 12', 'iPhone 12 Pro', 'iPhone 12 Pro Max',
  'iPhone 13 mini', 'iPhone 13', 'iPhone 13 Pro', 'iPhone 13 Pro Max', 'iPhone SE 3',
  'iPhone 14', 'iPhone 14 Plus', 'iPhone 14 Pro', 'iPhone 14 Pro Max',
  'iPhone 15', 'iPhone 15 Plus', 'iPhone 15 Pro', 'iPhone 15 Pro Max',
  'iPhone 16e', 'iPhone 16', 'iPhone 16 Plus', 'iPhone 16 Pro', 'iPhone 16 Pro Max',
  'iPhone 17', 'iPhone Air', 'iPhone 17 Pro', 'iPhone 17 Pro Max',
  'iPhone 18 Pro', 'iPhone 18 Pro Max', 'iPhone Duo'
];

// ألوان كل إصدار (لكل الأجهزة). [اسم اللون, درجة تقريبية]
const colorInfo = {
  black: ['أسود', '#1f2023'],
  jetblack: ['أسود لامع', '#0a0a0a'],
  white: ['أبيض', '#f4f4f0'],
  silver: ['فضي', '#d9dbde'],
  spacegray: ['سبيس جراي', '#6b6d70'],
  gold: ['ذهبي', '#e3cba5'],
  rosegold: ['روز جولد', '#e6b9ae'],
  red: ['أحمر', '#c01f30'],
  blue: ['أزرق', '#3f6fa8'],
  yellow: ['أصفر', '#f4dd6c'],
  coral: ['كورال', '#ff7a61'],
  green: ['أخضر', '#a9d8b8'],
  purple: ['بنفسجي', '#c4b5e0'],
  midnightgreen: ['أخضر ليلي', '#4e5b51'],
  graphite: ['جرافيت', '#54524f'],
  pacificblue: ['أزرق باسيفيك', '#2f5870'],
  midnight: ['ميدنايت', '#232a33'],
  starlight: ['ستارلايت', '#f3ede2'],
  pink: ['وردي', '#f3c3c9'],
  sierrablue: ['أزرق سييرا', '#9bb5ce'],
  alpinegreen: ['أخضر ألباين', '#576856'],
  spaceblack: ['أسود فضائي', '#2b2a29'],
  deeppurple: ['بنفسجي غامق', '#594f63'],
  blacktitanium: ['تيتانيوم أسود', '#3c3c3d'],
  whitetitanium: ['تيتانيوم أبيض', '#e4e2dd'],
  bluetitanium: ['تيتانيوم أزرق', '#3d4756'],
  naturaltitanium: ['تيتانيوم طبيعي', '#aca59a'],
  deserttitanium: ['تيتانيوم صحراوي', '#c2a58b'],
  teal: ['تيل', '#8fc3c2'],
  ultramarine: ['ألترامارين', '#7a8fe0'],
  mistblue: ['أزرق ضبابي', '#a9bdd4'],
  sage: ['مريمية', '#adb89a'],
  lavender: ['لافندر', '#d8cbe4'],
  cloudwhite: ['أبيض سحابي', '#f6f6f4'],
  lightgold: ['ذهبي فاتح', '#efe6d3'],
  skyblue: ['أزرق سماوي', '#d3e4ee'],
  cosmicorange: ['برتقالي كوني', '#e8722c'],
  deepblue: ['أزرق غامق', '#2e3a5c'],
  glacier: ['جليدي', '#cbdbe4'],
  burgundy: ['نبيتي', '#6d2035'],
  starwhite: ['ستار وايت', '#f2f2ee'],
  nightsky: ['نايت سكاي', '#1f2a44'],
  orange: ['برتقالي', '#ee8a4a'],
  slate: ['تيتانيوم رمادي', '#5a5b5e'],
};
const modelColors = {
  'iPhone 6': 'spacegray silver gold',
  'iPhone 6 Plus': 'spacegray silver gold',
  'iPhone 6s': 'spacegray silver gold rosegold',
  'iPhone 6s Plus': 'spacegray silver gold rosegold',
  'iPhone SE 1': 'spacegray silver gold rosegold',
  'iPhone 7': 'black jetblack silver gold rosegold red',
  'iPhone 7 Plus': 'black jetblack silver gold rosegold red',
  'iPhone 8': 'spacegray silver gold red',
  'iPhone 8 Plus': 'spacegray silver gold red',
  'iPhone X': 'spacegray silver',
  'iPhone XR': 'black white blue yellow coral red',
  'iPhone XS': 'spacegray silver gold',
  'iPhone XS Max': 'spacegray silver gold',
  'iPhone 11': 'black white green yellow purple red',
  'iPhone 11 Pro': 'midnightgreen spacegray silver gold',
  'iPhone 11 Pro Max': 'midnightgreen spacegray silver gold',
  'iPhone SE 2': 'black white red',
  'iPhone 12 mini': 'black white red green blue purple',
  'iPhone 12': 'black white red green blue purple',
  'iPhone 12 Pro': 'graphite silver gold pacificblue',
  'iPhone 12 Pro Max': 'graphite silver gold pacificblue',
  'iPhone 13 mini': 'midnight starlight blue pink red green',
  'iPhone 13': 'midnight starlight blue pink red green',
  'iPhone 13 Pro': 'graphite silver gold sierrablue alpinegreen',
  'iPhone 13 Pro Max': 'graphite silver gold sierrablue alpinegreen',
  'iPhone SE 3': 'midnight starlight red',
  'iPhone 14': 'midnight starlight blue purple red yellow',
  'iPhone 14 Plus': 'midnight starlight blue purple red yellow',
  'iPhone 14 Pro': 'spaceblack silver gold deeppurple',
  'iPhone 14 Pro Max': 'spaceblack silver gold deeppurple',
  'iPhone 15': 'black blue green yellow pink',
  'iPhone 15 Plus': 'black blue green yellow pink',
  'iPhone 15 Pro': 'blacktitanium whitetitanium bluetitanium naturaltitanium',
  'iPhone 15 Pro Max': 'blacktitanium whitetitanium bluetitanium naturaltitanium',
  'iPhone 16e': 'black white',
  'iPhone 16': 'black white pink teal ultramarine',
  'iPhone 16 Plus': 'black white pink teal ultramarine',
  'iPhone 16 Pro': 'blacktitanium whitetitanium naturaltitanium deserttitanium',
  'iPhone 16 Pro Max': 'blacktitanium whitetitanium naturaltitanium deserttitanium',
  'iPhone 17': 'black white mistblue sage lavender',
  'iPhone Air': 'spaceblack cloudwhite lightgold skyblue',
  'iPhone 17 Pro': 'silver cosmicorange deepblue',
  'iPhone 17 Pro Max': 'silver cosmicorange deepblue',
  'iPhone 18 Pro': 'black silver glacier burgundy',
  'iPhone 18 Pro Max': 'black silver glacier burgundy',
  'iPhone Duo': 'starwhite nightsky',

  'iPad': 'silver spacegray gold blue pink yellow',
  'iPad mini': 'spacegray silver gold starlight pink purple blue',
  'iPad Air': 'spacegray silver gold rosegold green starlight pink purple blue',
  'iPad Pro 11': 'spacegray silver spaceblack',
  'iPad Pro 12.9': 'spacegray silver gold',
  'iPad Pro 13': 'spaceblack silver',

  'MacBook Air 11': 'silver',
  'MacBook Air 13': 'silver spacegray gold midnight starlight skyblue',
  'MacBook Air 15': 'midnight starlight silver spacegray skyblue',
  'MacBook Pro 13': 'spacegray silver',
  'MacBook Pro 14': 'spaceblack silver spacegray',
  'MacBook Pro 15': 'spacegray silver',
  'MacBook Pro 16': 'spaceblack silver spacegray',
  'MacBook 12': 'spacegray silver gold rosegold',
  'iMac': 'silver blue green pink yellow orange purple',
  'Mac mini': 'silver spacegray',
  'Mac Studio': 'silver',
  'Mac Pro': 'silver',

  'Series 1': 'spacegray silver gold rosegold',
  'Series 2': 'spacegray silver gold rosegold',
  'Series 3': 'spacegray silver gold',
  'Series 4': 'spacegray silver gold',
  'Series 5': 'spacegray silver gold',
  'SE': 'midnight starlight silver spacegray gold',
  'Series 6': 'spacegray silver gold blue red',
  'Series 7': 'midnight starlight green blue red',
  'Series 8': 'midnight starlight silver red',
  'Series 9': 'midnight starlight silver pink red',
  'Series 10': 'jetblack silver rosegold naturaltitanium slate',
  'Ultra': 'naturaltitanium',
  'Ultra 2': 'naturaltitanium blacktitanium',

  'AirPods 1': 'white', 'AirPods 2': 'white', 'AirPods 3': 'white', 'AirPods 4': 'white',
  'AirPods Pro 1': 'white', 'AirPods Pro 2': 'white',
  'AirPods Max': 'spacegray silver green skyblue pink midnight starlight blue purple orange',
};

const phoneTypes = ['بطارية', 'شاشة', 'باغة', 'ضهر', 'هاوسينج', 'فلاتة شحن', 'كاميرا', 'عدسة كاميرا', 'فلاش', 'Face ID', 'سينسور', 'سماعة', 'مايك', 'سبيكر', 'زراير', 'صيانة بوردة'];
// بتظهر لما تختار «صيانة بوردة»، وبتتحفظ مع أنواع الصيانة بالشكل ده: «بوردة: CPU»
const BOARD = 'صيانة بوردة';
const boardFaults = ['IC شحن', 'سواب', 'IC شبكة', 'ريبولنج', 'CPU'].map(f => `بوردة: ${f}`);

const families = {
  'أيفون': { models: iphones, types: phoneTypes },
  'آيباد': {
    models: ['iPad', 'iPad mini', 'iPad Air', 'iPad Pro 11', 'iPad Pro 12.9', 'iPad Pro 13'],
    types: ['بطارية', 'شاشة', 'باغة', 'ضهر', 'هاوسينج', 'فلاتة شحن', 'كاميرا', 'عدسة كاميرا', 'فلاش', 'سينسور', 'سبيكر', 'زراير', 'صيانة بوردة']
  },
  'ماك بوك / ماك': {
    models: ['MacBook Air 11', 'MacBook Air 13', 'MacBook Air 15', 'MacBook Pro 13', 'MacBook Pro 14', 'MacBook Pro 15', 'MacBook Pro 16', 'MacBook 12', 'iMac', 'Mac mini', 'Mac Studio', 'Mac Pro'],
    types: ['بطارية', 'شاشة', 'كيبورد', 'تراك باد', 'SSD', 'سبيكر', 'كاميرا', 'منفذ شحن', 'ضهر', 'مروحة', 'صيانة بوردة']
  },
  'ساعة أبل': {
    models: ['Series 1', 'Series 2', 'Series 3', 'Series 4', 'Series 5', 'SE', 'Series 6', 'Series 7', 'Series 8', 'Series 9', 'Series 10', 'Ultra', 'Ultra 2'],
    types: ['بطارية', 'شاشة', 'ضهر', 'كراون', 'سبيكر', 'صيانة بوردة']
  },
  'إيربودز': {
    models: ['AirPods 1', 'AirPods 2', 'AirPods 3', 'AirPods 4', 'AirPods Pro 1', 'AirPods Pro 2', 'AirPods Max'],
    types: ['بطارية السماعة', 'بطارية العلبة', 'سماعة يمين', 'سماعة شمال', 'علبة الشحن', 'مايك', 'سبيكر', 'تنضيف']
  }
};

// حالة الجهاز كله قبل فحص المكونات
const POWER_OFF = 'فاصل باور', NOT_CHECKED = 'لم يتم فحص الجهاز';
// المحفوظ في قاعدة البيانات «سليم» و«عطلان»، واللي بيظهر «يعمل» و«لا يعمل»، علشان الأجهزة القديمة تتغير معاهم
// «يعمل بشكل غير جيد» بتتحفظ ومعاها ملحوظتها: «يعمل بشكل غير جيد: الملحوظة»
const WEAK = 'يعمل بشكل غير جيد', isWeak = v => String(v || '').startsWith(WEAK), weakNote = v => isWeak(v) ? v.slice(WEAK.length + 2) : '';
const stateText = (k, v) => isWeak(v) ? WEAK + (weakNote(v) ? ` (${weakNote(v)})` : '') : k === 'آثار مياه' ? { 'سليم': 'لا', 'مفيش': 'لا', 'عطلان': 'نعم', 'فيه': 'نعم' }[v] || v : { 'سليم': 'يعمل', 'عطلان': 'لا يعمل' }[v] || v;
// بتظهر رمادي، ومش في الحاجات اللي بتتشاف بالعين
const CANT_TEST = 'لا يمكن تجربته', canSkip = k => k !== 'آثار مياه' && k !== 'الخرابيش';
const weakPick = (group, n) => `<label class="weak"><input type="radio" name="${group}" data-n="${n}" value="${WEAK}"><span>${WEAK}</span></label>`;
const weakBox = n => `<div class="weak-note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15M5.5 13l6.5 6.5 6.5-6.5"/></svg><input type="text" maxlength="100" placeholder="اكتب الملحوظة" aria-label="ملحوظة على ${n}" autocomplete="off" enterkeyhint="done"></div>`;
// قيمة الاختيار ومعاها الملحوظة لو مكتوبة
function pickedState(radio) {
  const note = radio.value === WEAK ? radio.closest('.insp').querySelector('.weak-note input').value.trim() : '';
  return note ? `${WEAK}: ${note}` : radio.value;
}
const inspText = (k, v) => k === POWER_OFF || k === NOT_CHECKED ? k : `${k}: ${stateText(k, v)}`;
// مكونات فحص الاستلام حسب المنتج والموديل. عدّل أو ضيف مكونات من هنا، ورسمة كل مكوّن في inspIcons
function inspItems(family, m) {
  const list = {
    'أيفون': () => ['الشاشة', 'البطارية', 'الكاميرا الخلفية', 'الكاميرا الأمامية', /^iPhone ([678]|SE)/.test(m) ? 'البصمة' : 'Face ID', 'حساس المكالمة', 'الشحن', 'السماعة والمايك', 'الشبكة', 'الواي فاي', 'البلوتوث', 'الزراير'],
    'آيباد': () => {
      const lock = /Pro (11|13|12\.9 Gen [3-9])/.test(m) ? 'Face ID' : /^iPad( mini| Air| Pro 12\.9)?$/.test(m) ? 'Face ID / البصمة' : /^iPad (Air 1|mini [12]|[1-4]) \(/.test(m) ? '' : 'البصمة';
      return ['الشاشة', 'التاتش', 'البطارية', 'الشحن', 'الكاميرا الخلفية', 'الكاميرا الأمامية', lock, 'السبيكر', 'المايك', 'الواي فاي', 'البلوتوث', 'الشبكة', 'القلم', 'الزراير'];
    },
    'ماك بوك / ماك': () => {
      if (/^iMac/.test(m)) return ['الشاشة', 'الباور', 'الكيبورد', 'الماوس', 'المنافذ', 'الكاميرا', 'السبيكر', 'المايك', 'الهارد', 'المراوح', 'الواي فاي', 'البلوتوث'];
      if (!/^MacBook/.test(m)) return ['الباور', 'خرج الشاشة', 'المنافذ', 'السبيكر', 'الهارد', 'المراوح', 'الواي فاي', 'البلوتوث'];
      const noTouchId = /^MacBook (12|Air 11)|\D(200\d|201[0-5])\)|Air 13 \(2017|2 ports, 201[67]/.test(m), noFan = /^MacBook (12|Neo)|Air.*\(M\d/.test(m);
      return ['الشاشة', 'الكيبورد', 'التراك باد', 'البطارية', 'الشحن', 'المنافذ', 'الكاميرا', 'السبيكر', 'المايك', noTouchId ? '' : 'البصمة', 'الهارد', noFan ? '' : 'المراوح', 'المفصلات', 'الواي فاي', 'البلوتوث'];
    },
    'ساعة أبل': () => ['الشاشة', 'التاتش', 'البطارية', 'الشحن', 'الكراون', 'الزرار الجانبي', /^Ultra/.test(m) ? 'زرار الأكشن' : '', 'السبيكر', 'المايك', 'حساس النبض', 'الهزاز', 'الواي فاي', 'البلوتوث'],
    'إيربودز': () => /Max/.test(m)
      ? ['سماعة يمين', 'سماعة شمال', 'البطارية', 'الشحن', 'المايك', 'البلوتوث', 'الكراون', 'زرار العزل', 'عزل الصوت', 'المخدات']
      : ['سماعة يمين', 'سماعة شمال', 'بطارية اليمين', 'بطارية الشمال', 'بطارية العلبة', 'شحن العلبة', 'المايك', 'البلوتوث', 'التحكم باللمس', /Pro|AirPods 4/.test(m) ? 'عزل الصوت' : '']
  }[family];
  return [...(list ? list().filter(Boolean) : []), 'آثار مياه'];
}
