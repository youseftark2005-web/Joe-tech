// ---------- كشف الجهاز ----------
// كل مكوّن: [الاسم, الأيقونة, الاختيارات]. الاختيار الأول سليم، والأخير مشكلة
const usual = ['سليم', 'عطلان'], swapped = ['سليم', 'متغيّر', 'عطلان'];
const checkItems = [
  ['الشاشة', 'screen', swapped], ['البطارية', 'battery', swapped], ['الضهر', 'back', swapped], ['الخرابيش', 'glass', ['مفيش', 'بسيطة', 'كتير']],
  ['الكاميرا الخلفية', 'camera', swapped], ['الكاميرا الأمامية', 'selfie', usual], ['الفلاش', 'flash', usual], ['Face ID / البصمة', 'face', usual], ['حساس المكالمة', 'sensor', usual],
  ['السماعة', 'speaker', usual], ['السبيكر', 'speaker', usual], ['المايك', 'mic', usual], ['الهزاز', 'phone', usual], ['الزراير', 'buttons', usual], ['الشحن', 'plug', usual],
  ['الشبكة', 'signal', usual], ['لوكد الشبكة', 'signal', ['مفتوح', 'لوكد']], ['الواي فاي', 'wifi', usual], ['البلوتوث', 'bluetooth', usual], ['iCloud', 'user', ['مفتوح', 'مقفول']], ['آثار مياه', 'water', ['مفيش', 'فيه']]
];
const NOT_THERE = 'مش فيه'; // للساعات والإيربودز والماك والآيباد، لأن فيه مكونات مش موجودة فيهم
const checkStates = ['ممتاز', 'جيد جدًا', 'جيد', 'ضعيف'];
let allChecks = [], checkUrls = {}, checkEditing = null, checkClock = null;

$('checkParts').innerHTML = checkItems.map(([name, shape, options], i) => `<div class="insp"><span>${icon(shape)}${name}</span>
  <div class="seg">${options.map((o, n) => `<label class="${n === 0 ? 'good' : n === options.length - 1 ? 'bad' : 'mid'}"><input type="radio" name="check${i}" data-n="${name}" value="${o}"><span>${stateText(name, o)}</span></label>`).join('')}${options[0] === 'سليم' ? weakPick(`check${i}`, name) : ''}${canSkip(name) ? `<label class="skip"><input type="radio" name="check${i}" data-n="${name}" value="${CANT_TEST}"><span>${CANT_TEST}</span></label>` : ''}<label class="none"><input type="radio" name="check${i}" data-n="${name}" value="${NOT_THERE}"><span>${NOT_THERE}</span></label></div>${canSkip(name) ? weakBox(name) : ''}</div>`).join('');
$('checkState').innerHTML = checkStates.map(o => `<label><input type="radio" name="checkState" value="${o}"><span>${o}</span></label>`).join('');
$('checkModel').innerHTML = '<option value="">اختار الجهاز</option>' + Object.keys(families).map(family => modelGroups(family, family === 'ساعة أبل' ? 'Apple Watch ' : '')).join('');

$('checkBattery').innerHTML = '<option value="">اختار</option>' + Array.from({ length: 100 }, (_, i) => `<option value="${100 - i}">${100 - i}%</option>`).join('');

const checkDay = d => d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const checkHour = d => d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
// التاريخ والوقت تحت الكشف بيمشوا لوحدهم، وبيثبتوا على وقت الحفظ لو بتعدّل كشف قديم
function checkStamp() {
  const old = checkEditing && allChecks.find(x => String(x.id) === checkEditing);
  const d = old ? new Date(old.created_at) : new Date();
  $('checkDate').textContent = checkDay(d);
  $('checkTime').textContent = checkHour(d);
}

function checkReset(x) {
  checkEditing = x ? String(x.id) : null;
  const v = x || {}, parts = v.parts || {};
  shopFine();
  $('checkShop').value = v.shop_name || ''; // فاضية في كل كشف جديد
  $('checkTech').value = x ? v.tech_name || '' : me.tech_name || '';
  $('checkCustName').value = v.customer_name || '';
  $('checkCustPhone').value = v.customer_phone || '';
  const model = $('checkModel');
  if (v.model && ![...model.options].some(o => o.value === v.model)) model.add(new Option(v.model, v.model)); // اسم قديم مش في القايمة
  model.value = v.model || '';
  $('checkSerial').value = v.serial || '';
  setSerialShot('checkSerial', null, v.serial_photo || null, checkUrls[v.serial_photo] || '');
  $('checkBattery').value = v.battery_health || '';
  $('checkCycles').value = v.battery_cycles ?? '';
  $('checkNotes').value = v.notes || '';
  $('checkParts').querySelectorAll('.seg input').forEach(i => {
    const saved = parts[i.dataset.n];
    i.checked = i.value === baseState(saved);
    if (i.value === CANT_TEST) i.closest('.insp').querySelector('.weak-note input').value = partNote(saved);
  });
  $('checkParts').querySelectorAll('.missing').forEach(row => row.classList.remove('missing'));
  checkDevice();
  $('checkState').querySelectorAll('input').forEach(i => { i.checked = i.value === v.condition; });
  $('checkSave').textContent = x ? 'حفظ التعديل' : 'احفظ الكشف';
  $('checkCancel').classList.toggle('hidden', !x);
  checkStamp();
}

// لازم كل مكوّن يتأكد عليه قبل الحفظ
const checkMissing = () => [...$('checkParts').children].filter(row => !row.querySelector('input:checked'));
function checkProgress() {
  const missing = checkMissing(), all = checkItems.length;
  $('checkCount').textContent = missing.length ? `اتأكدت من ${all - missing.length} من ${all}` : `اتأكدت من كل المكونات ✓`;
  $('checkCount').classList.toggle('done', !missing.length);
  $('checkParts').querySelectorAll('.missing').forEach(row => { if (!missing.includes(row)) row.classList.remove('missing'); });
}

// «مش فيه» بتظهر للأجهزة اللي مش أيفون بس
function checkDevice() {
  const model = $('checkModel').value, other = Boolean(model) && !model.startsWith('iPhone');
  $('checkParts').classList.toggle('others', other);
  // الإيربودز مابتقولش صحة البطارية ولا عدد الشحنات
  const pods = model.startsWith('AirPods');
  $('checkPower').classList.toggle('hidden', pods);
  ['checkBattery', 'checkCycles'].forEach(id => { $(id).disabled = pods; });
  if (!other) $('checkParts').querySelectorAll('.none input:checked').forEach(i => { i.checked = false; });
  checkProgress();
}

function shopMissing() {
  $('checkShopMsg').textContent = 'اكتب اسم المكان';
  $('checkShop').classList.add('bad-field');
  $('checkShop').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('checkShop').focus({ preventScroll: true });
}
function shopFine() {
  $('checkShopMsg').textContent = '';
  $('checkShop').classList.remove('bad-field');
}

async function saveCheck() {
  msg();
  const shop = $('checkShop').value.trim();
  if (!shop) return shopMissing();
  if (!$('checkModel').value) return msg('اختار الجهاز الأول');
  const missing = checkMissing();
  if (missing.length) {
    missing.forEach(row => row.classList.add('missing'));
    $('checkCount').textContent = missing.length === 1 ? 'فاضل مكوّن واحد ماتأكدتش منه' : `فاضل ${missing.length} ماتأكدتش منهم، متعلّمين بالأحمر`;
    missing[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
    return missing[0].querySelector('input').focus({ preventScroll: true });
  }
  const parts = {};
  $('checkParts').querySelectorAll('input:checked').forEach(i => { parts[i.dataset.n] = pickedState(i); });
  const pods = $('checkBattery').disabled;
  if (!pods && (!$('checkBattery').value || !/^\d{1,4}$/.test($('checkCycles').value))) return msg('اختار صحة البطارية واكتب عدد الشحنات');
  const state = $('checkState').querySelector('input:checked');
  const row = {
    shop_name: shop,
    tech_name: $('checkTech').value.trim(),
    customer_name: $('checkCustName').value.trim(),
    customer_phone: digits($('checkCustPhone').value),
    model: $('checkModel').value,
    serial: digits($('checkSerial').value).toUpperCase(),
    battery_health: pods ? null : +$('checkBattery').value,
    battery_cycles: pods ? null : +$('checkCycles').value,
    parts,
    condition: state ? state.value : null,
    notes: $('checkNotes').value.trim()
  };
  const old = ((checkEditing && allChecks.find(x => String(x.id) === checkEditing)) || {}).serial_photo || null;
  row.serial_photo = await saveSerialShot('checkSerial');
  const { error } = checkEditing ? await sb.from('device_checks').update(row).eq('id', checkEditing) : await sb.from('device_checks').insert(row);
  if (error) {
    if (row.serial_photo && row.serial_photo !== old) await removePhotos([row.serial_photo]);
    return msg(error.message);
  }
  if (old && old !== row.serial_photo) await removePhotos([old]);
  checkReset();
  await loadChecks();
  $('checkList').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function checkCard(x) {
  const when = new Date(x.created_at);
  const tags = checkItems.filter(([name]) => (x.parts || {})[name]).map(([name, , options]) => {
    const value = x.parts[name], n = options.indexOf(value);
    return `<span class="tag ${value === NOT_THERE || isCant(value) ? '' : isWeak(value) ? 'mid' : n === 0 ? 'good' : n > 0 && n < options.length - 1 ? 'mid' : 'bad'}">${esc(name)}: ${esc(stateText(name, value))}</span>`;
  }).join('');
  const facts = [
    ['العميل', esc(x.customer_name)],
    ['التليفون', x.customer_phone && `<a href="tel:${esc(x.customer_phone.replace(/[^\d+]/g, ''))}"><bdi dir="ltr">${esc(x.customer_phone)}</bdi></a>`],
    ['الجهاز', `<bdi>${esc(x.model)}</bdi>`],
    ['السيريال', x.serial && `<bdi dir="ltr">${esc(x.serial)}</bdi>`],
    ['حالة الجهاز', esc(x.condition)],
    ['صحة البطارية', x.battery_health && `${esc(x.battery_health)}%`],
    ['عدد الشحنات', x.battery_cycles != null && esc(x.battery_cycles)]
  ].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  return `<article class="card">
    <header class="sheet-top"><h2>${esc(x.shop_name)}</h2>${x.tech_name ? `<p>الفني: ${esc(x.tech_name)}</p>` : ''}</header>
    <dl class="facts">${facts}</dl>
    <div class="tags">${tags}</div>
    ${x.notes ? `<p>${esc(x.notes)}</p>` : ''}
    <footer class="sheet-end"><span>${checkDay(when)}</span><span>${checkHour(when)}</span></footer>
    ${gallery([x.serial_photo], 'صورة السيريال', checkUrls)}
    ${handBox(x)}
    <button type="button" class="btn" data-check-print="${esc(x.id)}">اطبع الكشف</button>
    <div class="actions"><button type="button" class="btn soft" data-check-edit="${esc(x.id)}">تعديل</button><button type="button" class="btn danger" data-check-del="${esc(x.id)}">مسح</button></div>
  </article>`;
}

async function loadChecks() {
  const { data, error } = await fetchAll('device_checks');
  if (error) return msg(error.message);
  allChecks = data;
  checkUrls = await photoUrls(data.map(x => x.serial_photo).filter(Boolean));
  $('checkSaid').textContent = '';
  $('checkList').innerHTML = data.map(checkCard).join('') || '<div class="card empty"><p>مفيش كشوفات لسه. املا الكشف اللي فوق واحفظه.</p></div>';
}

function openChecks() {
  checkProgress();
  checkStamp();
  clearInterval(checkClock);
  checkClock = setInterval(checkStamp, 15000);
  return loadChecks();
}

async function delCheck(id) {
  if (!confirm('تمسح الكشف ده؟')) return;
  const photo = (allChecks.find(x => String(x.id) === String(id)) || {}).serial_photo;
  const { error } = await sb.from('device_checks').delete().eq('id', id);
  if (error) return msg(error.message);
  if (photo) await removePhotos([photo]);
  if (checkEditing === String(id)) checkReset();
  await loadChecks();
}

// ---------- طباعة الكشف: بيترسم ورقة A4 واحدة ----------
async function newPaper() {
  const W = 1654, H = 2339, edge = 120, right = W - edge, ink = '#111827';
  const font = (size, weight = 400) => `${weight} ${size}px Alexandria, Cairo, system-ui, sans-serif`;
  await Promise.all([400, 600, 800].map(w => document.fonts.load(font(40, w), 'كشف A1').catch(() => {})));
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.direction = 'rtl';
  // نص بيصغر لو أطول من مكانه
  const put = (text, px, y, size, weight = 400, align = 'right', max = 9999, color = ink) => {
    c.textAlign = align; c.fillStyle = color; c.font = font(size, weight);
    while (size > 18 && c.measureText(text).width > max) c.font = font(--size, weight);
    c.fillText(text, px, y);
  };
  const line = (y, width = 2, color = ink) => { c.fillStyle = color; c.fillRect(edge, y, W - 2 * edge, width); };
  // كلام طويل على سطور، من y لحد end. بيرجّع آخر سطر
  const wrap = (words, y, end) => {
    c.font = font(34);
    let text = '';
    const lines = [];
    for (const para of words.split('\n')) {
      for (const word of para.split(' ')) {
        if (text && c.measureText(`${text} ${word}`).width > W - 2 * edge) { lines.push(text); text = word; }
        else text = text ? `${text} ${word}` : word;
      }
      lines.push(text); text = '';
    }
    const room = Math.max(1, Math.floor((end - y) / 54));
    lines.slice(0, room).forEach((l, i) => put(i === room - 1 && lines.length > room ? `${l}…` : l, right, y + 60 + i * 54, 34, 400, 'right', W - 2 * edge));
    return y + 6 + Math.min(room, lines.length) * 54;
  };
  // آخر الورقة: التاريخ والوقت بس
  const foot = when => {
    line(H - 180, 5);
    put(checkDay(when), right, H - 110, 38, 600);
    put(checkHour(when), edge, H - 110, 38, 600, 'left');
  };
  return { canvas, c, W, H, edge, right, ink, put, line, wrap, foot };
}

async function checkSheet(x) {
  const { canvas, c, W, H, edge, right, ink, put, line, wrap, foot } = await newPaper();

  put(x.shop_name || '', W / 2, 190, 78, 800, 'center', W - 2 * edge);
  if (x.tech_name) put(`الفني: ${x.tech_name}`, W / 2, 262, 38, 600, 'center', W - 2 * edge);
  put('كشف جهاز', W / 2, x.tech_name ? 326 : 262, 38, 400, 'center');
  line(366, 5);

  // لو فيه ملحوظات، السطور بتقرّب علشان تكفّي
  const weakNotes = checkItems.map(([name]) => [name, partNote((x.parts || {})[name])]).filter(([, note]) => note).map(([name, note]) => `${name}: ${note}`).join('، ');
  const tight = Boolean(weakNotes || x.notes), step = tight ? 60 : 78;
  let y = 446;
  [['العميل', x.customer_name], ['التليفون', x.customer_phone], ['الجهاز', x.model], ['السيريال / IMEI', x.serial], ['حالة الجهاز', x.condition], ['صحة البطارية', x.battery_health ? `${x.battery_health}%` : ''], ['عدد الشحنات', x.battery_cycles != null ? String(x.battery_cycles) : ''], ['التسليم', x.delivered_at ? `تم، ${checkDay(new Date(x.delivered_at))}` : '']]
    .filter(([, v]) => v).forEach(([name, value]) => {
      put(name, right, y, 36, 400, 'right', 330, '#4b5563');
      put(String(value), right - 360, y, 40, 800, 'right', W - 2 * edge - 360);
      y += tight ? 60 : 70;
    });

  y += 6; line(y); y += 72;
  put('مكونات الجهاز', right, y, 42, 800);
  y += 28;
  const rows = checkItems.filter(([name]) => (x.parts || {})[name]), half = Math.ceil(rows.length / 2), col = (W - 2 * edge - 70) / 2;
  rows.forEach(([name, , options], i) => {
    const value = x.parts[name], none = value === NOT_THERE || isCant(value), weak = isWeak(value), bad = !none && !weak && options.indexOf(value) !== 0;
    const start = i < half ? right : right - col - 70, base = y + 58 + (i % half) * step;
    put(name, start, base, 34, 400, 'right', col * .6);
    put(stateText(name, baseState(value)), start - col, base, 34, bad ? 800 : 600, 'left', col * .38, bad ? '#b91c1c' : weak ? '#92400e' : none ? '#6b7280' : ink);
    c.fillStyle = '#d1d5db'; c.fillRect(start - col, base + (tight ? 16 : 22), col, 2);
  });
  if (!rows.length) put('ماتسجلش فحص للمكونات', right, y + 58, 34);
  y += 58 + Math.max(1, half) * step;

  if (weakNotes) {
    y += 24;
    put('ملاحظات المكونات', right, y, 42, 800);
    y = wrap(weakNotes, y, H - 230 - (x.notes ? 130 : 0)) + 50;
  }

  if (x.notes) {
    y += 34;
    put('ملاحظات', right, y, 42, 800);
    wrap(x.notes, y, H - 230);
  }

  foot(new Date(x.created_at));
  return canvas;
}

// papers: ورقة واحدة أو أكتر
async function printPaper(papers, title, file, said) {
  papers = [].concat(papers);
  const say = text => { $(said).textContent = text; if (text) $(said).scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  say('');
  if (inClaude) {
    // صفحة المعاينة مابتسمحش بالطباعة، فبننزّل الورقة صورة جاهزة للطباعة
    const saver = await window.claude.use('downloads').catch(() => null);
    if (!saver) return say('الطباعة مش متاحة في النافذة دي. افتح الصفحة من المتصفح.');
    try {
      for (const [i, canvas] of papers.entries()) {
        const data = await new Promise(done => canvas.toBlob(done, 'image/png'));
        await saver.save({ filename: `${file}${i ? `-${i + 1}` : ''}.png`, data });
      }
      say(papers.length > 1 ? `نزلت ${papers.length} ورقات صور مقاس A4. افتحها واطبعها.` : 'الورقة نزلت صورة مقاس A4. افتحها واطبعها.');
    } catch (e) { say('الورقة مانزلتش. دوس اطبع تاني ووافق على التنزيل.'); }
    return;
  }
  const sheet = $('printSheet');
  document.querySelectorAll('.print-page').forEach(p => p.remove());
  const pages = papers.map((canvas, i) => {
    const img = i ? Object.assign(document.createElement('img'), { className: 'print-page', alt: '' }) : sheet;
    img.src = canvas.toDataURL('image/png');
    canvas.width = canvas.height = 0; // الأوراق الكتير بتاكل ذاكرة الموبايل
    return img;
  });
  sheet.after(...pages.slice(1));
  await Promise.all(pages.map(p => p.decode()));
  const before = document.title;
  document.title = title;
  document.body.classList.add('printing');
  addEventListener('afterprint', () => { document.body.classList.remove('printing'); document.title = before; }, { once: true });
  if (window.AndroidPrint) AndroidPrint.print(document.title); else window.print();
}

async function printCheck(id) {
  const x = allChecks.find(c => String(c.id) === id);
  await printPaper(await checkSheet(x), `كشف ${x.model}`, `kashf-${slug(x.model)}-${id}`, 'checkSaid');
}

// ---------- طباعة الجهاز: price = السعر بس، none = من غير سعر، full = السعر والتكلفة والربح ----------
// الباسورد مابيتطبعش، وملاحظات الفني بتظهر في ورقة المحل (full) بس
async function repairSheet(x, kind) {
  const { canvas, W, H, edge, right, put, line, wrap, foot } = await newPaper();
  const { color, fault } = splitDetails(x.device_details);
  put(me.shop_name || '', W / 2, 190, 78, 800, 'center', W - 2 * edge);
  if (x.tech_name) put(`الفني: ${x.tech_name}`, W / 2, 262, 38, 600, 'center', W - 2 * edge);
  put('ورقة صيانة', W / 2, x.tech_name ? 326 : 262, 38, 400, 'center');
  line(366, 5);
  let y = 446;
  const row = (name, value, bold = 600) => {
    if (!value) return;
    put(name, right, y, 36, 400, 'right', 330, '#4b5563');
    put(String(value), right - 360, y, 40, bold, 'right', W - 2 * edge - 360);
    y += 68;
  };
  row('العميل', x.customer_name, 800);
  row('التليفون', x.customer_phone);
  row('الجهاز', [x.model, color].filter(Boolean).join('، '), 800);
  row('السيريال / IMEI', x.imei);
  row('الصيانة', (x.repair_types || []).join('، '));
  row('نوع القطعة', x.part_type);
  row('ميعاد الإصلاح', x.repair_at && new Date(x.repair_at).toLocaleString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }));
  row('التسليم', x.delivered_at ? `تم، ${checkDay(new Date(x.delivered_at))}` : 'لسه ماتسلمش', 800);

  // الأسعار محجوز لها مكان تحت، علشان الكلام الطويل مايغطيش عليها
  const egp = n => `${(+n || 0).toLocaleString('ar-EG')} جنيه`;
  const prices = kind === 'none' ? [] : kind === 'full' ? [['تكلفة القطعة', x.part_cost], ['السعر', x.price], ['الربح', x.profit]] : [['السعر', x.price]];
  const end = H - 230 - (prices.length ? prices.length * 84 + 40 : 0);
  const insp = Object.entries(x.inspection || {}).map(([k, v]) => inspText(k, v)).join('، ');
  [['العطل', fault], ['التشخيص', x.diagnosis], ['فحص الاستلام', insp], ['ملاحظات الفني', kind === 'full' ? x.notes : '']].filter(([, v]) => v).forEach(([name, value], i, all) => {
    if (y + 140 > end) return;
    line(y - 20); y += 48;
    put(name, right, y, 40, 800);
    // كل فقرة بتسيب مكان للي بعدها
    y = wrap(String(value), y, Math.max(y + 60, end - (all.length - 1 - i) * 170)) + 60;
  });
  prices.forEach(([name, value], i) => {
    const base = end + 90 + i * 84;
    if (!i) line(end + 20, 5);
    put(name, right, base, 46, 800);
    put(egp(value), edge, base, 50, 800, 'left');
  });
  foot(new Date(x.created_at));
  return canvas;
}

async function printRepair(id, kind) {
  const x = allRepairs.find(c => String(c.id) === id);
  await printPaper(await repairSheet(x, kind), `صيانة ${x.model}`, `siyana-${slug(x.model)}-${id}`, 'listSaid');
}
