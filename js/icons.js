// رسومات SVG خاصة بالمشروع (من غير صور خارجية)
const shapes = {
  call: '<path d="M6.6 3.5h2.6l1.5 4-2 1.5a11 11 0 005.3 5.3l1.5-2 4 1.5v2.6a2 2 0 01-2.2 2A16 16 0 014.6 5.7a2 2 0 012-2.2z"/>',
  printer: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><rect x="7" y="14" width="10" height="7" rx="1"/><path d="M17.5 11.5h.01"/>',
  coins: '<ellipse cx="9" cy="6.5" rx="6" ry="3"/><path d="M3 6.5v5c0 1.7 2.7 3 6 3M3 11.5v5c0 1.7 2.7 3 6 3M15 6.5v2"/><circle cx="16" cy="15.5" r="5"/><path d="M16 13v5M14.4 14.4h3.2"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
  tablet: '<rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2 19h20l-2-3H4z"/>',
  watch: '<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7l.7-5h4.6l.7 5M9 17l.7 5h4.6l.7-5M19 10.5v3"/>',
  earbuds: '<circle cx="7" cy="7" r="3.5"/><circle cx="17" cy="7" r="3.5"/><rect x="5" y="13" width="14" height="8" rx="4"/><path d="M10 16h4"/>',
  battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M9.5 10v4M13 10v4"/>',
  screen: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M13 5l-3 6h4l-3 7"/>',
  back: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><circle cx="10" cy="6" r="1.5"/>',
  plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 01-12 0zM12 17v5"/>',
  camera: '<path d="M3 8a2 2 0 012-2h2l2-2h6l2 2h2a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
  face: '<path d="M3 8V5a2 2 0 012-2h3M16 3h3a2 2 0 012 2v3M21 16v3a2 2 0 01-2 2h-3M8 21H5a2 2 0 01-2-2v-3M9 9v1M15 9v1M12 9v4h-1M9 16q3 2 6 0"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M19 6a8 8 0 010 12"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v4"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.1M10 10h.1M14 10h.1M18 10h.1M7 14h10"/>',
  wifi: '<path d="M2 9a15 15 0 0120 0M5.5 12.5a10 10 0 0113 0M9 16a5 5 0 016 0M12 19.5h.1"/>',
  housing: '<rect x="5" y="2" width="14" height="20" rx="3.5"/><rect x="8" y="5" width="8" height="14" rx="1.5"/><path d="M3 8v3M21 8v5"/>',
  flash: '<path d="M13 2L5 13.5h6L10 22l9-12h-6.5z"/>',
  glass: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M9.5 9l4-4M9.5 14.5l5-5"/>',
  lens: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 5.5a6.5 6.5 0 016.5 6.5"/>',
  panic: '<path d="M2 12h4l2.5-7 4 14 3-9 1.5 2H22"/>',
  check: '<rect x="5" y="3.5" width="14" height="18" rx="2.5"/><path d="M9 3.5V2h6v1.5M8.5 10l1.3 1.3 2.2-2.5M14.5 10H16M8.5 16l1.3 1.3 2.2-2.5M14.5 16H16"/>',
  store: '<path d="M4 10v10h16V10M2.5 9.5L5 3.5h14l2.5 6a3 3 0 01-6.3 0 3.2 3.2 0 01-6.4 0 3 3 0 01-6.3 0zM10 20v-5h4v5"/>',
  coil: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2.5"/>',
  vibe: '<rect x="7" y="5" width="10" height="14" rx="2"/><path d="M3.5 9v6M20.5 9v6"/>',
  selfie: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><circle cx="12" cy="6" r="1.4"/><circle cx="12" cy="12.5" r="2"/><path d="M8.5 18a3.5 3.5 0 017 0"/>',
  sensor: '<rect x="3" y="2" width="10" height="20" rx="2.5"/><path d="M7 5.5h2M16 8a5.5 5.5 0 010 8M19 5.5a9 9 0 010 13"/>',
  signal: '<path d="M4 20v-4M9.3 20v-7M14.7 20V9M20 20V4"/>',
  bluetooth: '<path d="M6.5 7.5l11 9L12 21V3l5.5 4.5-11 9"/>',
  water: '<path d="M12 2s7 7.5 7 12.5a7 7 0 01-14 0C5 9.500 12 2 12 2z"/>',
  buttons: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M4 7v3M4 13v3M20 9v5"/>',
  touch: '<path d="M9 13V5a1.8 1.8 0 013.600 0v6l5 1.200a2.500 2.500 0 011.900 2.900L18.500 21H11l-5-6a1.700 1.700 0 012.500-2.200z"/><path d="M6.500 6a4.500 4.500 0 018.600 0"/>',
  pen: '<path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 013 0l.5.5a2.100 2.100 0 010 3L8.500 19zM14 6.500l3.500 3.500"/>',
  trackpad: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3 15h18M12 15v4"/>',
  mouse: '<rect x="7" y="2" width="10" height="20" rx="5"/><path d="M12 6v4"/>',
  port: '<rect x="2" y="8" width="20" height="8" rx="4"/><path d="M7 12h10"/>',
  fan: '<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="1.500"/><path d="M12 10.500c-2.500-2-1.500-5 1-5.500M13.300 12.800c3 1 3.300 4 1.300 5.500M10.700 12.800c-2.700 1.500-5.200 0-5.200-2.600"/>',
  monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  tool: '<path d="M14.500 6a4.500 4.500 0 005.800 5.800l-9 9a2.500 2.500 0 01-3.600-3.600l9-9A4.500 4.500 0 0114.500 6zM15 3a5 5 0 00-.5 3"/>',
  plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  tag: '<path d="M3 12V4a1 1 0 011-1h8l9 9-9 9zM8 8h.1"/>',
  send: '<path d="M21 3L3 10l7 3 3 7zM10 13l5-5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>'
};

// لوجو JOE Tech: موبايل جواه حرف J. الألوان بتمشي مع لون التطبيق
const appLogo = (body, mark, dot) => `<svg class="app-logo" viewBox="146 62 220 388" role="img" aria-label="JOE Tech"><rect x="146" y="62" width="220" height="388" rx="56" fill="${body}"/><rect x="218" y="90" width="76" height="20" rx="10" fill="${mark}"/><path d="M302 178V320a50 50 0 01-100 0" fill="none" stroke="${mark}" stroke-width="46" stroke-linecap="round"/><circle cx="202" cy="178" r="23" fill="${dot}"/></svg>`;

function icon(name) {
  return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name] || shapes.tool}</svg>`;
}

const familyIcons = { 'أيفون': 'phone', 'آيباد': 'tablet', 'ماك بوك / ماك': 'laptop', 'ساعة أبل': 'watch', 'إيربودز': 'earbuds' };

const typeIcons = {
  'فلاتة شحن': 'plug', 'هاوسينج': 'housing', 'باغة': 'glass', 'عدسة كاميرا': 'lens', 'فلاش': 'flash', 'سينسور': 'sensor',
  'بطارية': 'battery', 'بطارية السماعة': 'battery', 'بطارية العلبة': 'battery',
  'شاشة': 'screen', 'ضهر': 'back', 'فيشة الشحن': 'plug', 'منفذ شحن': 'plug', 'علبة الشحن': 'plug',
  'كاميرا': 'camera', 'Face ID': 'face', 'صيانة بوردة': 'chip', 'SSD': 'chip',
  'سماعة': 'speaker', 'سماعة يمين': 'speaker', 'سماعة شمال': 'speaker', 'سبيكر': 'speaker', 'مايك': 'mic',
  'كيبورد': 'keyboard', 'تراك باد': 'keyboard', 'زراير': 'buttons', 'كراون': 'watch', 'تنضيف': 'water'
};

const typeIcon = t => icon(t.startsWith('بوردة: ') ? 'chip' : typeIcons[t]);

const inspIcons = {
  'الشاشة': 'screen', 'البطارية': 'battery', 'الكاميرا الخلفية': 'camera', 'الكاميرا الأمامية': 'selfie', 'حساس المكالمة': 'sensor', 'الشبكة': 'signal', 'البلوتوث': 'bluetooth', 'Face ID': 'face', 'الشحن': 'plug',
  'السماعة والمايك': 'mic', 'الواي فاي': 'wifi', 'الزراير': 'buttons', 'آثار مياه': 'water',
  // آيباد وماك وساعة وإيربودز
  'البصمة': 'face', 'Face ID / البصمة': 'face', 'التاتش': 'touch', 'السبيكر': 'speaker', 'المايك': 'mic', 'القلم': 'pen', 'الباور': 'flash',
  'الكيبورد': 'keyboard', 'التراك باد': 'trackpad', 'الماوس': 'mouse', 'المنافذ': 'port', 'الكاميرا': 'camera', 'الهارد': 'chip', 'المراوح': 'fan',
  'المفصلات': 'laptop', 'خرج الشاشة': 'monitor', 'الكراون': 'watch', 'الزرار الجانبي': 'buttons', 'زرار الأكشن': 'buttons', 'حساس النبض': 'panic', 'الهزاز': 'vibe',
  'سماعة يمين': 'earbuds', 'سماعة شمال': 'earbuds', 'بطارية اليمين': 'battery', 'بطارية الشمال': 'battery', 'بطارية العلبة': 'battery', 'شحن العلبة': 'plug', 'التحكم باللمس': 'touch',
  'عزل الصوت': 'sensor', 'زرار العزل': 'buttons', 'المخدات': 'coil'
};
