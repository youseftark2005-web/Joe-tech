// تنزيل التطبيق على الشاشة الرئيسية
if (!STORE_APP && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));

const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const onApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installPrompt = null;

function showInstall() {
  $('installBox').classList.toggle('hidden', STORE_APP || installed || !(installPrompt || onApple));
  $('installBtn').classList.toggle('hidden', !installPrompt);
  $('installApple').classList.toggle('hidden', Boolean(installPrompt) || !onApple);
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; showInstall(); });
addEventListener('appinstalled', () => { installPrompt = null; $('installBox').classList.add('hidden'); });
$('installBtn').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  showInstall();
});
showInstall();

// ---------- فيه تحديث؟ ----------
// GitHub Pages بيغيّر Last-Modified مع كل نشر. لو اتغيّر والتطبيق مفتوح، بنطلّع زرار التحديث.
// مابنعملش تحديث لوحدنا علشان الفني ممكن يكون بيكتب بيانات جهاز
let openBuild = null, lastCheck = 0;
const savedBuild = {
  get: () => { try { return localStorage.getItem('joe-build'); } catch (e) { return null; } },
  set: v => { try { localStorage.setItem('joe-build', v); } catch (e) { /* مش مهم */ } }
};
async function serverBuild() {
  const r = await fetch('./', { method: 'HEAD', cache: 'no-store' });
  return r.ok ? r.headers.get('Last-Modified') : null;
}
async function checkUpdate() {
  if (document.hidden || Date.now() - lastCheck < 30000) return;
  lastCheck = Date.now();
  const now = await serverBuild().catch(() => null);
  if (!now) return;
  if (!openBuild) { openBuild = now; savedBuild.set(now); }
  $('updateBtn').classList.toggle('hidden', now === openBuild);
}
if (!STORE_APP && /^https?:$/.test(location.protocol)) {
  // فتح من غير نت: النسخة اللي قدامه هي آخر نسخة كان فاتحها
  if (!navigator.onLine) openBuild = savedBuild.get();
  checkUpdate();
  document.addEventListener('visibilitychange', checkUpdate);
  addEventListener('online', checkUpdate);
  setInterval(checkUpdate, 10 * 60000);
  $('updateBtn').addEventListener('click', () => location.reload());
}
