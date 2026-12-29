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
  }
  const { data, error } = await sb.from('store_settings').select('*').eq('id', 1).maybeSingle();
  if (error) return msg(error.message);
  storeInfo = data || {};
  $('storeDelivery').value = storeInfo.delivery || '';
  $('storeWa').value = storeInfo.whatsapp || '';
  PLANS.forEach(([m]) => { $(`plan${m}`).value = (storeInfo.sub_plans || {})[m] ?? ''; });
  $('storeInsta').value = storeInfo.instapay || '';
  $('storeFb').value = storeInfo.facebook || '';
  $('storeInstaLink').value = storeInfo.instapay_link || '';
  await loadPrices();
  await loadOrders();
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
  const mine = storePage === 'mine';
  $('storeNav').classList.toggle('hidden', storeEditing);
  $('storeModelCard').classList.toggle('hidden', !storeEditing && mine);
  $('storeShop').classList.toggle('hidden', storeEditing || mine);
  $('storeMine').classList.toggle('hidden', storeEditing || !mine);
  $('storeNav').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.storePage === storePage));
  if (storeEditing) { renderInbox(true); return renderPrices(); }
  $('storeParts').innerHTML = storeNames().map(name => {
    const row = storeRows[name];
    return `<button type="button" class="store-part" data-part="${esc(name)}" aria-pressed="${name === storePart}">${partIcon(name)}<span>${esc(name)}</span>
      ${row && row.price != null ? `<b>${priceText(row.price)} جنيه</b>` : '<b class="ask">اطلب السعر</b>'}</button>`;
  }).join('');
  renderDeal();
}

// ---------- الطلبات ----------
// الطلب بيتسجل في store_orders، وبيظهر لصاحب المتجر بس جوه التطبيق
let allOrders = [], orderTimer = null, orderUrgent = false, storePage = 'shop', mineShow = 'all';
const orderState = o => o.delivered_at ? 'وصلت' : o.shipped_at ? 'بتتوصل' : !o.replied_at ? 'مستني الرد' : o.reply_price != null ? 'بتتجهز' : 'اترد عليه';
const shortDay = iso => new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
const orderSteps = o => `<ol class="steps">${[['اتطلب', o.created_at], ['الرد', o.replied_at], ['بتتوصل', o.shipped_at], ['وصلت', o.delivered_at]]
  .map(([name, at]) => `<li class="${at ? 'on' : ''}">${name}${at ? `<small>${shortDay(at)}</small>` : ''}</li>`).join('')}</ol>`;
const pendingOrders = () => allOrders.filter(o => !o.replied_at).sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || new Date(a.created_at) - new Date(b.created_at));
const orderWhen = iso => new Date(iso).toLocaleString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

function setStoreView() {
  const count = pendingOrders().length;
  $('storeView').textContent = storeEditing ? 'شوفه زي الفني' : `إدارة المتجر${count ? ` (${count} طلب)` : ''}`;
  $('storeBadge').textContent = storeOwner && count ? count : '';
}

// صاحب المتجر بيعرف بالطلب الجديد من أي صفحة: رقم على زرار المتجر بيتحدّث كل 30 ثانية
async function startOrders() {
  const { data } = await sb.rpc('is_specialist');
  storeOwner = storeEditing = Boolean(data);
  if (storeOwner) {
    await Promise.all([loadOrders(), loadSubs()]);
    startPush();
  }
  clearInterval(orderTimer);
  orderTimer = setInterval(() => {
    if (!document.hidden && storeOwner) loadSubs();
    if (!document.hidden && (storeOwner || !$('tabStore').classList.contains('hidden'))) loadOrders();
  }, 30000);
}

async function loadOrders() {
  const { data, error } = await sb.from('store_orders').select('*').order('created_at', { ascending: false }).range(0, 999);
  if (error) return msg(error.message);
  allOrders = [...data].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  setStoreView();
  renderWaiting();
  renderInbox();
}

// كل طلبات الفني نفسه، وحالة كل طلب من أول ما اتطلب لحد ما وصل
function renderWaiting() {
  const mine = allOrders.filter(o => o.user_id === user.id), open = mine.filter(o => !o.delivered_at);
  const list = mineShow === 'open' ? open : mineShow === 'done' ? mine.filter(o => o.delivered_at) : mine;
  $('mineCount').textContent = open.length ? `(${open.length})` : '';
  $('mineFilter').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mine === mineShow));
  $('storeWaiting').innerHTML = list.map(o => `<div class="card">
      <div class="order-top"><h3>${esc(o.part)} <bdi>${esc(o.model)}</bdi>${o.qty > 1 ? ` × ${esc(o.qty)}` : ''}</h3><span class="state${o.delivered_at ? ' done' : ''}">${orderState(o)}</span></div>
      <small>${orderWhen(o.created_at)}${o.urgent ? '، <span class="urgent-tag">مستعجل</span>' : ''}</small>
      ${orderSteps(o)}
      ${o.replied_at ? `<p class="order-reply">${[o.reply_price != null && `السعر: <strong>${priceText(o.reply_price)} جنيه</strong>`, o.reply_delivery && `التوصيل: ${esc(o.reply_delivery)}`, esc(o.reply_note)].filter(Boolean).join('<br>')}</p>` : ''}
    </div>`).join('') || `<div class="card empty"><p>${mineShow === 'done' ? 'مفيش طلبات وصلت لسه' : mineShow === 'open' ? 'مفيش طلبات شغالة دلوقتي' : 'ماطلبتش حاجة لسه'}</p></div>`;
}

// صندوق الطلبات عند صاحب المتجر: المستعجل الأول
function renderInbox(force) {
  if (!storeOwner) return;
  const typing = [...$('orderInbox').querySelectorAll('input')].some(i => i.value !== i.defaultValue);
  if (typing && !force) return; // مانمسحش رد بيتكتب
  const list = [...pendingOrders(), ...allOrders.filter(o => o.replied_at && !o.delivered_at), ...allOrders.filter(o => o.delivered_at).slice(0, 30)];
  $('orderInbox').innerHTML = list.map(o => {
    const chat = waLink(o.phone, `السلام عليكم ${o.tech_name}، بخصوص طلب ${o.part} ${o.model}`);
    return `<form class="card" data-order="${esc(o.id)}">
      <div class="order-top"><h3>${esc(o.part)} <bdi>${esc(o.model)}</bdi>${o.qty > 1 ? ` × ${esc(o.qty)}` : ''}</h3>${o.urgent && !o.delivered_at ? '<span class="badge">مستعجل</span>' : ''}${o.replied_at ? `<span class="state${o.delivered_at ? ' done' : ''}">${orderState(o)}</span>` : ''}</div>
      <dl class="facts"><dt>الفني</dt><dd>${esc(o.tech_name)}</dd><dt>المحل</dt><dd>${esc(o.shop_name)}</dd>
        <dt>التليفون</dt><dd><a href="tel:${esc(o.phone.replace(/[^\d+]/g, ''))}"><bdi dir="ltr">${esc(o.phone)}</bdi></a>${chat ? ` <a href="${esc(chat)}" target="_blank" rel="noopener">واتساب</a>` : ''}</dd>
        <dt>الوقت</dt><dd>${orderWhen(o.created_at)}</dd></dl>
      ${o.replied_at ? `<p class="order-reply">رديت: ${o.reply_price != null ? `<strong>${priceText(o.reply_price)} جنيه</strong>` : ''} ${esc(o.reply_delivery)} ${esc(o.reply_note)}</p>
      ${o.delivered_at || o.reply_price == null ? '' : o.shipped_at ? '<button type="button" class="btn" data-step="delivered_at">وصلت للفني</button>' : '<button type="button" class="btn" data-step="shipped_at">خرجت للتوصيل</button>'}
      <button type="button" class="step-back" data-step="back">${o.shipped_at || o.delivered_at ? 'رجّع خطوة' : 'عدّل الرد'}</button>` : `
      <div class="two"><label>السعر الكلي<input name="price" type="number" inputmode="decimal" min="0" step="any" value="${esc(o.reply_price)}"></label>
        <label>التوصيل<input name="delivery" placeholder="${esc(storeInfo.delivery) || 'مثلاً: بكرة'}" autocomplete="off" value="${esc(o.reply_delivery)}"></label></div>
      <label>ملاحظة<input name="note" value="${esc(o.reply_note)}" placeholder="مثلاً: مش متوفرة دلوقتي" autocomplete="off"></label>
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
  form.querySelectorAll('input').forEach(i => { i.value = i.defaultValue; });
  await loadOrders();
}

// صاحب المتجر بينقل الطلب: خرج للتوصيل، وصل، أو يرجّعه خطوة لو داس غلط
async function stepOrder(id, step) {
  const o = allOrders.find(x => String(x.id) === id);
  if (!o) return;
  const change = step !== 'back' ? { [step]: new Date().toISOString() }
    : o.delivered_at ? { delivered_at: null } : o.shipped_at ? { shipped_at: null } : { replied_at: null };
  const { error } = await sb.from('store_orders').update(change).eq('id', id);
  if (error) return msg(error.message);
  msg();
  await loadOrders();
}

function renderDeal(done = false) {
  $('storeDeal').classList.toggle('hidden', !storePart);
  if (!storePart) return;
  const model = $('storeModel').value, row = storeRows[storePart] || {}, priced = row.price != null;
  const when = row.delivery || storeInfo.delivery;
  const head = `<h3>${esc(storePart)} <bdi>${esc(model)}</bdi></h3>`;
  if (done) {
    $('storeDeal').innerHTML = `${head}<p class="order-reply"><strong>طلبك اتسجل</strong><br>الرد بالسعر وحالة التوصيل هيظهروا في «طلباتي».</p><button type="button" class="btn" data-store-page="mine">شوف طلباتي</button>`;
    return;
  }
  orderUrgent = false;
  $('storeDeal').innerHTML = `${head}
    ${priced ? `<p class="cost">${priceText(row.price)} <small>جنيه</small></p>` : '<p>السعر هيوصلك هنا بعد ما تطلب.</p>'}
    <p class="when">التوصيل: <b>${esc(when) || 'هيتأكد في الرد'}</b></p>
    <form id="orderForm">
      <dl class="facts"><dt>الفني</dt><dd>${esc(me.tech_name) || '-'}</dd><dt>المحل</dt><dd>${esc(me.shop_name) || '-'}</dd><dt>التليفون</dt><dd><bdi dir="ltr">${esc(me.phone) || '-'}</bdi></dd></dl>
      <label for="orderQty">العدد</label><input id="orderQty" type="number" inputmode="numeric" min="1" max="999" step="1" value="1" required>
      <p class="when">وقت الطلب: <b id="orderNow">${orderWhen(new Date())}</b></p>
      <button type="button" id="orderUrgent" class="urgent-btn" aria-pressed="false">مستعجل</button>
      <button type="submit" id="orderSend" class="btn">اطلب القطعة</button>
      <p id="orderMsg" class="scan-msg" role="status"></p>
    </form>`;
}

async function sendOrder() {
  if (!me.tech_name || !me.shop_name || !me.phone) return storeSay('orderMsg', 'كمّل اسمك واسم المحل ورقمك في «حسابي» الأول', 'bad');
  // الاسم والمحل والتليفون بيتاخدوا من الحساب في السيرفر، مش من هنا
  const row = {
    model: $('storeModel').value, part: storePart, qty: Math.max(1, Math.round(+$('orderQty').value) || 1), urgent: orderUrgent
  };
  const { error } = await sb.from('store_orders').insert(row);
  if (error) return storeSay('orderMsg', error.message, 'bad');
  renderDeal(true);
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
  $(id).textContent = plain(text);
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

// صفحة JOE TECH: زرار بيفتح شات يوسف، والرسالة فيها اسم الفني ومحله
const fbLink = text => (String(text || '').match(/https:\/\/(?:[a-z]+\.)?(?:facebook\.com|fb\.com|m\.me)\/[^\s?#]+(?:\?id=\d+)?/i) || [''])[0];
async function openJoe() {
  intro.host.open($('joeHero'));
  const { data, error } = await sb.from('store_settings').select('*').eq('id', 1).maybeSingle();
  if (error) return msg(error.message);
  const from = [me.tech_name && `أنا ${me.tech_name}`, me.shop_name && `من ${me.shop_name}`].filter(Boolean).join(' ');
  const link = waLink(data && data.whatsapp, `السلام عليكم يا يوسف${from ? `، ${from}` : ''}. محتاج صيانة: `);
  if (link) $('joeChat').href = link;
  $('joeChat').classList.toggle('hidden', !link);
  const face = fbLink(data && data.facebook);
  if (face) $('joeFace').href = face;
  $('joeFace').classList.toggle('hidden', !face);
  $('joeWait').classList.toggle('hidden', Boolean(link || face));
}

async function saveStore() {
  const row = { id: 1, delivery: $('storeDelivery').value.trim(), whatsapp: digits($('storeWa').value).trim() || null, sub_plans: Object.fromEntries(PLANS.filter(([m]) => $(`plan${m}`).value !== '').map(([m]) => [m, +$(`plan${m}`).value])), instapay: $('storeInsta').value.trim() || null, instapay_link: null, facebook: fbLink($('storeFb').value) || null };
  if ($('storeFb').value.trim() && !row.facebook) return storeSay('storeMsg', 'لينك الفيسبوك مش مظبوط', 'bad');
  const link = $('storeInstaLink').value.trim();
  if (link) {
    // إنستا باي بينسخ كلام مع اللينك أحياناً، فبناخد اللينك بس، ونتأكد إنه بتاع نفس العنوان
    row.instapay_link = instaLink(link);
    if (!row.instapay_link) return storeSay('storeMsg', 'ده مش لينك إنستا باي. لازم يبدأ بـ https://ipn.eg/', 'bad');
    const owner = (row.instapay_link.match(/ipn\.eg\/S\/([^/]+)\//i) || [])[1];
    if (owner && row.instapay && owner.toLowerCase() !== row.instapay.split('@')[0].toLowerCase()) return storeSay('storeMsg', 'اللينك ده بتاع عنوان تاني، راجعه', 'bad');
  }
  if (row.whatsapp && !waLink(row.whatsapp, '')) return storeSay('storeMsg', 'رقم الواتساب مش مظبوط', 'bad');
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
