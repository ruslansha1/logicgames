// ===== Переключение между играми =====
const SHELL_KEY = 'logicgames-dalya-v1';
let current = 'suguru';

// daily: дата задачи дня, которую надо открыть в этой игре
// код игры подгружается при первом открытии, пока он грузится, на поле видна надпись загрузки
function switchTo(id, daily) {
  if (!GAMES[id]) id = 'suguru';
  current = id;
  for (const k in GAMES) $('screen-' + k).hidden = k !== id;
  const g = GAMES[id];
  $('brandTitle').innerHTML = `${g.brand || g.title}<span>.</span>`;
  $('brandSize').textContent = g.size;
  document.title = `${g.title} для Дали`;
  if (!Profiles.locked) try { localStorage.setItem(Profiles.key(SHELL_KEY), JSON.stringify({ current })); } catch (e) {}
  const ld = $('screen-' + id).querySelector('.loading'), wait = !g.app && ld, txt = ld && ld.textContent;
  if (wait) ld.hidden = false;
  return Loader.need(id).then(app => {
    if (current !== id) return;
    if (wait) { ld.hidden = true; ld.textContent = txt; }
    app.show(daily);
    Daily.changed();
    splashDone();
  }, () => {
    if (ld) { ld.hidden = false; ld.textContent = 'Нет связи, не получилось загрузить игру. Проверь интернет и открой её снова.'; }
    splashDone();
  });
}
// заставка держится хотя бы полсекунды, чтобы не мигать
function splashDone() { setTimeout(() => document.documentElement.classList.add('ready'), Math.max(0, 650 - performance.now())); }

// начатая и не решённая партия игры: { pct, time, daily } или null
function unfinished(id) {
  let g = null;
  try { g = (JSON.parse(localStorage.getItem(Profiles.key(GAMES[id].key)) || 'null') || {}).game; } catch (e) {}
  if (!g || !g.p || g.done) return null;
  let done = 0, all = 0;
  if (g.vals) g.vals.forEach((v, i) => { if (!g.p.givens[i]) { all++; if (v) done++; } });
  else if (g.st) { all = g.p.solution.filter(v => v === 1).length; done = g.st.filter(v => v === 1).length; }
  if (!done) return null;
  return { pct: Math.min(99, Math.round(done / Math.max(1, all) * 100)), time: g.elapsed || 0, daily: g.daily || null };
}

function pickGame() {
  $('gameBtn').classList.remove('fresh');
  try { localStorage.setItem(Profiles.key(SHELL_KEY + '-picker'), '1'); } catch (e) {}
  const root = $('sheetRoot');
  const items = Object.entries(GAMES).map(([k, g]) => `
    <button class="game-card" data-game="${k}" aria-pressed="${k === current}">
      <span class="game-ico ${k}" aria-hidden="true"></span>
      <span class="game-txt"><b>${g.title} <i>${g.size}</i></b>${(u => u
        ? `<small class="go-on"><span class="go-bar"><i style="width:${u.pct}%"></i></span>${u.daily ? 'Задача дня' : 'Продолжить'} · ${u.pct}% · ${fmt(u.time)}</small>`
        : `<small>${g.about}</small>`)(unfinished(k))}</span>
      <span class="game-solved">${Track.wins(k)}<small>решено</small></span>
    </button>`).join('');
  root.innerHTML = `<div class="sheet-back"><div class="sheet" role="dialog" aria-modal="true">
    <h2>Во что сыграем?</h2><div class="games">${items}</div>
    <p class="muted">Каждая партия сохраняется сама после каждого хода. Начатую можно продолжить в любой момент.</p></div></div>`;
  const close = () => { root.innerHTML = ''; };
  root.querySelectorAll('.game-card').forEach(b => b.onclick = () => { close(); if (b.dataset.game !== current) switchTo(b.dataset.game); });
  root.querySelector('.sheet-back').addEventListener('pointerdown', e => { if (e.target.classList.contains('sheet-back')) close(); });
}

async function initShell() {
  applyTheme();
  $('gameBtn').onclick = pickGame;
  $('rulesBtn').onclick = () => { const a = GAMES[current].app; if (a) a.rules(); };
  document.addEventListener('keydown', e => {
    const a = GAMES[current].app;
    if ($('sheetRoot').innerHTML || !a) return;
    a.keydown(e);
  });
  setInterval(() => { if (!document.hidden) { const a = GAMES[current].app; if (a) a.tick(); Daily.tick(); } }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Daily.tick(); });
  Track.initUI();
  await Profiles.welcome();
  Track.refresh();
  try { if (!localStorage.getItem(Profiles.key(SHELL_KEY + '-picker'))) $('gameBtn').classList.add('fresh'); } catch (e) {}
  let saved = 'suguru';
  try { saved = (JSON.parse(localStorage.getItem(Profiles.key(SHELL_KEY)) || 'null') || {}).current || saved; } catch (e) {}
  switchTo(saved);
}
initShell();
