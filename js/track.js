// صفحة متابعة العميل: بتقرا جهاز واحد بالكود اللي في الـ QR
const API = 'https://wdtrmganassusghrafyw.supabase.co/rest/v1/rpc/track_repair', KEY = 'sb_publishable_3tyjGYBLedvifflWTh073Q_V2Fmsa1-';
const page = document.getElementById('track');
const make = (tag, cls, ...kids) => { const el = document.createElement(tag); if (cls) el.className = cls; el.append(...kids.filter(k => k != null && k !== '')); return el; };
const when = (t, hour) => new Date(t).toLocaleString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', ...(hour ? { hour: 'numeric', minute: '2-digit' } : {}) });
const note = text => page.replaceChildren(make('p', 'note', text));
let shown = '', now = null, look = null;

// المراحل بتمشي لوحدها على مدة الإصلاح اللي الفني كتبها. اللي عليه بس يدوس «جاهز للاستلام».
// لو المدة خلصت وهو لسه مادوسش: late، والعميل بيشوف اعتذار إنه يستنى
const stages = ['wait', 'diag', 'fix', 'ready', 'done'];
const steps = { wait: 'استلمنا جهازك', diag: 'التشخيص', fix: 'الإصلاح', ready: 'جاهز للاستلام', done: 'التسليم' };
const pillText = { wait: 'استلمنا جهازك', diag: 'في التشخيص', fix: 'في الإصلاح', late: 'محتاج وقت زيادة', ready: 'جاهز للاستلام', done: 'تم التسليم' };
function stageOf(d) {
  if (d.step === 'done' || d.step === 'ready') return d.step;
  const from = +new Date(d.received_at), spell = d.repair_at ? new Date(d.repair_at) - from : 0, gone = spell > 0 ? (Date.now() - from) / spell : 0;
  if (gone >= 1) return 'late';
  return stages[Math.max(gone >= .3 ? 2 : gone >= .1 ? 1 : 0, stages.indexOf(d.step))];
}
const receipt = d => `R-${String(d.number).padStart(6, '0')}`;
const pounds = n => (+n).toLocaleString('en-US');

const warrantyLeft = (text, start) => { const end = warrantyEnd(text, start); return end && Math.ceil((end - Date.now()) / 864e5); };
const daysWord = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`;
// كل قطعة: [الاسم، المدة، الكلام، الحالة، السعر]
function warranties(d) {
  const parts = (d.parts || '').split('، ').filter(Boolean);
  return (parts.length ? parts : d.work || []).map(name => {
    const row = one(name), price = +(d.prices || {})[name];
    row[4] = price > 0 ? `${pounds(price)} جنيه` : '';
    return row;
  });
  function one(name) {
    const time = (d.warranty || {})[name];
    if (!time) return [name, d.delivered_at ? 'من غير ضمان' : '', '', ''];
    if (!d.delivered_at) return [name, `ضمان ${time}`, '', ''];
    const left = warrantyLeft(time, d.delivered_at);
    return left == null ? [name, time, '', ''] : left > 0 ? [name, time, `ساري، باقي ${daysWord(left)}`, 'live'] : [name, time, 'انتهى', 'over'];
  }
}
const details = d => [['العطل', d.issue || (d.work || []).join('، ')], ['السيريال / IMEI', d.imei, true], ['تاريخ الاستلام', when(d.received_at)], ['الفني', d.tech]].filter(([, v]) => v);

const paths = { call: 'M6 3h4l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v4a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z', save: 'M12 3v12m-5-5 5 5 5-5M4 20h16', moon: 'M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z' };
function mark(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', paths[name]); svg.append(path);
  return svg;
}
function link(href, cls, ...kids) { const a = make('a', cls, ...kids); a.href = href; return a; }

// صورة الجهاز بنفس لونه
async function deviceLook(d) {
  const keys = (modelColors[d.model] || '').split(' ').filter(k => colorInfo[k]), key = keys.find(k => colorInfo[k][0] === d.color) || keys[0];
  const name = key && realPhoto.design(d.family, d.model, key);
  if (!name) return null;
  const canvas = document.createElement('canvas');
  await realPhoto.draw(canvas, name, colorInfo[key][1]);
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `صورة ${d.model}`);
  return canvas;
}

function draw(d) {
  const phone = (d.phone || '').replace(/\D/g, ''), stage = stageOf(d), at = stage === 'late' ? 2 : stages.indexOf(stage);
  const coming = d.repair_at && new Date(d.repair_at) > Date.now(); // ميعاد لسه ماجاش
  const small = [when(d.received_at, true), '', '', coming && at < 3 ? `الميعاد المتوقع: ${when(d.repair_at, true)}` : '', d.delivered_at ? when(d.delivered_at, true) : ''];

  const theme = make('button', 'theme', mark('moon'));
  theme.type = 'button'; theme.setAttribute('aria-label', 'الوضع الليلي'); theme.setAttribute('aria-pressed', document.documentElement.classList.contains('dark'));
  theme.addEventListener('click', () => {
    const on = document.documentElement.classList.toggle('dark');
    theme.setAttribute('aria-pressed', on);
    try { localStorage.setItem('track-dark', on ? '1' : '0'); } catch (e) { /* التصفح الخاص */ }
  });
  const head = make('header', '', make('div', 'grow', make('h1', '', d.shop || 'متابعة الجهاز'), d.address ? make('p', '', d.address) : null, phone ? make('p', '', make('bdi', '', phone)) : null), theme);
  if (d.logo) { const img = make('img'); img.alt = ''; img.src = d.logo; head.prepend(img); document.querySelector('link[rel=icon]').href = d.logo; }

  const pic = make('div', 'pic');
  const device = make('section', '',
    make('div', 'top', make('div', 'grow', make('h2', '', make('bdi', '', d.model || d.family || 'جهاز')), make('p', 'sub', [d.color, `إيصال \u2066${receipt(d)}\u2069`].filter(Boolean).join('، ')), make('span', `pill ${stage}`, pillText[stage])), pic),
    make('ol', '', ...stages.map((s, i) => {
      const past = i < at || stage === 'done', li = make('li', `step ${past ? 'past' : i === at ? 'now' : ''}`, past ? make('i') : null, make('b', '', steps[s]), small[i] ? make('small', '', small[i]) : null);
      if (i === at) li.setAttribute('aria-current', 'step');
      return li;
    })), at < 3 && coming ? make('p', 'sub plan', 'المراحل ماشية على المدة اللي اتفقت عليها مع المحل.') : null);
  // الخبر المهم أول حاجة بعد اسم المحل: تأخير، جاهز، أو اتسلم
  const news = {
    late: ['بنعتذر لك عن التأخير', 'جهازك محتاج وقت زيادة علشان يطلع مظبوط. استنى شوية، وأول ما يبقى جاهز هتلاقيها مكتوبة هنا.'],
    ready: ['جهازك جاهز للاستلام', `تقدر تيجي تستلمه من ${[d.shop || 'المحل', d.address].filter(Boolean).join('، ')}.`],
    done: ['تم تسليم جهازك', 'شكرًا لثقتك فينا.']
  }[stage];
  const sorry = news ? make('section', `sorry ${stage}`, make('h3', '', news[0]), make('p', '', news[1])) : null;

  const info = make('section', '', make('h3', '', 'التفاصيل'), make('dl', '', ...details(d).map(([name, value, ltr]) => make('div', '', make('dt', '', name), make('dd', '', ltr ? make('bdi', '', value) : value)))));

  const items = [...warranties(d), ...(+d.work_price > 0 ? [['الصيانة', '', '', '', `${pounds(d.work_price)} جنيه`]] : [])];
  const work = items.length ? make('section', '', make('h3', '', !d.delivered_at ? 'المطلوب في الجهاز' : d.parts ? 'القطع اللي اتغيرت والضمان' : 'الصيانة والضمان'),
    make('dl', '', ...items.map(([name, time, text, state, cost]) => make('div', '', make('dt', '', name), make('dd', '', cost ? make('span', 'cost', cost) : null, time ? make('span', cost ? 'time' : '', time) : null, text ? make('span', `left ${state}`, text) : null)))),
    d.delivered_at || !items.some(i => i[1]) ? null : make('p', 'sub', 'الضمان بيبدأ من يوم ما تستلم الجهاز.')) : null;

  const total = d.price != null ? make('section', 'total', make('span', '', 'الإجمالي'), make('b', '', pounds(d.price), make('small', '', ' جنيه'))) : null;

  const save = make('button', 'btn line', mark('save'), 'احفظ صورة');
  save.type = 'button'; save.addEventListener('click', () => saveImage(d));
  const acts = make('section', 'acts', save, phone ? link(`tel:${phone}`, 'btn', mark('call'), 'اتصال') : null, phone ? link(`https://wa.me/${phone.replace(/^0/, '20')}`, 'btn wa', 'واتساب') : null);

  // بعد التسليم الكود في الفاتورة مكتوب عليه «الضمان»، فالضمان أول حاجة
  page.replaceChildren(...[head, sorry, ...(d.delivered_at ? [work, device, info] : [device, info, work]), total, acts, make('p', 'foot', `الصفحة بتتحدّث لوحدها${d.shop ? `. ${d.shop} ${new Date().getFullYear()}` : ''}`)].filter(Boolean));
  document.title = d.shop || 'متابعة الجهاز';
  look = null;
  deviceLook(d).then(canvas => { if (canvas && now === d) { look = canvas; pic.append(canvas); } }).catch(() => { /* من غير صورة */ });
}

// صورة واحدة فيها كل البيانات، العميل يحتفظ بيها
async function saveImage(d) {
  await document.fonts.ready;
  const W = 1080, P = 72, rows = [...details(d), ...warranties(d).filter(([, t, , , cost]) => t || cost).map(([n, t, x, , cost]) => [n, [cost, x ? `${/^ضمان/.test(t) ? '' : 'ضمان '}${t} (${x})` : t && !/ضمان/.test(t) ? `ضمان ${t}` : t].filter(Boolean).join('، ')])];
  if (+d.work_price > 0) rows.push(['الصيانة', `${pounds(d.work_price)} جنيه`]);
  if (d.price != null) rows.push(['الإجمالي', `${pounds(d.price)} جنيه`]);
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  canvas.width = W; canvas.height = 620 + rows.length * 96 + 130;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, canvas.height); c.fillStyle = '#1b2432'; c.fillRect(0, 0, W, 210);
  c.direction = 'rtl';
  const put = (text, x, y, size, weight, align, max, color) => { c.fillStyle = color; c.textAlign = align; do { c.font = `${weight} ${size}px Alexandria, Cairo, system-ui, sans-serif`; } while (c.measureText(text).width > max && --size > 16); c.fillText(text, x, y); };
  put(d.shop || '', W - P, 100, 56, 800, 'right', W - 2 * P, '#fff');
  put([d.address, d.phone && `\u2066${d.phone}\u2069`].filter(Boolean).join('، '), W - P, 160, 30, 400, 'right', W - 2 * P, '#dfe5ee');
  const room = look ? W - 2 * P - 280 : W - 2 * P;
  put(`\u2066${d.model || ''}\u2069`, W - P, 320, 58, 800, 'right', room, '#111827');
  put([d.color, `\u2066${receipt(d)}\u2069`].filter(Boolean).join('، '), W - P, 382, 34, 400, 'right', room, '#4b5563');
  put(pillText[stageOf(d)], W - P, 470, 44, 800, 'right', room, '#0b6b3a');
  if (look) { const s = Math.min(260 / look.width, 300 / look.height); c.drawImage(look, P, 250, look.width * s, look.height * s); }
  rows.forEach(([name, value, ltr], i) => {
    const y = 640 + i * 96;
    put(name, W - P, y, 34, 400, 'right', 330, '#4b5563'); put(ltr ? `\u2066${value}\u2069` : value, P, y, 36, 600, 'left', W - 2 * P - 350, '#111827');
    c.fillStyle = '#e3e7ed'; c.fillRect(P, y + 30, W - 2 * P, 2);
  });
  put(when(Date.now(), true), W / 2, canvas.height - 50, 28, 400, 'center', W - 2 * P, '#4b5563');
  const blob = await new Promise(done => canvas.toBlob(done, 'image/png')), file = new File([blob], `${receipt(d)}.png`, { type: 'image/png' });
  // على الموبايل بتفتح قايمة المشاركة، وفيها «حفظ الصورة»
  if (navigator.maxTouchPoints && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = link(URL.createObjectURL(blob), ''); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

async function load() {
  const code = location.hash.slice(1) || new URLSearchParams(location.search).get('c') || ''; // ?c= من زرار رسالة الواتساب
  if (!/^[0-9a-f]{32}$/.test(code)) return note('اللينك ناقص. صوّر الكود اللي في الورقة تاني.');
  try {
    const r = await fetch(API, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ code }), cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const text = await r.text();
    const got = JSON.parse(text), key = text + (got ? stageOf(got) : '');
    if (key === shown) return;
    shown = key;
    now = got;
    if (now) draw(now); else note('مش لاقيين الجهاز ده. كلّم المحل اللي استلم منك.');
  } catch (e) { if (!shown) note('الصفحة ماحمّلتش. اتأكد من النت وافتحها تاني.'); }
}
let dark = null;
try { dark = localStorage.getItem('track-dark'); } catch (e) { /* التصفح الخاص */ }
document.documentElement.classList.toggle('dark', dark ? dark === '1' : matchMedia('(prefers-color-scheme: dark)').matches);
load();
addEventListener('hashchange', load);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
setInterval(() => { if (!document.hidden) load(); }, 15000);
