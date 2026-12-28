async function signUp() {
  msg();
  const { error } = await sb.auth.signUp({ email: $('email').value, password: $('pass').value });
  msg(error ? error.message : 'تم إنشاء الحساب، لو طلب تأكيد افتح إيميلك ثم ادخل');
}

async function signIn() {
  msg();
  const { error } = await sb.auth.signInWithPassword({ email: $('email').value, password: $('pass').value });
  if (error) msg(error.message);
  else await start();
}

async function signOut() {
  await sb.auth.signOut();
  location.reload();
}

async function start() {
  if (recovering) return;
  const { data } = await sb.auth.getUser();
  user = data.user;
  if (!user) return;
  $('authBox').classList.add('hidden');
  $('app').classList.remove('hidden');
  showModel();
  startOrders();
  await loadProfile(true);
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
