// ===== Офлайн и обновления =====
// Сервис-воркер хранит все файлы приложения на телефоне, поэтому запуск мгновенный и без интернета.
// Новая версия скачивается в фоне. Если она пришла в первые секунды после запуска, приложение
// сразу перезапускается, иначе внизу появляется предложение обновиться.
(() => {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.dispatchEvent(new Event('lg-save'));
    location.reload();
  });
  const apply = w => w.postMessage('skip');
  function offer(w) {
    if (performance.now() < 6000) return apply(w);
    if (document.getElementById('updBar')) return;
    const bar = document.createElement('div');
    bar.className = 'upd-bar'; bar.id = 'updBar';
    bar.innerHTML = '<span>Готова новая версия</span><button>Обновить</button>';
    bar.querySelector('button').onclick = () => { bar.remove(); apply(w); };
    document.body.appendChild(bar);
  }
  navigator.serviceWorker.register('sw.js').then(reg => {
    const watch = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
})();
