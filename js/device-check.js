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

// ---------- صورة الموديل ولونه ----------
// الساعات مكتوبة في القايمة «Apple Watch Series 9»، واسمها في الصور «Series 9»
function checkLook(name) {
  const model = String(name || '').replace(/^Apple Watch /, ''), family = Object.keys(families).find(f => families[f].models.includes(model));
  return family ? { family, model } : null;
}
let checkColor = '';
function showCheckColors(chosen = '') {
  const look = checkLook($('checkModel').value), keys = look ? (modelColors[look.model] || '').split(' ').filter(k => colorInfo[k]) : [];
  checkColor = keys.some(k => colorInfo[k][0] === chosen) ? chosen : '';
  $('checkColorBox').classList.toggle('hidden', !keys.length);
  $('checkColors').innerHTML = keys.map(k => `<button type="button" class="check-swatch ${colorInfo[k][0] === checkColor ? 'active' : ''}" data-check-color="${colorInfo[k][0]}" style="background:${colorInfo[k][1]}" title="${colorInfo[k][0]}" aria-label="${colorInfo[k][0]}" aria-pressed="${colorInfo[k][0] === checkColor}"></button>`).join('');
  $('checkColorName').textContent = checkColor || 'اختار اللون علشان الصورة تطلع بلون الجهاز';
}
$('checkColors').addEventListener('click', e => { const b = e.target.closest('[data-check-color]'); if (b) showCheckColors(b.dataset.checkColor === checkColor ? '' : b.dataset.checkColor); });
$('checkModel').addEventListener('change', () => showCheckColors(checkColor));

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
  showCheckColors(v.color || '');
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
    color: checkColor || null,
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
    ['السيريال', x.serial && `<bdi dir="ltr">${esc(x.serial)}</bdi>`],
    ['حالة الجهاز', esc(x.condition)],
    ['صحة البطارية', x.battery_health && `${esc(x.battery_health)}%`],
    ['عدد الشحنات', x.battery_cycles != null && esc(x.battery_cycles)]
  ].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  const look = checkLook(x.model);
  return `<article class="card">
    <header class="sheet-top"><h2>${esc(x.shop_name)}</h2>${x.tech_name ? `<p>الفني: ${esc(x.tech_name)}</p>` : ''}</header>
    <div class="check-dev"><div class="grow">${look ? `<span class="dev-kind">${icon(familyIcons[look.family])}${esc(look.family)}</span>` : ''}<b><bdi>${esc(x.model)}</bdi></b>${x.color ? `<small>${esc(x.color)}</small>` : ''}</div>
      ${look ? `<div class="dev-pic dev-look" data-family="${esc(look.family)}" data-model="${esc(look.model)}" data-color="${esc(x.color)}">${icon(familyIcons[look.family])}</div>` : ''}</div>
    ${facts ? `<dl class="facts">${facts}</dl>` : ''}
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
  watchLooks();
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
  // صورة الجهاز شمال البيانات
  const about = checkLook(x.model), look = about && await paperLook(about, x.color || '', 330), room = W - 2 * edge - 360 - (look ? look.width + 40 : 0);
  if (look) c.drawImage(look, edge, 404);
  let y = 446;
  [['العميل', x.customer_name], ['التليفون', x.customer_phone], ['الجهاز', x.model], ['اللون', x.color], ['السيريال / IMEI', x.serial], ['حالة الجهاز', x.condition], ['صحة البطارية', x.battery_health ? `${x.battery_health}%` : ''], ['عدد الشحنات', x.battery_cycles != null ? String(x.battery_cycles) : ''], ['التسليم', x.delivered_at ? `تم، ${checkDay(new Date(x.delivered_at))}` : '']]
    .filter(([, v]) => v).forEach(([name, value]) => {
      put(name, right, y, 36, 400, 'right', 330, '#4b5563');
      put(String(value), right - 360, y, 40, 800, 'right', room);
      y += tight ? 60 : 70;
    });
  if (look) y = Math.max(y, 404 + look.height + 24);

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

// ---------- المعاينة: الفني بيشوف الورقة الأول، وبعدها يطبع أو يرجع ----------
let paperReady = null; // { blobs, urls, title, file, say }
// papers: ورقة واحدة أو أكتر
async function printPaper(papers, title, file, said) {
  const say = text => { $(said).textContent = text; if (text) $(said).scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  say('');
  const blobs = [];
  for (const canvas of [].concat(papers)) {
    blobs.push(await new Promise(done => canvas.toBlob(done, 'image/png')));
    canvas.width = canvas.height = 0; // الأوراق الكتير بتاكل ذاكرة الموبايل
  }
  if ($('paperView').open) $('paperView').close();
  dropPaper();
  const urls = blobs.map(b => URL.createObjectURL(b));
  paperReady = { blobs, urls, title, file, say };
  $('paperTitle').textContent = urls.length > 1 ? `الورق اللي هيتطبع (${urls.length} ورقات)` : 'الورقة هتتطبع كده';
  $('paperPages').innerHTML = urls.map((u, i) => `<img src="${u}" alt="${i ? `ورقة ${i + 1}` : esc(title)}">`).join('');
  $('paperView').showModal();
  $('paperPages').scrollTop = 0;
}
function dropPaper() {
  if (paperReady) paperReady.urls.forEach(u => URL.revokeObjectURL(u));
  paperReady = null;
  $('paperPages').innerHTML = '';
}

async function printNow() {
  const { blobs, urls, title, file, say } = paperReady;
  if (inClaude) {
    // صفحة المعاينة مابتسمحش بالطباعة، فبننزّل الورقة صورة جاهزة للطباعة
    const saver = await window.claude.use('downloads').catch(() => null);
    $('paperView').close();
    if (!saver) return say('الطباعة مش متاحة في النافذة دي. افتح الصفحة من المتصفح.');
    try {
      for (const [i, data] of blobs.entries()) await saver.save({ filename: `${file}${i ? `-${i + 1}` : ''}.png`, data });
      say(blobs.length > 1 ? `نزلت ${blobs.length} ورقات صور مقاس A4. افتحها واطبعها.` : 'الورقة نزلت صورة مقاس A4. افتحها واطبعها.');
    } catch (e) { say('الورقة مانزلتش. دوس اطبع تاني ووافق على التنزيل.'); }
    return;
  }
  const sheet = $('printSheet');
  document.querySelectorAll('.print-page').forEach(p => p.remove());
  const pages = urls.map((url, i) => {
    const img = i ? Object.assign(document.createElement('img'), { className: 'print-page', alt: '' }) : sheet;
    img.src = url;
    return img;
  });
  sheet.after(...pages.slice(1));
  await Promise.all(pages.map(p => p.decode()));
  $('paperView').close();
  const before = document.title;
  document.title = title;
  document.body.classList.add('printing');
  addEventListener('afterprint', () => { document.body.classList.remove('printing'); document.title = before; }, { once: true });
  if (window.AndroidPrint) AndroidPrint.print(document.title); else window.print();
}
$('paperGo').addEventListener('click', e => busy(e.currentTarget, printNow));
$('paperBack').addEventListener('click', () => $('paperView').close());

async function printCheck(id) {
  const x = allChecks.find(c => String(c.id) === id);
  await printPaper(await checkSheet(x), `كشف ${x.model}`, `kashf-${slug(x.model)}-${id}`, 'checkSaid');
}
