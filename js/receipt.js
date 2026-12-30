// ---------- ورقة الجهاز المطبوعة ----------
// price = السعر بس (للعميل)، none = من غير سعر، full = السعر والتكلفة والربح (للمحل)
// الباسورد مابيتطبعش، وملاحظات الفني بتظهر في ورقة المحل بس
const receiptNo = x => `R-${String(x.id).padStart(6, '0')}`;
const changedParts = x => (x.part_type || '').split('، ').filter(Boolean);
// لو الفني ماختارش القطعة، الضمان بيبقى على الصيانة نفسها
const underWarranty = x => changedParts(x).length ? changedParts(x) : (x.repair_types || []);
const paperTime = t => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}، ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'ص' : 'م'}`; };

// الفني بينقي المدة من سهم، من غير كتابة
const warrantyTimes = ['شهر', 'شهرين', ...[3, 4, 5, 6, 7, 8, 9, 10].map(n => `${n} شهور`), '11 شهر', 'سنة', 'سنتين', '3 سنين', '4 سنين', '5 سنين'];
const warrantyOptions = (now = '') => ['', ...new Set([...warrantyTimes, now].filter(Boolean))]
  .map(t => `<option value="${esc(t)}" ${t === now ? 'selected' : ''}>${esc(t) || 'من غير ضمان'}</option>`).join('');

// خانات الضمان والزراير جوه كارت الجهاز
function printBox(x) {
  const items = underWarranty(x);
  return `<details class="prints"><summary class="btn">طباعة</summary><div class="prints-row" data-receipt="${esc(x.id)}">
      ${items.length ? `<fieldset class="warranty"><legend>الضمان على كل قطعة</legend>${items.map(part =>
    `<label><span>${esc(part)}</span><select data-part="${esc(part)}">${warrantyOptions((x.warranty || {})[part])}</select></label>`).join('')}</fieldset>`
    : '<p class="muted">علشان تكتب الضمان، دوس «تعديل» واختار القطعة اللي غيرتها.</p>'}
      ${me.address && me.terms ? '' : '<button type="button" class="link" data-shop-info>ضيف عنوان محلك وشروط الضمان علشان يظهروا في الورقة</button>'}
      <button type="button" class="btn soft" data-print="price" data-id="${esc(x.id)}">بالسعر بس <small>(للعميل، من غير الربح)</small></button>
      <button type="button" class="btn soft" data-print="none" data-id="${esc(x.id)}">من غير سعر</button>
      <button type="button" class="btn soft" data-print="full" data-id="${esc(x.id)}">بالسعر والتكلفة والربح <small>(ليك إنت)</small></button>
    </div></details>`;
}

const readyTerms = `الضمان على القطعة اللي اتغيرت بس، وللمدة المكتوبة في الورقة.
الضمان بيبدأ من يوم تسليم الجهاز للعميل، ولازم الورقة تكون موجودة.
الضمان مابيشملش الكسر أو الوقوع أو دخول المياه.
الضمان بيتلغي لو الجهاز اتفتح أو اتصلح في مكان تاني.
فتح الجهاز ممكن يقلل مقاومته للمياه.
جرّب الجهاز قبل ما تستلمه.`;
$('termsReady').addEventListener('click', () => { $('pTerms').value = readyTerms; $('pTerms').focus(); });

const loadShopLogo = url => new Promise(done => {
  if (!url) return done(null);
  const img = new Image();
  if (!url.startsWith('data:')) img.crossOrigin = 'anonymous';
  img.onload = () => done(img); img.onerror = () => done(null);
  img.src = url;
});

async function repairSheet(x, kind) {
  const { canvas, c, W, H, ink, put } = await newPaper();
  const L = 100, R = W - L, gap = 28, full = R - L, half = (full - gap) / 2, grey = '#4b5563';
  const { color, fault } = splitDetails(x.device_details);
  const money = n => `${(+n || 0).toLocaleString('en-US')} جنيه`;
  const ltr = t => `\u2066${t}\u2069`;
  const round = (x0, y0, w, h, r = 18) => { c.beginPath(); c.roundRect(x0, y0, w, h, r); };
  const box = (x0, y0, w, h, title) => {
    if (title) { c.save(); round(x0, y0, w, h); c.clip(); c.fillStyle = '#f1f3f5'; c.fillRect(x0, y0, w, 68); c.fillStyle = ink; c.fillRect(x0, y0 + 66, w, 3); c.restore(); put(title, x0 + w - 28, y0 + 46, 32, 600, 'right', w - 56); }
    c.strokeStyle = ink; c.lineWidth = 3; round(x0, y0, w, h); c.stroke();
  };
  const split = (text, size, weight, width) => {
    c.font = `${weight} ${size}px Alexandria, Cairo, system-ui, sans-serif`;
    const lines = [];
    for (const para of String(text).split('\n')) {
      let l = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        if (l && c.measureText(`${l} ${word}`).width > width) { lines.push(l); l = word; } else l = l ? `${l} ${word}` : word;
      }
      if (l) lines.push(l);
    }
    return lines;
  };
  const cut = (lines, max) => lines.length > max ? [...lines.slice(0, max - 1), `${lines[max - 1]}…`] : lines;

  // فوق: المحل يمين، ونوع الورقة ورقمها شمال
  const logo = await loadShopLogo(safeUrl(me.logo_url));
  let nameAt = R;
  if (logo) {
    const s = Math.min(180 / logo.width, 180 / logo.height), w = logo.width * s, h = logo.height * s;
    c.drawImage(logo, R - w, 100 + (180 - h) / 2, w, h);
    nameAt = R - w - 30;
  }
  const side = 500, nameRoom = nameAt - L - side - 40;
  put(me.shop_name || '', nameAt, 160, 60, 800, 'right', nameRoom);
  put('مركز صيانة', nameAt, 214, 32, 400, 'right', nameRoom, grey);
  cut(split(me.address || '', 30, 400, nameRoom), 2).forEach((l, i) => put(l, nameAt, 262 + i * 42, 30, 400, 'right', nameRoom));
  c.fillStyle = '#111'; round(L, 100, side, 84, 14); c.fill();
  put(kind === 'full' ? 'ورقة المحل' : x.delivered_at ? 'إيصال تسليم' : 'إيصال استلام', L + side / 2, 157, 42, 800, 'center', side - 40, '#fff');
  drawBarcode(c, receiptNo(x), L, 204, side, 66);
  put(`رقم الإيصال: ${ltr(receiptNo(x))}`, L + side / 2, 314, 32, 600, 'center', side);
  put(paperTime(x.delivered_at || x.created_at), L + side / 2, 356, 28, 400, 'center', side, grey);

  // العميل والجهاز
  let y = 396;
  const card = (x0, title, head, rows) => {
    box(x0, y, half, 300, title);
    put(head, x0 + half - 28, y + 126, 40, 800, 'right', half - 56);
    rows.filter(([, v]) => v).slice(0, 3).forEach(([name, value], i) => {
      put(name, x0 + half - 28, y + 182 + i * 48, 30, 400, 'right', half * .4, grey);
      put(String(value), x0 + 28, y + 182 + i * 48, 32, 600, 'left', half * .56);
    });
  };
  card(R - half, 'العميل', x.customer_name || 'عميل', [['التليفون', x.customer_phone && ltr(x.customer_phone)], ['الفني', x.tech_name],
    ['ميعاد الإصلاح', !x.delivered_at && x.repair_at && paperTime(x.repair_at)]]);
  card(L, 'الجهاز', ltr(x.model), [['اللون', color], ['السيريال / IMEI', x.imei && ltr(x.imei)]]);
  y += 300 + gap;

  // العطل، وتحته الحالة والقطع وضمان كل قطعة
  const insp = Object.entries(x.inspection || {}).map(([k, v]) => inspText(k, v)).join('، ');
  const about = [[fault, 36, 600, 3], [x.diagnosis && `التشخيص: ${x.diagnosis}`, 30, 400, 3], [insp && `فحص الاستلام: ${insp}`, 28, 400, 2]]
    .filter(([t]) => t).flatMap(([t, size, weight, max]) => cut(split(t, size, weight, full - 56), max).map(l => [l, size, weight]));
  if (!about.length) about.push([(x.repair_types || []).join('، ') || 'صيانة', 36, 600]);
  const items = underWarranty(x), shown = items.slice(0, items.length > 6 ? 5 : 6);
  const top = 68 + 24 + about.length * 50 + 14, strip = 86 + Math.max(1, shown.length + (items.length > 6)) * 48;
  box(L, y, full, top + strip, 'العطل والتشخيص');
  about.forEach(([l, size, weight], i) => put(l, R - 28, y + 124 + i * 50, size, weight, 'right', full - 56));
  const s = y + top, third = full / 3;
  c.fillStyle = ink; c.fillRect(L, s, full, 3); c.fillRect(L + third, s, 3, strip); c.fillRect(L + 2 * third, s, 3, strip);
  const mid = i => R - third * (i + .5), cell = (i, n, text, weight = 800) => put(text, mid(i), s + 100 + n * 48, 34, weight, 'center', third - 36);
  ['الحالة', changedParts(x).length ? 'القطع اللي اتغيرت' : 'الصيانة', 'الضمان من يوم التسليم'].forEach((t, i) => put(t, mid(i), s + 48, 28, 400, 'center', third - 30, grey));
  cell(0, 0, x.status === READY && !x.delivered_at ? READY : { done: 'تم التسليم', fix: 'قيد الإصلاح', wait: 'في الانتظار' }[boxOf(x)]);
  if (!items.length) { cell(1, 0, '-'); cell(2, 0, '-'); }
  shown.forEach((part, i) => { cell(1, i, part); cell(2, i, (x.warranty || {})[part] || 'من غير ضمان'); });
  if (items.length > 6) cell(1, 5, `و${items.length - 5} كمان`);
  y += top + strip + gap;

  // المتابعة يمين، والحساب شمال
  const wide = kind === 'none' ? full : half, tall = 330;
  box(R - wide, y, wide, tall);
  drawQr(c, TRACK_PAGE + x.track_code, R - 270, y + 24, 246);
  const tx = R - 300, tw = wide - 330;
  put('تابع جهازك', tx, y + 86, 40, 800, 'right', tw);
  split('وجّه كاميرا الموبايل على الكود، وهتشوف جهازك وصل لإيه والضمان بتاعه.', 28, 400, tw).slice(0, 5).forEach((l, i) => put(l, tx, y + 138 + i * 42, 28, 400, 'right', tw));
  put(`رقم الإيصال: ${ltr(receiptNo(x))}`, R - 28, y + tall - 22, 28, 600, 'right', wide - 56);
  if (kind !== 'none') {
    box(L, y, half, tall);
    const rows = kind === 'full' ? [['السعر', x.price], ['تكلفة القطعة', x.part_cost]] : [['الصيانة وقطع الغيار', x.price]];
    rows.forEach(([name, value], i) => { put(name, L + half - 28, y + 74 + i * 62, 34, 400, 'right', half * .5); put(money(value), L + 28, y + 74 + i * 62, 36, 600, 'left', half * .44); });
    c.save(); round(L, y, half, tall); c.clip(); c.fillStyle = '#111'; c.fillRect(L, y + tall - 104, half, 104); c.restore();
    put(kind === 'full' ? 'الربح' : 'الإجمالي', L + half - 28, y + tall - 36, 42, 800, 'right', half * .4, '#fff');
    put(money(kind === 'full' ? x.profit : x.price), L + 28, y + tall - 36, 46, 800, 'left', half * .54, '#fff');
  }
  y += tall + gap;

  // ملاحظات الفني (المحل بس) وشروط الضمان
  const end = H - 270;
  const block = (title, text, max, dashed) => {
    let size = 29, lines, step;
    do { size--; step = Math.round(size * 1.6); lines = split(text, size, 400, full - 90); } while (size > 22 && 90 + lines.length * step > max);
    const room = Math.floor((max - 90) / step);
    if (room < 1) return;
    lines = cut(lines, room);
    const h = 90 + lines.length * step;
    c.save(); if (dashed) c.setLineDash([12, 9]); c.strokeStyle = ink; c.lineWidth = 2; round(L, y, full, h); c.stroke(); c.restore();
    put(title, R - 28, y + 50, 32, 800);
    lines.forEach((l, i) => put(l, R - 28, y + 98 + i * step, size, 400, 'right', full - 56));
    y += h + gap;
  };
  if (kind === 'full' && x.notes) block('ملاحظات الفني', x.notes, Math.min(320, end - y));
  if (me.terms) block('الشروط والأحكام', me.terms.split('\n').map(l => l.trim()).filter(Boolean).map(l => /^[•\-*]/.test(l) ? l : `• ${l}`).join('\n'), end - y, true);

  // تحت: شكر وعنوان المحل
  c.fillStyle = ink; c.fillRect(L, H - 240, full, 4);
  put('شكرًا لثقتك فينا', R, H - 178, 38, 800, 'right', full * .5);
  put([me.shop_name, me.address].filter(Boolean).join('، '), R, H - 128, 30, 400, 'right', full * .68);
  if (me.phone) { put('للتواصل', L, H - 178, 30, 400, 'left', full * .28, grey); put(ltr(me.phone), L, H - 128, 36, 800, 'left', full * .28); }
  return canvas;
}

async function printRepair(id, kind) {
  const x = allRepairs.find(r => String(r.id) === id), form = [...document.querySelectorAll('[data-receipt]')].find(f => f.dataset.receipt === id);
  if (!x || !form) return;
  msg();
  // الضمان بيتحفظ مع الجهاز، علشان يظهر للعميل في صفحة المتابعة كمان
  const warranty = Object.fromEntries([...form.querySelectorAll('[data-part]')].map(i => [i.dataset.part, i.value.trim()]).filter(([, v]) => v));
  // السعر بيظهر للعميل في المتابعة لو الورقة بتاعته مطبوعة بالسعر بس
  const show_price = kind === 'full' ? Boolean(x.show_price) : kind === 'price';
  if (show_price !== Boolean(x.show_price) || JSON.stringify(Object.entries(warranty).sort()) !== JSON.stringify(Object.entries(x.warranty || {}).sort())) {
    const { error } = await sb.from('repairs').update({ warranty, show_price }).eq('id', x.id);
    if (error) { $('listSaid').textContent = 'الضمان ماتحفظش. اتأكد من النت ودوس تاني.'; $('listSaid').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    Object.assign(x, { warranty, show_price });
  }
  await printPaper(await repairSheet(x, kind), `صيانة ${x.model}`, `siyana-${slug(x.model)}-${id}`, 'listSaid');
}
