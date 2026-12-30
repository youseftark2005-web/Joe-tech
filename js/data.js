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
  blush: ['بلاش وردي', '#ecc9c6'],
  citrus: ['سيترس أصفر', '#e6e08a'],
  indigo: ['إنديجو', '#4a5a86'],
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

  'iPad Pro 13 (M5, 2025)': 'spaceblack silver',
  'iPad Pro 11 (M5, 2025)': 'spaceblack silver',
  'iPad Pro 13 (M4, 2024)': 'spaceblack silver',
  'iPad Pro 11 (M4, 2024)': 'spaceblack silver',
  'iPad Pro 12.9 Gen 6 (M2, 2022)': 'spacegray silver',
  'iPad Pro 11 Gen 4 (M2, 2022)': 'spacegray silver',
  'iPad Pro 12.9 Gen 5 (M1, 2021)': 'spacegray silver',
  'iPad Pro 11 Gen 3 (M1, 2021)': 'spacegray silver',
  'iPad Pro 12.9 Gen 4 (2020)': 'spacegray silver',
  'iPad Pro 11 Gen 2 (2020)': 'spacegray silver',
  'iPad Pro 12.9 Gen 3 (2018)': 'spacegray silver',
  'iPad Pro 11 Gen 1 (2018)': 'spacegray silver',
  'iPad Pro 12.9 Gen 2 (2017)': 'spacegray silver gold',
  'iPad Pro 10.5 (2017)': 'spacegray silver gold rosegold',
  'iPad Pro 9.7 (2016)': 'spacegray silver gold rosegold',
  'iPad Pro 12.9 Gen 1 (2015)': 'spacegray silver gold',
  'iPad Air 13 (M4, 2026)': 'spacegray starlight purple blue',
  'iPad Air 11 (M4, 2026)': 'spacegray starlight purple blue',
  'iPad Air 13 (M3, 2025)': 'spacegray starlight purple blue',
  'iPad Air 11 (M3, 2025)': 'spacegray starlight purple blue',
  'iPad Air 13 (M2, 2024)': 'spacegray starlight purple blue',
  'iPad Air 11 (M2, 2024)': 'spacegray starlight purple blue',
  'iPad Air 5 (M1, 2022)': 'spacegray starlight pink purple blue',
  'iPad Air 4 (2020)': 'spacegray silver rosegold green skyblue',
  'iPad Air 3 (2019)': 'spacegray silver gold',
  'iPad Air 2 (2014)': 'spacegray silver gold',
  'iPad Air 1 (2013)': 'spacegray silver',
  'iPad mini 8 (2026)': 'midnight starlight',
  'iPad mini 7 (2024)': 'spacegray starlight purple blue',
  'iPad mini 6 (2021)': 'spacegray starlight pink purple',
  'iPad mini 5 (2019)': 'spacegray silver gold',
  'iPad mini 4 (2015)': 'spacegray silver gold',
  'iPad mini 3 (2014)': 'spacegray silver gold',
  'iPad mini 2 (2013)': 'spacegray silver',
  'iPad mini 1 (2012)': 'black white',
  'iPad 11 (A16, 2025)': 'silver blue pink yellow',
  'iPad 10 (2022)': 'silver blue pink yellow',
  'iPad 9 (2021)': 'spacegray silver',
  'iPad 8 (2020)': 'spacegray silver gold',
  'iPad 7 (2019)': 'spacegray silver gold',
  'iPad 6 (2018)': 'spacegray silver gold',
  'iPad 5 (2017)': 'spacegray silver gold',
  'iPad 4 (2012)': 'black white',
  'iPad 3 (2012)': 'black white',
  'iPad 2 (2011)': 'black white',
  'iPad 1 (2010)': 'silver',

  'MacBook Neo 13 (2026)': 'silver blush citrus indigo',
  'MacBook Air 15 (M5, 2026)': 'skyblue midnight starlight silver',
  'MacBook Air 13 (M5, 2026)': 'skyblue midnight starlight silver',
  'MacBook Air 15 (M4, 2025)': 'skyblue midnight starlight silver',
  'MacBook Air 13 (M4, 2025)': 'skyblue midnight starlight silver',
  'MacBook Air 15 (M3, 2024)': 'midnight starlight silver spacegray',
  'MacBook Air 13 (M3, 2024)': 'midnight starlight silver spacegray',
  'MacBook Air 15 (M2, 2023)': 'midnight starlight silver spacegray',
  'MacBook Air 13 (M2, 2022)': 'midnight starlight silver spacegray',
  'MacBook Air 13 (M1, 2020)': 'spacegray silver gold',
  'MacBook Air 13 (Intel, 2020)': 'spacegray silver gold',
  'MacBook Air 13 (2019)': 'spacegray silver gold',
  'MacBook Air 13 (2018)': 'spacegray silver gold',
  'MacBook Air 13 (2017)': 'silver',
  'MacBook Air 13 (2015)': 'silver',
  'MacBook Air 11 (2015)': 'silver',
  'MacBook Air 13 (2014)': 'silver',
  'MacBook Air 11 (2014)': 'silver',
  'MacBook Air 13 (2013)': 'silver',
  'MacBook Air 11 (2013)': 'silver',
  'MacBook Air 13 (2012)': 'silver',
  'MacBook Air 11 (2012)': 'silver',
  'MacBook Air 13 (2011)': 'silver',
  'MacBook Air 11 (2011)': 'silver',
  'MacBook Air 13 (2010)': 'silver',
  'MacBook Air 11 (2010)': 'silver',
  'MacBook Air 13 (2009)': 'silver',
  'MacBook Air 13 (2008)': 'silver',
  'MacBook Pro 14 (M6, 2026)': 'spaceblack silver',
  'MacBook Pro 16 PROLED (M5 Pro / Max, 2026)': 'spaceblack silver',
  'MacBook Pro 14 PROLED (M5 Pro / Max, 2026)': 'spaceblack silver',
  'MacBook Pro 16 (M5 Pro / Max, 2026)': 'spaceblack silver',
  'MacBook Pro 14 (M5 Pro / Max, 2026)': 'spaceblack silver',
  'MacBook Pro 14 (M5, 2025)': 'spaceblack silver',
  'MacBook Pro 16 (M4 Pro / Max, 2024)': 'spaceblack silver',
  'MacBook Pro 14 (M4 Pro / Max, 2024)': 'spaceblack silver',
  'MacBook Pro 14 (M4, 2024)': 'spaceblack silver',
  'MacBook Pro 16 (M3 Pro / Max, 2023)': 'spaceblack silver',
  'MacBook Pro 14 (M3 Pro / Max, 2023)': 'spaceblack silver',
  'MacBook Pro 14 (M3, 2023)': 'spacegray silver',
  'MacBook Pro 16 (M2 Pro / Max, 2023)': 'spacegray silver',
  'MacBook Pro 14 (M2 Pro / Max, 2023)': 'spacegray silver',
  'MacBook Pro 13 (M2, 2022)': 'spacegray silver',
  'MacBook Pro 16 (M1 Pro / Max, 2021)': 'spacegray silver',
  'MacBook Pro 14 (M1 Pro / Max, 2021)': 'spacegray silver',
  'MacBook Pro 13 (M1, 2020)': 'spacegray silver',
  'MacBook Pro 13 (Intel 4 ports, 2020)': 'spacegray silver',
  'MacBook Pro 13 (Intel 2 ports, 2020)': 'spacegray silver',
  'MacBook Pro 16 (Intel, 2019)': 'spacegray silver',
  'MacBook Pro 15 (2019)': 'spacegray silver',
  'MacBook Pro 13 (4 ports, 2019)': 'spacegray silver',
  'MacBook Pro 13 (2 ports, 2019)': 'spacegray silver',
  'MacBook Pro 15 (2018)': 'spacegray silver',
  'MacBook Pro 13 (4 ports, 2018)': 'spacegray silver',
  'MacBook Pro 15 (2017)': 'spacegray silver',
  'MacBook Pro 13 (4 ports, 2017)': 'spacegray silver',
  'MacBook Pro 13 (2 ports, 2017)': 'spacegray silver',
  'MacBook Pro 15 (2016)': 'spacegray silver',
  'MacBook Pro 13 (4 ports, 2016)': 'spacegray silver',
  'MacBook Pro 13 (2 ports, 2016)': 'spacegray silver',
  'MacBook Pro 15 Retina (2015)': 'silver',
  'MacBook Pro 13 Retina (2015)': 'silver',
  'MacBook Pro 15 Retina (2014)': 'silver',
  'MacBook Pro 13 Retina (2014)': 'silver',
  'MacBook Pro 15 Retina (Late 2013)': 'silver',
  'MacBook Pro 13 Retina (Late 2013)': 'silver',
  'MacBook Pro 15 Retina (Early 2013)': 'silver',
  'MacBook Pro 13 Retina (Early 2013)': 'silver',
  'MacBook Pro 15 Retina (2012)': 'silver',
  'MacBook Pro 13 Retina (2012)': 'silver',
  'MacBook Pro 15 (2012)': 'silver',
  'MacBook Pro 13 (2012)': 'silver',
  'MacBook Pro 17 (2011)': 'silver',
  'MacBook Pro 15 (2011)': 'silver',
  'MacBook Pro 13 (2011)': 'silver',
  'MacBook Pro 17 (2010)': 'silver',
  'MacBook Pro 15 (2010)': 'silver',
  'MacBook Pro 13 (2010)': 'silver',
  'MacBook Pro 17 (2009)': 'silver',
  'MacBook Pro 15 (2009)': 'silver',
  'MacBook Pro 13 (2009)': 'silver',
  'MacBook Pro 17 (2008)': 'silver',
  'MacBook Pro 15 (2008)': 'silver',
  'MacBook Pro 17 (2007)': 'silver',
  'MacBook Pro 15 (2007)': 'silver',
  'MacBook Pro 17 (2006)': 'silver',
  'MacBook Pro 15 (2006)': 'silver',
  'MacBook 12 (2017)': 'spacegray silver gold rosegold',
  'MacBook 12 (2016)': 'spacegray silver gold rosegold',
  'MacBook 12 (2015)': 'spacegray silver gold',
  'MacBook 13 (2010)': 'white',
  'MacBook 13 (2009)': 'white',
  'MacBook 13 (2008)': 'white black silver',
  'MacBook 13 (2007)': 'white black',
  'MacBook 13 (2006)': 'white black',
  'iMac 24 (M6, 2026)': 'silver blue green pink yellow orange purple',
  'iMac 24 (M4, 2024)': 'silver blue green pink yellow orange purple',
  'iMac 24 (M3, 2023)': 'silver blue green pink yellow orange purple',
  'iMac 24 (M1, 2021)': 'silver blue green pink yellow orange purple',
  'iMac 27 (2020)': 'silver',
  'iMac 27 (2019)': 'silver',
  'iMac 21.5 (2019)': 'silver',
  'iMac Pro 27 (2017)': 'spacegray',
  'iMac 27 (2017)': 'silver',
  'iMac 21.5 (2017)': 'silver',
  'iMac 27 (2015)': 'silver',
  'iMac 21.5 (2015)': 'silver',
  'iMac 27 (2014)': 'silver',
  'iMac 21.5 (2014)': 'silver',
  'iMac 27 (2013)': 'silver',
  'iMac 21.5 (2013)': 'silver',
  'iMac 27 (2012)': 'silver',
  'iMac 21.5 (2012)': 'silver',
  'iMac 27 (2011)': 'silver',
  'iMac 21.5 (2011)': 'silver',
  'iMac 27 (2010)': 'silver',
  'iMac 21.5 (2010)': 'silver',
  'iMac 27 (2009)': 'silver',
  'iMac 21.5 (2009)': 'silver',
  'iMac 24 (2009)': 'silver',
  'iMac 20 (2009)': 'silver',
  'iMac 24 (2008)': 'silver',
  'iMac 20 (2008)': 'silver',
  'iMac 24 (2007)': 'silver',
  'iMac 20 (2007)': 'silver',
  'iMac 24 (2006)': 'white',
  'iMac 20 (2006)': 'white',
  'iMac 17 (2006)': 'white',
  'Mac mini (M6, 2026)': 'silver',
  'Mac mini (M5 Pro, 2026)': 'silver',
  'Mac mini (M4 / M4 Pro, 2024)': 'silver',
  'Mac mini (M2 / M2 Pro, 2023)': 'silver',
  'Mac mini (M1, 2020)': 'silver',
  'Mac mini (2018)': 'spacegray',
  'Mac mini (2014)': 'silver',
  'Mac mini (2012)': 'silver',
  'Mac mini (2011)': 'silver',
  'Mac mini (2010)': 'silver',
  'Mac mini (2009)': 'silver',
  'Mac mini (2007)': 'silver',
  'Mac mini (2006)': 'silver',
  'Mac Studio (M5 Max / Ultra, 2026)': 'silver',
  'Mac Studio (M4 Max / M3 Ultra, 2025)': 'silver',
  'Mac Studio (M2 Max / Ultra, 2023)': 'silver',
  'Mac Studio (M1 Max / Ultra, 2022)': 'silver',
  'Mac Pro (M2 Ultra, 2023)': 'silver',
  'Mac Pro (2019)': 'silver',
  'Mac Pro (2013)': 'black',
  'Mac Pro (2012)': 'silver',
  'Mac Pro (2010)': 'silver',
  'Mac Pro (2009)': 'silver',
  'Mac Pro (2008)': 'silver',
  'Mac Pro (2006)': 'silver',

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
    models: [
      'iPad Pro 13 (M5, 2025)', 'iPad Pro 11 (M5, 2025)', 'iPad Pro 13 (M4, 2024)', 'iPad Pro 11 (M4, 2024)', 'iPad Pro 12.9 Gen 6 (M2, 2022)',
      'iPad Pro 11 Gen 4 (M2, 2022)', 'iPad Pro 12.9 Gen 5 (M1, 2021)', 'iPad Pro 11 Gen 3 (M1, 2021)', 'iPad Pro 12.9 Gen 4 (2020)', 'iPad Pro 11 Gen 2 (2020)',
      'iPad Pro 12.9 Gen 3 (2018)', 'iPad Pro 11 Gen 1 (2018)', 'iPad Pro 12.9 Gen 2 (2017)', 'iPad Pro 10.5 (2017)', 'iPad Pro 9.7 (2016)', 'iPad Pro 12.9 Gen 1 (2015)',
      'iPad Air 13 (M4, 2026)', 'iPad Air 11 (M4, 2026)', 'iPad Air 13 (M3, 2025)', 'iPad Air 11 (M3, 2025)', 'iPad Air 13 (M2, 2024)', 'iPad Air 11 (M2, 2024)',
      'iPad Air 5 (M1, 2022)', 'iPad Air 4 (2020)', 'iPad Air 3 (2019)', 'iPad Air 2 (2014)', 'iPad Air 1 (2013)', 'iPad mini 8 (2026)', 'iPad mini 7 (2024)',
      'iPad mini 6 (2021)', 'iPad mini 5 (2019)', 'iPad mini 4 (2015)', 'iPad mini 3 (2014)', 'iPad mini 2 (2013)', 'iPad mini 1 (2012)', 'iPad 11 (A16, 2025)',
      'iPad 10 (2022)', 'iPad 9 (2021)', 'iPad 8 (2020)', 'iPad 7 (2019)', 'iPad 6 (2018)', 'iPad 5 (2017)', 'iPad 4 (2012)', 'iPad 3 (2012)', 'iPad 2 (2011)',
      'iPad 1 (2010)'
    ],
    types: ['بطارية', 'شاشة', 'باغة', 'ضهر', 'هاوسينج', 'فلاتة شحن', 'كاميرا', 'عدسة كاميرا', 'فلاش', 'سينسور', 'سبيكر', 'زراير', 'صيانة بوردة']
  },
  'ماك بوك / ماك': {
    models: [
      'MacBook Neo 13 (2026)', 'MacBook Air 15 (M5, 2026)', 'MacBook Air 13 (M5, 2026)', 'MacBook Air 15 (M4, 2025)', 'MacBook Air 13 (M4, 2025)',
      'MacBook Air 15 (M3, 2024)', 'MacBook Air 13 (M3, 2024)', 'MacBook Air 15 (M2, 2023)', 'MacBook Air 13 (M2, 2022)', 'MacBook Air 13 (M1, 2020)',
      'MacBook Air 13 (Intel, 2020)', 'MacBook Air 13 (2019)', 'MacBook Air 13 (2018)', 'MacBook Air 13 (2017)', 'MacBook Air 13 (2015)', 'MacBook Air 11 (2015)',
      'MacBook Air 13 (2014)', 'MacBook Air 11 (2014)', 'MacBook Air 13 (2013)', 'MacBook Air 11 (2013)', 'MacBook Air 13 (2012)', 'MacBook Air 11 (2012)',
      'MacBook Air 13 (2011)', 'MacBook Air 11 (2011)', 'MacBook Air 13 (2010)', 'MacBook Air 11 (2010)', 'MacBook Air 13 (2009)', 'MacBook Air 13 (2008)',
      'MacBook Pro 14 (M6, 2026)', 'MacBook Pro 16 PROLED (M5 Pro / Max, 2026)', 'MacBook Pro 14 PROLED (M5 Pro / Max, 2026)', 'MacBook Pro 16 (M5 Pro / Max, 2026)',
      'MacBook Pro 14 (M5 Pro / Max, 2026)', 'MacBook Pro 14 (M5, 2025)', 'MacBook Pro 16 (M4 Pro / Max, 2024)', 'MacBook Pro 14 (M4 Pro / Max, 2024)',
      'MacBook Pro 14 (M4, 2024)', 'MacBook Pro 16 (M3 Pro / Max, 2023)', 'MacBook Pro 14 (M3 Pro / Max, 2023)', 'MacBook Pro 14 (M3, 2023)',
      'MacBook Pro 16 (M2 Pro / Max, 2023)', 'MacBook Pro 14 (M2 Pro / Max, 2023)', 'MacBook Pro 13 (M2, 2022)', 'MacBook Pro 16 (M1 Pro / Max, 2021)',
      'MacBook Pro 14 (M1 Pro / Max, 2021)', 'MacBook Pro 13 (M1, 2020)', 'MacBook Pro 13 (Intel 4 ports, 2020)', 'MacBook Pro 13 (Intel 2 ports, 2020)',
      'MacBook Pro 16 (Intel, 2019)', 'MacBook Pro 15 (2019)', 'MacBook Pro 13 (4 ports, 2019)', 'MacBook Pro 13 (2 ports, 2019)', 'MacBook Pro 15 (2018)',
      'MacBook Pro 13 (4 ports, 2018)', 'MacBook Pro 15 (2017)', 'MacBook Pro 13 (4 ports, 2017)', 'MacBook Pro 13 (2 ports, 2017)', 'MacBook Pro 15 (2016)',
      'MacBook Pro 13 (4 ports, 2016)', 'MacBook Pro 13 (2 ports, 2016)', 'MacBook Pro 15 Retina (2015)', 'MacBook Pro 13 Retina (2015)', 'MacBook Pro 15 Retina (2014)',
      'MacBook Pro 13 Retina (2014)', 'MacBook Pro 15 Retina (Late 2013)', 'MacBook Pro 13 Retina (Late 2013)', 'MacBook Pro 15 Retina (Early 2013)',
      'MacBook Pro 13 Retina (Early 2013)', 'MacBook Pro 15 Retina (2012)', 'MacBook Pro 13 Retina (2012)', 'MacBook Pro 15 (2012)', 'MacBook Pro 13 (2012)',
      'MacBook Pro 17 (2011)', 'MacBook Pro 15 (2011)', 'MacBook Pro 13 (2011)', 'MacBook Pro 17 (2010)', 'MacBook Pro 15 (2010)', 'MacBook Pro 13 (2010)',
      'MacBook Pro 17 (2009)', 'MacBook Pro 15 (2009)', 'MacBook Pro 13 (2009)', 'MacBook Pro 17 (2008)', 'MacBook Pro 15 (2008)', 'MacBook Pro 17 (2007)',
      'MacBook Pro 15 (2007)', 'MacBook Pro 17 (2006)', 'MacBook Pro 15 (2006)', 'MacBook 12 (2017)', 'MacBook 12 (2016)', 'MacBook 12 (2015)', 'MacBook 13 (2010)',
      'MacBook 13 (2009)', 'MacBook 13 (2008)', 'MacBook 13 (2007)', 'MacBook 13 (2006)', 'iMac 24 (M6, 2026)', 'iMac 24 (M4, 2024)', 'iMac 24 (M3, 2023)',
      'iMac 24 (M1, 2021)', 'iMac 27 (2020)', 'iMac 27 (2019)', 'iMac 21.5 (2019)', 'iMac Pro 27 (2017)', 'iMac 27 (2017)', 'iMac 21.5 (2017)', 'iMac 27 (2015)',
      'iMac 21.5 (2015)', 'iMac 27 (2014)', 'iMac 21.5 (2014)', 'iMac 27 (2013)', 'iMac 21.5 (2013)', 'iMac 27 (2012)', 'iMac 21.5 (2012)', 'iMac 27 (2011)',
      'iMac 21.5 (2011)', 'iMac 27 (2010)', 'iMac 21.5 (2010)', 'iMac 27 (2009)', 'iMac 21.5 (2009)', 'iMac 24 (2009)', 'iMac 20 (2009)', 'iMac 24 (2008)',
      'iMac 20 (2008)', 'iMac 24 (2007)', 'iMac 20 (2007)', 'iMac 24 (2006)', 'iMac 20 (2006)', 'iMac 17 (2006)', 'Mac mini (M6, 2026)', 'Mac mini (M5 Pro, 2026)',
      'Mac mini (M4 / M4 Pro, 2024)', 'Mac mini (M2 / M2 Pro, 2023)', 'Mac mini (M1, 2020)', 'Mac mini (2018)', 'Mac mini (2014)', 'Mac mini (2012)', 'Mac mini (2011)',
      'Mac mini (2010)', 'Mac mini (2009)', 'Mac mini (2007)', 'Mac mini (2006)', 'Mac Studio (M5 Max / Ultra, 2026)', 'Mac Studio (M4 Max / M3 Ultra, 2025)',
      'Mac Studio (M2 Max / Ultra, 2023)', 'Mac Studio (M1 Max / Ultra, 2022)', 'Mac Pro (M2 Ultra, 2023)', 'Mac Pro (2019)', 'Mac Pro (2013)', 'Mac Pro (2012)',
      'Mac Pro (2010)', 'Mac Pro (2009)', 'Mac Pro (2008)', 'Mac Pro (2006)'
    ],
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

// القوايم الطويلة (آيباد وماك) بتتقسم مجموعات: iPad Pro وiPad Air وMacBook Pro...
const modelLine = m => (m.match(/^(MacBook (Neo|Air|Pro)|MacBook|iMac|Mac (mini|Studio|Pro)|iPad (Pro|Air|mini)|iPad)\b/) || [''])[0];
function modelGroups(family, prefix = '') {
  const groups = new Map();
  families[family].models.forEach(m => { const k = modelLine(m) || family; groups.set(k, [...(groups.get(k) || []), m]); });
  return [...groups].map(([label, list]) => `<optgroup label="${label}">${list.map(m => `<option value="${prefix}${m}">${m}</option>`).join('')}</optgroup>`).join('');
}
// الموديلات اللي فيها زرار هوم، واللي شاشتها فيها نوتش
const padHome = m => /^iPad (Pro (9\.7|10\.5|12\.9 Gen [12] )|mini [1-5] |Air [1-3] |[1-9] )/.test(m);
const macNotch = (m, size) => /Pro/.test(m) ? size === 14 || size === 16 && !/2019/.test(m) : /Air/.test(m) && /\(M[2-9]/.test(m);

// حالة الجهاز كله قبل فحص المكونات
const POWER_OFF = 'فاصل باور', NOT_CHECKED = 'لم يتم فحص الجهاز';
// المحفوظ في قاعدة البيانات «سليم» و«عطلان»، واللي بيظهر «يعمل» و«لا يعمل»، علشان الأجهزة القديمة تتغير معاهم
// «يعمل بشكل غير جيد» بتتحفظ ومعاها ملحوظتها: «يعمل بشكل غير جيد: الملحوظة»
const WEAK = 'يعمل بشكل غير جيد', isWeak = v => String(v || '').startsWith(WEAK), CANT_TEST = 'لا يمكن تجربته', isCant = v => String(v || '').startsWith(CANT_TEST);
// الاختيارين دول بس اللي بيتكتب معاهم ملحوظة
const baseState = v => isWeak(v) ? WEAK : isCant(v) ? CANT_TEST : v, partNote = v => isWeak(v) || isCant(v) ? v.slice(baseState(v).length + 2) : '';
const stateText = (k, v) => isWeak(v) || isCant(v) ? baseState(v) + (partNote(v) ? ` (${partNote(v)})` : '') : k === 'آثار مياه' ? { 'سليم': 'لا', 'مفيش': 'لا', 'عطلان': 'نعم', 'فيه': 'نعم' }[v] || v : { 'سليم': 'يعمل', 'عطلان': 'لا يعمل' }[v] || v;
// بتظهر رمادي، ومش في الحاجات اللي بتتشاف بالعين
const canSkip = k => k !== 'آثار مياه' && k !== 'الخرابيش';
const weakPick = (group, n) => `<label class="weak"><input type="radio" name="${group}" data-n="${n}" value="${WEAK}"><span>${WEAK}</span></label>`;
const weakBox = n => `<div class="weak-note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15M5.5 13l6.5 6.5 6.5-6.5"/></svg><input type="text" maxlength="100" placeholder="اكتب الملحوظة" aria-label="ملحوظة على ${n}" autocomplete="off" enterkeyhint="done"></div>`;
// قيمة الاختيار ومعاها الملحوظة لو مكتوبة
function pickedState(radio) {
  const note = radio.value === WEAK || radio.value === CANT_TEST ? radio.closest('.insp').querySelector('.weak-note input').value.trim() : '';
  return note ? `${radio.value}: ${note}` : radio.value;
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

// «3 شهور» من يوم التسليم => آخر يوم في الضمان (الورقة وصفحة العميل)
function warrantyEnd(text, start) {
  const n = /شهرين|سنتين/.test(text) ? 2 : parseInt(text, 10) || 1, months = /سن/.test(text) ? n * 12 : /شه/.test(text) ? n : 0;
  if (!months || !start) return null;
  const from = new Date(start), end = new Date(from);
  end.setMonth(end.getMonth() + months);
  if (end.getDate() !== from.getDate()) end.setDate(0); // 31 يناير + شهر = آخر فبراير
  return end;
}
