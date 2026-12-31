let intakePicker;
let allRepairs = [];
let allUrls = {};
let editingId = null, returningId = null;

// ---------- صورة السيريال: بتتحفظ مع الجهاز، والرقم بيتقرا منها لو باين ----------
const SCAN_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js';
const SCAN_HASH = 'sha512-r6rDA7W6ZeQhvl8S7yRVQUKVHdexq+GAlNkNNqVC7YyIV+NwqCTJe2hDWCiffTyRNOeGEzRRJ9ifvRm/HCzGYg==';
// آخر رقم في الـ IMEI بيأكد إن الباقي مقروء صح
function validImei(code) {
  if (!/^\d{15}$/.test(code) || /^0+$/.test(code)) return false;
  return [...code].reduce((sum, d, i) => { const n = i % 2 ? d * 2 : +d; return sum + (n > 9 ? n - 9 : n); }, 0) % 10 === 0;
}

// بيطلّع الـ IMEI أو السيريال من الباركود، ويتجاهل أي باركود تاني (EID، كود المنتج، الشريحة)
function readCode(text) {
  const raw = String(text).trim().toUpperCase();
  const imei = (raw.match(/\d+/g) || []).find(validImei);
  if (imei) return { kind: 'IMEI', value: imei };
  let serial = raw;
  // باركود العلبة بيبدأ بحرف S زيادة قبل السيريال
  if (/^S/.test(serial) && (serial.length === 11 || serial.length === 13)) serial = serial.slice(1);
  if (/^[A-Z0-9]{10,12}$/.test(serial) && /[A-Z]/.test(serial)) return { kind: 'الرقم التسلسلي', value: serial };
  return null;
}

// integrity: لو الملف اتغيّر عند المصدر المتصفح مابيشغّلوش
function loadScript(src, ready, integrity) {
  if (ready()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.crossOrigin = 'anonymous';
    script.integrity = integrity;
    script.onload = resolve;
    script.onerror = () => { script.remove(); reject(new Error('lib')); };
    document.head.appendChild(script);
  });
}

function scanSay(text, state = '', where = 'scanMsg') {
  $(where).textContent = text;
  $(where).className = `scan-msg ${state}`;
}

// صورة لكل خانة سيريال: file = صورة جديدة لسه ماترفعتش، path = صورة محفوظة قبل كده
const serialShots = {
  imei: { box: 'scanShot', say: 'scanMsg', file: null, path: null },
  checkSerial: { box: 'checkShot', say: 'checkScanMsg', file: null, path: null }
};
function setSerialShot(field, file = null, path = null, url = '') {
  const shot = serialShots[field], box = $(shot.box), old = box.querySelector('img');
  if (old && old.src.startsWith('blob:') && shot.file) URL.revokeObjectURL(old.src);
  Object.assign(shot, { file, path });
  box.innerHTML = file || path ? '<button type="button" class="thumb" aria-label="مسح صورة السيريال"><img alt="صورة السيريال"><span>×</span></button>' : '';
  scanSay('', '', shot.say);
  if (!file && !path) return;
  box.querySelector('img').src = file ? URL.createObjectURL(file) : url;
  box.firstChild.onclick = () => setSerialShot(field);
}

async function barcodeOf(file) {
  await loadScript(SCAN_LIB, () => window.Html5Qrcode, SCAN_HASH);
  const f = Html5QrcodeSupportedFormats;
  const scanner = new Html5Qrcode('scanStill', {
    formatsToSupport: [f.CODE_128, f.CODE_39, f.DATA_MATRIX, f.QR_CODE],
    experimentalFeatures: { useBarCodeDetectorIfSupported: true },
    verbose: false
  });
  const text = await scanner.scanFile(file, false);
  scanner.clear();
  return readCode(text);
}

// الرقم المكتوب كلام: IMEI سليم، أو اللي مكتوب بعد كلمة Serial
function readWritten(text) {
  const all = String(text).toUpperCase();
  const imei = (all.match(/\d[\d ]{13,20}\d/g) || []).map(x => x.replace(/ /g, '')).find(validImei);
  const serial = (all.match(/(?:SERIAL(?:\s*(?:NUMBER|NO\.?))?|S\/N)[^A-Z0-9]*([A-Z0-9]{10,12})(?![A-Z0-9])/) || [])[1];
  if (serial && /[A-Z]/.test(serial) && /\d/.test(serial)) return { kind: 'الرقم التسلسلي', value: serial };
  return imei ? { kind: 'IMEI', value: imei } : null;
}

// الصورة بتتحفظ في كل الأحوال. قراءة الرقم مساعدة بس
async function scanPhoto(file, field = 'imei') {
  setSerialShot(field, file);
  const shot = serialShots[field], mine = () => shot.file === file;
  const say = (text, state) => { if (mine()) scanSay(text, state, shot.say); };
  const before = $(field).value;
  say('الصورة هتتحفظ. بنحاول نقرا الرقم...');
  let found = await barcodeOf(file).catch(() => null);
  if (!found && mine()) {
    found = await getOcr().then(async worker => readWritten((await worker.recognize(await prepShot(file))).data.text)).catch(() => null);
  }
  if (!mine()) return;
  // لو الفني كتب الرقم بإيده وإحنا بنقرا، بنسيب اللي كتبه
  if (!found || $(field).value !== before) return say($(field).value ? 'الصورة هتتحفظ مع الجهاز' : 'الصورة هتتحفظ. الرقم مش واضح، تقدر تكتبه بإيدك.', $(field).value ? 'ok' : '');
  $(field).value = found.value;
  say(`الصورة هتتحفظ. اتقرا ${found.kind}، راجعه مع الجهاز`, 'ok');
}

// بترفع الصورة الجديدة لو فيه، وبترجّع مسارها
async function saveSerialShot(field) {
  const { file, path } = serialShots[field];
  return file ? (await uploadPhotos([file]))[0] : path;
}

// ---------- تم التسليم ----------
const handBox = x => `<div class="hand ${x.delivered_at ? 'on' : ''}"><b>${x.delivered_at ? `تم التسليم ✓<small>${orderWhen(x.delivered_at)}</small>` : 'لسه ماتسلمش'}</b>
  <button type="button" class="btn ${x.delivered_at ? 'soft' : ''}" data-hand="${esc(x.id)}">${x.delivered_at ? 'تراجع' : 'تم التسليم'}</button></div>`;
async function setDelivered(table, x) {
  const { error } = await sb.from(table).update({ delivered_at: x.delivered_at ? null : new Date().toISOString() }).eq('id', x.id);
  if (error) throw new Error(error.message);
}

// ---------- خانات الأجهزة ----------
// نفس المراحل اللي العميل بيشوفها في صفحة المتابعة:
// fix = الإصلاح (أي جهاز جديد بيدخل هنا)، wait = جاهز للاستلام، done = العميل استلم
const FIXING = 'قيد الإصلاح', READY = 'جاهز للاستلام', NEW = 'جديد';
const boxes = { fix: 'أجهزة يتم العمل عليها', wait: 'أجهزة في انتظار استلام العميل', done: 'تم التسليم' };
let boxNow = 'fix';
const boxOf = x => x.delivered_at ? 'done' : x.status === READY ? 'wait' : 'fix';
const moveButton = (x, to, text) => `<button type="button" class="btn go" data-move="${to}" data-id="${esc(x.id)}">${text}</button>`;
// ---------- العميل رجع بمشكلة تانية ----------
// الجهاز اللي اتسلم مابيرجعش لورا: إيصاله وضمانه بيفضلوا زي ما هم، وبيتفتح إيصال جديد بكود QR جديد (return_of = الإيصال القديم)
const returnsOf = x => allRepairs.filter(r => r.return_of === x.id);
const deliveredBox = x => {
  const back = returnsOf(x);
  return `<div class="move"><b>تم التسليم<small>${orderWhen(x.delivered_at)}</small></b>
    ${back.map(r => `<p class="muted">رجع بمشكلة تانية يوم ${dayOnly(new Date(receivedOf(r)))}، إيصال ${receiptNo(r)}</p>`).join('')}
    <button type="button" class="btn soft" data-return="${esc(x.id)}">رجّعه لـ«${boxes.fix}» <small>(مشكلة جديدة)</small></button></div>`;
};
// بيفكّر الفني بالجهاز: اتصلح فيه إيه قبل كده، وضمانه لسه شغال ولا لأ
function pastBox(x) {
  const old = x.return_of && allRepairs.find(r => r.id === x.return_of);
  if (!old) return '';
  const parts = underWarranty(old).map(part => {
    const time = (old.warranty || {})[part], end = time && warrantyEnd(time, old.delivered_at);
    return `<li>${esc(part)}: ${!time ? 'من غير ضمان' : !end ? esc(time) : end > new Date() ? `<b class="ok">ضمانه شغال لحد ${dayOnly(end)}</b>` : `<b class="over">ضمانه خلص ${dayOnly(end)}</b>`}</li>`;
  }).join('');
  const { fault } = splitDetails(old.device_details);
  return `<div class="past"><b>الجهاز ده اتصلح عندك قبل كده</b><small>إيصال ${receiptNo(old)}${old.delivered_at ? `، اتسلم ${dayOnly(new Date(old.delivered_at))}` : ''}</small>
    ${fault ? `<p>العطل القديم: ${esc(fault)}</p>` : ''}${parts ? `<ul>${parts}</ul>` : ''}</div>`;
}
function returnForm(x) {
  const types = families[x.family]?.types || [];
  return `<article class="card repair"><form data-return-form="${esc(x.id)}">
    <h2><bdi>${esc(x.model)}</bdi> رجع بمشكلة جديدة</h2>
    ${pastBox({ return_of: x.id })}
    <p class="muted">هيتفتح له إيصال جديد بكود QR جديد. الإيصال القديم وضمانه مش هيتغيروا.</p>
    <label>المشكلة الجديدة <i class="req">لازم</i><textarea name="fault" rows="2" maxlength="1500" required></textarea></label>
    <div class="chips">${typeChips(types)}</div>
    <fieldset class="spell"><legend>مدة إصلاح الجهاز <i class="req">لازم</i></legend>
      <label class="hours"><input name="days" type="number" inputmode="numeric" min="0" max="365" placeholder="0"><span>يوم</span></label>
      <label class="hours"><input name="hours" type="number" inputmode="decimal" min="0" max="999" step="any" placeholder="0"><span>ساعة</span></label>
    </fieldset>
    <label>نوع القطعة (ممكن أكتر من قطعة)</label>
    <div class="chips">${partChips(types, '')}</div>
    <div data-part-rows></div>
    <div class="two">
      <label>سعر الصيانة<input name="work_price" data-work type="number" inputmode="decimal" min="0" step="any" placeholder="0" value=""></label>
      <label>سعر الشغل (الإجمالي)<input name="price" type="number" inputmode="decimal" min="0" step="any" value="0"></label>
    </div>
    <label>تكلفة القطعة<input name="part_cost" type="number" inputmode="decimal" min="0" step="any" value="0"></label>
    <p class="form-said" role="alert"></p>
    <div class="actions">
      <button type="submit" class="btn">افتح إيصال جديد</button>
      <button type="button" class="btn soft" data-cancel>إلغاء</button>
    </div>
  </form></article>`;
}
async function saveReturn(form) {
  const old = allRepairs.find(r => String(r.id) === form.dataset.returnForm), f = new FormData(form), say = text => { form.querySelector('.form-said').textContent = text; };
  const spell = spellHours(f.get('days'), f.get('hours')), fault = f.get('fault').trim();
  if (!fault) return say('اكتب المشكلة الجديدة');
  if (badSpell(f.get('days'), f.get('hours'))) return say(SPELL_HINT);
  if (!spell) return say('اكتب مدة إصلاح الجهاز، بالأيام أو بالساعات');
  if (+f.get('price') < 0 || +f.get('part_cost') < 0) return say('السعر والتكلفة ماينفعش يكونوا بالسالب');
  const received = new Date().toISOString();
  const { error } = await sb.from('repairs').insert({
    return_of: old.id, family: old.family, model: old.model, customer_name: old.customer_name, customer_phone: old.customer_phone,
    imei: old.imei, passcode: old.passcode, tech_name: me.tech_name || old.tech_name, priority: 'عادي',
    device_details: joinDetails(splitDetails(old.device_details).color, fault),
    received_at: received, repair_at: afterHours(received, spell),
    repair_types: cleanTypes(f.getAll('type')), part_type: joinParts(f.getAll('part')), ...readParts(form),
    part_cost: +f.get('part_cost') || 0, price: +f.get('price') || 0
  });
  if (error) return say(error.message);
  returningId = null;
  boxNow = 'fix';
  $('search').value = '';
  await loadRepairs();
  $('listSaid').textContent = `اتفتح إيصال جديد لـ${old.model}. اطبع الورقة الجديدة للعميل، فيها كود QR جديد.`;
  $('listSaid').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
}
let undoMove = null; // آخر نقلة، علشان لو الفني داس بالغلط
// ---------- رسالة «جهازك جاهز» ----------
// أول ما الفني يدوس «جاهز للاستلام» بيتفتح الواتساب على العميل والرسالة مكتوبة، وعليه الإرسال بس
function readyText(x) {
  const parts = changedParts(x), shop = me.shop_name || 'المحل';
  const lines = [
    ['رقم الإيصال', receiptNo(x), '📄'], parts.length && ['تم تغيير', parts.join('، '), '🔧'],
    x.show_price && +x.price > 0 && ['الإجمالي', `${(+x.price).toLocaleString('en-US')} جنيه`, '💵'],
    me.address && ['العنوان', me.address, '📍'], me.phone && ['للاستفسار', me.phone, '📞']
  ].filter(Boolean).map(([name, value, sign]) => `${sign} ${name}: ${value}`).join('\n');
  return `*${shop}*

أهلًا بحضرتك${x.customer_name ? ` ${x.customer_name}` : ''}،
يسعدنا نبلغ حضرتك إن جهازك *${x.model}* بقى *جاهز للاستلام* ✅

${lines}

تقدر تتابع جهازك من هنا:
${TRACK_PAGE}${x.track_code}

منتظرين حضرتك، وشكرًا لثقتك فينا 🌹`;
}
function customerWhatsapp(x) {
  const phone = digits(x.customer_phone).replace(/\D/g, '').replace(/^00/, '').replace(/^0(?=1\d{9}$)/, '20');
  if (phone.length < 11) return null;
  const text = encodeURIComponent(readyText(x));
  return { web: `https://wa.me/${phone}?text=${text}`, app: `whatsapp://send?phone=${phone}&text=${text}` };
}
function messageCustomer(x) {
  const to = customerWhatsapp(x);
  if (!to) { $('listSaid').innerHTML += '<small>رقم العميل مش متسجل، فمفيش رسالة تتبعت.</small>'; return; }
  $('listSaid').innerHTML += `<a class="btn wa" href="${esc(to.web)}" target="_blank" rel="noopener">الواتساب مافتحش؟ دوس هنا وابعت للعميل</a>`;
  // على الموبايل بيفتح تطبيق الواتساب نفسه، وعلى الكمبيوتر واتساب ويب
  if (navigator.maxTouchPoints > 0) location.href = to.app; else window.open(to.web, '_blank', 'noopener');
}
async function changeBox(id, change, text, undo) {
  msg();
  const { error } = await sb.from('repairs').update(change).eq('id', id);
  if (error) return msg(error.message);
  await loadRepairs();
  undoMove = undo;
  $('listSaid').innerHTML = esc(text) + (undo ? ' <button type="button" class="link" data-undo-move>تراجع</button>' : '');
  const moved = allRepairs.find(r => r.id === id);
  if (undo && moved && boxOf(moved) === 'wait') messageCustomer(moved);
  $('listSaid').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
}
function moveRepair(id, to) {
  const x = allRepairs.find(r => String(r.id) === id);
  if (!x || boxOf(x) === to) return;
  if (x.delivered_at) return; // اللي اتسلم مابيرجعش، بيتفتح له إيصال جديد (saveReturn)
  const change = to === 'done' ? { delivered_at: new Date().toISOString() } : { status: to === 'fix' ? FIXING : READY };
  return changeBox(x.id, change, `${x.model} اتنقل إلى «${boxes[to]}».`, { id: x.id, model: x.model, back: { delivered_at: x.delivered_at || null, status: x.status || NEW } });
}
function undoLastMove() {
  if (!undoMove) return;
  const { id, model, back } = undoMove;
  return changeBox(id, back, `${model} رجع مكانه.`, null);
}

// المكونات بتتغير مع الجهاز. اللي متعلّم عليه بيفضل لو المكوّن موجود في الجهاز الجديد
let inspNow = '';
function renderInspect() {
  const items = inspItems($('family').value, $('model').value);
  if (items.join() === inspNow) return;
  inspNow = items.join();
  const box = $('inspList'), was = {};
  box.querySelectorAll('.seg input:checked').forEach(i => { was[i.dataset.n] = [i.value, (i.closest('.insp').querySelector('.weak-note input') || {}).value || '']; });
  box.innerHTML = items.map((n, i) => `<div class="insp">
    <span>${icon(inspIcons[n])}${n}</span>
    <div class="seg">
      <label class="good"><input type="radio" name="insp${i}" data-n="${n}" value="سليم"><span>${stateText(n, 'سليم')}</span></label>
      <label class="bad"><input type="radio" name="insp${i}" data-n="${n}" value="عطلان"><span>${stateText(n, 'عطلان')}</span></label>${canSkip(n) ? `
      ${weakPick(`insp${i}`, n)}
      <label class="skip"><input type="radio" name="insp${i}" data-n="${n}" value="${CANT_TEST}"><span>${CANT_TEST}</span></label>` : ''}
    </div>${canSkip(n) ? weakBox(n) : ''}</div>`).join('');
  box.querySelectorAll('.seg input').forEach(i => {
    const [value, note] = was[i.dataset.n] || [];
    if (i.value !== value) return;
    i.checked = true;
    if (note) i.closest('.insp').querySelector('.weak-note input').value = note;
  });
}

function setFamily() {
  const name = $('family').value;
  const f = families[name];
  $('model').innerHTML = modelLine(f.models[0]) ? modelGroups(name) : f.models.map(m => `<option>${m}</option>`).join('');
  $('types').innerHTML = typeChips(f.types);
  $('partType').innerHTML = partChips(f.types);
  const rows = $('partType').parentElement.querySelector('[data-part-rows]'), priced = partsTotal(readParts(rows).part_prices);
  rows.innerHTML = ''; rows.kept = null;
  if (priced) sumParts(rows.parentElement);
  document.querySelectorAll('.device').forEach(b => b.classList.toggle('active', b.dataset.family === name));
  renderInspect();
  renderColors();
  theme(null);
}

function calc() {
  const profit = (+$('price').value || 0) - (+$('partCost').value || 0);
  $('profit').textContent = Math.round(profit * 100) / 100;
}

// ٠١٢ بتتحول 012 علشان الاتصال والبحث يشتغلوا
const digits = text => String(text ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();
const toTime = value => value ? new Date(value).toISOString() : null;
// الوقت المحفوظ بالشكل اللي خانة الوقت بتفهمه
function toInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// ---------- الاستلام ومدة الإصلاح ----------
// المدة بتتحسب من وقت الاستلام، وبتتحفظ كميعاد (repair_at) علشان الورقة وصفحة العميل
const receivedOf = x => x.received_at || x.created_at;
const counted = (n, one, two, few) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 && n % 1 === 0 ? `${n} ${few}` : `${n} ${one}`;
const daysAndHours = total => { const days = Math.floor(total / 24); return [days, Math.round((total - days * 24) * 10) / 10]; };
const spellWord = total => { const [d, h] = daysAndHours(total); return [d && counted(d, 'يوم', 'يومين', 'أيام'), h && counted(h, 'ساعة', 'ساعتين', 'ساعات')].filter(Boolean).join(' و'); };
const hoursOf = x => { const n = x.repair_at ? Math.round((new Date(x.repair_at) - new Date(receivedOf(x))) / 36e4) / 10 : 0; return n > 0 ? n : 0; };
const afterHours = (from, hours) => +hours > 0 ? new Date(+new Date(from) + hours * 36e5).toISOString() : null;
const spellHours = (days, hours) => (+days || 0) * 24 + (+hours || 0);
const badSpell = (days, hours) => +days < 0 || +hours < 0 || spellHours(days, hours) > 8784;
const SPELL_HINT = 'راجع مدة الإصلاح: الأيام والساعات بالموجب، ولحد سنة';
const dayHour = t => new Date(t).toLocaleString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
// لو الفني ماغيّرش وقت الاستلام، بيفضل «دلوقتي» لحد ما يحفظ
let receivedByHand = false;
function freshReceived() {
  if (!receivedByHand) $('receivedAt').value = toInput(new Date());
  const spell = [$('repairDays').value, $('repairHours').value], ready = !badSpell(...spell) && afterHours($('receivedAt').value || new Date(), spellHours(...spell));
  $('readyAt').classList.remove('bad');
  $('readyAt').textContent = ready ? `هيبقى جاهز: ${dayHour(ready)}` : '';
}
$('receivedAt').addEventListener('input', () => { receivedByHand = Boolean($('receivedAt').value); if (receivedByHand) freshReceived(); });
$('receivedAt').addEventListener('blur', freshReceived);
['repairDays', 'repairHours'].forEach(id => $(id).addEventListener('input', freshReceived));

// المدة لازم تتكتب: بيروح للخانة ويقول الناقص جنبها
function needSpell(text) {
  $('readyAt').textContent = text;
  $('readyAt').classList.add('bad');
  $('repairDays').focus({ preventScroll: true });
  $('repairDays').closest('.spell').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
}

async function saveRepair() {
  msg();
  if (+$('price').value < 0 || +$('partCost').value < 0) return msg('السعر والتكلفة ماينفعش يكونوا بالسالب');
  if (badSpell($('repairDays').value, $('repairHours').value)) return needSpell(SPELL_HINT);
  if (!spellHours($('repairDays').value, $('repairHours').value)) return needSpell('اكتب مدة إصلاح الجهاز، بالأيام أو بالساعات');
  const received = receivedByHand ? toTime($('receivedAt').value) : new Date().toISOString();
  const inspection = {};
  document.querySelectorAll('#inspect input:checked').forEach(i => { inspection[i.dataset.n] = pickedState(i); });
  const repairTypes = cleanTypes([...document.querySelectorAll('#types input:checked')].map(i => i.value));
  const photos = await uploadPhotos(intakePicker.files());
  let serialPhoto = null;
  try { serialPhoto = await saveSerialShot('imei'); } catch (e) { await removePhotos(photos); throw e; }

  const { error } = await sb.from('repairs').insert({
    family: $('family').value,
    model: $('model').value,
    customer_name: $('custName').value.trim(),
    customer_phone: digits($('custPhone').value),
    imei: digits($('imei').value).toUpperCase(),
    passcode: $('passcode').value,
    diagnosis: $('diagnosis').value.trim(),
    received_at: received,
    repair_at: afterHours(received, spellHours($('repairDays').value, $('repairHours').value)),
    tech_name: $('tech').value,
    device_details: joinDetails(phoneColor ? phoneColor[1] : '', $('details').value.trim()),
    repair_types: repairTypes,
    priority: 'عادي',
    notes: $('notes').value,
    part_type: joinParts([...document.querySelectorAll('#partType input:checked')].map(i => i.value)), ...readParts($('partType').parentElement),
    part_cost: +$('partCost').value || 0,
    price: +$('price').value || 0,
    inspection,
    serial_photo: serialPhoto,
    intake_photos: photos
  });
  if (error) {
    await removePhotos([...photos, serialPhoto].filter(Boolean));
    return msg(error.message);
  }

  ['custName', 'custPhone', 'imei', 'passcode', 'details', 'diagnosis', 'notes', 'repairDays', 'repairHours'].forEach(id => { $(id).value = ''; });
  receivedByHand = false;
  freshReceived();
  $('passcode').dataset.old = '';
  passSync($('passcode').parentElement);
  setSerialShot('imei');
  $('partCost').value = 0;
  $('price').value = 0;
  $('workPrice').value = '';
  document.querySelectorAll('#inspect input').forEach(i => { i.checked = false; if (i.type === 'text') i.value = ''; });
  intakePicker.clear();
  setFamily();
  calc();
  boxNow = 'fix';
  $('search').value = '';
  show('tabList');
}

function gallery(paths, title, urls = allUrls) {
  const images = (paths || []).filter(p => urls[p]).map(p =>
    `<a href="${esc(urls[p])}" target="_blank" rel="noopener"><img src="${esc(urls[p])}" alt="${title}"></a>`).join('');
  return images ? `<div class="gallery"><small>${title}</small><div>${images}</div></div>` : '';
}

// أنواع الصيانة، وتحتها أعطال البوردة لو البوردة متعلّم عليها
function typeChips(types, chosen = [], name = 'type') {
  const chip = (t, label = t) => `<label class="chip"><input type="checkbox" name="${name}" value="${esc(t)}" ${chosen.includes(t) ? 'checked' : ''}><span>${typeIcon(t)}${esc(label)}</span></label>`;
  const all = [...new Set([...types, ...chosen])].filter(t => !boardFaults.includes(t));
  return all.map(t => chip(t)).join('') + (all.includes(BOARD)
    ? `<div class="board"><b>عطل البوردة</b><div class="chips">${boardFaults.map(t => chip(t, t.slice(7))).join('')}</div></div>` : '');
}
// القطع = نفس أنواع الصيانة للجهاز، وينفع كذا قطعة. بتتحفظ في part_type وبينها «، »
function partChips(types, saved) {
  const chosen = (saved || '').split('، ').filter(Boolean);
  if (chosen.some(t => boardFaults.includes(t)) && !chosen.includes(BOARD)) chosen.push(BOARD);
  return typeChips(types, chosen, 'part');
}
const joinParts = list => cleanTypes(list).join('، ');

// كل قطعة متعلّم عليها بيطلعلها سطر: سعرها للعميل وضمانها. والإجمالي بيتجمع منهم
function partRows(parts, prices, warranty) {
  return parts.length ? `<fieldset class="part-rows"><legend>سعر وضمان كل قطعة</legend>${parts.map(part => `<div class="part-row" data-part="${esc(part)}"><b>${esc(part)}</b>
      <label>السعر<input data-part-price type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${esc((prices || {})[part] ?? '')}"></label>
      <label>الضمان<select data-part-warranty>${warrantyOptions((warranty || {})[part])}</select></label></div>`).join('')}</fieldset>` : '';
}
function readParts(host) {
  const part_prices = {}, warranty = {};
  host.querySelectorAll('.part-row').forEach(row => {
    const price = +row.querySelector('[data-part-price]').value, time = row.querySelector('[data-part-warranty]').value;
    if (price > 0) part_prices[row.dataset.part] = price;
    if (time) warranty[row.dataset.part] = time;
  });
  return { part_prices, warranty, work_price: Math.max(0, +host.querySelector('[data-work]')?.value || 0) };
}
const partsTotal = prices => Math.round(Object.values(prices || {}).reduce((sum, n) => sum + +n, 0) * 100) / 100;
const totalOf = host => host.querySelector('#price, [name=price], [data-total]');
function sumParts(host) {
  const total = totalOf(host), { part_prices, work_price } = readParts(host);
  total.value = Math.round((partsTotal(part_prices) + work_price) * 100) / 100;
  if (total.id === 'price') calc();
}
document.addEventListener('change', e => {
  if (!e.target.matches('input[name=part]')) return;
  const host = e.target.closest('form, .card'), box = host.querySelector('[data-part-rows]'), was = readParts(host);
  // اللي اتكتب لقطعة واتشالت علامتها بيرجع لو اتعلّم عليها تاني
  const kept = box.kept ||= { part_prices: {}, warranty: {} };
  box.querySelectorAll('.part-row').forEach(({ dataset: { part } }) => ['part_prices', 'warranty'].forEach(k => { kept[k][part] = was[k][part]; }));
  box.innerHTML = partRows(cleanTypes([...host.querySelectorAll('input[name=part]:checked')].map(i => i.value)), kept.part_prices, kept.warranty);
  if (partsTotal(was.part_prices) !== partsTotal(readParts(host).part_prices)) sumParts(host);
});
document.addEventListener('input', e => {
  const host = e.target.closest('form, .prints-row, .card');
  if (e.target.matches('[data-part-price], [data-work]')) return sumParts(host);
  // غيّر الإجمالي بإيده والسعر متقسّم: الفرق بيبقى في الصيانة، علشان الورقة تجمع صح
  if (!host || e.target !== totalOf(host)) return;
  const { part_prices, work_price } = readParts(host), parts = partsTotal(part_prices);
  if (parts || work_price) host.querySelector('[data-work]').value = Math.max(0, Math.round((+e.target.value - parts) * 100) / 100) || '';
});

// لو شال علامة البوردة، أعطالها ماتتحفظش
const cleanTypes = list => list.includes(BOARD) ? list : list.filter(t => !boardFaults.includes(t));

// اللون بيتحفظ في أول الخانة، والباقي هو العطل. هنا بنفصلهم
function splitDetails(text) {
  const m = /^اللون: ([^،]+)(?:، ?([\s\S]*))?$/.exec(text || '');
  return m ? { color: m[1], fault: m[2] || '' } : { color: '', fault: text || '' };
}
const joinDetails = (color, fault) => [color ? `اللون: ${color}` : '', fault].filter(Boolean).join('، ');

// جهاز من غير باسورد: زرار «بدون» بيكتبها في الخانة، وضغطة تانية بترجّع اللي كان مكتوب
const NO_PASS = 'بدون';
const passSync = row => row.querySelector('.no-pass').setAttribute('aria-pressed', row.querySelector('input').value === NO_PASS);
document.addEventListener('click', e => {
  const button = e.target.closest('.no-pass');
  if (!button) return;
  const input = button.previousElementSibling;
  if (input.value === NO_PASS) input.value = input.dataset.old || '';
  else { input.dataset.old = input.value; input.value = NO_PASS; }
  passSync(button.parentElement);
});
document.addEventListener('input', e => { const row = e.target.closest('.pass-row'); if (row) passSync(row); });
document.addEventListener('focusin', e => { if (e.target.value === NO_PASS && e.target.closest('.pass-row')) e.target.select(); });

function editForm(x) {
  const { color, fault } = splitDetails(x.device_details);
  const chips = typeChips(families[x.family]?.types || [], x.repair_types || []);
  return `<article class="card repair"><form data-edit="${esc(x.id)}">
    <h2>تعديل <bdi>${esc(x.model)}</bdi></h2>
    <label>اسم العميل<input name="customer_name" autocomplete="off" value="${esc(x.customer_name)}"></label>
    <label>رقم التليفون<input name="customer_phone" type="tel" dir="ltr" autocomplete="off" value="${esc(x.customer_phone)}"></label>
    <label>رقم IMEI أو الرقم التسلسلي<input name="imei" dir="ltr" autocomplete="off" value="${esc(x.imei)}"></label>
    <label for="editPass">باسورد الجهاز</label>
    <div class="pass-row"><input id="editPass" name="passcode" dir="ltr" autocomplete="off" autocapitalize="off" value="${esc(x.passcode)}"><button type="button" class="no-pass" aria-pressed="${x.passcode === NO_PASS}">${NO_PASS}</button></div>
    <input type="hidden" name="color" value="${esc(color)}">
    <label>عطل الجهاز<textarea name="fault" rows="2">${esc(fault)}</textarea></label>
    <div class="chips">${chips}</div>
    <label>اسم الفني<input name="tech_name" readonly value="${esc(x.tech_name)}"></label>
    <label>تشخيص الفني لعطل الجهاز<textarea name="diagnosis" rows="3">${esc(x.diagnosis)}</textarea></label>
    <label>ملاحظات الفني<textarea name="notes" rows="3">${esc(x.notes)}</textarea></label>
    <label>وقت استلام الجهاز<input name="received_at" type="datetime-local" value="${toInput(receivedOf(x))}"></label>
    <fieldset class="spell"><legend>مدة إصلاح الجهاز</legend>
      <label class="hours"><input name="days" type="number" inputmode="numeric" min="0" max="365" placeholder="0" value="${daysAndHours(hoursOf(x))[0] || ''}"><span>يوم</span></label>
      <label class="hours"><input name="hours" type="number" inputmode="decimal" min="0" max="999" step="any" placeholder="0" value="${daysAndHours(hoursOf(x))[1] || ''}"><span>ساعة</span></label>
    </fieldset>
    <label>نوع القطعة (ممكن أكتر من قطعة)</label>
    <div class="chips">${partChips(families[x.family]?.types || [], x.part_type)}</div>
    <div data-part-rows>${partRows(changedParts(x), x.part_prices, x.warranty)}</div>
    <div class="two">
      <label>سعر الصيانة<input name="work_price" data-work type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${+x.work_price || ''}"></label>
      <label>سعر الشغل (الإجمالي)<input name="price" type="number" inputmode="decimal" min="0" step="any" value="${esc(x.price)}"></label>
    </div>
    <label>تكلفة القطعة<input name="part_cost" type="number" inputmode="decimal" min="0" step="any" value="${esc(x.part_cost)}"></label>
    <div class="actions">
      <button type="submit" class="btn">حفظ التعديل</button>
      <button type="button" class="btn soft" data-cancel>إلغاء</button>
    </div>
  </form></article>`;
}

async function saveEdit(form) {
  msg();
  const f = new FormData(form), was = allRepairs.find(r => String(r.id) === form.dataset.edit);
  if (badSpell(f.get('days'), f.get('hours'))) return msg(SPELL_HINT);
  if (hoursOf(was) && !spellHours(f.get('days'), f.get('hours'))) return msg('اكتب مدة إصلاح الجهاز، بالأيام أو بالساعات');
  // اللي ماتغيّرش بيفضل زي ما هو بالظبط
  const same = name => form.elements[name].value === form.elements[name].defaultValue;
  const received = same('received_at') || !f.get('received_at') ? receivedOf(was) : toTime(f.get('received_at'));
  const { error } = await sb.from('repairs').update({
    customer_name: f.get('customer_name').trim(),
    customer_phone: digits(f.get('customer_phone')),
    imei: digits(f.get('imei')).toUpperCase(),
    passcode: f.get('passcode'),
    diagnosis: f.get('diagnosis').trim(),
    received_at: received,
    repair_at: ['received_at', 'days', 'hours'].every(same) ? was.repair_at : afterHours(received, spellHours(f.get('days'), f.get('hours'))),
    tech_name: f.get('tech_name'),
    device_details: joinDetails(f.get('color'), f.get('fault').trim()),
    notes: f.get('notes'),
    repair_types: cleanTypes(f.getAll('type')),
    part_type: joinParts(f.getAll('part')), ...(form.querySelector('.part-row') ? readParts(form) : { work_price: readParts(form).work_price }),
    part_cost: +f.get('part_cost') || 0,
    price: +f.get('price') || 0
  }).eq('id', form.dataset.edit);
  if (error) return msg(error.message);
  editingId = null;
  await loadRepairs();
}

// ---------- شكل الجهاز في الأجهزة المحفوظة ----------
// الصورة الحقيقية اللي الفني صوّرها الأول. لو مفيش، بنرسم شكل الموديل
// بيترسم بلون الجهاز مرة واحدة لكل موديل ولون، وبيتصغّر علشان الأجهزة الكتير ماتتقّلش الموبايل
const lookUrls = new Map();
function deviceShot(family, model, colorName) {
  const keys = (modelColors[model] || '').split(' ').filter(k => colorInfo[k]);
  const key = keys.find(k => colorInfo[k][0] === colorName) || keys[0];
  const id = `${model}|${key}`;
  if (!lookUrls.has(id)) lookUrls.set(id, (async () => {
    const name = key && realPhoto.design(family, model, key);
    if (!name) throw new Error('no picture');
    const full = document.createElement('canvas');
    await realPhoto.draw(full, name, colorInfo[key][1]);
    const small = document.createElement('canvas'), scale = Math.min(1, 330 / full.height);
    small.width = Math.round(full.width * scale); small.height = Math.round(full.height * scale);
    const ctx = small.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(full, 0, 0, small.width, small.height);
    const blob = await new Promise(done => small.toBlob(done, 'image/png'));
    return URL.createObjectURL(blob);
  })());
  return lookUrls.get(id);
}
// بيرسم الأجهزة اللي قربت تظهر على الشاشة بس
const shotWatch = new IntersectionObserver(items => items.forEach(({ isIntersecting, target }) => {
  if (!isIntersecting) return;
  shotWatch.unobserve(target);
  const { family, model, color } = target.dataset;
  deviceShot(family, model, color).then(url => {
    target.innerHTML = `<img src="${url}" alt="${esc(model)}">`;
  }).catch(() => { /* مالوش صورة: الأيقونة بتفضل */ });
}), { rootMargin: '400px' });
function watchLooks() {
  shotWatch.disconnect();
  document.querySelectorAll('#list .dev-look, #checkList .dev-look').forEach(el => shotWatch.observe(el));
}

// قيد الإصلاح: الطباعة والتعديل وزرار «جاهز». في الانتظار: زرار التسليم بس. اتسلم: الفاتورة وباقي الأزرار
function cardActions(x) {
  const box = boxOf(x);
  if (box === 'wait') return moveButton(x, 'done', 'تم التسليم');
  return `${box === 'done' ? deliveredBox(x) : moveButton(x, 'wait', 'جاهز للاستلام')}
    ${printBox(x)}
    <div class="actions">
      <label class="btn soft">${icon('camera')}صورة التسليم<input type="file" accept="image/*" multiple data-deliver="${esc(x.id)}"></label>
      <button class="btn soft" data-edit-btn="${esc(x.id)}">تعديل</button>
      <button class="btn danger" data-delete="${esc(x.id)}">مسح</button>
    </div>`;
}

function repairCard(x) {
  if (String(x.id) === editingId) return editForm(x);
  if (String(x.id) === returningId) return returnForm(x);
  const insp = Object.entries(x.inspection || {}).map(([k, v]) =>
    `<span class="tag ${v === 'عطلان' || k === POWER_OFF ? 'bad' : isWeak(v) ? 'mid' : k === NOT_CHECKED || isCant(v) ? '' : 'good'}">${esc(inspText(k, v))}</span>`).join('');
  const types = (x.repair_types || []).map(t =>
    `<span class="tag">${typeIcon(t)}${esc(t)}</span>`).join('');
  const { color, fault } = splitDetails(x.device_details);
  const cover = allUrls[(x.intake_photos || [])[0]];
  const facts = [
    ['العميل', esc(x.customer_name)],
    ['التليفون', x.customer_phone && `<a href="tel:${esc(x.customer_phone.replace(/[^\d+]/g, ''))}"><bdi dir="ltr">${esc(x.customer_phone)}</bdi></a>`],
    ['IMEI / تسلسلي', x.imei && `<bdi dir="ltr">${esc(x.imei)}</bdi>`],
    ['الباسورد', x.passcode === NO_PASS ? NO_PASS : x.passcode && `<bdi dir="ltr">••••••</bdi><button type="button" class="reveal" data-code="${esc(x.id)}">إظهار</button>`],
    ['نوع القطعة', changedParts(x).map(part => { const price = (x.part_prices || {})[part], time = (x.warranty || {})[part];
      return esc(part) + (price || time ? `<small>${[price && `${(+price).toLocaleString('en-US')} جنيه`, time && `ضمان ${esc(time)}`].filter(Boolean).join('، ')}</small>` : ''); }).join('<br>')],
    ['سعر الصيانة', +x.work_price > 0 && `${(+x.work_price).toLocaleString('en-US')} جنيه`],
    ['وقت الاستلام', dayHour(receivedOf(x))],
    ['مدة الإصلاح', hoursOf(x) ? `${spellWord(hoursOf(x))}<br><small>جاهز ${dayHour(x.repair_at)}</small>` : x.repair_at && dayHour(x.repair_at)]
  ].filter(([, value]) => value).map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join('');
  return `<article class="card repair">
    <header>
      <div class="grow">
        <span class="dev-kind">${icon(familyIcons[x.family])}${esc(x.family)}</span>
        <b><bdi>${esc(x.model)}</bdi>${color ? `، ${esc(color)}` : ''}</b>
        <small>${new Date(x.created_at).toLocaleDateString('ar-EG')} · ${esc(x.tech_name) || '-'}</small>
      </div>
      ${cover ? `<a class="dev-pic" href="${esc(cover)}" target="_blank" rel="noopener"><img src="${esc(cover)}" alt="صورة الجهاز عند الاستلام"></a>`
        : `<div class="dev-pic dev-look" data-family="${esc(x.family)}" data-model="${esc(x.model)}" data-color="${esc(color)}">${icon(familyIcons[x.family])}</div>`}
    </header>
    ${pastBox(x)}
    ${fault ? `<p class="fault"><small>العطل</small>${esc(fault)}</p>` : ''}
    ${x.diagnosis ? `<p class="fault"><small>تشخيص الفني</small>${esc(x.diagnosis)}</p>` : ''}
    <div class="tags">${types}${insp}</div>
    ${x.notes ? `<p><small>ملاحظات الفني</small>${esc(x.notes)}</p>` : ''}
    ${facts ? `<dl class="facts">${facts}</dl>` : ''}
    ${gallery([x.serial_photo], 'صورة السيريال')}
    ${gallery(x.intake_photos, 'عند الاستلام')}
    ${gallery(x.delivery_photos, 'عند التسليم')}
    <div class="money">
      <div><small>تكلفة القطعة</small>${esc(x.part_cost)}</div>
      <div><small>السعر</small>${esc(x.price)}</div>
      <div class="gain"><small>الربح</small>${esc(x.profit)}</div>
    </div>
    ${cardActions(x)}
  </article>`;
}

function renderRepairs() {
  const q = digits($('search').value).toLowerCase();
  $('boxes').innerHTML = Object.entries(boxes).map(([k, name]) =>
    `<button type="button" data-box="${k}" aria-pressed="${!q && boxNow === k}"><b>${allRepairs.filter(x => boxOf(x) === k).length}</b>${name}</button>`).join('');
  // البحث بيدوّر في الخانات كلها
  const shown = allRepairs.filter(x => (q || boxOf(x) === boxNow) &&
    [receiptNo(x), x.customer_name, x.customer_phone, x.imei, x.model, x.family, x.tech_name, x.device_details, x.diagnosis, x.notes].join(' ').toLowerCase().includes(q));
  $('list').innerHTML = shown.map(repairCard).join('') ||
    `<div class="card empty">${icon('phone')}<p>${q ? 'مفيش جهاز بالبيانات دي' : `مفيش أجهزة في «${boxes[boxNow]}»`}</p></div>`;
  watchLooks();
}

async function loadRepairs() {
  const { data, error } = await fetchAll('repairs');
  if (error) return msg(error.message);
  allRepairs = data;
  $('listSaid').textContent = '';
  allUrls = await photoUrls(data.flatMap(x => [x.serial_photo, ...(x.intake_photos || []), ...(x.delivery_photos || [])].filter(Boolean)));

  $('statCount').textContent = data.length;
  showProfit(data);
  renderRepairs();
}

async function addDeliveryPhotos(id, files) {
  msg();
  const repair = allRepairs.find(x => String(x.id) === String(id));
  const old = repair.delivery_photos || [];
  const room = Math.max(0, MAX_PHOTOS - old.length);
  const added = await uploadPhotos(files.slice(0, room));
  if (!added.length) return msg('أقصى عدد ' + MAX_PHOTOS + ' صور');
  const { error } = await sb.from('repairs').update({ delivery_photos: [...old, ...added] }).eq('id', id);
  if (error) {
    await removePhotos(added);
    return msg(error.message);
  }
  await loadRepairs();
  if (files.length > room) msg(`اترفع ${added.length} بس، أقصى عدد ${MAX_PHOTOS} صور`);
}

async function delRepair(id) {
  if (!confirm('تمسح الجهاز ده؟')) return;
  const repair = allRepairs.find(x => String(x.id) === String(id));
  const { error } = await sb.from('repairs').delete().eq('id', id);
  if (error) return msg(error.message);
  await removePhotos([repair.serial_photo, ...(repair.intake_photos || []), ...(repair.delivery_photos || [])].filter(Boolean));
  await loadRepairs();
}
