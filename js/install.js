// تنزيل التطبيق على الشاشة الرئيسية
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));

const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const onApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installPrompt = null;

function showInstall() {
  $('installBox').classList.toggle('hidden', installed || !(installPrompt || onApple));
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
