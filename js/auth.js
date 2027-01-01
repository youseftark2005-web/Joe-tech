const authErrors = [
  [/invalid login/i, 'الإيميل أو كلمة السر غلط'],
  [/not confirmed/i, 'افتح إيميلك ودوس على رابط التأكيد الأول'],
  [/already registered|already exists/i, 'الإيميل ده عليه حساب، ادخل بيه'],
  [/database error|one_account_per_phone/i, 'رقم التليفون ده عليه حساب قبل كده. ادخل بنفس الإيميل، كل فني ليه حساب واحد'],
  [/password/i, 'كلمة السر ضعيفة، خليها 8 حروف أو أكتر'],
  [/rate limit|too many/i, 'محاولات كتير، استنى شوية وجرّب تاني'],
  [/fetch|network/i, 'مفيش نت، جرّب تاني']
];
const authSay = error => msg((authErrors.find(([test]) => test.test(error.message)) || [0, error.message])[1]);
let newAccount = false;

// نفس الفورم: دخول، أو حساب فني جديد
function setAuthMode(isNew) {
  newAccount = isNew;
  msg();
  $('authTitle').textContent = isNew ? 'حساب فني جديد' : 'تسجيل الدخول';
  $('newFields').classList.toggle('hidden', !isNew);
  $('newFields').querySelectorAll('input').forEach(i => { i.disabled = !isNew; });
  $('pass').autocomplete = isNew ? 'new-password' : 'current-password';
  $('pass').minLength = isNew ? 8 : 0;
  $('authGo').textContent = isNew ? 'اعمل الحساب' : 'دخول';
  $('signUpBtn').textContent = isNew ? 'عندي حساب، ادخل' : 'حساب فني جديد';
  $('forgotBtn').classList.toggle('hidden', isNew);
}

// موبايل مصري: 01xxxxxxxxx أو +201xxxxxxxxx
const isMobile = text => /^(?:0020|20|0)?1[0125]\d{8}$/.test(digits(text).replace(/\D/g, ''));
const MOBILE_HINT = 'اكتب رقم موبايل مصري صح، 11 رقم وبيبدأ بـ 01';

async function signUp() {
  msg();
  const phone = digits($('newPhone').value).trim();
  const info = { tech_name: $('newName').value.trim(), shop_name: $('newShop').value.trim(), phone };
  // التلاتة شرط. بنقف عند أول خانة ناقصة
  const missing = [['newName', info.tech_name.length > 1, 'اكتب اسم الفني'], ['newShop', info.shop_name.length > 1, 'اكتب اسم المحل'], ['newPhone', isMobile(phone), MOBILE_HINT]].find(([, ok]) => !ok);
  if (missing) { msg(missing[2]); $(missing[0]).focus(); return; }
  const { data, error } = await sb.auth.signUp({ email: $('email').value.trim(), password: $('pass').value, options: { data: info } });
  if (error) return authSay(error);
  if (data.session) return start();
  if (data.user && data.user.identities && !data.user.identities.length) return msg('الإيميل ده عليه حساب، ادخل بيه');
  setAuthMode(false);
  msg('الحساب اتعمل. افتح إيميلك ودوس على رابط التأكيد، وبعدين ادخل');
}

async function signIn() {
  msg();
  const { error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('pass').value });
  if (error) return authSay(error);
  $('pass').value = '';
  await start();
}

async function signOut() {
  try { await dropPush(); } catch (e) { console.warn('push', e); } // الجهاز بيتسجل تاني لما يدخل
  await sb.auth.signOut();
  location.reload();
}

function showLogin() {
  $('authBox').classList.remove('hidden');
  $('profBtn').classList.add('hidden');
  // المقدمة مرة واحدة في كل فتحة للتطبيق
  let seen = false;
  try { seen = sessionStorage.getItem('joe-intro'); sessionStorage.setItem('joe-intro', '1'); } catch (e) { /* من غير تخزين */ }
  if (!seen && !recovering && !linkFailed) intro.play(); else intro.greet(true);
}

async function start() {
  if (recovering) return;
  const { data, error } = await sb.auth.getUser();
  user = data.user;
  // النت واقع: مانطلّعوش بره حسابه
  if (!user && error && /fetch|network|load failed/i.test(`${error.name} ${error.message}`)) user = ((await sb.auth.getSession()).data.session || {}).user;
  if (!user) return showLogin();
  $('authBox').classList.add('hidden');
  intro.buddy.clear();
  $('profBtn').classList.remove('hidden');
  $('myEmail').textContent = user.email || '';
  if (!await checkSub()) return;
  $('app').classList.remove('hidden');
  scrollTo(0, 0);
  showModel();
  await Promise.all([startOrders(), loadProfile(true)]);
  showWho();
}

// ---------- الاشتراك ----------
// 15 يوم تجربة من يوم التسجيل، وبعده صاحب التطبيق بيجدّد. السيرفر بيمنع الإضافة كمان، مش الشاشة بس
let mySub = null;
const PLANS = [[1, 'شهر'], [3, '3 شهور'], [9, '9 شهور'], [12, 'سنة']];
const planName = m => (PLANS.find(([n]) => n === m) || PLANS[0])[1];
// شهور حقيقية بالتقويم، و31 يناير + شهر = آخر فبراير
function addMonths(from, months) {
  const d = new Date(from), day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() !== day) d.setDate(0);
  return d;
}
const DAY = 864e5;
const daysLeft = sub => Math.ceil((new Date(sub.ends_at) - Date.now()) / DAY);
const daysText = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`;

// الفني قال إنه حوّل: التطبيق مقفول لحد ما يوسف يوافق. متسجلة على الجهاز كمان علشان مايفتحش لو النت قطع
const isWaiting = sub => Boolean(sub && sub.asked_at);
const waitKey = () => `joe-wait-${user.id}`;
function rememberWait(on) {
  try { if (on) localStorage.setItem(waitKey(), '1'); else localStorage.removeItem(waitKey()); } catch (e) { /* من غير تخزين */ }
}
async function openOffline() {
  let waiting = false;
  try { waiting = localStorage.getItem(waitKey()) === '1'; } catch (e) { /* من غير تخزين */ }
  if (!waiting) return true;
  mySub = { ends_at: new Date(0).toISOString(), asked_at: new Date().toISOString() };
  await showLock();
  return false;
}

// تنبيه أحمر جنب «حسابي» في آخر 3 أيام من المدة. بيودّي على «الاشتراكات»
const LAST_DAYS = 3;
function showDaysLeft() {
  const left = mySub && !isWaiting(mySub) ? daysLeft(mySub) : 0, on = left > 0 && left <= LAST_DAYS;
  const fresh = on && $('daysBtn').classList.contains('hidden');
  $('daysBtn').classList.toggle('hidden', !on);
  if (!on) return;
  $('daysNum').textContent = daysText(left);
  $('daysBtn').setAttribute('aria-label', `ناقصلك ${daysText(left)} و${mySub.trial ? 'التجربة المجانية تخلص' : 'اشتراكك يخلص'}. دوس علشان تجدّد`);
  if (fresh && !calm()) gsap.fromTo('#daysBtn', { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, delay: .3, ease: 'back.out(2.4)', clearProps: 'transform,opacity' });
}

async function checkSub() {
  const { data: owner, error: roleError } = await sb.rpc('is_specialist');
  if (roleError) { msg('مفيش نت، جرّب تاني'); return openOffline(); }
  $('subsBox').classList.toggle('hidden', !owner);
  $('subNote').classList.add('hidden');
  $('mySub').textContent = '';
  $('renewBtn').classList.toggle('hidden', Boolean(owner));
  $('delOpen').classList.toggle('hidden', Boolean(owner));
  // في نسخة المتجر خانة الاشتراكات لصاحب التطبيق بس
  document.querySelector('[data-tab=tabSubs]').classList.toggle('hidden', STORE_APP && !owner);
  mySub = null;
  if (owner) return true;
  const { data, error } = await sb.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle();
  if (error) { msg(error.message); return openOffline(); }
  mySub = data;
  rememberWait(isWaiting(data));
  showDaysLeft();
  const left = data ? daysLeft(data) : 0;
  if (left > 0 && !isWaiting(data)) {
    $('lockBox').classList.add('hidden');
    $('profBtn').classList.remove('hidden');
    const text = `${data.trial ? 'التجربة المجانية' : 'اشتراكك'}: باقي ${daysText(left)}`;
    $('mySub').textContent = text;
    $('subNote').textContent = 'يوسف قال إن التحويل ماوصلش. دوس هنا وابعت تاني';
    $('subNote').classList.toggle('hidden', !data.refused);
    return true;
  }
  await showLock();
  return false;
}

// شاشة التجديد: بتظهر لوحدها لما المدة تخلص، أو من زرار «جدّد الاشتراك» قبل كده
let renewTimer = null;
const instaLink = text => (String(text || '').match(/https:\/\/ipn\.eg\/[\w./-]+/i) || [''])[0];
function lockWords() {
  const active = Boolean(mySub) && daysLeft(mySub) > 0, waiting = isWaiting(mySub);
  $('lockTitle').textContent = waiting ? 'مستني موافقة يوسف' : active ? 'تجديد الاشتراك' : !mySub || mySub.trial ? 'التجربة المجانية خلصت' : 'اشتراكك خلص';
  $('lockText').textContent = waiting ? 'التطبيق مقفول لحد ما يوسف يأكد إن التحويل وصل. بياناتك وأجهزتك محفوظة.' : active ? `لسه باقيلك ${daysText(daysLeft(mySub))}، والمدة الجديدة بتتضاف عليهم.` : 'بياناتك وأجهزتك محفوظة، وهترجعلك أول ما الاشتراك يتجدد.';
  $('lockBack').classList.toggle('hidden', !active || waiting);
  $('lockOut').classList.toggle('hidden', active && !waiting);
  if (!STORE_APP) return;
  $('lockTitle').textContent = 'الحساب مش مفعّل دلوقتي';
  $('lockText').textContent = 'بياناتك وأجهزتك محفوظة، وهترجعلك أول ما الحساب يتفعّل.';
}

async function showLock() {
  $('app').classList.add('hidden');
  $('profBtn').classList.add('hidden');
  lockWords();
  $('lockBox').classList.remove('hidden');
  payState();
  clearInterval(renewTimer);
  renewTimer = setInterval(() => { if (!document.hidden && mySub && (STORE_APP || mySub.asked_at)) recheckSub(); }, 15000);
  if (STORE_APP) return;
  const [{ data: info }, { data: mine }] = await Promise.all([
    sb.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    sb.from('profiles').select('*').eq('user_id', user.id).maybeSingle()]);
  const link = waLink(info && info.whatsapp, `السلام عليكم يا يوسف، أنا ${(mine && mine.tech_name) || 'فني'}${mine && mine.shop_name ? ` من ${mine.shop_name}` : ''}${mine && mine.phone ? `، رقمي ${mine.phone}` : ''}. عايز أجدّد اشتراك JOE Tech`);
  renderPlans((info && info.sub_plans) || {});
  $('payAddress').textContent = (info && info.instapay) || '';
  $('payTo').classList.toggle('hidden', !(info && info.instapay));
  const pay = instaLink(info && info.instapay_link);
  if (pay) $('payOpen').href = pay; else $('payOpen').removeAttribute('href');
  $('payOpen').setAttribute('role', pay ? 'link' : 'button');
  $('payOpen').tabIndex = 0;
  $('payGo').textContent = pay ? 'افتح إنستا باي وحوّل' : 'انسخ العنوان';
  $('payHint').textContent = pay ? pay.replace('https://', '') : 'وبعدها افتح إنستا باي والصقه';
  $('payHint').dir = pay ? 'ltr' : 'rtl';
  if (link) $('lockChat').href = link;
  $('lockChat').classList.toggle('hidden', !link);
}

// صاحب التطبيق داس على باقة: يروح على خانة سعرها في بيانات المتجر
async function editPlan(m) {
  storeEditing = true;
  show('tabStore');
  await openStore();
  $(`plan${m}`).scrollIntoView({ block: 'center' });
  $(`plan${m}`).focus();
  $(`plan${m}`).select();
}

let planPrices = {};
// شكل الباقة: المدة، والسعر قبل وبعد، والتوفير
function planFace(prices, m, name) {
  const save = prices[1] != null && prices[m] != null ? prices[1] * m - prices[m] : 0;
  return `<span>${name}${prices[m] != null ? `${save > 0 ? `<s>${priceText(prices[1] * m)} جنيه</s>` : ''}<b>${priceText(prices[m])} جنيه</b>` : ''}${save > 0 ? `<small>بتوفّر ${priceText(save)} جنيه</small>` : ''}</span>`;
}

// خانة «الاشتراكات»: الفني يشوف باقيله قد إيه ويختار باقة، وصاحب التطبيق يشوف الفنيين
let wantPlan = 0;
async function openSubs() {
  const { data, error } = await sb.from('store_settings').select('*').eq('id', 1).maybeSingle();
  if (error) return msg(error.message);
  const prices = (data && data.sub_plans) || {}, list = PLANS.filter(([m]) => prices[m] != null);
  $('subState').textContent = storeOwner ? 'أسعار الاشتراك' : mySub ? $('mySub').textContent : '';
  $('subPlans').innerHTML = list.map(([m, name]) => storeOwner
    ? `<button type="button" class="plan" data-edit-plan="${m}">${planFace(prices, m, name)}<small class="plan-edit">غيّر السعر</small></button>`
    : `<button type="button" class="plan" data-plan="${m}">${planFace(prices, m, name)}</button>`).join('');
  $('subHint').textContent = !list.length ? 'الأسعار لسه ماتحددتش.' : storeOwner ? 'دي الأسعار اللي بتظهر للفنيين. دوس على أي باقة علشان تغيّر سعرها.' : mySub && mySub.asked_at ? 'طلب التجديد بتاعك عند يوسف، مستني يأكد التحويل.' : 'اختار الباقة علشان تجدّد. المدة الجديدة بتتضاف على الأيام الباقية.';
  await loadSubs();
}

function renderPlans(prices) {
  planPrices = prices;
  const picked = wantPlan || pickedPlan(), list = PLANS.filter(([m]) => prices[m] != null);
  const chosen = list.some(([m]) => m === picked) ? picked : list.length ? list[0][0] : 1;
  $('payPlans').innerHTML = '<legend>1. اختار مدة الاشتراك</legend>' + (list.length ? list : PLANS).map(([m, name]) =>
    `<label class="plan"><input type="radio" name="plan" value="${m}" ${m === chosen ? 'checked' : ''}>${planFace(prices, m, name)}</label>`).join('');
  payPicked(Boolean(wantPlan) && chosen === wantPlan);
  wantPlan = 0;
  payText();
}
const pickedPlan = () => +(($('payPlans').querySelector('input:checked') || {}).value || 0);
function payPicked(yes) {
  $('payPick').classList.toggle('hidden', !yes);
  $('payPlans').classList.toggle('hidden', yes);
}
function payText() {
  const months = pickedPlan(), price = planPrices[months], full = planPrices[1] * months;
  const saving = price != null && full > price;
  $('paySave').textContent = saving ? `هتدفع ${priceText(price)} جنيه بدل ${priceText(full)}، يعني بتوفّر ${priceText(full - price)} جنيه` : '';
  $('paySave').classList.toggle('hidden', !saving);
  // لو جاي من خانة الاشتراكات يبقى الباقة متختارة، فالخطوات بتبدأ من التحويل
  const step = $('payPlans').classList.contains('hidden') ? 1 : 2;
  $('payStep').textContent = price != null ? `${step}. حوّل ${priceText(price)} جنيه على إنستا باي` : `${step}. حوّل على إنستا باي`;
  $('payNoteStep').textContent = step + 1;
  $('payPickText').textContent = `${planName(months)}${price != null ? `، ${priceText(price)} جنيه` : ''}`;
}

function payState() {
  const waiting = isWaiting(mySub);
  $('payWait').classList.toggle('hidden', !waiting);
  $('payForm').classList.toggle('hidden', waiting);
  $('payRefused').classList.toggle('hidden', !(mySub && mySub.refused));
}

function closeLock() {
  clearInterval(renewTimer);
  $('lockBox').classList.add('hidden');
  return start();
}

async function sendPay() {
  msg();
  const months = pickedPlan(), price = planPrices[months];
  const { error } = await sb.rpc('ask_renewal_plan', { months, note: `${price != null ? `${priceText(price)} جنيه ` : ''}من ${$('payNote').value.trim()}` });
  if (error) return msg(error.message);
  $('payNote').value = '';
  mySub = { ...mySub, asked_at: new Date().toISOString(), refused: false };
  rememberWait(true);
  lockWords();
  payState();
  scrollTo(0, 0);
}

// بيسأل كل 15 ثانية: يوسف جدّد ولا لسه؟
async function recheckSub() {
  const { data } = await sb.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle();
  if (!data || $('lockBox').classList.contains('hidden')) return;
  // يوسف وافق، أو قال ماوصلش والفني لسه باقيله أيام
  const open = daysLeft(data) > 0 && !isWaiting(data) && (isWaiting(mySub) || new Date(data.ends_at) > new Date(mySub.ends_at));
  mySub = data;
  rememberWait(isWaiting(data));
  if (open) return closeLock();
  lockWords();
  payState();
}

async function copyPay() {
  try {
    await navigator.clipboard.writeText($('payAddress').textContent);
    $('payCopy').textContent = 'اتنسخ';
  } catch (e) {
    getSelection().selectAllChildren($('payAddress'));
    $('payCopy').textContent = 'اتحدد، انسخه';
  }
  setTimeout(() => { $('payCopy').textContent = 'انسخ العنوان'; }, 2500);
}

const renewText = (x, m) => `${x && x.asked_at ? 'موافق،' : 'جدّد'} ${planName(m)}`;

// يوسف يكلّم اللي بيقول إنه حوّل
function talkTo(p, x) {
  const chat = waLink(p.phone, `السلام عليكم ${p.tech_name || ''}، معاك يوسف من JOE Tech بخصوص تحويل اشتراك ${planName(x.asked_months || 1)}.`);
  if (!p.phone) return '<p class="hint">الفني مش كاتب رقمه في حسابه.</p>';
  return `<div class="sub-talk">${chat ? `<a class="btn joe-chat" href="${esc(chat)}" target="_blank" rel="noopener">${icon('send')}واتساب</a>` : ''}
    <a class="btn soft" href="tel:${esc(p.phone.replace(/[^\d+]/g, ''))}">${icon('call')}اتصال</a></div>`;
}

// قايمة صاحب التطبيق: كل فني وباقيله قد إيه
let allSubs = [], subBefore = {}, subPick = {};
async function loadSubs() {
  if (!storeOwner) return;
  const [subs, people] = await Promise.all([sb.from('subscriptions').select('*').range(0, 999), sb.from('profiles').select('user_id,tech_name,shop_name,phone').range(0, 999)]);
  if (subs.error || people.error) return msg((subs.error || people.error).message);
  allSubs = subs.data.filter(x => x.user_id !== user.id).sort((a, b) => (b.asked_at ? 1 : 0) - (a.asked_at ? 1 : 0) || new Date(a.ends_at) - new Date(b.ends_at));
  $('askBadge').textContent = allSubs.filter(x => x.asked_at).length || '';
  $('subsList').innerHTML = allSubs.map(x => {
    const p = people.data.find(y => y.user_id === x.user_id) || {}, left = daysLeft(x), on = left > 0;
    return `<div class="card" data-sub="${esc(x.user_id)}">
      <div class="order-top"><h3>${esc(p.tech_name) || 'من غير اسم'}</h3><span class="state ${!on ? 'late' : x.trial ? '' : 'done'}">${!on ? 'خلص' : x.trial ? 'تجربة' : 'مشترك'}</span></div>
      <small>${esc(p.shop_name)}${p.phone ? `، <bdi dir="ltr">${esc(p.phone)}</bdi>` : ''}</small>
      <p>${on ? `باقي ${daysText(left)}، لحد ${shortDay(x.ends_at)}` : `خلص يوم ${shortDay(x.ends_at)}`}</p>
      ${x.asked_at ? `<p class="order-reply"><strong>اختار ${planName(x.asked_months)}، وبيقول إنه حوّل</strong> ${esc(x.asked_note)}<br><small>${orderWhen(x.asked_at)}</small></p>` : ''}
      ${x.asked_at || x.refused ? talkTo(p, x) : ''}
      <select class="sub-pick" data-sub-months aria-label="مدة التجديد">${PLANS.map(([m, name]) => `<option value="${m}" ${m === (subPick[x.user_id] || x.asked_months || 1) ? 'selected' : ''}>${name}</option>`).join('')}</select>
      <div class="sub-row"><button type="button" class="btn" data-sub-do="renew">${renewText(x, subPick[x.user_id] || x.asked_months || 1)}</button>
        ${x.asked_at ? '<button type="button" class="btn soft" data-sub-do="refuse">ماوصلش</button>' : subBefore[x.user_id] ? '<button type="button" class="btn soft" data-sub-do="undo">تراجع</button>' : on ? '<button type="button" class="btn soft" data-sub-do="stop">وقّف</button>' : ''}</div>
    </div>`;
  }).join('') || '<div class="card empty"><p>مفيش فنيين سجّلوا لسه</p></div>';
}

async function changeSub(id, what) {
  const x = allSubs.find(y => y.user_id === id);
  if (!x) return;
  const now = Date.now(), before = { ends_at: x.ends_at, trial: x.trial, asked_at: x.asked_at, asked_note: x.asked_note, asked_months: x.asked_months, refused: x.refused };
  const clear = { asked_at: null, asked_note: null, asked_months: null, refused: false };
  // المدة بتتضاف على الباقي، علشان اللي يجدّد بدري مايخسرش أيامه
  const change = what === 'undo' ? subBefore[id]
    : what === 'stop' ? { ends_at: new Date(now - 1000).toISOString() }
    : what === 'refuse' ? { ...clear, refused: true }
    : { ...clear, ends_at: addMonths(Math.max(now, +new Date(x.ends_at)), subPick[id] || x.asked_months || 1).toISOString(), trial: false };
  const { error } = await sb.from('subscriptions').update(change).eq('user_id', id);
  if (error) return msg(error.message);
  msg();
  if (what === 'undo') delete subBefore[id]; else subBefore[id] = before;
  delete subPick[id];
  await loadSubs();
}

// ---------- مسح الحساب ----------
let delFrom = '';
function openDelete() {
  delFrom = $('lockBox').classList.contains('hidden') ? 'app' : 'lockBox';
  msg();
  $(delFrom).classList.add('hidden');
  $('delWord').value = '';
  $('delGo').disabled = true;
  $('delBox').classList.remove('hidden');
  scrollTo(0, 0);
}
function closeDelete() {
  $('delBox').classList.add('hidden');
  $(delFrom).classList.remove('hidden');
}
async function deleteAccount() {
  msg();
  clearInterval(renewTimer);
  // الصور الأول، لأنها مش بتتمسح مع الحساب لوحدها
  for (let round = 0; round < 200; round++) {
    const { data, error } = await sb.storage.from('photos').list(user.id, { limit: 100 });
    if (error) return msg(error.message);
    if (!data.length) break;
    const { error: failed } = await sb.storage.from('photos').remove(data.map(f => `${user.id}/${f.name}`));
    if (failed) return msg(failed.message);
  }
  const { error } = await sb.rpc('delete_my_account');
  if (error) return msg(error.message);
  user = null;
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  alert('حسابك وكل بياناتك اتمسحوا');
  location.reload();
}

async function forgotPassword() {
  msg();
  if (!$('email').value || !$('email').checkValidity()) return msg('اكتب إيميلك الأول');
  const { error } = await sb.auth.resetPasswordForEmail($('email').value, { redirectTo: SITE });
  msg(error ? error.message : 'لو الإيميل مسجّل، هيوصلك رابط تغيير كلمة السر');
}

function showReset() {
  recovering = true;
  $('authBox').classList.add('hidden');
  $('app').classList.add('hidden');
  $('resetBox').classList.remove('hidden');
}

async function saveNewPassword() {
  msg();
  const { error } = await sb.auth.updateUser({ password: $('newPass').value });
  if (error) return msg(error.message);
  recovering = false;
  $('newPass').value = '';
  $('resetBox').classList.add('hidden');
  await start();
}
