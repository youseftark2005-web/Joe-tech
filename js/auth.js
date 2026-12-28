const authErrors = [
  [/invalid login/i, 'الإيميل أو كلمة السر غلط'],
  [/not confirmed/i, 'افتح إيميلك ودوس على رابط التأكيد الأول'],
  [/already registered|already exists/i, 'الإيميل ده عليه حساب، ادخل بيه'],
  [/database error|one_account_per_phone/i, 'رقم التليفون ده عليه حساب قبل كده. ادخل بنفس الإيميل، كل فني ليه حساب واحد'],
  [/password/i, 'كلمة السر ضعيفة، خليها 6 حروف أو أكتر'],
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
  $('pass').minLength = isNew ? 6 : 0;
  $('authGo').textContent = isNew ? 'اعمل الحساب' : 'دخول';
  $('signUpBtn').textContent = isNew ? 'عندي حساب، ادخل' : 'حساب فني جديد';
  $('forgotBtn').classList.toggle('hidden', isNew);
}

async function signUp() {
  msg();
  const phone = digits($('newPhone').value).trim();
  if (phone.replace(/\D/g, '').length < 8) return msg('رقم التليفون مش كامل');
  const info = { tech_name: $('newName').value.trim(), shop_name: $('newShop').value.trim(), phone };
  if (!info.tech_name || !info.shop_name) return msg('اكتب اسمك واسم المحل');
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
  await sb.auth.signOut();
  location.reload();
}

function showLogin() {
  $('authBox').classList.remove('hidden');
  $('profBtn').classList.add('hidden');
}

async function start() {
  if (recovering) return;
  const { data } = await sb.auth.getUser();
  user = data.user;
  if (!user) return showLogin();
  $('authBox').classList.add('hidden');
  $('profBtn').classList.remove('hidden');
  $('myEmail').textContent = user.email || '';
  if (!await checkSub()) return;
  $('app').classList.remove('hidden');
  showModel();
  await Promise.all([startOrders(), loadProfile(true)]);
  showWho();
}

// ---------- الاشتراك ----------
// أسبوع تجربة من يوم التسجيل، وبعده صاحب التطبيق بيجدّد. السيرفر بيمنع الإضافة كمان، مش الشاشة بس
let mySub = null;
const DAY = 864e5;
const daysLeft = sub => Math.ceil((new Date(sub.ends_at) - Date.now()) / DAY);
const daysText = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`;

async function checkSub() {
  const { data: owner, error: roleError } = await sb.rpc('is_specialist');
  if (roleError) { msg('مفيش نت، جرّب تاني'); return true; }
  $('subsBox').classList.toggle('hidden', !owner);
  $('subNote').classList.add('hidden');
  $('mySub').textContent = '';
  mySub = null;
  if (owner) return true;
  const { data, error } = await sb.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle();
  if (error) { msg(error.message); return true; }
  mySub = data;
  const left = data ? daysLeft(data) : 0;
  if (left > 0) {
    $('lockBox').classList.add('hidden');
    $('profBtn').classList.remove('hidden');
    const text = `${data.trial ? 'التجربة المجانية' : 'اشتراكك'}: باقي ${daysText(left)}`;
    $('mySub').textContent = text;
    $('subNote').textContent = `${text}. دوس هنا علشان تجدّد`;
    $('subNote').classList.toggle('hidden', left > 2);
    return true;
  }
  await showLock(!data || data.trial);
  return false;
}

async function showLock(trial) {
  $('app').classList.add('hidden');
  $('profBtn').classList.add('hidden');
  $('lockTitle').textContent = trial ? 'أسبوع التجربة خلص' : 'اشتراكك خلص';
  $('lockBox').classList.remove('hidden');
  const [{ data: info }, { data: mine }] = await Promise.all([
    sb.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    sb.from('profiles').select('*').eq('user_id', user.id).maybeSingle()]);
  const link = waLink(info && info.whatsapp, `السلام عليكم يا يوسف، أنا ${(mine && mine.tech_name) || 'فني'}${mine && mine.shop_name ? ` من ${mine.shop_name}` : ''}${mine && mine.phone ? `، رقمي ${mine.phone}` : ''}. عايز أجدّد اشتراك JOE Tech`);
  $('lockPrice').textContent = info && info.sub_price != null ? `الاشتراك: ${priceText(info.sub_price)} جنيه في الشهر` : '';
  if (link) $('lockChat').href = link;
  $('lockChat').classList.toggle('hidden', !link);
}

async function recheckSub() {
  if (await checkSub()) return start();
  msg('الاشتراك لسه ماتجدّدش. كلّم يوسف وبعدين جرّب تاني');
}

// قايمة صاحب التطبيق: كل فني وباقيله قد إيه
let allSubs = [], subBefore = {};
async function loadSubs() {
  if (!storeOwner) return;
  const [subs, people] = await Promise.all([sb.from('subscriptions').select('*').range(0, 999), sb.from('profiles').select('*').range(0, 999)]);
  if (subs.error || people.error) return msg((subs.error || people.error).message);
  allSubs = subs.data.filter(x => x.user_id !== user.id).sort((a, b) => new Date(a.ends_at) - new Date(b.ends_at));
  $('subsList').innerHTML = allSubs.map(x => {
    const p = people.data.find(y => y.user_id === x.user_id) || {}, left = daysLeft(x), on = left > 0;
    return `<div class="card" data-sub="${esc(x.user_id)}">
      <div class="order-top"><h3>${esc(p.tech_name) || 'من غير اسم'}</h3><span class="state ${!on ? 'late' : x.trial ? '' : 'done'}">${!on ? 'خلص' : x.trial ? 'تجربة' : 'مشترك'}</span></div>
      <small>${esc(p.shop_name)}${p.phone ? `، <bdi dir="ltr">${esc(p.phone)}</bdi>` : ''}</small>
      <p>${on ? `باقي ${daysText(left)}، لحد ${shortDay(x.ends_at)}` : `خلص يوم ${shortDay(x.ends_at)}`}</p>
      <div class="sub-row"><button type="button" class="btn" data-sub-do="month">جدّد شهر</button>
        ${subBefore[x.user_id] ? '<button type="button" class="btn soft" data-sub-do="undo">تراجع</button>' : on ? '<button type="button" class="btn soft" data-sub-do="stop">وقّف</button>' : ''}</div>
    </div>`;
  }).join('') || '<div class="card empty"><p>مفيش فنيين سجّلوا لسه</p></div>';
}

async function changeSub(id, what) {
  const x = allSubs.find(y => y.user_id === id);
  if (!x) return;
  const now = Date.now(), before = { ends_at: x.ends_at, trial: x.trial };
  // الشهر بيتضاف على الباقي، علشان اللي يجدّد بدري مايخسرش أيامه
  const change = what === 'undo' ? subBefore[id]
    : what === 'stop' ? { ends_at: new Date(now - 1000).toISOString() }
    : { ends_at: new Date(Math.max(now, +new Date(x.ends_at)) + 30 * DAY).toISOString(), trial: false };
  const { error } = await sb.from('subscriptions').update(change).eq('user_id', id);
  if (error) return msg(error.message);
  msg();
  if (what === 'undo') delete subBefore[id]; else subBefore[id] = before;
  await loadSubs();
}

async function forgotPassword() {
  msg();
  if (!$('email').value || !$('email').checkValidity()) return msg('اكتب إيميلك الأول');
  const { error } = await sb.auth.resetPasswordForEmail($('email').value, { redirectTo: location.origin + location.pathname });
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
