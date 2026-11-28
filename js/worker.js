// ===== Фоновый поток для генераторов =====
// Поле строится здесь, чтобы интерфейс не подвисал на старом телефоне.
self.onmessage = e => {
  const { gid, lvl, date } = e.data;
  try {
    const v = self.location.search;
    importScripts(`e-${gid}.js${v}`, `dailygen.js${v}`);
    self.postMessage({ ok: true, p: DailyGen.make(gid, lvl, date) });
  } catch (err) {
    self.postMessage({ ok: false, err: String(err && err.message || err) });
  }
};
