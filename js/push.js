// إشعار لصاحب التطبيق على موبايله أول ما فني جديد يعمل حساب
// الإرسال من السيرفر: supabase/functions/new-tech
const PUSH_KEY = 'BBLuQzrpSJSr5k_biTZqlPE_cyLEprHHjG83Q2AzaVZ2eiVXMDjuQpB4rOZs02vxfiNT9Gdlm3EvAiJn5uikaG8';
const canPush = () => !STORE_APP && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushOff = value => { try { if (value === undefined) return localStorage.getItem('joe-push') === 'off'; localStorage.setItem('joe-push', value ? 'off' : 'on'); } catch (e) { /* التخزين مقفول */ } return false; };

function pushSay(on, text) {
  $('pushBtn').textContent = on ? 'وقّف الإشعارات' : 'شغّل الإشعارات';
  $('pushBtn').classList.toggle('soft', on);
  $('pushBtn').dataset.on = on ? '1' : '';
  $('pushText').textContent = text || (on ? 'شغالة على الجهاز ده. أول ما فني يعمل حساب هيجيلك إشعار باسمه.' : 'أول ما فني يعمل حساب، يجيلك إشعار على الجهاز ده حتى لو التطبيق مقفول.');
}

async function savePush() {
  const worker = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(PUSH_KEY.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const sub = await worker.pushManager.getSubscription() || await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { endpoint, keys } = sub.toJSON();
  const { error } = await sb.from('push_devices').upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth, user_id: user.id });
  if (error) throw error;
}

async function dropPush() {
  if (!canPush()) return;
  const worker = await navigator.serviceWorker.getRegistration();
  const sub = worker && await worker.pushManager.getSubscription();
  if (!sub) return;
  await sb.from('push_devices').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

// بيتنادى لما صاحب التطبيق يدخل، وبيجدّد تسجيل الجهاز لو الإشعارات كانت شغالة
async function startPush() {
  if (location.hash === '#subs') { history.replaceState(null, '', location.pathname); show('tabSubs'); }
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent), home = navigator.standalone === true;
  $('pushBtn').classList.toggle('hidden', !canPush());
  if (!canPush()) return pushSay(false, apple && !home
    ? 'على الأيفون لازم التطبيق ينزل على الشاشة الرئيسية الأول: من Safari دوس مشاركة، وبعدين «إضافة إلى الشاشة الرئيسية»، وافتحه من هناك وارجع هنا.'
    : 'المتصفح ده مابيدعمش الإشعارات.');
  if (Notification.permission !== 'granted' || pushOff()) return pushSay(false);
  try { await savePush(); pushSay(true); } catch (e) { console.warn('push', e); pushSay(false); }
}

async function togglePush() {
  if ($('pushBtn').dataset.on) {
    pushOff(true);
    await dropPush();
    return pushSay(false);
  }
  if (await Notification.requestPermission() !== 'granted') return pushSay(false, 'الإشعارات مقفولة للتطبيق ده. افتحها من إعدادات الموبايل وجرّب تاني.');
  await savePush();
  pushOff(false);
  pushSay(true);
}

$('pushBtn').addEventListener('click', () => busy($('pushBtn'), togglePush));
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
  if (e.data !== 'open-subs' || !storeOwner) return;
  show('tabSubs');
  loadSubs();
});
