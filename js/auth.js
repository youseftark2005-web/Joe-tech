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
  $('app').classList.remove('hidden');
  showModel();
  await Promise.all([startOrders(), loadProfile(true)]);
  showWho();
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
