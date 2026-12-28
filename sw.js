// بيخلي التطبيق يفتح بسرعة، ويفتح حتى لو النت ضعيف
// البيانات نفسها (Supabase) مابتتخزنش هنا
const CACHE = 'joe-tech-v1';
const LIBS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

async function keep(request, response) {
  if (response.ok || response.type === 'opaque') (await caches.open(CACHE)).put(request, response.clone());
  return response;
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
    e.respondWith(fetch(request).then(r => keep(request, r)).catch(async () =>
      (await caches.match(request)) || (request.mode === 'navigate' ? (await caches.match('./')) || Response.error() : Response.error())));
  }
});
