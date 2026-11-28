// Офлайн-кэш: все файлы приложения скачиваются заранее, запуск идёт из кэша.
// Файл собирается скриптом src/build.py: версия меняется сама при любой правке,
// и телефон скачивает новую версию в фоне.
const CACHE = 'logicgames-4984f9878d';
const FILES = ["./", "index.html", "js/a-killer.js", "js/a-nonogram.js", "js/a-sudoku.js", "js/a-suguru.js", "js/core.js", "js/dailygen.js", "js/e-killer.js", "js/e-nonogram.js", "js/e-sudoku.js", "js/e-suguru.js", "js/worker.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "fonts/manrope-cyrillic.woff2", "fonts/manrope-latin.woff2", "fonts/unbounded-cyrillic.woff2", "fonts/unbounded-latin.woff2"];
self.addEventListener('install', e => {
  // cache: 'reload' — мимо HTTP-кэша, иначе GitHub Pages до 10 минут отдаёт старые файлы
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('logicgames-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // свои файлы: сразу из кэша, страница — всегда index.html из кэша
    const key = req.mode === 'navigate' ? 'index.html' : req;
    e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
      if (r.ok && req.mode !== 'navigate') c.put(req, r.clone());
      return r;
    }))));
    return;
  }
  // шрифты и прочее со стороны: из кэша, если уже скачано, иначе из сети с сохранением
  e.respondWith(caches.open('ext-files-v1').then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') c.put(req, r.clone());
    return r;
  }))));
});
