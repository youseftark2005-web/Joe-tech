// بيخلي التطبيق يفتح بسرعة، ويفتح حتى لو النت ضعيف
// البيانات نفسها (Supabase) مابتتخزنش هنا
const CACHE = 'joe-tech-v4';
const LIBS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

async function keep(request, response) {
  if (response.ok || response.type === 'opaque') (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

// بيسأل السيرفر كل مرة، علشان المتصفح مايرجّعش نسخة قديمة من عنده بعد التحديث
async function fresh(request) {
  if (request.mode !== 'navigate') return fetch(request, { cache: 'no-cache' });
  const response = await fetch(request.url, { cache: 'no-cache' });
  return response.redirected ? fetch(request) : response;
}

self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  const own = url.origin === location.origin;
  if (!own && !LIBS.includes(url.hostname)) return;
  // الصور والمكتبات من المخزن الأول. ملفات التطبيق من النت الأول علشان التحديثات توصل
  if (!own || url.pathname.includes('/img/') || url.pathname.includes('/icons/')) {
    e.respondWith(caches.match(request).then(hit => hit || fetch(request).then(r => keep(request, r))));
  } else {
    e.respondWith(fresh(request).then(r => keep(request, r)).catch(async () =>
      (await caches.match(request)) || (request.mode === 'navigate' ? (await caches.match('./')) || Response.error() : Response.error())));
  }
});

// إشعار فني جديد (js/push.js)
self.addEventListener('push', e => {
  let note = {};
  try { note = e.data.json(); } catch (err) { /* من غير تفاصيل */ }
  e.waitUntil(self.registration.showNotification(note.title || 'JOE Tech', {
    body: note.body || 'فيه جديد في اشتراكات الفنيين', icon: 'icons/icon-192.png', lang: 'ar', dir: 'rtl', tag: note.tag
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async open => {
    if (!open.length) return self.clients.openWindow('./#subs');
    await open[0].focus();
    open[0].postMessage('open-subs');
  }));
});
