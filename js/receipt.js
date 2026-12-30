// ---------- ورقة الجهاز المطبوعة ----------
// price = السعر بس (للعميل)، none = من غير سعر، full = السعر والتكلفة والربح (للمحل)
// الباسورد مابيتطبعش، وملاحظات الفني بتظهر في ورقة المحل بس
const dayOnly = d => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
const receiptNo = x => `R-${String(x.id).padStart(6, '0')}`;
const changedParts = x => (x.part_type || '').split('، ').filter(Boolean);
// لو الفني ماختارش القطعة، الضمان بيبقى على الصيانة نفسها
const underWarranty = x => changedParts(x).length ? changedParts(x) : (x.repair_types || []);
const paperTime = t => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}، ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'ص' : 'م'}`; };

// الفني بينقي المدة من سهم، من غير كتابة
const warrantyTimes = ['شهر', 'شهرين', ...[3, 4, 5, 6, 7, 8, 9, 10].map(n => `${n} شهور`), '11 شهر', 'سنة', 'سنتين', '3 سنين', '4 سنين', '5 سنين'];
const warrantyOptions = (now = '') => ['', ...new Set([...warrantyTimes, now].filter(Boolean))]
  .map(t => `<option value="${esc(t)}" ${t === now ? 'selected' : ''}>${esc(t) || 'من غير ضمان'}</option>`).join('');

// اللوجو والعنوان من جوه الطباعة. الاتنين اختياري وبيتحفظوا في «حسابي»
const logoView = () => safeUrl(me.logo_url) ? `<img src="${esc(safeUrl(me.logo_url))}" alt="لوجو المحل">` : icon('camera');
const logoWord = () => safeUrl(me.logo_url) ? 'غيّر اللوجو' : 'حط صورة اللوجو هنا';
async function savePrintLogo(input) {
  const file = input.files[0];
  if (!file) return;
  msg();
  const logo_url = (await resizeImage(file, 400)).toDataURL('image/png');
  const { error } = await sb.from('profiles').update({ logo_url }).eq('user_id', user.id);
  if (error) throw new Error(error.message);
  await loadProfile(true);
  document.querySelectorAll('[data-logo-view]').forEach(el => { el.innerHTML = logoView(); });
  document.querySelectorAll('[data-logo-word]').forEach(el => { el.textContent = logoWord(); });
}
$('list').addEventListener('change', e => {
  const input = e.target.closest('[data-print-logo]');
  if (input) busy(input, () => savePrintLogo(input).finally(() => { input.value = ''; }));
});

$('list').addEventListener('click', e => {
  const button = e.target.closest('[data-ready-terms]');
  if (!button) return;
  const box = button.closest('.shop-print').querySelector('[data-print-terms]');
  if (box.value.trim() && box.value.trim() !== readyTerms && !confirm('الشروط الجاهزة هتتحط مكان اللي مكتوب. تمام؟')) return;
  box.value = readyTerms; box.focus();
});

// خانات الضمان والزراير جوه كارت الجهاز
function printBox(x) {
  // الضمان بيتكتب مع الفاتورة بس، بعد «تم التسليم»
  const items = underWarranty(x);
  return `<details class="prints"><summary class="btn">${x.delivered_at ? 'اطبع الفاتورة' : 'طباعة'}</summary><div class="prints-row" data-receipt="${esc(x.id)}">
      ${!x.delivered_at ? '' : items.length ? `<fieldset class="warranty"><legend>الضمان على كل قطعة</legend>${items.map(part =>
    `<label><span>${esc(part)}</span><select data-part="${esc(part)}">${warrantyOptions((x.warranty || {})[part])}</select></label>`).join('')}</fieldset>`
    : '<p class="muted">علشان تكتب الضمان، دوس «تعديل» واختار القطعة اللي غيرتها.</p>'}
      <fieldset class="warranty shop-print"><legend>محلك على الورقة <small>(اختياري)</small></legend>
        <div class="logo-edit"><div class="avatar" data-logo-view>${logoView()}</div><label class="btn soft"><b data-logo-word>${logoWord()}</b><input type="file" accept="image/*" data-print-logo></label></div>
        <label class="address"><span>عنوان المحل</span><input data-print-address maxlength="200" autocomplete="street-address" placeholder="اكتب العنوان هنا" value="${esc(me.address)}"></label>
        <p class="muted">بتكتبهم مرة واحدة وبيتحفظوا. لو سبتهم فاضيين الورقة هتتطبع عادي.</p>
        <label class="address"><span>الشروط والأحكام</span><textarea data-print-terms rows="6" maxlength="1500" placeholder="كل شرط في سطر">${esc(me.terms)}</textarea></label>
        <button type="button" class="link" data-ready-terms>حط شروط جاهزة وعدّل عليها</button>
        ${x.delivered_at ? '' : '<p class="muted">الشروط اللي فيها كلمة «ضمان» بتظهر في الفاتورة بس، بعد التسليم.</p>'}
      </fieldset>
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

// ---------- رسمة الجهاز مفكك طبقات: القطعة اللي اتغيرت بتبقى سودا وطالع منها خط لضمانها ----------
// كل طبقة من فوق لتحت، وكل قطعة: [الاسم، x، y، العرض، الطول، دوران الزوايا]. المقاسات من 100
const layersOf = (family, model) => {
  if (family === 'ماك بوك / ماك') {
    const inside = [['بوردة', 8, 8, 84, 26, 3], ['مروحة', 12, 11, 20, 20, 99], ['SSD', 40, 13, 16, 9, 2], ['منفذ شحن', 88, 14, 9, 10, 1], ['بطارية', 14, 48, 72, 40, 4]];
    if (/^MacBook/.test(model)) return { w: 620, h: 430, r: 26, list: [
      { all: 'شاشة', parts: [['', 4, 5, 92, 88, 3], ['كاميرا', 48.5, 1, 3, 3.6, 99]] },
      { parts: [['كيبورد', 14, 8, 72, 46, 3], ['سبيكر', 3, 10, 7, 42, 2], ['', 90, 10, 7, 42, 2], ['تراك باد', 32, 62, 36, 31, 3]] },
      { parts: inside }, { all: 'ضهر', parts: [['', 6, 8, 6, 8, 99], ['', 88, 8, 6, 8, 99], ['', 6, 84, 6, 8, 99], ['', 88, 84, 6, 8, 99]] }] };
    const screen = /^iMac/.test(model);
    return { w: screen ? 620 : 460, h: screen ? 420 : 460, r: screen ? 26 : 80, list: [
      { all: screen ? 'شاشة' : '', parts: [['', 5, 6, 90, 82, 3], ...(screen ? [['كاميرا', 48.5, 1.5, 3, 3.6, 99]] : [])] },
      { parts: [['بوردة', 10, 8, 80, 34, 3], ['SSD', 16, 14, 16, 12, 2], ['منفذ شحن', 78, 12, 9, 12, 1], ['مروحة', 34, 50, 32, 38, 99], ['سبيكر', 10, 56, 14, 30, 3], ['', 76, 56, 14, 30, 3]] },
      { all: 'ضهر', parts: [['', 42, 36, 16, 22, 99]] }] };
  }
  if (family === 'ساعة أبل') return { w: 400, h: 470, r: 120, list: [
    { all: 'شاشة', parts: [['', 9, 8, 82, 84, 70]] },
    { parts: [['بوردة', 14, 12, 72, 28, 8], ['بطارية', 18, 46, 52, 40, 8], ['سبيكر', 76, 50, 9, 30, 4], ['كراون', 93, 26, 9, 16, 4]] },
    { all: 'ضهر', parts: [['', 24, 28, 52, 44, 99]] }] };
  if (family === 'إيربودز') return { w: 560, h: 430, r: 150, list: [
    { all: '', parts: [['سماعة شمال', 13, 22, 30, 40, 99], ['', 23, 56, 10, 30, 12], ['سماعة يمين', 57, 22, 30, 40, 99], ['', 67, 56, 10, 30, 12], ['سبيكر', 23, 32, 10, 14, 99], ['مايك', 25, 80, 6, 7, 99], ['بطارية السماعة', 67, 66, 10, 14, 6]] },
    { parts: [['بطارية العلبة', 28, 22, 44, 40, 6], ['', 34, 74, 32, 12, 4]] },
    { all: 'علبة الشحن', parts: [['', 46, 82, 8, 5, 3]] }] };
  const pad = family === 'آيباد';
  return { w: pad ? 460 : 330, h: pad ? 620 : 650, r: pad ? 34 : 54, list: [
    { all: 'باغة', parts: [['', 4, 2.4, 92, 95.2, 40]] },
    { all: 'شاشة', parts: [['', 5, 3, 90, 94, 38], ['Face ID', 34, 5, 32, 4.4, 99], ['سماعة', 42, 1, 16, 1.6, 2]] },
    { parts: [['بوردة', 58, 5, 34, 46, 8], ['كاميرا', 9, 6, 38, 17, 14], ['فلاش', 49, 7, 6, 3.4, 99], ['سينسور', 49, 14, 6, 6, 3], ['بطارية', 9, 27, 43, 52, 8], ['سبيكر', 60, 80, 30, 9, 5], ['فلاتة شحن', 28, 91, 44, 5.4, 4], ['مايك', 12, 91, 10, 5, 4], ['زراير', 95, 28, 5, 18, 3]] },
    { all: 'ضهر', parts: [['عدسة كاميرا', 9, 5, 38, 18, 18], ['', 30, 40, 40, 20.5, 99]] }] };
};
const partSpot = name => /بوردة/.test(name) ? 'بوردة' : name;

// بترسم الطبقات جوه المساحة، وبترجّع مكان كل قطعة اتغيرت
function drawLayers(c, x, items, left, top, width, height) {
  const { w, h, r, list } = layersOf(x.family, x.model || ''), changed = new Set(items.map(partSpot)), body = changed.has('هاوسينج');
  const ux = .86, uy = .22, vx = -.68, vy = .36, flat = w * uy + h * vy, step = flat * .84;
  const k = Math.min(width / (w * ux - h * vx), height / (flat + step * (list.length - 1) + 14));
  const ox = left + (width - (w * ux - h * vx) * k) / 2 - h * vx * k, oy = top + (height - (flat + step * (list.length - 1) + 14) * k) / 2;
  const spots = {}, ink = '#111827', line = '#8b94a3';
  const shape = (px, py, pw, ph, pr) => { c.beginPath(); c.roundRect(px, py, pw, ph, Math.min(pr, pw / 2, ph / 2)); };
  for (let n = list.length - 1; n >= 0; n--) {
    const { all, parts } = list[n], y0 = oy + step * n * k, last = n === list.length - 1, dark = Boolean(all && changed.has(all)) || last && body;
    const place = dy => c.setTransform(ux * k, uy * k, vx * k, vy * k, ox, y0 + dy);
    // خط متقطع بيوصل الطبقات ببعض
    if (!last) {
      c.setTransform(1, 0, 0, 1, 0, 0); c.setLineDash([5, 9]); c.lineWidth = 2; c.strokeStyle = '#b6bdc8';
      [[0, h - r * .55], [w, r * .55]].forEach(([a, b]) => { const px = ox + (a * ux + b * vx) * k, py = y0 + (a * uy + b * vy) * k; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + step * k); c.stroke(); });
      c.setLineDash([]);
    }
    c.lineWidth = 3 / k; c.strokeStyle = dark ? ink : line;
    place(14 * k); shape(0, 0, w, h, r); c.fillStyle = dark ? '#4b5563' : '#dfe3e9'; c.fill(); c.stroke();
    place(0); shape(0, 0, w, h, r); c.fillStyle = dark ? ink : '#fff'; c.fill(); c.stroke();
    for (const [name, px, py, pw, ph, pr] of parts) {
      const on = name && changed.has(name), a = px * w / 100, b = py * h / 100, aw = pw * w / 100, bh = ph * h / 100;
      shape(a, b, aw, bh, pr * 1.4);
      if (on) { c.fillStyle = dark ? '#fff' : ink; c.fill(); } else if (!dark && name) { c.fillStyle = '#f3f5f8'; c.fill(); }
      c.strokeStyle = on ? (dark ? '#fff' : ink) : dark ? '#7d8796' : line; c.stroke();
      if (on) spots[name] = [ox + ((a + aw / 2) * ux + (b + bh / 2) * vx) * k, y0 + ((a + aw / 2) * uy + (b + bh / 2) * vy) * k, dark];
    }
    // الطبقة كلها: الخط بيطلع من طرفها اليمين
    const edge = [ox + (w * .93 * ux + h * .3 * vx) * k, y0 + (w * .93 * uy + h * .3 * vy) * k, true];
    if (all && changed.has(all)) spots[all] = edge;
    if (last && body) spots['هاوسينج'] = [ox + (w * .93 * ux + h * .62 * vx) * k, y0 + (w * .93 * uy + h * .62 * vy) * k, true];
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  return spots;
}

// صورة الجهاز للورق: الأسود بيفتح سنة علشان مايطلعش كتلة حبر، وحواليها خط رفيع علشان الأبيض يبان على الورق
async function paperLook(x, color, height) {
  try {
    const img = await loadShopLogo(await deviceShot(x.family, x.model, color));
    if (!img) return null;
    const pad = 4, s = height / img.height, w = Math.round(img.width * s), look = document.createElement('canvas'), edge = document.createElement('canvas');
    look.width = edge.width = w + 2 * pad; look.height = edge.height = height + 2 * pad;
    const p = look.getContext('2d'), e = edge.getContext('2d');
    p.imageSmoothingQuality = 'high'; p.drawImage(img, pad, pad, w, height);
    const shot = p.getImageData(0, 0, look.width, look.height), d = shot.data;
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = 34 + 221 * (d[i + k] / 255) ** .8;
    p.putImageData(shot, 0, 0);
    for (let a = 0; a < 16; a++) e.drawImage(look, Math.cos(a * Math.PI / 8) * 2.4, Math.sin(a * Math.PI / 8) * 2.4);
    e.globalCompositeOperation = 'source-in'; e.fillStyle = '#4b5563'; e.fillRect(0, 0, edge.width, edge.height);
    e.globalCompositeOperation = 'source-over'; e.drawImage(look, 0, 0);
    return edge;
  } catch (err) { return null; } // الموديل مالوش صورة: الورقة بتتطبع من غيرها
}

async function repairSheet(x, kind) {
  const { canvas, c, W, H, ink, put } = await newPaper();
  const L = 100, R = W - L, full = R - L, grey = '#4b5563';
  const { color, fault } = splitDetails(x.device_details);
  const money = n => (+n || 0).toLocaleString('en-US'), ltr = t => `\u2066${t}\u2069`;
  const rule = (y, h = 2, from = L, to = R) => { c.fillStyle = ink; c.fillRect(from, y, to - from, h); };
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

  // المحل
  const logo = await loadShopLogo(safeUrl(me.logo_url));
  let nameAt = R;
  if (logo) {
    const s = Math.min(150 / logo.width, 150 / logo.height), w = logo.width * s, h = logo.height * s;
    c.drawImage(logo, R - w, 68 + (150 - h) / 2, w, h); nameAt = R - w - 26;
  }
  put(me.shop_name || '', nameAt, 142, 52, 800, 'right', 760);
  put([me.address, me.phone && ltr(me.phone)].filter(Boolean).join('، '), nameAt, 198, 29, 400, 'right', 860, grey);
  const bill = Boolean(x.delivered_at); // اتسلم: فاتورة من غير QR
  put(bill ? 'فاتورة' : kind === 'full' ? 'ورقة المحل' : 'إيصال استلام', L, 142, bill ? 56 : 40, 800, 'left', 420);
  put(`${ltr(receiptNo(x))}`, L, 194, 32, 600, 'left', 420, grey);

  // الموديل هو العنوان، وجنبه صورته
  const look = await paperLook(x, color, 206), modelAt = look ? R - look.width - 34 : R;
  if (look) c.drawImage(look, R - look.width, 230);
  put(ltr(`${x.family === 'ساعة أبل' ? 'Watch ' : ''}${x.model || ''}`), modelAt, 356, 118, 800, 'right', modelAt - L);
  put([color, x.imei && `السيريال / IMEI: ${ltr(x.imei)}`].filter(Boolean).join('، ') || x.family || '', modelAt, 420, 34, 400, 'right', modelAt - L, grey);
  rule(456, 7);
  const facts = [['العميل', x.customer_name], ['التليفون', x.customer_phone && ltr(x.customer_phone)], ['الفني', x.tech_name],
    ['الحالة', x.status === READY && !x.delivered_at ? READY : { done: 'تم التسليم', fix: 'قيد الإصلاح', wait: 'في الانتظار' }[boxOf(x)]],
    ['وقت الاستلام', paperTime(receivedOf(x))],
    x.delivered_at ? ['اتسلم', paperTime(x.delivered_at)] : ['مدة الإصلاح', hoursOf(x) ? spellWord(hoursOf(x)) : x.repair_at && paperTime(x.repair_at)]].filter(([, v]) => v);
  const col = full / facts.length;
  facts.forEach(([name, value], i) => { put(name, R - i * col, 516, 27, 400, 'right', col - 24, grey); String(value).split('، ').slice(0, 2).forEach((v, n, all) => put(v, R - i * col, 562 + n * 38, n ? 28 : all.length > 1 ? 31 : 34, 600, 'right', col - 24)); });

  // العطل
  const insp = Object.entries(x.inspection || {}).map(([k, v]) => inspText(k, v)).join('، ');
  let y = 624;
  [[fault, 46, 800, 2], [x.diagnosis && `التشخيص: ${x.diagnosis}`, 31, 400, 3], [insp && `فحص الاستلام: ${insp}`, 28, 400, 2]].filter(([t]) => t).forEach(([t, size, weight, max]) => {
    cut(split(t, size, weight, full), max).forEach(l => { y += Math.round(size * 1.5); put(l, R, y, size, weight, 'right', full, size === 28 ? grey : ink); });
    y += 8;
  });

  // الرسمة شمال، والقطع وضمانها يمين
  const low = bill && kind === 'none' ? 1880 : 1620, high = y + 44, items = underWarranty(x), most = Math.max(3, Math.floor((low - high - 90) / 84)), shown = items.length > most ? items.slice(0, most - 1) : items;
  c.save(); c.translate(L, low); c.rotate(-Math.PI / 2); drawBarcode(c, receiptNo(x), 0, 0, Math.min(560, low - high), 62); c.restore();
  const spots = drawLayers(c, x, shown, 190, high, 640, low - high);
  const from = 880;
  // قبل التسليم: القطع بس، من غير كلام عن الضمان
  put(!bill ? 'المطلوب في الجهاز' : changedParts(x).length ? 'اللي اتغير' : 'الصيانة', R, high + 44, 34, 600, 'right', 330, grey);
  if (bill) put('الضمان', from + 160, high + 44, 38, 800, 'center', 320);
  // الترتيب على حسب مكان القطعة في الرسمة، علشان الخطوط ماتتقاطعش
  const rows = shown.map(part => [part, spots[partSpot(part)]]).sort((a, b) => (a[1]?.[1] ?? 9999) - (b[1]?.[1] ?? 9999));
  const gapY = Math.min(138, (low - high - (items.length > shown.length ? 130 : 90)) / Math.max(1, rows.length));
  rows.forEach(([part, spot], i) => {
    const base = high + 70 + gapY * (i + 1) - 14;
    put(part, R, base - 22, bill ? 42 : 48, 800, 'right', bill ? 330 : R - from);
    // الضمان في خانة سودا لوحدها، ومكتوب لحد يوم إيه
    if (bill) {
    const time = (x.warranty || {})[part], till = time && warrantyEnd(time, x.delivered_at), tall = Math.min(till ? 104 : 80, gapY - 14), boxY = base - tall;
    c.beginPath(); c.roundRect(from, boxY, 320, tall, [16, 16, 0, 0]);
    if (time) { c.fillStyle = ink; c.fill(); } else { c.lineWidth = 3; c.strokeStyle = '#8b94a3'; c.stroke(); }
    if (till && tall >= 92) { put(time, from + 160, boxY + 50, 46, 800, 'center', 290, '#fff'); put(`لحد ${dayOnly(till)}`, from + 160, boxY + 88, 28, 600, 'center', 290, '#fff'); }
    else put(till ? `${time}، لحد ${dayOnly(till)}` : time || 'من غير ضمان', from + 160, boxY + tall / 2 + 16, time ? 46 : 32, time ? 800 : 600, 'center', 292, time ? '#fff' : grey);
    }
    rule(base, 3, from - 30, R);
    if (!spot) return;
    // حرف أبيض حوالين الخط علشان يبان فوق الأجزاء السودا
    [['#fff', 10], [ink, 3]].forEach(([tone, thick]) => { c.lineWidth = thick; c.strokeStyle = tone; c.beginPath(); c.moveTo(from - 30, base + 1.5); c.lineTo(spot[0], spot[1]); c.stroke(); });
    c.beginPath(); c.arc(spot[0], spot[1], 11, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.stroke();
  });
  if (items.length > shown.length) put(`و${items.length - shown.length} كمان: ${items.slice(shown.length).map(p => bill ? `${p} (${(x.warranty || {})[p] || 'من غير ضمان'})` : p).join('، ')}`, R, low - 6, 28, 400, 'right', R - from, grey);

  // الإجمالي في خانة لوحده. والمتابعة بالـ QR طول ما الجهاز لسه في المحل
  rule(low + 34, 7);
  const q = low + 66, bottomRow = !bill || kind !== 'none';
  const moneyBox = (x0, y0, w, h, name, value, strong) => {
    c.beginPath(); c.roundRect(x0, y0, w, h, 18); c.lineWidth = strong ? 7 : 3; c.strokeStyle = ink; c.stroke();
    const size = Math.round(h * (strong ? .46 : .36)), wide = w > 900;
    if (wide) { put(name, x0 + w - 40, y0 + h / 2 + 20, 56, 800, 'right', w * .35); }
    else put(name, x0 + w - 24, y0 + (h < 130 ? 36 : 44), h < 130 ? 25 : 31, 600, 'right', w - 48, grey);
    const base = wide ? y0 + h / 2 + size * .36 : y0 + h - (h < 130 ? 20 : 44);
    c.font = '600 34px Alexandria, Cairo, system-ui, sans-serif';
    const unit = c.measureText('جنيه').width;
    put('جنيه', x0 + 28, base, 34, 600, 'left', 110); put(money(value), x0 + 28 + unit + 18, base, size, 800, 'left', w * (wide ? .55 : 1) - unit - 74);
  };
  if (!bill) {
    drawQr(c, TRACK_PAGE + x.track_code, R - 252, q, 252);
    const tw = kind === 'none' ? 1000 : 450;
    put('جهازك فين دلوقتي؟', R - 290, q + 74, 42, 800, 'right', tw);
    split('وجّه كاميرا الموبايل على الكود، وهتعرف جهازك وصل لإيه.', 29, 400, tw).slice(0, 3).forEach((l, i) => put(l, R - 290, q + 128 + i * 44, 29, 400));
  }
  if (kind === 'price') moneyBox(L, q, bill ? full : 600, bill ? 220 : 252, 'الإجمالي', x.price, true);
  if (kind === 'full') {
    const w = bill ? (full - 48) / 3 : 288;
    if (bill) [['الإجمالي', x.price, true], ['تكلفة القطعة', x.part_cost], ['الربح', x.profit]].forEach(([n, v, strong], i) => moneyBox(R - (i + 1) * w - i * 24, q, w, 220, n, v, strong));
    else { moneyBox(L, q, 600, 128, 'الإجمالي', x.price, true); moneyBox(L + w + 24, q + 144, w, 108, 'تكلفة القطعة', x.part_cost); moneyBox(L, q + 144, w, 108, 'الربح', x.profit); }
  }

  // ملاحظات الفني (المحل بس) والشروط على عمودين
  let at = bottomRow ? q + 252 + 36 : low + 66;
  const bottom = H - 78;
  if (kind === 'full' && x.notes) {
    rule(at); at += 42; put('ملاحظات الفني', R, at, 28, 800);
    cut(split(x.notes, 28, 400, full), 2).forEach(l => { at += 42; put(l, R, at, 28, 400, 'right', full); });
    at += 26;
  }
  const conditions = (me.terms || '').split('\n').map(l => l.trim()).filter(l => l && (bill || !/ضمان/.test(l)));
  if (conditions.length) {
    if (bottomRow) rule(at); at += 40; put('الشروط والأحكام', R, at, 27, 800);
    const colW = (full - 50) / 2, terms = conditions.map(l => /^[•\-*]/.test(l) ? l : `• ${l}`);
    let size = 26, lines, gap;
    do { size--; gap = Math.round(size * 1.55); lines = terms.flatMap(t => split(t, size, 400, colW)); } while (size > 18 && Math.ceil(lines.length / 2) * gap > bottom - at - 8);
    const each = Math.min(Math.ceil(lines.length / 2), Math.floor((bottom - at - 8) / gap));
    cut(lines, each * 2).forEach((l, i) => put(l, R - Math.floor(i / each) * (colW + 50), at + 8 + (i % each + 1) * gap, size, 400, 'right', colW));
  }
  put('شكرًا لثقتك فينا', W / 2, H - 44, 28, 600, 'center', full);
  return canvas;
}

async function printRepair(id, kind) {
  const x = allRepairs.find(r => String(r.id) === id), form = [...document.querySelectorAll('[data-receipt]')].find(f => f.dataset.receipt === id);
  if (!x || !form) return;
  msg();
  // الضمان بيتحفظ مع الجهاز، علشان يظهر للعميل في صفحة المتابعة كمان
  const warranty = !x.delivered_at ? x.warranty || {} : Object.fromEntries([...form.querySelectorAll('[data-part]')].map(i => [i.dataset.part, i.value.trim()]).filter(([, v]) => v));
  // العنوان والشروط بيتحفظوا في بيانات المحل، فبيظهروا في كل الورق
  const shop = { address: form.querySelector('[data-print-address]').value.trim(), terms: form.querySelector('[data-print-terms]').value.trim() };
  if (shop.address !== (me.address || '') || shop.terms !== (me.terms || '')) {
    const { error } = await sb.from('profiles').update(shop).eq('user_id', user.id);
    if (error) { $('listSaid').textContent = 'العنوان والشروط ماتحفظوش. اتأكد من النت ودوس تاني.'; $('listSaid').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    await loadProfile(true);
    document.querySelectorAll('[data-print-address]').forEach(i => { i.value = shop.address; });
    document.querySelectorAll('[data-print-terms]').forEach(i => { i.value = shop.terms; });
  }
  // السعر بيظهر للعميل في المتابعة لو الورقة بتاعته مطبوعة بالسعر بس
  const show_price = kind === 'full' ? Boolean(x.show_price) : kind === 'price';
  if (show_price !== Boolean(x.show_price) || JSON.stringify(Object.entries(warranty).sort()) !== JSON.stringify(Object.entries(x.warranty || {}).sort())) {
    const { error } = await sb.from('repairs').update({ warranty, show_price }).eq('id', x.id);
    if (error) { $('listSaid').textContent = 'الضمان ماتحفظش. اتأكد من النت ودوس تاني.'; $('listSaid').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    Object.assign(x, { warranty, show_price });
  }
  await printPaper(await repairSheet(x, kind), `صيانة ${x.model}`, `siyana-${slug(x.model)}-${id}`, 'listSaid');
}
