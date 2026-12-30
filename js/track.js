// صفحة متابعة العميل: بتقرا جهاز واحد بالكود اللي في الـ QR
const API = 'https://wdtrmganassusghrafyw.supabase.co/rest/v1/rpc/track_repair', KEY = 'sb_publishable_3tyjGYBLedvifflWTh073Q_V2Fmsa1-';
const page = document.getElementById('track');
const make = (tag, cls, ...kids) => { const el = document.createElement(tag); if (cls) el.className = cls; el.append(...kids.filter(k => k != null && k !== '')); return el; };
const when = (t, hour) => new Date(t).toLocaleString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', ...(hour ? { hour: 'numeric', minute: '2-digit' } : {}) });
const note = text => page.replaceChildren(make('p', 'note', text));
let shown = '';

function link(href, text, cls) { const a = make('a', cls, text); a.href = href; return a; }

function draw(d) {
  const phone = (d.phone || '').replace(/\D/g, '');
  const at = { wait: 0, fix: 1, done: 2 }[d.step];
  const steps = [['استلمنا جهازك', when(d.received_at, true)],
    ['جهازك بيتصلح', at < 2 && d.repair_at ? `الميعاد المتوقع: ${when(d.repair_at, true)}` : ''],
    ['استلمت جهازك', d.delivered_at ? when(d.delivered_at, true) : '']];
  const name = make('bdi', '', d.model || d.family || 'جهاز');
  const device = make('section', '', make('h2', '', name), make('p', 'sub', [d.color, `إيصال رقم \u2066R-${String(d.number).padStart(6, '0')}\u2069`].filter(Boolean).join('، ')),
    make('ol', '', ...steps.map(([title, small], i) => {
      const past = i < at || at === 2, li = make('li', `step ${past ? 'past' : i === at ? 'now' : ''}`, past ? make('i') : null, make('b', '', title), small ? make('small', '', small) : null);
      if (i === at) li.setAttribute('aria-current', 'step');
      return li;
    })));

  const parts = (d.parts || '').split('، ').filter(Boolean), items = parts.length ? parts : d.work || [];
  const work = items.length ? make('section', '', make('h3', '', parts.length ? 'القطع اللي اتغيرت والضمان' : 'الصيانة والضمان'),
    make('dl', '', ...items.map(p => make('div', '', make('dt', '', p), make('dd', '', (d.warranty || {})[p] || 'من غير ضمان')))),
    make('p', 'sub', 'الضمان بيبدأ من يوم ما تستلم الجهاز.')) : null;

  const shop = make('section', '', make('h3', '', 'محتاج تسأل؟ كلّم المحل'),
    phone ? make('div', 'call', link(`tel:${phone}`, 'اتصال', 'btn'), link(`https://wa.me/${phone.replace(/^0/, '20')}`, 'واتساب', 'btn wa')) : null);

  const head = make('header', '', make('div', '', make('h1', '', d.shop || 'متابعة الجهاز'), d.address ? make('p', '', d.address) : null, phone ? make('p', '', make('bdi', '', phone)) : null));
  if (d.logo) { const img = make('img'); img.alt = ''; img.src = d.logo; head.prepend(img); document.querySelector('link[rel=icon]').href = d.logo; }
  page.replaceChildren(...[head, device, work, d.shop ? shop : null, make('p', 'foot', 'الصفحة بتتحدّث لوحدها')].filter(Boolean));
  document.title = d.shop || 'متابعة الجهاز';
}

async function load() {
  const code = location.hash.slice(1);
  if (!/^[0-9a-f]{32}$/.test(code)) return note('اللينك ناقص. صوّر الكود اللي في الورقة تاني.');
  try {
    const r = await fetch(API, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ code }), cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const text = await r.text();
    if (text === shown) return;
    shown = text;
    const d = JSON.parse(text);
    if (d) draw(d); else note('مش لاقيين الجهاز ده. كلّم المحل اللي استلم منك.');
  } catch (e) { if (!shown) note('الصفحة ماحمّلتش. اتأكد من النت وافتحها تاني.'); }
}
load();
addEventListener('hashchange', load);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
setInterval(() => { if (!document.hidden) load(); }, 60000);
