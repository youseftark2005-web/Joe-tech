// ---------- المتجر ----------
// الأسعار في جدول store_prices. الكل بيشوفها، وصاحب التطبيق (is_specialist) بس اللي بيعدّلها
const storeCatalog = {
  'أيفون': ['شاشة', 'بطارية', 'باغة', 'ضهر', 'هاوسينج', 'فلاتة شحن', 'فلاتة باور وفلاش', 'كاميرا خلفية', 'كاميرا أمامية', 'عدسة كاميرا', 'سينسور', 'سماعة', 'سبيكر', 'مايك', 'هزاز', 'شحن لاسلكي', 'زراير', 'IC شحن', 'IC شبكة', 'IC صوت', 'NAND'],
  'آيباد': ['شاشة', 'باغة', 'بطارية', 'ضهر', 'فلاتة شحن', 'كاميرا خلفية', 'كاميرا أمامية', 'سبيكر', 'زراير', 'IC شحن'],
  'ماك بوك / ماك': ['شاشة', 'بطارية', 'كيبورد', 'تراك باد', 'SSD', 'سبيكر', 'مروحة', 'كاميرا', 'منفذ شحن', 'شاحن', 'ضهر'],
  'ساعة أبل': ['شاشة', 'باغة', 'بطارية', 'ضهر', 'كراون', 'سبيكر', 'هزاز'],
  'إيربودز': ['سماعة يمين', 'سماعة شمال', 'علبة الشحن', 'بطارية السماعة', 'بطارية العلبة', 'سيليكون']
};
const partIcons = { 'فلاتة باور وفلاش': 'flash', 'كاميرا خلفية': 'camera', 'كاميرا أمامية': 'selfie', 'هزاز': 'vibe', 'شحن لاسلكي': 'coil', 'شاحن': 'plug', 'كاميرا': 'camera' };
const partIcon = name => icon(partIcons[name] || typeIcons[name] || (/^(IC|NAND|CPU)/.test(name) ? 'chip' : (Object.keys(typeIcons).filter(k => name.startsWith(k)).map(k => typeIcons[k])[0] || 'tool')));
let storeRows = {}, storeInfo = {}, storeOwner = false, storeEditing = false, storePart = '', storeReady = false;

$('storeModel').innerHTML = $('checkModel').innerHTML.replace(/<option value="">[^<]*<\/option>/, '');
const storeFamily = model => Object.keys(families).find(f => families[f].models.includes(model.replace('Apple Watch ', '')));
const storeNames = () => [...new Set([...storeCatalog[storeFamily($('storeModel').value)], ...Object.keys(storeRows)])];
const priceText = n => Number(n).toLocaleString('en-US');

// رقم مصري أو لينك wa.me بيتحول للينك فيه الطلب مكتوب
function waLink(value, text) {
  const raw = digits(value);
  if (!raw) return '';
  const inLink = raw.match(/(?:wa\.me\/|phone=)\+?(\d{8,15})/i);
  let number = inLink ? inLink[1] : /^[+\d\s()-]+$/.test(raw) ? raw.replace(/\D/g, '').replace(/^00/, '') : '';
  if (/^01\d{9}$/.test(number)) number = '2' + number;
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
    : /^(https?:\/\/)?(wa\.me|(www\.|api\.|chat\.)?whatsapp\.com)\/\S+$/i.test(raw) ? safeUrl(raw) : '';
}

async function openStore() {
  if (!storeReady) {
    storeReady = true;
    const now = ($('family').value === 'ساعة أبل' ? 'Apple Watch ' : '') + $('model').value;
    $('storeModel').value = now;
    const { data } = await sb.rpc('is_specialist');
    storeOwner = Boolean(data);
  }
  const { data, error } = await sb.from('store_settings').select('*').eq('id', 1).maybeSingle();
  if (error) return msg(error.message);
  storeInfo = data || {};
  $('storeDelivery').value = storeInfo.delivery || '';
  await loadPrices();
  await loadOrders();
  clearInterval(orderTimer);
  orderTimer = setInterval(() => { if (!document.hidden && !$('tabStore').classList.contains('hidden')) loadOrders(); }, 30000);
}

async function loadPrices() {
  const model = $('storeModel').value;
  const { data, error } = await sb.from('store_prices').select('*').eq('model', model);
  if (error) return msg(error.message);
  if (model !== $('storeModel').value) return; // اختار جهاز تاني وإحنا بنحمّل
  storeRows = Object.fromEntries(data.filter(x => x.model === model).map(x => [x.part, x]));
  storePart = '';
  renderStore();
}

function renderStore() {
  $('storeView').classList.toggle('hidden', !storeOwner);
  setStoreView();
  $('storeOwner').classList.toggle('hidden', !storeEditing);
  $('storeShop').classList.toggle('hidden', storeEditing);
  if (storeEditing) { renderInbox(true); return renderPrices(); }
  $('storeParts').innerHTML = storeNames().map(name => {
    const row = storeRows[name];
    return `<button type="button" class="store-part" data-part="${esc(name)}" aria-pressed="${name === storePart}">${partIcon(name)}<span>${esc(name)}</span>
      ${row && row.price != null ? `<b>${priceText(row.price)} جنيه</b>` : '<b class="ask">اطلب السعر</b>'}</button>`;
  }).join('');
  renderDeal();
}

// ---------- الطلبات ----------
// الطلب بيتسجل في store_orders، والسيرفر (Edge Function اسمها store-order) بيبعته لواتساب صاحب المتجر
let allOrders = [], orderTimer = null, orderUrgent = false;
const pendingOrders = () => allOrders.filter(o => !o.replied_at).sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || new Date(a.created_at) - new Date(b.created_at));
const orderWhen = iso => new Date(iso).toLocaleString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

function setStoreView() {
  const count = pendingOrders().length;
  $('storeView').textContent = storeEditing ? 'شوفه زي الفني' : `إدارة المتجر${count ? ` (${count} طلب)` : ''}`;
}

async function loadOrders() {
  const { data, error } = await sb.from('store_orders').select('*').order('created_at', { ascending: false }).range(0, 299);
  if (error) return msg(error.message);
  allOrders = [...data].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  setStoreView();
  renderWaiting();
  renderInbox();
}

// طلبات الفني نفسه، وحالة كل طلب
function renderWaiting() {
  const mine = allOrders.filter(o => o.user_id === user.id).slice(0, 20);
  $('storeWaiting').innerHTML = mine.length ? `<h2 class="sec">طلباتي</h2><div class="card">${mine.map(o => `<div class="wait-row"><div class="grow">
      <b>${esc(o.part)} <bdi>${esc(o.model)}</bdi>${o.qty > 1 ? ` × ${esc(o.qty)}` : ''}</b>
      <small>${orderWhen(o.created_at)}${o.urgent ? '، <span class="urgent-tag">مستعجل</span>' : ''}</small>
      ${o.replied_at ? `<p class="order-reply">${o.reply_price != null ? `السعر: <strong>${priceText(o.reply_price)} جنيه</strong>` : ''}${o.reply_delivery ? `<br>التوصيل: ${esc(o.reply_delivery)}` : ''}${o.reply_note ? `<br>${esc(o.reply_note)}` : ''}</p>` : '<span class="wait-tag">مستني الرد بالسعر</span>'}</div></div>`).join('')}</div>` : '';
}

// صندوق الطلبات عند صاحب المتجر: المستعجل الأول
function renderInbox(force) {
  if (!storeOwner) return;
  const typing = [...$('orderInbox').querySelectorAll('input')].some(i => i.value);
  if (typing && !force) return; // مانمسحش رد بيتكتب
  const list = [...pendingOrders(), ...allOrders.filter(o => o.replied_at).slice(0, 15)];
  $('orderInbox').innerHTML = list.map(o => {
    const chat = waLink(o.phone, `السلام عليكم ${o.tech_name}، بخصوص طلب ${o.part} ${o.model}`);
    return `<form class="card" data-order="${esc(o.id)}">
      <div class="order-top"><h3>${esc(o.part)} <bdi>${esc(o.model)}</bdi>${o.qty > 1 ? ` × ${esc(o.qty)}` : ''}</h3>${o.urgent ? '<span class="badge">مستعجل</span>' : ''}</div>
      <dl class="facts"><dt>الفني</dt><dd>${esc(o.tech_name)}</dd><dt>المحل</dt><dd>${esc(o.shop_name)}</dd>
        <dt>التليفون</dt><dd><a href="tel:${esc(o.phone.replace(/[^\d+]/g, ''))}"><bdi dir="ltr">${esc(o.phone)}</bdi></a>${chat ? ` <a href="${esc(chat)}" target="_blank" rel="noopener">واتساب</a>` : ''}</dd>
        <dt>الوقت</dt><dd>${orderWhen(o.created_at)}</dd></dl>
      ${o.replied_at ? `<p class="order-reply">رديت: ${o.reply_price != null ? `<strong>${priceText(o.reply_price)} جنيه</strong>` : ''} ${esc(o.reply_delivery)} ${esc(o.reply_note)}</p>` : `
      <div class="two"><label>السعر الكلي<input name="price" type="number" inputmode="decimal" min="0" step="any"></label>
        <label>التوصيل<input name="delivery" placeholder="${esc(storeInfo.delivery) || 'مثلاً: بكرة'}" autocomplete="off"></label></div>
      <label>ملاحظة<input name="note" placeholder="مثلاً: مش متوفرة دلوقتي" autocomplete="off"></label>
      <button type="submit" class="btn">ابعت الرد للفني</button>`}
    </form>`;
  }).join('') || '<div class="card empty"><p>مفيش طلبات لسه</p></div>';
}

async function replyOrder(form) {
  const f = new FormData(form), price = f.get('price'), note = f.get('note').trim();
  if (price === '' && !note) return msg('اكتب السعر أو ملاحظة للفني');
  const { error } = await sb.from('store_orders').update({
    reply_price: price === '' ? null : +price,
    reply_delivery: f.get('delivery').trim() || (price === '' ? null : storeInfo.delivery || null),
    reply_note: note || null,
    replied_at: new Date().toISOString()
  }).eq('id', form.dataset.order);
  if (error) return msg(error.message);
  msg();
  form.querySelectorAll('input').forEach(i => { i.value = ''; });
  await loadOrders();
}

// بيانات الفني بتتحفظ على جهازه علشان مايكتبهاش كل مرة
function techInfo(save) {
  try {
    if (save) return localStorage.setItem('joe-tech-info', JSON.stringify(save));
    return JSON.parse(localStorage.getItem('joe-tech-info') || '{}');
  } catch (e) { return {}; }
}

function renderDeal(done = '') {
  $('storeDeal').classList.toggle('hidden', !storePart);
  if (!storePart) return;
  const model = $('storeModel').value, row = storeRows[storePart] || {}, priced = row.price != null;
  const when = row.delivery || storeInfo.delivery, info = techInfo();
  const head = `<h3>${esc(storePart)} <bdi>${esc(model)}</bdi></h3>`;
  if (done) {
    $('storeDeal').innerHTML = `${head}<p class="order-reply"><strong>طلبك اتسجل</strong><br>استنى الرد بالسعر، هيظهرلك هنا في «طلباتي».</p>${done === 'demo' ? '<p class="muted">دي صفحة تجربة، فالطلب مش هيوصل واتساب من هنا.</p>' : ''}`;
    return;
  }
  orderUrgent = false;
  $('storeDeal').innerHTML = `${head}
    ${priced ? `<p class="cost">${priceText(row.price)} <small>جنيه</small></p>` : '<p>السعر هيوصلك هنا بعد ما تطلب.</p>'}
    <p class="when">التوصيل: <b>${esc(when) || 'هيتأكد في الرد'}</b></p>
    <form id="orderForm">
      <label for="orderName">اسم الفني</label><input id="orderName" autocomplete="name" maxlength="80" required value="${esc(info.name || $('tech').value)}">
      <label for="orderShop">اسم المحل</label><input id="orderShop" autocomplete="organization" maxlength="80" required value="${esc(info.shop || $('pShop').value)}">
      <div class="two"><div><label for="orderPhone">رقم التليفون</label><input id="orderPhone" type="tel" dir="ltr" autocomplete="tel" maxlength="20" required value="${esc(info.phone)}"></div>
        <div><label for="orderQty">العدد</label><input id="orderQty" type="number" inputmode="numeric" min="1" max="999" step="1" value="1" required></div></div>
      <p class="when">وقت الطلب: <b id="orderNow">${orderWhen(new Date())}</b></p>
      <button type="button" id="orderUrgent" class="urgent-btn" aria-pressed="false">مستعجل</button>
      <button type="submit" id="orderSend" class="btn">اطلب القطعة</button>
      <p id="orderMsg" class="scan-msg" role="status"></p>
    </form>`;
}

async function sendOrder() {
  const phone = digits($('orderPhone').value);
  if (phone.replace(/\D/g, '').length < 8) return storeSay('orderMsg', 'رقم التليفون مش كامل', 'bad');
  const row = {
    user_id: user.id, tech_name: $('orderName').value.trim(), shop_name: $('orderShop').value.trim(), phone,
    model: $('storeModel').value, part: storePart, qty: Math.max(1, Math.round(+$('orderQty').value) || 1), urgent: orderUrgent
  };
  if (!row.tech_name || !row.shop_name) return storeSay('orderMsg', 'اكتب اسمك واسم المحل', 'bad');
  const { data, error } = await sb.from('store_orders').insert(row).select('id').maybeSingle();
  if (error) return storeSay('orderMsg', error.message, 'bad');
  techInfo({ name: row.tech_name, shop: row.shop_name, phone });
  const { data: login } = await sb.auth.getSession();
  const jwt = login.session && login.session.access_token;
  // لو الواتساب ماتبعتش، الطلب برضه موجود في صندوق صاحب المتجر
  if (jwt) fetch(`${SUPABASE_URL}/functions/v1/store-order`, {
    method: 'POST', keepalive: true, body: JSON.stringify({ id: data.id }),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}`, apikey: SUPABASE_KEY }
  }).catch(e => console.warn('store-order', e));
  renderDeal(jwt ? 'sent' : 'demo');
  await loadOrders();
}

function priceRow(name) {
  const row = storeRows[name] || {};
  return `<div class="price-row" data-price="${esc(name)}"><span>${esc(name)}</span>
    <input type="number" inputmode="decimal" min="0" step="any" value="${esc(row.price)}" aria-label="سعر ${esc(name)}">
    <input value="${esc(row.delivery)}" placeholder="${storeInfo.delivery ? 'المعتادة' : 'المدة'}" aria-label="توصيل ${esc(name)}"></div>`;
}
function renderPrices() {
  $('priceModel').textContent = $('storeModel').value;
  $('priceRows').innerHTML = storeNames().map(priceRow).join('');
}

function storeSay(id, text, state) {
  $(id).textContent = text;
  $(id).className = `scan-msg ${state}`;
}

async function savePrices() {
  const model = $('storeModel').value, rows = [];
  for (const line of $('priceRows').children) {
    const [price, delivery] = line.querySelectorAll('input'), old = storeRows[line.dataset.price];
    const next = { model, part: line.dataset.price, price: price.value === '' ? null : +price.value, delivery: delivery.value.trim() || null };
    const was = old || { price: null, delivery: null };
    if ((was.price == null ? null : +was.price) !== next.price || (was.delivery || null) !== next.delivery) rows.push(next);
  }
  if (!rows.length) return storeSay('priceMsg', 'مفيش حاجة اتغيّرت', '');
  const { error } = await sb.from('store_prices').upsert(rows);
  if (error) return storeSay('priceMsg', error.message, 'bad');
  await loadPrices();
  storeSay('priceMsg', `اتحفظ سعر ${rows.length} قطعة`, 'ok');
}

async function saveStore() {
  const row = { id: 1, delivery: $('storeDelivery').value.trim() };
  const { error } = await sb.from('store_settings').upsert(row);
  if (error) return storeSay('storeMsg', error.message, 'bad');
  storeInfo = row;
  $('priceRows').querySelectorAll('.price-row input:last-child').forEach(i => { i.placeholder = row.delivery ? 'المعتادة' : 'المدة'; });
  storeSay('storeMsg', 'اتحفظت بيانات المتجر', 'ok');
}

function addPart() {
  const name = $('newPart').value.trim();
  if (!name) return;
  if (storeNames().includes(name) || [...$('priceRows').children].some(x => x.dataset.price === name)) return storeSay('priceMsg', 'القطعة دي موجودة', 'bad');
  $('priceRows').insertAdjacentHTML('beforeend', priceRow(name));
  $('newPart').value = '';
  storeSay('priceMsg', 'اكتب سعرها واحفظ', '');
  $('priceRows').lastElementChild.querySelector('input').focus();
}
