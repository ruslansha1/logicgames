// ===== Список игр =====
// Код каждой игры (движок + интерфейс) лежит в отдельном файле и загружается, только когда
// игру открывают. Достижения и статистика регистрируются сразу, чтобы витрина и профиль
// знали обо всех играх ещё до их загрузки.
const GAMES = {
  suguru: { title: 'Сугуру', size: '9×9', about: 'Области с числами, одинаковые не касаются', key: 'suguru-dalya-v1', app: null },
  sudoku: { title: 'Судоку', size: '12×12', about: 'Числа 1–12 в строках, столбцах и блоках', key: 'sudoku12-dalya-v1', app: null },
  killer: { title: 'Киллер-судоку', brand: 'Киллер', size: '9×9', about: 'Судоку, где вместо цифр подсказками служат суммы', key: 'killer-dalya-v1', app: null },
  nonogram: { title: 'Нонограммы', brand: 'Ноно', size: '15–25', about: 'Японский кроссворд: закрась клетки по числам, и проступит картинка', key: 'nonogram-dalya-v1', app: null },
};

Track.register('suguru', { title: 'Сугуру', speed: [600, 360, 240] });
Track.register('sudoku', { title: 'Судоку 12×12', speed: [2100, 1380, 900] });
Track.register('killer', {
  title: 'Киллер-судоку', speed: [1800, 1200, 780],
  extra: (g, n) => [
    { id: 'killer-cages', icon: 'calc', title: 'Калькулятор', tiers: [50, 250, 1000], val: () => (g().extra || {}).cages || 0,
      desc: t => `Верно заполни ${n(t, 'клетку-сумму', 'клетки-суммы', 'клеток-сумм')}` },
    { id: 'killer-cold', icon: 'snow', title: 'Хладнокровие', tiers: [1, 5, 20], val: () => (g().perfect || {}).hard || 0,
      desc: t => `Реши сложное киллер-судоку без подсказок и ошибок${t > 1 ? ` ${n(t, 'раз', 'раза', 'раз')}` : ''}` },
  ],
});
Track.register('nonogram', {
  title: 'Нонограммы', speed: [1500, 900, 540],
  extra: (g, n) => [
    { id: 'nonogram-cells', icon: 'brush', title: 'Кисть мастера', tiers: [500, 3000, 15000], val: () => (g().extra || {}).cells || 0,
      desc: t => `Верно закрась ${n(t, 'клетку', 'клетки', 'клеток')} в нонограммах` },
    { id: 'nonogram-pure', icon: 'pixel', title: 'Чистый холст', tiers: [1, 5, 20], val: () => (g().perfect || {}).hard || 0,
      desc: t => `Разгадай самую большую нонограмму 25×25 без подсказок и ошибок${t > 1 ? ` ${n(t, 'раз', 'раза', 'раз')}` : ''}` },
  ],
});

// Загрузка кода игры: сначала движок, потом интерфейс. Файл интерфейса в конце сам
// записывает себя в GAMES[id].app.
const LG_V = (document.currentScript && new URL(document.currentScript.src).search) || '';
const Loader = (() => {
  const done = {};
  function script(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src + LG_V; s.async = false;
      s.onload = res; s.onerror = () => { s.remove(); rej(new Error('Не загрузился ' + src)); };
      document.head.appendChild(s);
    });
  }
  function need(id) {
    if (GAMES[id].app) return Promise.resolve(GAMES[id].app);
    if (!done[id]) done[id] = Promise.all([script(`js/e-${id}.js`), script(`js/a-${id}.js`)])
      .then(() => GAMES[id].app, e => { delete done[id]; throw e; });
    return done[id];
  }
  return { need };
})();

// Какую задачу дня сейчас решают в игре. Если игра ещё не загружена, смотрим её сохранение.
function dailyOf(id) {
  const g = GAMES[id];
  if (g.app) return g.app.daily();
  try { const d = JSON.parse(localStorage.getItem(Profiles.key(g.key)) || 'null'); return (d && d.game && d.game.daily) || null; } catch (e) { return null; }
}
