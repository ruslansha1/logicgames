// ===== Генерация полей (общая для страницы и фонового потока) =====
// make(игра, уровень) строит обычное поле, make(игра, null, дата) — задачу дня.
// Задача дня воспроизводима: генератор запускается с зерном «игра + дата», поэтому у всех
// игроков и на всех телефонах в один день одинаковые задачи. Код здесь нельзя менять без
// нужды: любая правка (как и правка движков) меняет задачи дня.
const DailyGen = (() => {
  function seeded(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    let a = h >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const count = a => a.reduce((s, v) => s + (v ? 1 : 0), 0);
  const ENG = { suguru: () => Suguru, sudoku: () => Sudoku12, killer: () => Killer, nonogram: () => Nonogram };
  // из нескольких «сложных» берём самую трудную: где чаще нужны приёмы сложнее одиночек
  const GEN = {
    suguru: { tries: 4, make: () => Suguru.generate('hard'), score: p => Suguru.logicSolve(Suguru.buildGeo(p.reg), p.givens, 2).tricks * 10 - count(p.givens) },
    sudoku: { tries: 3, make: () => Sudoku12.generate('hard'), score: p => Sudoku12.logicSolve(p.givens, 2).tricks * 10 - count(p.givens) },
    killer: { tries: 2, make: () => Killer.generate('hard'), score: p => Killer.logicSolve(p.givens, Killer.buildGeo(p.cages), 3).tricks * 10 - p.cages.length },
  };
  function build(gid, date) {
    const g = GEN[gid], orig = Math.random;
    Math.random = seeded(`logicgames-daily:${gid}:${date}:v1`);
    try {
      let best = null, bs = -Infinity;
      for (let k = 0; k < g.tries; k++) { const p = g.make(), s = g.score(p); if (s > bs) { bs = s; best = p; } }
      return best;
    } finally { Math.random = orig; }
  }
  const make = (gid, lvl, date) => (date ? build(gid, date) : ENG[gid]().generate(lvl));
  return { make };
})();
