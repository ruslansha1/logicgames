// ===== Запуск генератора =====
// Gen.make(игра, уровень[, дата]) → Promise с полем. Поле строится в фоновом потоке (Web Worker).
// Новый запрос той же игры останавливает предыдущий. Если поток недоступен, строим на странице.
const Gen = (() => {
  const slot = {};
  let useWorker = typeof Worker !== 'undefined' && location.protocol !== 'file:';
  const inPage = (gid, lvl, date) => new Promise((res, rej) => setTimeout(() => { try { res(DailyGen.make(gid, lvl, date)); } catch (e) { rej(e); } }, 30));
  function make(gid, lvl, date = null) {
    if (slot[gid]) { slot[gid].terminate(); slot[gid] = null; }
    if (!useWorker) return inPage(gid, lvl, date);
    return new Promise((res, rej) => {
      let w;
      try { w = new Worker('js/worker.js' + LG_V); } catch (e) { useWorker = false; return inPage(gid, lvl, date).then(res, rej); }
      slot[gid] = w;
      const end = () => { w.terminate(); if (slot[gid] === w) slot[gid] = null; };
      w.onmessage = e => { end(); if (e.data.ok) res(e.data.p); else inPage(gid, lvl, date).then(res, rej); };
      w.onerror = e => { e.preventDefault(); end(); useWorker = false; inPage(gid, lvl, date).then(res, rej); };
      w.postMessage({ gid, lvl, date });
    });
  }
  return { make };
})();
