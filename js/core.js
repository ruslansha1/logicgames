// ===== Условие получения подсказки =====
// ЗАГЛУШКА. Сюда встанет условие, которое выберет Руслан.
// request() должен вернуть true, если подсказку можно выдать.
const HintGate = {
  title: 'Подсказка',
  text: 'Скоро здесь появится особое условие, чтобы получить подсказку. Пока что подсказки бесплатные.',
  async request() { return true; },
};

// ===== Общее для всех игр =====
const $ = id => document.getElementById(id);
const praise = () => {
  const name = Profiles.esc(Profiles.active().name);
  const list = [`${name}, ты умница!`, `Блестяще, ${name}!`, 'Ещё одна покорена!', 'Вот это голова!', 'Красиво решено!'];
  return list[Math.random() * list.length | 0];
};
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ===== Шторка =====
function sheet({ title, body, ok, cancel, cls = '' }) {
  return new Promise(resolve => {
    const root = $('sheetRoot');
    root.innerHTML = `<div class="sheet-back"><div class="sheet ${cls}" role="dialog" aria-modal="true">
      <h2>${title}</h2>${body}
      <div class="actions">${cancel ? `<button id="sheetCancel">${cancel}</button>` : ''}<button class="primary" id="sheetOk">${ok}</button></div>
    </div></div>`;
    const close = v => { root.innerHTML = ''; resolve(v); };
    $('sheetOk').onclick = () => close(true);
    if (cancel) $('sheetCancel').onclick = () => close(false);
    root.querySelector('.sheet-back').addEventListener('pointerdown', e => { if (e.target.classList.contains('sheet-back')) close(false); });
    $('sheetOk').focus({ preventScroll: true });
  });
}

// Праздник при победе: конфетти и сердечки
function hearts() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'hearts'; document.body.appendChild(cv);
  const dpr = devicePixelRatio || 1, W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement), c = v => css.getPropertyValue(v).trim();
  const colors = [c('--accent') || '#d6457a', c('--user') || '#5b45d1', c('--sel') || '#cdbfff', '#f5c542', '#7fd8c6'];
  const R = Math.random;
  // конфетти летит из двух нижних углов вверх и падает, сердечки поднимаются снизу
  const conf = Array.from({ length: 110 }, (_, k) => {
    const left = k % 2 === 0;
    return { x: left ? -10 : W + 10, y: H * .8, vx: (left ? 1 : -1) * (2.5 + R() * 7), vy: -(11 + R() * 9), w: 6 + R() * 6, h: 3 + R() * 4, r: R() * 6, vr: (R() - .5) * .35, col: colors[k % colors.length], a: 1 };
  });
  const hs = Array.from({ length: 22 }, () => ({ x: Math.random() * W, y: H + Math.random() * H * .4, s: 8 + Math.random() * 14, v: 2 + Math.random() * 3, w: Math.random() * 6, a: 1 }));
  const heart = (x, y, s) => {
    ctx.beginPath(); ctx.moveTo(x, y + s * .3);
    ctx.bezierCurveTo(x, y, x - s / 2, y, x - s / 2, y + s * .3);
    ctx.bezierCurveTo(x - s / 2, y + s * .6, x, y + s * .75, x, y + s);
    ctx.bezierCurveTo(x, y + s * .75, x + s / 2, y + s * .6, x + s / 2, y + s * .3);
    ctx.bezierCurveTo(x + s / 2, y, x, y, x, y + s * .3); ctx.fill();
  };
  let t = 0;
  (function frame() {
    ctx.clearRect(0, 0, W, H); t++;
    for (const p of conf) {
      p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if (t > 120) p.a -= .015;
      ctx.globalAlpha = Math.max(0, p.a); ctx.fillStyle = p.col;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(t * .15 + p.w)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    ctx.fillStyle = colors[0];
    for (const p of hs) {
      p.y -= p.v; p.x += Math.sin((t + p.w * 20) / 18) * .8; if (p.y < H * .25) p.a -= .02;
      ctx.globalAlpha = Math.max(0, p.a); heart(p.x, p.y, p.s);
    }
    if (t < 230) requestAnimationFrame(frame); else cv.remove();
  })();
}

// Волна по полю при победе: клетки по очереди подпрыгивают от левого верхнего угла
function winWave(cells, n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cells.forEach((d, i) => {
    d.style.setProperty('--wd', ((i / n | 0) + i % n) * 35 + 'ms');
    d.classList.remove('wave'); void d.offsetWidth; d.classList.add('wave');
  });
  setTimeout(() => cells.forEach(d => d.classList.remove('wave')), 2 * n * 35 + 800);
}
// Подсказка «почему»: рамкой отмечены клетки-причины, фоном — область, где идёт рассуждение.
// Возвращает функцию, которая убирает отметки.
function whyMark(cells, { cause = [], zone = [] }) {
  const c = [...new Set(cause)], z = [...new Set(zone)];
  z.forEach(i => cells[i].classList.add('why-zone'));
  c.forEach(i => cells[i].classList.add('why'));
  return () => { z.forEach(i => cells[i].classList.remove('why-zone')); c.forEach(i => cells[i].classList.remove('why')); };
}
// Окно подсказки не должно закрывать клетку: если она в нижней половине экрана, окно встаёт сверху
function hintCls(cell) {
  const r = cell && cell.getBoundingClientRect();
  return 'why-sheet' + (r && r.top + r.height / 2 > innerHeight * .5 ? ' dock-top' : '');
}
function whyLegend({ cause = [], zone = [] }) {
  if (!cause.length && !zone.length) return '';
  return `<p class="why-legend">${cause.length ? '<span><i class="lg-why"></i>причины</span>' : ''}${zone.length ? '<span><i class="lg-zone"></i>где искать</span>' : ''}</p>`;
}
// Мягкое появление цифры в клетке
function pop(d) { d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); }

// ===== Тема и палитра =====
const PALETTES = [
  { id: 'lavender', name: 'Лаванда', sw: ['#5b45d1', '#d6457a', '#cdbfff'] },
  { id: 'mint', name: 'Мята', sw: ['#0f6f8f', '#0f9b8e', '#b5e6dc'] },
  { id: 'peach', name: 'Персик', sw: ['#c2532f', '#e8744f', '#ffd2bf'] },
  { id: 'sea', name: 'Море', sw: ['#2563c9', '#2f7fd8', '#bcd5f7'] },
  { id: 'rose', name: 'Валентинка', sw: ['#b8245a', '#e0306b', '#ffc2d6'], gift: 'от Руслана' },
];
function applyTheme() {
  const r = document.documentElement, t = Settings.get('theme'), p = Settings.get('palette');
  if (t === 'light' || t === 'dark') r.setAttribute('data-theme', t); else r.removeAttribute('data-theme');
  if (p && p !== 'lavender') r.setAttribute('data-palette', p); else r.removeAttribute('data-palette');
  const paper = getComputedStyle(r).getPropertyValue('--paper').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.setAttribute('content', paper); m.removeAttribute('media'); });
}

// ===== Настройки игрока =====
// Хранятся у каждого профиля свои. Settings.get('sound') и т. д.
const Settings = (() => {
  const DEF = { sound: true, haptic: true, theme: 'auto', palette: 'lavender' };
  const key = () => Profiles.key('logicgames-settings');
  let cache = null;
  function all() {
    if (!cache) { try { cache = Object.assign({}, DEF, JSON.parse(localStorage.getItem(key()) || '{}')); } catch (e) { cache = Object.assign({}, DEF); } }
    return cache;
  }
  return {
    get: k => all()[k],
    set(k, v) { all()[k] = v; if (!Profiles.locked) try { localStorage.setItem(key(), JSON.stringify(cache)); } catch (e) {} window.dispatchEvent(new CustomEvent('lg-settings', { detail: k })); },
  };
})();

// ===== Звуки и вибрация =====
// Звуки синтезируются на лету (файлов нет). На iPhone звук подчиняется беззвучному режиму.
// Вибрация: на iPhone (iOS 18+) через системный переключатель, на Android через navigator.vibrate.
// Звуки нарочно не зависят от того, верен ли ход, чтобы не подсказывать решение.
const Fx = (() => {
  let ctx = null, label = null, lastCell = 0;
  function audio() {
    if (!Settings.get('sound')) return null;
    try {
      if (!ctx) {
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  // ноты: [частота, начало (с), длительность (с), громкость, форма]
  function play(notes) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + 0.01;
    for (const [f, at, dur, vol, type = 'sine'] of notes) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0 + at);
      g.gain.setValueAtTime(0, t0 + at);
      g.gain.linearRampToValueAtTime(vol, t0 + at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g).connect(a.destination);
      o.start(t0 + at); o.stop(t0 + at + dur + 0.02);
    }
  }
  function buzz(ms = 8) {
    if (!Settings.get('haptic')) return;
    try {
      if (navigator.vibrate) { navigator.vibrate(ms); return; }
      if (!label) {
        label = document.createElement('label');
        label.setAttribute('aria-hidden', 'true');
        label.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;opacity:0;overflow:hidden';
        const sw = document.createElement('input'); sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.tabIndex = -1;
        label.appendChild(sw); document.body.appendChild(label);
      }
      label.click();
    } catch (e) {}
  }
  const SOUNDS = {
    put: [[740, 0, 0.09, 0.07], [1110, 0, 0.05, 0.02]],
    note: [[1320, 0, 0.05, 0.03, 'triangle']],
    soft: [[520, 0, 0.07, 0.04, 'triangle']],
    bad: [[220, 0, 0.12, 0.06, 'triangle'], [196, 0.08, 0.14, 0.05, 'triangle']],
    cell: [[980, 0, 0.035, 0.025, 'triangle']],
    win: [[523, 0, 0.25, 0.07], [659, 0.1, 0.25, 0.07], [784, 0.2, 0.3, 0.07], [1047, 0.32, 0.5, 0.08]],
    ach: [[784, 0, 0.18, 0.06], [1175, 0.09, 0.35, 0.06]],
  };
  const fire = (s, ms) => { play(SOUNDS[s]); if (ms) buzz(ms); };
  return {
    put: () => fire('put', 8),
    note: () => fire('note', 5),
    soft: () => fire('soft', 5),
    bad: () => fire('bad', 25),
    win: () => { fire('win'); buzz(30); setTimeout(() => buzz(30), 160); },
    ach: () => fire('ach', 15),
    // клетка нонограммы: при протяжке не чаще раза в 45 мс
    cell() { const t = performance.now(); if (t - lastCell < 45) return; lastCell = t; fire('cell', 4); },
  };
})();

// ===== Профили игроков =====
// Всё хранится локально на устройстве. Каждый ключ игры получает суффикс @<id профиля>.
const Profiles = (() => {
  const KEY = 'logicgames-profiles-v1';
  // ключи до появления профилей: при первом запуске они переезжают в первый профиль
  const LEGACY = ['suguru-dalya-v1', 'suguru-dalya-v1-seen', 'sudoku12-dalya-v1', 'sudoku12-dalya-v1-seen', 'logicgames-dalya-v1', 'logicgames-dalya-v1-picker'];
  const AVATARS = ['🦊', '🐱', '🐼', '🦉', '🐰', '🐻', '🐧', '🦄', '🐢', '🌸', '🍓', '⭐'];
  const COLORS = ['#d6457a', '#5b45d1', '#1f9d8a', '#e08a1e', '#2f7fd8', '#9b4fd6'];
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  let data = null;
  // пока true, никто не пишет в хранилище: идёт переключение профиля
  let locked = false;

  function persist() { ls.set(KEY, JSON.stringify(data)); }
  function load() {
    try { data = JSON.parse(ls.get(KEY) || 'null'); } catch (e) {}
    if (!data || !Array.isArray(data.list) || !data.list.length) {
      const id = newId();
      data = { active: id, list: [{ id, name: 'Даля', avatar: '🦊', color: COLORS[0], g: 'f' }], welcomed: false };
      for (const k of LEGACY) { const v = ls.get(k); if (v !== null && ls.get(k + '@' + id) === null) ls.set(k + '@' + id, v); }
      persist();
    }
    if (!data.list.some(p => p.id === data.active)) data.active = data.list[0].id;
  }
  function newId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  const active = () => data.list.find(p => p.id === data.active);

  function reloadAs(id) {
    window.dispatchEvent(new Event('lg-save'));
    locked = true;
    data.active = id; persist();
    location.reload();
  }
  function remove(id) {
    if (data.list.length < 2) return;
    const keys = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.endsWith('@' + id)) keys.push(k); } } catch (e) {}
    const wasActive = id === data.active;
    if (wasActive) { window.dispatchEvent(new Event('lg-save')); locked = true; }
    data.list = data.list.filter(p => p.id !== id);
    if (wasActive) data.active = data.list[0].id;
    persist();
    keys.forEach(k => ls.del(k));
    if (wasActive) location.reload();
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Окно создания и правки профиля. Возвращает данные профиля или null.
  function editor({ title, intro = '', p = {}, ok = 'Сохранить', canDelete = false }) {
    return new Promise(resolve => {
      const cur = { name: p.name || '', avatar: p.avatar || AVATARS[(data.list.length) % AVATARS.length], color: p.color || COLORS[data.list.length % COLORS.length], g: p.g || 'f' };
      const root = $('sheetRoot');
      root.innerHTML = `<div class="sheet-back"><div class="sheet pf-edit" role="dialog" aria-modal="true">
        <h2>${title}</h2>${intro}
        <div class="pf-preview"><span class="avatar big" id="pfPrev"></span></div>
        <label class="field"><span>Имя</span><input id="pfName" maxlength="16" autocomplete="off" placeholder="Как тебя зовут?" value="${esc(cur.name)}"></label>
        <div class="field"><span>Обращаться</span><div class="seg" id="pfG">
          <button data-g="f">Она</button><button data-g="m">Он</button></div></div>
        <div class="field"><span>Аватар</span><div class="pf-avatars" id="pfAv">${AVATARS.map(a => `<button data-a="${a}">${a}</button>`).join('')}</div></div>
        <div class="field"><span>Цвет</span><div class="pf-colors" id="pfCol">${COLORS.map(c => `<button data-c="${c}" style="--c:${c}" aria-label="Цвет"></button>`).join('')}</div></div>
        <div class="actions"><button id="pfCancel">Отмена</button><button class="primary" id="pfOk">${ok}</button></div>
        ${canDelete ? '<button class="pf-delete" id="pfDel">Удалить профиль</button>' : ''}
      </div></div>`;
      const paint = () => {
        const prev = $('pfPrev'); prev.textContent = cur.avatar; prev.style.setProperty('--c', cur.color);
        root.querySelectorAll('#pfAv button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.a === cur.avatar)));
        root.querySelectorAll('#pfCol button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === cur.color)));
        root.querySelectorAll('#pfG button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === cur.g)));
      };
      root.querySelectorAll('#pfAv button').forEach(b => b.onclick = () => { cur.avatar = b.dataset.a; paint(); });
      root.querySelectorAll('#pfCol button').forEach(b => b.onclick = () => { cur.color = b.dataset.c; paint(); });
      root.querySelectorAll('#pfG button').forEach(b => b.onclick = () => { cur.g = b.dataset.g; paint(); });
      paint();
      const close = v => { root.innerHTML = ''; resolve(v); };
      $('pfOk').onclick = () => {
        cur.name = $('pfName').value.trim();
        if (!cur.name) { $('pfName').focus(); $('pfName').classList.add('shake'); setTimeout(() => $('pfName').classList.remove('shake'), 400); return; }
        close(cur);
      };
      $('pfCancel').onclick = () => close(null);
      if (canDelete) $('pfDel').onclick = () => close('delete');
    });
  }

  // При первом запуске: познакомиться и объяснить, что прогресс сохранён
  async function welcome() {
    if (data.welcomed) return;
    const p = active();
    const res = await editor({
      title: 'Теперь у каждого свой профиль',
      intro: '<p class="muted">Победы, точность и достижения считаются для каждого игрока отдельно. Всё, что уже было сыграно на этом телефоне, сохранено в этом профиле.</p>',
      p, ok: 'Готово',
    });
    if (res) Object.assign(p, res);
    data.welcomed = true; persist();
  }

  async function add() {
    const res = await editor({ title: 'Новый игрок', ok: 'Создать' });
    if (!res) return false;
    const id = newId();
    data.list.push({ id, ...res });
    persist();
    reloadAs(id);
    return true;
  }
  async function edit() {
    const p = active();
    const res = await editor({ title: 'Мой профиль', p, canDelete: data.list.length > 1 });
    if (res === 'delete') {
      const ok = await sheet({ title: `Удалить «${esc(p.name)}»?`, body: '<p>Пропадут победы, статистика, достижения и начатые партии этого игрока.</p>', ok: 'Удалить', cancel: 'Оставить' });
      if (ok) remove(p.id);
      return false;
    }
    if (res) { Object.assign(p, res); persist(); }
    return !!res;
  }

  // ----- резервная копия профиля в файл -----
  // В файле: данные профиля (имя, аватар) и все его ключи хранилища без суффикса @id.
  function backup() {
    window.dispatchEvent(new Event('lg-save'));
    const p = active(), suf = '@' + p.id, keys = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.endsWith(suf)) keys[k.slice(0, -suf.length)] = localStorage.getItem(k); } } catch (e) {}
    return { app: 'logicgames', kind: 'profile', v: 1, at: new Date().toISOString(), profile: { id: p.id, name: p.name, avatar: p.avatar, color: p.color, g: p.g }, keys };
  }
  // Проверяет файл и возвращает, что в нём, не меняя ничего. null — файл не подходит.
  function readBackup(text) {
    let d = null; try { d = JSON.parse(text); } catch (e) { return null; }
    if (!d || d.app !== 'logicgames' || d.kind !== 'profile' || !d.profile || typeof d.keys !== 'object') return null;
    const pr = d.profile;
    if (typeof pr.id !== 'string' || !/^[\w-]{2,40}$/.test(pr.id) || typeof pr.name !== 'string') return null;
    return { d, exists: data.list.find(x => x.id === pr.id) || null };
  }
  // Записывает профиль из файла (заменяя профиль с тем же id) и переключается на него.
  function restore(d) {
    const pr = d.profile, id = pr.id, suf = '@' + id;
    window.dispatchEvent(new Event('lg-save'));
    locked = true;
    const old = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.endsWith(suf)) old.push(k); } } catch (e) {}
    old.forEach(k => ls.del(k));
    for (const [k, v] of Object.entries(d.keys)) if (typeof v === 'string') ls.set(k + suf, v);
    const meta = { id, name: String(pr.name).slice(0, 16) || 'Игрок', avatar: AVATARS.includes(pr.avatar) ? pr.avatar : AVATARS[0], color: COLORS.includes(pr.color) ? pr.color : COLORS[0], g: pr.g === 'm' ? 'm' : 'f' };
    const k = data.list.findIndex(x => x.id === id);
    if (k >= 0) data.list[k] = meta; else data.list.push(meta);
    data.active = id; data.welcomed = true; persist();
    location.reload();
  }

  load();
  return {
    backup, readBackup, restore,
    key: base => base + '@' + data.active,
    active, list: () => data.list, switchTo: id => id !== data.active && reloadAs(id),
    add, edit, welcome, esc,
    get locked() { return locked; },
    // слово в нужном роде: G('сама', 'сам')
    G: (f, m) => (active().g === 'm' ? m : f),
    avatar: (p = active(), cls = '') => `<span class="avatar ${cls}" style="--c:${p.color}">${p.avatar}</span>`,
  };
})();

// ===== Статистика и достижения =====
// Игры сообщают о событиях через Track: start, move, hint, tick, win.
// Новая игра подключается одной строкой Track.register(id, { title, speed }) и сразу
// попадает в общую статистику, получает свои достижения и раздел в витрине.
const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
};
const LEVELS = { easy: 'Лёгкая', medium: 'Средняя', hard: 'Сложная' };

const Track = (() => {
  const META = {};   // зарегистрированные игры, в порядке подключения
  const GLOBAL = []; // наборы общих достижений от других модулей (например, задача дня)
  const KEY = () => Profiles.key('logicgames-stats');
  let st = null, ticks = 0;
  const blank = () => ({ games: {}, days: { last: '', streak: 0, best: 0, count: 0 }, run: 0, bestRun: 0, flags: {}, ach: {}, seen: {}, init: false });
  const gblank = () => ({ wins: {}, best: {}, started: 0, correct: 0, wrong: 0, hints: 0, time: 0, clean: 0, solo: 0 });

  function load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY()) || 'null'); } catch (e) {}
    st = Object.assign(blank(), d || {});
    // киллер-судоку убрано из приложения: его отдельные достижения и сохранённую партию
    // удаляем. Его победы и время остаются в общих счётчиках, чтобы общие достижения не откатились.
    let gone = false;
    for (const box of [st.ach, st.seen]) for (const k of Object.keys(box)) if (k.startsWith('killer-')) { delete box[k]; gone = true; }
    try { localStorage.removeItem(Profiles.key('killer-dalya-v1')); } catch (e) {}
    if (gone) save();
  }
  function save() { if (Profiles.locked) return; try { localStorage.setItem(KEY(), JSON.stringify(st)); } catch (e) {} }
  const G = gid => st.games[gid] || (st.games[gid] = gblank());

  // ----- сводные величины -----
  const sumG = f => Object.values(st.games).reduce((a, g) => a + f(g), 0);
  const winsOf = g => Object.values(g.wins).reduce((a, b) => a + b, 0);
  const total = {
    wins: () => sumG(winsOf),
    hard: () => sumG(g => g.wins.hard || 0),
    correct: () => sumG(g => g.correct),
    wrong: () => sumG(g => g.wrong),
    hints: () => sumG(g => g.hints),
    time: () => sumG(g => g.time),
    clean: () => sumG(g => g.clean),
    solo: () => sumG(g => g.solo),
    played: () => Object.keys(META).filter(id => st.games[id] && winsOf(st.games[id]) > 0).length,
  };
  const accuracy = (c, w) => (c + w ? Math.round(c / (c + w) * 100) : null);

  function today(off = 0) { const d = new Date(); d.setDate(d.getDate() + off); return d.toLocaleDateString('sv'); }
  function day() {
    const t = today(), D = st.days;
    if (D.last === t) return;
    D.streak = D.last === today(-1) ? D.streak + 1 : 1;
    D.best = Math.max(D.best, D.streak); D.count++; D.last = t;
  }

  // ----- события от игр -----
  function register(id, meta) { META[id] = meta; }
  function addGlobal(f) { GLOBAL.push(f); }
  function seed(gid, old) {
    // перенос побед и рекордов, которые игры хранили сами до появления профилей
    const g = G(gid);
    for (const [l, n] of Object.entries(old.solved || {})) g.wins[l] = Math.max(g.wins[l] || 0, n);
    for (const [l, t] of Object.entries(old.best || {})) if (t && (!g.best[l] || t < g.best[l])) g.best[l] = t;
    save();
  }
  function start(gid) { G(gid).started++; save(); }
  function move(gid, ok) {
    const g = G(gid);
    if (ok) { g.correct++; st.run++; st.bestRun = Math.max(st.bestRun, st.run); } else { g.wrong++; st.run = 0; }
    day(); check(); save();
  }
  // счётчики, которые нужны только достижениям отдельной игры
  function bump(gid, key, by = 1) { const g = G(gid); g.extra = g.extra || {}; g.extra[key] = (g.extra[key] || 0) + by; check(); save(); }
  function hint(gid) { G(gid).hints++; check(); save(); }
  function tick(gid) { G(gid).time++; if (++ticks % 15 === 0) { check(); save(); } }
  function win(gid, { lvl, elapsed, hints, mistakes }) {
    Fx.win();
    const g = G(gid);
    g.wins[lvl] = (g.wins[lvl] || 0) + 1;
    const record = !hints && (!g.best[lvl] || elapsed < g.best[lvl]);
    if (record) g.best[lvl] = elapsed;
    if (!mistakes) g.clean++;
    if (!hints) g.solo++;
    if (!hints && !mistakes) { g.perfect = g.perfect || {}; g.perfect[lvl] = (g.perfect[lvl] || 0) + 1; }
    const h = new Date().getHours();
    if (h < 5) st.flags.owl = 1;
    if (h >= 5 && h < 8) st.flags.lark = 1;
    day(); check(); save();
    return { record };
  }

  // ----- достижения -----
  const TIERS = { bronze: 'Бронза', silver: 'Серебро', gold: 'Золото', diamond: 'Бриллиант' };
  const tierNames = n => [['gold'], ['silver', 'gold'], ['bronze', 'silver', 'gold'], ['bronze', 'silver', 'gold', 'diamond']][n - 1];
  const hm = s => (s >= 3600 ? `${Math.floor(s / 3600)} ч ${Math.floor(s % 3600 / 60)} мин` : `${Math.floor(s / 60)} мин`);
  const n = (v, a, b, c) => `${v} ${plural(v, a, b, c)}`;

  function defs() {
    const games = Object.keys(META);
    const list = [
      { id: 'first', icon: 'flag', title: 'Первая победа', tiers: [1], val: total.wins, desc: () => 'Реши первую головоломку' },
      { id: 'wins', icon: 'trophy', title: 'Победитель', tiers: [10, 50, 150, 500], val: total.wins, desc: t => `Реши ${n(t, 'головоломку', 'головоломки', 'головоломок')}` },
      { id: 'hard', icon: 'mountain', title: 'Покоритель вершин', tiers: [10, 50, 150], val: total.hard, desc: t => `Победи ${n(t, 'раз', 'раза', 'раз')} на сложной сложности` },
      { id: 'correct', icon: 'target', title: 'Меткий глаз', tiers: [100, 500, 2000, 10000], val: total.correct, desc: t => `Правильно поставь ${n(t, 'число', 'числа', 'чисел')}` },
      { id: 'run', icon: 'spark', title: 'Безупречная серия', tiers: [25, 60, 120], val: () => st.bestRun, desc: t => `${n(t, 'верный ход', 'верных хода', 'верных ходов')} подряд, без единой ошибки` },
      { id: 'accuracy', icon: 'scope', title: 'Снайпер', tiers: [85, 92, 97], unit: '%', min: 200,
        val: () => (total.correct() + total.wrong() >= 200 ? accuracy(total.correct(), total.wrong()) : 0),
        desc: t => `Точность ${t}% и выше (считается после 200 ходов)` },
      { id: 'clean', icon: 'shield', title: 'Без единой ошибки', tiers: [1, 10, 50], val: total.clean, desc: t => `Реши ${n(t, 'головоломку', 'головоломки', 'головоломок')} без неверных ходов` },
      { id: 'solo', icon: 'bulb', title: 'Своими силами', tiers: [5, 25, 100], val: total.solo, desc: t => `Реши ${n(t, 'головоломку', 'головоломки', 'головоломок')} без подсказок` },
      { id: 'streak', icon: 'flame', title: 'Постоянство', tiers: [3, 7, 30], val: () => st.days.best, desc: t => `Играй ${n(t, 'день', 'дня', 'дней')} подряд` },
      { id: 'time', icon: 'hourglass', title: 'Марафонец', tiers: [3600, 36000, 180000], fmt: hm, val: total.time, desc: t => `Проведи в головоломках ${hm(t)}` },
      { id: 'universal', icon: 'grid', title: 'Универсал', tiers: games.length > 2 ? games.slice(1).map((_, i) => i + 2) : [2], val: total.played, desc: t => `Победи в ${t} разных играх` },
      { id: 'owl', icon: 'moon', title: 'Ночная сова', tiers: [1], val: () => st.flags.owl || 0, desc: () => 'Реши головоломку после полуночи' },
      { id: 'lark', icon: 'sun', title: 'Ранняя пташка', tiers: [1], val: () => st.flags.lark || 0, desc: () => 'Реши головоломку с 5 до 8 утра' },
      { id: 'curious', icon: 'question', title: 'Любопытство', tiers: [10], val: total.hints, desc: t => `Возьми ${n(t, 'подсказку', 'подсказки', 'подсказок')}` },
    ];
    for (const gid of games) {
      const m = META[gid], g = () => G(gid);
      list.push(
        { id: gid + '-fan', game: gid, icon: 'heart', title: 'Знаток', tiers: [5, 25, 100], val: () => winsOf(g()), desc: t => `Реши ${n(t, 'головоломку', 'головоломки', 'головоломок')} в игре «${m.title}»` },
        { id: gid + '-master', game: gid, icon: 'crown', title: 'Гроссмейстер', tiers: [1, 10, 50], val: () => g().wins.hard || 0, desc: t => `Победи на сложной в игре «${m.title}»${t > 1 ? ` ${n(t, 'раз', 'раза', 'раз')}` : ''}` },
        { id: gid + '-speed', game: gid, icon: 'bolt', title: 'Молния', tiers: m.speed, low: true, fmt: fmt,
          val: () => Math.min(g().best.medium || Infinity, g().best.hard || Infinity),
          desc: t => `Реши среднюю или сложную быстрее ${fmt(t)} без подсказок` },
      );
      if (m.extra) list.push(...m.extra(g, n).map(d => Object.assign({ game: gid }, d)));
    }
    for (const f of GLOBAL) list.push(...f());
    list.push({ id: 'collector', icon: 'star', title: 'Коллекционер', tiers: [5, 15, 30], val: () => Object.entries(st.ach).reduce((a, [k, v]) => a + (k === 'collector' ? 0 : v.tier), 0), desc: t => `Открой ${n(t, 'уровень', 'уровня', 'уровней')} других достижений` });
    return list;
  }
  const reachedOf = (d, v) => d.tiers.filter(t => (d.low ? v <= t : v >= t)).length;

  function check(silent = false) {
    for (const d of defs()) {
      // уровней стало меньше (например, «Универсал» после ухода киллер-судоку): лишние снимаем
      if (st.ach[d.id] && st.ach[d.id].tier > d.tiers.length) { st.ach[d.id].tier = d.tiers.length; st.ach[d.id].at = st.ach[d.id].at.slice(0, d.tiers.length); }
      const r = reachedOf(d, d.val()), prev = (st.ach[d.id] || {}).tier || 0;
      if (r <= prev) continue;
      const at = ((st.ach[d.id] || {}).at || []).slice();
      while (at.length < r) at.push(Date.now());
      st.ach[d.id] = { tier: r, at };
      delete st.seen[d.id];
      if (!silent) toast(d, r);
    }
  }
  function unseen() { return Object.keys(st.ach).filter(id => !st.seen[id]).length; }

  // ----- медаль -----
  const ICONS = {
    flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
    mountain: '<path d="m2.5 20 7-12 4 6.5 2.5-3.5 5.5 9Z"/><path d="m7.6 11.3 1.9 1.5 1.6-1.6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
    scope: '<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
    spark: '<path d="M12 3c.5 4.5 1.5 6 6 6.5-4.5.5-5.5 2-6 6.5-.5-4.5-1.5-6-6-6.5 4.5-.5 5.5-2 6-6.5Z"/><path d="M19 15v4M17 17h4M5 4v3M3.5 5.5h3"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    bulb: '<path d="M9 18h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-3.7 11.8c.5.4.7 1 .7 1.7h6c0-.7.2-1.3.7-1.7A6.5 6.5 0 0 0 12 2.5Z"/>',
    flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-3.7-2.6-5.7-4-9.2-1 2-2 3-3.6 3.2.2-2.4-.4-4.6-2.4-6.7-.8 4.4-5 6.8-5 12.4C4 19.2 7.6 22 12 22Z"/><path d="M12 22c-1.7 0-3-1.2-3-3 0-2 1.6-2.8 2.5-4.6.9 1.5 3.5 2.5 3.5 4.6 0 1.8-1.3 3-3 3Z"/>',
    hourglass: '<path d="M6 2.5h12M6 21.5h12M7.5 2.5c0 5 9 5.5 9 9.5s-9 4.5-9 9.5M16.5 2.5c0 5-9 5.5-9 9.5s9 4.5 9 9.5"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 6.8 6.8 0 0 0 20 14.5Z"/><path d="M17 3.5v3M15.5 5h3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4.9c0 1.9-2.7 2.3-2.7 4.1M12 17.3v.2"/>',
    heart: '<path d="M12 20.5s-8-4.8-8-10.8a4.4 4.4 0 0 1 8-2.6 4.4 4.4 0 0 1 8 2.6c0 6-8 10.8-8 10.8Z"/>',
    crown: '<path d="m3 7.5 4.5 4.5L12 5l4.5 7L21 7.5 19 19H5Z"/><path d="M5 19h14"/>',
    bolt: '<path d="M13.5 2 4.5 13.5h6.5L10 22l9.5-12H13Z"/>',
    snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4l2.5 2.5L14.5 4M9.5 20l2.5-2.5 2.5 2.5M3.4 10.3l3.4.9-.9 3.4M20.6 13.7l-3.4-.9.9-3.4M5.9 9.4l.9-3.4 3.4.9M18.1 14.6l-.9 3.4-3.4-.9"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>',
    triple: '<rect x="2.5" y="8.5" width="5.5" height="7" rx="1.4"/><rect x="9.25" y="5.5" width="5.5" height="13" rx="1.4"/><rect x="16" y="8.5" width="5.5" height="7" rx="1.4"/><path d="m10.5 12 1.2 1.3 2-2.3"/>',
    rewind: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 3.5V8h4.5"/><path d="M12 7.5V12l3 2"/>',
    brush: '<path d="M19.5 3.5c-3 1.6-7.6 6-9.5 8.8l1.7 1.7c2.8-1.9 7.2-6.5 8.8-9.5Z"/><path d="M9.6 13.4c-2.1-.2-3.6 1-3.9 3-.2 1.6-1 2.6-2.2 3.1 2.6 1.2 6.5.9 7.6-1.9.5-1.3.2-2.7-1.5-4.2Z"/>',
    pixel: '<path d="M4 4h5v5H4zM15 4h5v5h-5zM9.5 9.5h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5z"/>',
    star: '<path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9Z"/>',
  };
  // зубчатый край медали
  const ROSETTE = (() => {
    const pts = [];
    for (let k = 0; k < 32; k++) { const r = k % 2 ? 28 : 30.5, a = k / 32 * Math.PI * 2; pts.push(`${(32 + r * Math.sin(a)).toFixed(2)} ${(32 - r * Math.cos(a)).toFixed(2)}`); }
    return 'M' + pts.join('L') + 'Z';
  })();
  function medal(d, tier) {
    const t = tier ? tierNames(d.tiers.length)[tier - 1] : 'locked';
    return `<svg class="medal m-${t}" viewBox="0 0 64 64" aria-hidden="true">
      <path class="m-rim" d="${ROSETTE}"/>
      <circle class="m-face" cx="32" cy="32" r="23"/>
      <circle class="m-ring" cx="32" cy="32" r="19.5"/>
      <path class="m-gloss" d="M13 27a20 20 0 0 1 32-12c-9-2-22 1-32 12Z"/>
      <g class="m-icon" transform="translate(20 20)">${ICONS[d.icon] || ICONS.star}</g>
    </svg>`;
  }
  function defsSvg() {
    if ($('medalDefs')) return;
    const grad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0.4" y2="1">${stops.map((c, k) => `<stop offset="${k / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    const div = document.createElement('div');
    div.innerHTML = `<svg id="medalDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      ${grad('gBronzeR', ['#e3a066', '#8e4a1c'])}${grad('gBronzeF', ['#f6c08c', '#c06f33', '#a55a24'])}
      ${grad('gSilverR', ['#e9edf5', '#6f7890'])}${grad('gSilverF', ['#ffffff', '#c3cad8', '#9aa3b8'])}
      ${grad('gGoldR', ['#ffe07a', '#a86f00'])}${grad('gGoldF', ['#fff3b0', '#f5c542', '#d99a10'])}
      ${grad('gFlame', ['#ffd36b', '#ff8a3d', '#ff4f6d'])}${grad('gDiamondR', ['#9ff0ff', '#5a4bd1'])}${grad('gDiamondF', ['#e6fbff', '#7fd8ff', '#8a7dff', '#c47dff'])}
    </defs></svg>`;
    document.body.appendChild(div.firstElementChild);
  }

  // ----- всплывающее уведомление -----
  const queue = [];
  let showing = false, hurry = null; // hurry: досрочно убрать обычное уведомление
  function toast(d, tier) {
    // торжество задачи дня показываем раньше обычных уведомлений
    if (d.group === 'daily') {
      const k = queue.findIndex(([q]) => q.group !== 'daily'); queue.splice(k < 0 ? queue.length : k, 0, [d, tier]);
      if (showing && hurry) hurry();
    }
    else queue.push([d, tier]);
    if (!showing) setTimeout(nextToast, 350);
  }
  function nextToast() {
    const it = queue.shift();
    if (!it) { showing = false; return; }
    showing = true;
    Fx.ach();
    const [d, tier] = it, names = tierNames(d.tiers.length), t = names[tier - 1];
    if (d.group === 'daily') return celebrate(d, tier, t, names);
    const el = document.createElement('button');
    el.className = `ach-toast t-${t}`;
    el.innerHTML = `<span class="ach-toast-medal">${medal(d, tier)}<i></i><i></i><i></i><i></i><i></i><i></i></span>
      <span class="ach-toast-txt"><small>Достижение${names.length > 1 ? ' · ' + TIERS[t] : ''}</small><b>${d.title}</b><em>${d.desc(d.tiers[tier - 1])}</em></span>`;
    el.onclick = () => { finish(); showcase(d.id); };
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    let done = false;
    const timer = setTimeout(finish, queue.length > 1 ? 2600 : 4200);
    hurry = finish;
    function finish() {
      if (done) return; done = true; clearTimeout(timer); hurry = null;
      el.classList.remove('in'); el.classList.add('out');
      setTimeout(() => { el.remove(); nextToast(); }, 450);
    }
    refreshDot();
  }
  // Большое торжество для достижений задачи дня: медаль вылетает в центр, лучи, конфетти
  function celebrate(d, tier, t, names) {
    const el = document.createElement('div');
    el.className = `ach-party t-${t}`;
    const bits = Array.from({ length: 28 }, (_, k) => {
      const a = k / 28 * Math.PI * 2 + Math.random() * .3, r = 110 + Math.random() * 90;
      return `<i style="--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r)}px;--d:${(Math.random() * .25).toFixed(2)}s;--c:${['#ffd36b', '#ff7aa6', '#ab9dff', '#9ff0ff', '#ff9f43'][k % 5]};--rot:${Math.random() * 360 | 0}deg"></i>`;
    }).join('');
    el.innerHTML = `<div class="ap-card" role="dialog" aria-label="Новое достижение">
      <span class="ap-rays"></span><span class="ap-medal">${medal(d, tier)}</span><span class="ap-bits">${bits}</span>
      <small>Задача дня · ${names.length > 1 ? TIERS[t] : 'достижение'}</small>
      <b>${d.title}</b><em>${d.desc(d.tiers[tier - 1])}</em>
      <span class="ap-tap">Нажми, чтобы посмотреть в витрине</span></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    let done = false;
    const timer = setTimeout(() => finish(false), 4800);
    function finish(go) {
      if (done) return; done = true; clearTimeout(timer);
      el.classList.remove('in'); el.classList.add('out');
      setTimeout(() => { el.remove(); if (go) showcase(d.id); nextToast(); }, 380);
    }
    el.onclick = e => finish(e.target.closest('.ap-card'));
    refreshDot();
  }
  function refreshDot() { const b = $('profileBtn'); if (b) b.classList.toggle('dot', unseen() > 0); }

  // ----- витрина -----
  function progressOf(d) {
    const v = d.val(), r = reachedOf(d, v), next = d.tiers[r];
    const show = x => (d.fmt ? d.fmt(x) : x + (d.unit || ''));
    if (next === undefined) return { r, pct: 100, text: 'Все уровни открыты' };
    if (d.low) {
      const has = v !== Infinity;
      return { r, pct: has ? Math.min(99, Math.round(next / v * 100)) : 0, text: has ? `Лучшее ${show(v)} · нужно ${show(next)}` : `Нужно быстрее ${show(next)}` };
    }
    if (d.min && total.correct() + total.wrong() < d.min) {
      const m = total.correct() + total.wrong();
      return { r, pct: Math.round(m / d.min * 100), text: `Ещё ${n(d.min - m, 'ход', 'хода', 'ходов')} до подсчёта` };
    }
    const base = r ? d.tiers[r - 1] : 0;
    const pct = d.unit === '%' ? Math.round(v / next * 100) : Math.max(0, Math.min(99, Math.round((v - base) / (next - base) * 100)));
    return { r, pct, text: `${show(Math.min(v, next))} из ${show(next)}` };
  }

  function panel(html, cls = '') {
    const root = $('sheetRoot');
    root.innerHTML = `<div class="sheet-back"><div class="sheet panel ${cls}" role="dialog" aria-modal="true">
      <button class="panel-close" id="panelClose" aria-label="Закрыть">×</button>${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    $('panelClose').onclick = close;
    root.querySelector('.sheet-back').addEventListener('pointerdown', e => { if (e.target.classList.contains('sheet-back')) close(); });
    return root.querySelector('.panel');
  }

  function showcase(focus) {
    defsSvg();
    const all = defs();
    const levels = all.reduce((a, d) => a + d.tiers.length, 0);
    const got = all.reduce((a, d) => a + ((st.ach[d.id] || {}).tier || 0), 0);
    const groups = [['Общие', all.filter(d => !d.game && !d.group)], ...Object.keys(META).map(g => [META[g].title, all.filter(d => d.game === g)])];
    const daily = all.filter(d => d.group === 'daily'), ds = typeof Daily !== 'undefined' ? Daily.summary() : null;
    const card = d => {
      const p = progressOf(d), names = tierNames(d.tiers.length), isNew = st.ach[d.id] && !st.seen[d.id];
      return `<button class="badge ${p.r ? 't-' + names[p.r - 1] : 'locked'} ${isNew ? 'new' : ''}" data-id="${d.id}">
        <span class="badge-medal">${medal(d, p.r)}</span>
        <b>${d.title}</b>
        <span class="pips">${names.map((t, k) => `<i class="${k < p.r ? 'on p-' + t : ''}"></i>`).join('')}</span>
        <span class="prog"><i style="width:${p.r === d.tiers.length ? 100 : p.pct}%"></i></span>
      </button>`;
    };
    const el = panel(`
      <div class="sc-head">
        <div class="sc-ring" style="--p:${Math.round(got / levels * 100)}"><b>${got}</b><small>из ${levels}</small></div>
        <div><h2>Витрина достижений</h2><p class="muted">${Profiles.esc(Profiles.active().name)}, открыто ${n(got, 'уровень', 'уровня', 'уровней')} в ${n(Object.keys(st.ach).length, 'достижении', 'достижениях', 'достижениях')} из ${all.length}.</p></div>
      </div>
      ${daily.length ? `<section class="sc-daily">
        <div class="sc-daily-h"><span class="dl-fire ${ds && ds.todayDone ? 'lit' : ''}">${ds ? Daily.FLAME : ''}</span>
          <div><h3>Задача дня</h3><small>${ds ? `серия ${ds.streak} · лучшая ${ds.best} · ${n(ds.total, 'задача решена', 'задачи решено', 'задач решено')}` : ''}</small></div></div>
        <div class="badges">${daily.map(card).join('')}</div></section>` : ''}
      ${groups.map(([t, ds]) => `<h3 class="sc-group">${t}</h3><div class="badges">${ds.map(card).join('')}</div>`).join('')}
      <button class="sc-back" id="scBack">← К профилю</button>`, 'showcase');
    el.querySelectorAll('.badge').forEach(b => b.onclick = () => detail(all.find(d => d.id === b.dataset.id)));
    $('scBack').onclick = profile;
    // всё, что увидели в витрине, больше не «новое»
    for (const id of Object.keys(st.ach)) st.seen[id] = 1;
    save(); refreshDot();
    if (focus) { const b = el.querySelector(`[data-id="${focus}"]`); if (b) { b.scrollIntoView({ block: 'center' }); b.classList.add('focus'); } }
  }

  function detail(d) {
    const p = progressOf(d), names = tierNames(d.tiers.length), at = (st.ach[d.id] || {}).at || [];
    const show = x => (d.fmt ? d.fmt(x) : x + (d.unit || ''));
    const el = panel(`
      <div class="ach-detail ${p.r ? 't-' + names[p.r - 1] : 'locked'}">
        <span class="ach-big">${medal(d, p.r)}</span>
        ${d.game ? `<span class="chip">${META[d.game].title}</span>` : ''}
        <h2>${d.title}</h2>
        <p class="muted">${p.text}</p>
        <ol class="tiers">${d.tiers.map((t, k) => `<li class="${k < p.r ? 'done' : ''}">
          <span class="tier-dot p-${names[k]}"></span>
          <span><b>${names.length > 1 ? TIERS[names[k]] : 'Открыть'}</b><small>${d.desc(t)}</small></span>
          <em>${k < p.r ? (at[k] ? new Date(at[k]).toLocaleDateString('ru', { day: 'numeric', month: 'short' }) : '✓') : (k === p.r ? p.pct + '%' : show(t))}</em></li>`).join('')}</ol>
      </div>
      <button class="sc-back" id="dtBack">← Ко всем достижениям</button>`, 'detail');
    $('dtBack').onclick = () => showcase(d.id);
  }

  // ----- профиль и статистика -----
  function profile() {
    defsSvg();
    const me = Profiles.active(), all = defs();
    const c = total.correct(), w = total.wrong(), acc = accuracy(c, w);
    const recent = all.filter(d => st.ach[d.id]).sort((a, b) => Math.max(...st.ach[b.id].at) - Math.max(...st.ach[a.id].at)).slice(0, 3);
    const got = all.reduce((a, d) => a + ((st.ach[d.id] || {}).tier || 0), 0), levels = all.reduce((a, d) => a + d.tiers.length, 0);
    const gameRows = Object.keys(META).map(gid => {
      const g = G(gid), a = accuracy(g.correct, g.wrong);
      return `<div class="pf-game"><div class="pf-game-h"><b>${META[gid].title}</b><span>${n(winsOf(g), 'победа', 'победы', 'побед')} · точность ${a === null ? '—' : a + '%'}</span></div>
        <div class="pf-lv">${Object.entries(LEVELS).map(([l, name]) => `<div><small>${name}</small><b>${g.wins[l] || 0}</b><span>${g.best[l] ? '⏱ ' + fmt(g.best[l]) : '—'}</span></div>`).join('')}</div></div>`;
    }).join('');
    const el = panel(`
      <div class="pf-top">${Profiles.avatar(me, 'big')}<div><h2>${Profiles.esc(me.name)}</h2><button class="link" id="pfEdit">Изменить профиль</button></div></div>
      <div class="pf-stats">
        <div><b>${total.wins()}</b><small>${plural(total.wins(), 'победа', 'победы', 'побед')}</small></div>
        <div><b>${acc === null ? '—' : acc + '%'}</b><small>точность</small></div>
        <div><b>${c}</b><small>верных ходов</small></div>
        <div><b>${total.hints()}</b><small>${plural(total.hints(), 'подсказка', 'подсказки', 'подсказок')}</small></div>
        <div><b>${hm(total.time())}</b><small>в игре</small></div>
        <div><b>${st.days.streak}${st.days.best > st.days.streak ? `<i>/${st.days.best}</i>` : ''}</b><small>${plural(st.days.streak, 'день', 'дня', 'дней')} подряд</small></div>
      </div>
      <button class="pf-showcase" id="pfShow">
        <span class="pf-show-medals">${recent.length ? recent.map(d => medal(d, st.ach[d.id].tier)).join('') : medal({ icon: 'trophy', tiers: [1] }, 0)}</span>
        <span class="pf-show-txt"><b>Витрина достижений</b><small>${got} из ${levels} уровней${unseen() ? ` · <em>новых: ${unseen()}</em>` : ''}</small></span>
        <span class="chev">›</span>
      </button>
      ${typeof Daily !== 'undefined' ? (() => { const ds = Daily.summary(); return `<button class="pf-daily ${ds.todayDone ? 'lit' : ''}" id="pfDaily">
        <span class="dl-fire">${Daily.FLAME}</span>
        <span class="pf-show-txt"><b>Задача дня</b><small>Серия ${ds.streak} · лучшая ${ds.best} · решено ${ds.total} · заморозок ${ds.freezes}</small></span>
        <span class="chev">›</span></button>`; })() : ''}
      <h3 class="sc-group">По играм</h3>
      ${gameRows}
      <h3 class="sc-group">Оформление</h3>
      <div class="seg theme-seg" id="setTheme">${[['auto', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([k, t]) => `<button data-t="${k}" aria-pressed="${Settings.get('theme') === k}">${t}</button>`).join('')}</div>
      <div class="palettes" id="setPal">${PALETTES.map(q => `<button class="pal" data-p="${q.id}" aria-pressed="${Settings.get('palette') === q.id}"><span class="sw">${q.sw.map(c => `<i style="background:${c}"></i>`).join('')}</span>${q.name}${q.gift ? `<small>${q.gift}</small>` : ''}</button>`).join('')}</div>
      <h3 class="sc-group">Звук и отклик</h3>
      <div class="set-list">
        <label class="set-row"><span><b>Звуки</b><small>Тихие щелчки и мелодия победы. На iPhone молчат в беззвучном режиме</small></span><input type="checkbox" class="toggle" id="setSound" ${Settings.get('sound') ? 'checked' : ''}></label>
        <label class="set-row"><span><b>Вибрация</b><small>Лёгкий отклик на ходы (iPhone с iOS 18 и новее)</small></span><input type="checkbox" class="toggle" id="setHaptic" ${Settings.get('haptic') ? 'checked' : ''}></label>
      </div>
      <h3 class="sc-group">Резервная копия</h3>
      <div class="pf-backup">
        <button class="pf-bk" id="pfExport"><svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg><span><b>Сохранить в файл</b><small>Профиль, победы, достижения и начатые партии</small></span></button>
        <button class="pf-bk" id="pfImport"><svg viewBox="0 0 24 24"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 21h14"/></svg><span><b>Загрузить из файла</b><small>Например, на новом телефоне</small></span></button>
        <input type="file" id="pfFile" accept=".json,application/json,text/plain" hidden>
      </div>
      <h3 class="sc-group">Игроки на этом устройстве</h3>
      <div class="pf-list">
        ${Profiles.list().map(p => `<button class="pf-row" data-id="${p.id}" aria-pressed="${p.id === me.id}">${Profiles.avatar(p)}<span>${Profiles.esc(p.name)}</span>${p.id === me.id ? '<em>играет сейчас</em>' : '<em>переключиться</em>'}</button>`).join('')}
        <button class="pf-row add" id="pfAdd"><span class="avatar add">+</span><span>Новый игрок</span></button>
      </div>
      <p class="muted small">Профили и прогресс хранятся только на этом устройстве.</p>`, 'profile');
    $('pfShow').onclick = () => showcase();
    if ($('pfDaily')) $('pfDaily').onclick = () => Daily.open();
    $('pfEdit').onclick = async () => { await Profiles.edit(); renderAvatar(); profile(); };
    $('pfAdd').onclick = async () => { if (!(await Profiles.add())) profile(); };
    el.querySelectorAll('.pf-row[data-id]').forEach(b => b.onclick = () => Profiles.switchTo(b.dataset.id));
    el.querySelectorAll('#setTheme button').forEach(b => b.onclick = () => { Settings.set('theme', b.dataset.t); applyTheme(); el.querySelectorAll('#setTheme button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    el.querySelectorAll('#setPal button').forEach(b => b.onclick = () => { Settings.set('palette', b.dataset.p); applyTheme(); el.querySelectorAll('#setPal button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    $('setSound').onchange = e => { Settings.set('sound', e.target.checked); if (e.target.checked) Fx.put(); };
    $('setHaptic').onchange = e => { Settings.set('haptic', e.target.checked); if (e.target.checked) Fx.put(); };
    $('pfExport').onclick = exportProfile;
    $('pfImport').onclick = () => $('pfFile').click();
    $('pfFile').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(importProfile); };
  }

  // ----- резервная копия -----
  async function exportProfile() {
    const d = Profiles.backup(), name = `Головоломки — ${d.profile.name.replace(/[\\/:*?"<>|]/g, '')} — ${d.at.slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(d)], { type: 'application/json' });
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  async function importProfile(text) {
    const r = Profiles.readBackup(text);
    if (!r) { await sheet({ title: 'Не тот файл', body: '<p>В этом файле нет профиля из «Головоломок». Выбери файл, который приложение сохранило кнопкой «Сохранить в файл».</p>', ok: 'Понятно' }); return profile(); }
    const pr = r.d.profile, when = new Date(r.d.at).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' });
    let wins = 0; try { const s2 = JSON.parse(r.d.keys['logicgames-stats'] || '{}'); for (const g of Object.values(s2.games || {})) wins += Object.values(g.wins || {}).reduce((a, b) => a + b, 0); } catch (e) {}
    const ok = await sheet({
      title: r.exists ? `Заменить «${Profiles.esc(r.exists.name)}»?` : `Добавить «${Profiles.esc(pr.name)}»?`,
      body: `<p>Копия от ${when}: ${n(wins, 'победа', 'победы', 'побед')}.${r.exists ? ' Текущий прогресс этого игрока на телефоне заменится данными из файла.' : ' Игрок появится на этом телефоне со всеми победами и достижениями.'}</p>`,
      ok: r.exists ? 'Заменить' : 'Добавить', cancel: 'Отмена',
    });
    if (ok) Profiles.restore(r.d); else profile();
  }
  function renderAvatar() {
    const b = $('profileBtn'), me = Profiles.active();
    b.innerHTML = Profiles.avatar(me);
    b.setAttribute('aria-label', `Профиль: ${me.name}`);
    refreshDot();
  }
  function initUI() {
    defsSvg();
    // достижения за то, что было сыграно до их появления, открываются тихо и ждут в витрине
    check(!st.init);
    st.init = true; save();
    renderAvatar();
    $('profileBtn').onclick = profile;
  }

  load();
  addEventListener('pagehide', save);
  addEventListener('lg-save', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  return { register, addGlobal, panel, seed, start, move, bump, hint, tick, win, wins: gid => winsOf(G(gid)), initUI, refresh: renderAvatar, profile, showcase };
})();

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
  const ENG = { suguru: () => Suguru, sudoku: () => Sudoku12, nonogram: () => Nonogram };
  // из нескольких «сложных» берём самую трудную: где чаще нужны приёмы сложнее одиночек
  const GEN = {
    suguru: { tries: 4, make: () => Suguru.generate('hard'), score: p => Suguru.logicSolve(Suguru.buildGeo(p.reg), p.givens, 2).tricks * 10 - count(p.givens) },
    sudoku: { tries: 3, make: () => Sudoku12.generate('hard'), score: p => Sudoku12.logicSolve(p.givens, 2).tricks * 10 - count(p.givens) },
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

// ===== Задача дня =====
// Каждый день в каждой игре одна общая для всех головоломка повышенной сложности.
// Поле зависит только от даты: генератор запускается с зерном «игра + дата», поэтому у всех
// игроков и на всех телефонах в один день одинаковые задачи. День меняется в полночь по Москве.
const Daily = (() => {
  const FIRST = '2026-10-01';          // самый ранний день в календаре
  const ORDER = ['suguru', 'sudoku'];
  const KEY = () => Profiles.key('logicgames-daily');
  const CACHE = 'logicgames-daily-cache';  // готовые поля, общие для всех профилей
  const MAX_FREEZE = 2;
  const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const n = (v, a, b, c) => `${v} ${plural(v, a, b, c)}`;

  // ----- даты по Москве (UTC+3 круглый год) -----
  const MSK = 3 * 3600e3;
  const today = () => new Date(Date.now() + MSK).toISOString().slice(0, 10);
  const addDays = (d, k) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
  const dow = d => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7; // 0 = понедельник
  const human = d => `${+d.slice(8)} ${MONTHS_GEN[+d.slice(5, 7) - 1]}`;
  function untilMidnight() {
    const ms = 864e5 - (Date.now() + MSK) % 864e5, m = Math.ceil(ms / 6e4);
    return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : n(m, 'минуту', 'минуты', 'минут');
  }

  // ----- поля задач дня -----
  // строятся генератором с зерном «игра + дата» (см. DailyGen), готовые хранятся на устройстве
  const readCache = () => { let c = null; try { c = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) {} return c && c.v === 1 ? c : { v: 1, items: {} }; };
  // поля игр, которых больше нет в задаче дня (киллер-судоку), из кэша убираем
  (() => { const c = readCache(), ks = Object.keys(c.items).filter(k => !ORDER.includes(k.split(':')[0])); if (ks.length) { ks.forEach(k => delete c.items[k]); try { localStorage.setItem(CACHE, JSON.stringify(c)); } catch (e) {} } })();
  async function puzzle(gid, date) {
    const k = gid + ':' + date;
    let c = readCache();
    if (!c.items[k]) {
      const p = await Gen.make(gid, null, date);
      c = readCache(); c.items[k] = p;
      const keys = Object.keys(c.items);
      if (keys.length > 12) keys.sort((a, b) => a.slice(-10).localeCompare(b.slice(-10))).slice(0, keys.length - 12).forEach(x => delete c.items[x]);
      try { localStorage.setItem(CACHE, JSON.stringify(c)); } catch (e) {}
    }
    return JSON.parse(JSON.stringify(c.items[k]));
  }

  // ----- что решено -----
  // st.s[дата][игра] = { at: дата решения по Москве, t: секунды, h: подсказки, m: ошибки }
  // В истории могут быть и игры, которых в задаче дня уже нет (киллер-судоку): они остаются
  // в серии и в счётчиках, чтобы прошлые дни и достижения не пропали.
  let st = null;
  function load() {
    try { st = JSON.parse(localStorage.getItem(KEY()) || 'null'); } catch (e) {}
    if (!st || typeof st.s !== 'object') st = { s: {} };
  }
  function save() { if (Profiles.locked) return; try { localStorage.setItem(KEY(), JSON.stringify(st)); } catch (e) {} }
  const rec = (d, gid) => (st.s[d] || {})[gid];
  const onTime = d => Object.values(st.s[d] || {}).some(r => r && r.at === d);

  // Серия: день засчитан, если в этот же день (по Москве) решена хотя бы одна его задача.
  // Заморозки: одна есть с самого начала, каждый понедельник добавляется ещё одна, копить можно до двух.
  // Пропуск при ненулевой серии сам тратит заморозку, серия не прерывается (но и не растёт).
  let memo = null, ver = 0;
  function streak() {
    const t = today(), key = t + ':' + ver;
    if (memo && memo.key === key) return memo;
    const days = Object.keys(st.s).filter(onTime).sort();
    const r = { streak: 0, best: 0, freezes: 1, frozen: new Set(), savedByFreeze: 0, todayDone: onTime(t), key };
    if (days.length) {
      for (let d = days[0]; d <= t; d = addDays(d, 1)) {
        if (d !== days[0] && dow(d) === 0) r.freezes = Math.min(MAX_FREEZE, r.freezes + 1);
        if (onTime(d)) { r.streak++; r.best = Math.max(r.best, r.streak); if (r.pendingFreeze) { r.savedByFreeze++; r.pendingFreeze = 0; } }
        else if (d === t) { /* сегодня ещё можно успеть */ }
        else if (r.streak > 0 && r.freezes > 0) { r.freezes--; r.frozen.add(d); r.pendingFreeze = 1; }
        else { r.streak = 0; r.pendingFreeze = 0; }
      }
    }
    return (memo = r);
  }
  function stats() {
    let total = 0, solo = 0, late = 0, full = 0;
    for (const [d, gs] of Object.entries(st.s)) {
      for (const r of Object.values(gs)) {
        if (!r) continue;
        total++; if (!r.h) solo++; if (r.at !== d) late++;
      }
      if (ORDER.every(g => gs[g] && gs[g].at === d)) full++;
    }
    return { total, solo, late, full };
  }

  function solved(gid, date, { elapsed, hints, mistakes }) {
    const before = streak().streak, t = today();
    const first = !rec(date, gid);
    if (first) { ver++; (st.s[date] = st.s[date] || {})[gid] = { at: t, t: elapsed, h: hints, m: mistakes }; save(); }
    const s = streak(), left = ORDER.filter(g => !rec(date, g));
    let html;
    if (date !== t) html = `<p class="dl-note">${date < t ? 'Пропущенный день' : 'День'} отмечен в календаре. Серию прошлые дни не продлевают, но достижения за задачи дня считаются.</p>`;
    else if (s.streak > before) html = `<div class="dl-win"><span class="dl-fire">${FLAME}</span><div><b>${n(s.streak, 'день', 'дня', 'дней')} подряд</b><small>${s.streak === 1 ? 'Серия началась! Завтра будет новая задача.' : 'Серия продлена, так держать!'}</small></div></div>`;
    else html = `<div class="dl-win"><span class="dl-fire">${FLAME}</span><div><b>${n(s.streak, 'день', 'дня', 'дней')} подряд</b><small>${left.length ? `Осталось ${n(left.length, 'задача', 'задачи', 'задач')} этого дня` : 'Обе задачи дня решены!'}</small></div></div>`;
    return { title: date === t ? 'Задача дня решена!' : `${human(date)}: решено!`, html, first };
  }

  // ----- достижения -----
  Track.addGlobal(() => {
    const s = () => stats();
    return [
      { id: 'daily-streak', group: 'daily', icon: 'flame', title: 'Огонёк', tiers: [3, 7, 30, 100], val: () => streak().best, desc: t => `Решай задачу дня ${n(t, 'день', 'дня', 'дней')} подряд` },
      { id: 'daily-count', group: 'daily', icon: 'calendar', title: 'Задачи дня', tiers: [1, 10, 50, 200], val: () => s().total, desc: t => (t === 1 ? 'Реши первую задачу дня' : `Реши ${n(t, 'задачу', 'задачи', 'задач')} дня`) },
      { id: 'daily-full', group: 'daily', icon: 'triple', title: 'Полный день', tiers: [1, 7, 30], val: () => s().full, desc: t => `Реши обе задачи дня в тот же день${t > 1 ? ` ${n(t, 'раз', 'раза', 'раз')}` : ''}` },
      { id: 'daily-solo', group: 'daily', icon: 'bulb', title: 'Ясная голова', tiers: [5, 25, 100], val: () => s().solo, desc: t => `Реши ${n(t, 'задачу', 'задачи', 'задач')} дня без подсказок` },
      { id: 'daily-late', group: 'daily', icon: 'rewind', title: 'Наверстаю', tiers: [1, 5, 20], val: () => s().late, desc: t => `Реши ${n(t, 'пропущенную задачу', 'пропущенные задачи', 'пропущенных задач')} из календаря` },
      { id: 'daily-freeze', group: 'daily', icon: 'snow', title: 'Морозоустойчивость', tiers: [1], val: () => streak().savedByFreeze, desc: () => `Заморозка спасла серию, и ты ${Profiles.G('продолжила', 'продолжил')} её` },
    ];
  });

  // ----- баннер на главной -----
  const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c4 0 7-2.8 7-6.8 0-3.7-2.6-5.7-4-9.2-1 2-2 3-3.6 3.2.2-2.4-.4-4.6-2.4-6.7-.8 4.4-5 6.8-5 12.4C4 19.2 7.6 22 12 22Z"/><path class="core" d="M12 22c-1.7 0-3-1.2-3-3 0-2 1.6-2.8 2.5-4.6.9 1.5 3.5 2.5 3.5 4.6 0 1.8-1.3 3-3 3Z"/></svg>';
  const SNOW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4l2.5 2.5L14.5 4M9.5 20l2.5-2.5 2.5 2.5"/></svg>';
  const cur = () => (typeof GAMES !== 'undefined' && typeof current !== 'undefined' ? current : 'suguru');
  let lastDay = '';
  function changed() {
    if (typeof GAMES === 'undefined') return;
    for (const k in GAMES) { const el = $('screen-' + k); if (el) el.classList.toggle('is-daily', !!dailyOf(k)); }
    renderBar();
  }
  function renderBar() {
    const bar = $('dailyBar'); if (!bar) return;
    const t = today(); lastDay = t;
    const s = streak(), playing = dailyOf(cur());
    if (playing) {
      const g = GAMES[cur()];
      bar.className = 'daily-bar in-daily';
      bar.innerHTML = `<button class="db-main" id="dbOpen"><span class="db-cal"><b>${+playing.slice(8)}</b><small>${MONTHS_GEN[+playing.slice(5, 7) - 1].slice(0, 3)}</small></span>
        <span class="db-txt"><b>${playing === t ? 'Задача дня' : 'Задача ' + human(playing)}</b><small>${g.title} · повышенная сложность</small></span></button>
        <button class="db-exit" id="dbExit">Выйти<span aria-hidden="true">×</span></button>`;
      $('dbExit').onclick = () => { const a = GAMES[cur()].app; if (a) a.leaveDaily(); };
    } else {
      const done = ORDER.filter(g => rec(t, g)).length;
      const sub = s.todayDone ? (done < ORDER.length ? `Серия продлена · решено ${done} из ${ORDER.length}` : 'Обе решены, до завтра!')
        : s.streak ? 'Реши одну из двух, продли серию' : 'Реши одну из двух и начни серию';
      bar.className = `daily-bar ${s.todayDone ? 'lit' : s.streak ? 'warn' : ''}`;
      bar.innerHTML = `<button class="db-main" id="dbOpen"><span class="db-flame">${FLAME}<b>${s.streak}</b></span>
        <span class="db-txt"><b>Задача дня</b><small>${sub}</small></span>
        <span class="db-dots">${ORDER.map(g => `<i class="${rec(t, g) ? 'on' : ''}"></i>`).join('')}</span><span class="chev" aria-hidden="true">›</span></button>`;
    }
    $('dbOpen').onclick = () => open();
    $('dbOpen').classList.toggle('pulse', !playing && !s.todayDone);
  }
  function tick() { if (today() !== lastDay) { renderBar(); } }

  // ----- окно «Задача дня» с календарём -----
  let selDay = null, month = null;
  // day: выбранный день (по умолчанию сегодня), keep: не перелистывать календарь
  function open(day, keep) {
    const t = today();
    selDay = day || t;
    if (!keep || !month) month = selDay.slice(0, 7);
    const s = streak(), x = stats();
    const card = gid => {
      const g = GAMES[gid], r = rec(selDay, gid), prog = dailyOf(gid) === selDay;
      const state = r ? `<em class="ok">✓ ${fmt(r.t)}</em>` : prog ? '<em class="go">Играю</em>' : '<em>Начать</em>';
      return `<button class="dl-card ${r ? 'done' : ''}" data-g="${gid}" ${r ? 'disabled' : ''}>
        <span class="game-ico ${gid}" aria-hidden="true"></span>
        <span class="game-txt"><b>${g.title} <i>${g.size}</i></b><small>${r ? (r.at === selDay ? 'Решено в срок' : `Решено ${human(r.at)}`) + (r.h ? ` · ${n(r.h, 'подсказка', 'подсказки', 'подсказок')}` : ' · без подсказок') : 'Повышенная сложность'}</small></span>${state}</button>`;
    };
    // календарь месяца
    const [y, m] = month.split('-').map(Number);
    const first = `${month}-01`, dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let cells = '';
    for (let k = 0; k < dow(first); k++) cells += '<span></span>';
    for (let dd = 1; dd <= dim; dd++) {
      const d = `${month}-${String(dd).padStart(2, '0')}`, gs = st.s[d] || {}, cnt = ORDER.filter(g => gs[g]).length;
      const cls = [d === t ? 'today' : '', d === selDay ? 'sel' : '', onTime(d) ? 'fire' : cnt ? 'late' : '', s.frozen.has(d) ? 'frozen' : '', cnt === ORDER.length ? 'full' : '', d > t || d < FIRST ? 'off' : ''].filter(Boolean).join(' ');
      cells += `<button class="cal-d ${cls}" data-d="${d}" ${d > t || d < FIRST ? 'disabled' : ''}><b>${dd}</b>${s.frozen.has(d) ? `<span class="cal-snow">${SNOW}</span>` : `<span class="cal-dots">${ORDER.map(g => `<i class="${gs[g] ? 'on' : ''}"></i>`).join('')}</span>`}</button>`;
    }
    const prevM = addDays(first, -1).slice(0, 7), nextM = addDays(`${month}-${dim}`, 1).slice(0, 7);
    const el = Track.panel(`
      <h2 class="dl-title">Задача дня</h2>
      <div class="dl-hero ${s.todayDone ? 'lit' : ''}" id="dlPanel">
        <span class="dl-fire big">${FLAME}</span>
        <div class="dl-hero-txt"><b>${s.streak}</b><span>${plural(s.streak, 'день', 'дня', 'дней')} подряд</span>
          <small>${s.todayDone ? 'Сегодня засчитано' : s.streak ? 'Сегодня ещё не решено' : 'Начни серию сегодня'} · лучшая ${s.best}</small></div>
        <div class="dl-freeze" title="Заморозки">${Array.from({ length: MAX_FREEZE }, (_, k) => `<span class="${k < s.freezes ? 'on' : ''}">${SNOW}</span>`).join('')}<small>${n(s.freezes, 'заморозка', 'заморозки', 'заморозок')}</small></div>
      </div>
      <div class="dl-day"><h2>${selDay === t ? 'Сегодня' : human(selDay)}</h2><small>${selDay === t ? `${human(t)} · новые через ${untilMidnight()}` : 'Прошлый день: серию не продлит, но попадёт в календарь'}</small></div>
      <div class="games">${ORDER.map(card).join('')}</div>
      <div class="cal">
        <div class="cal-head"><button class="cal-nav" id="calPrev" ${prevM < FIRST.slice(0, 7) ? 'disabled' : ''} aria-label="Предыдущий месяц">‹</button>
          <b>${MONTHS[m - 1]} ${y}</b>
          <button class="cal-nav" id="calNext" ${nextM > t.slice(0, 7) ? 'disabled' : ''} aria-label="Следующий месяц">›</button></div>
        <div class="cal-grid cal-wd">${['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map(w => `<span>${w}</span>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
        <div class="cal-legend"><span><i class="lg-fire"></i>в срок</span><span><i class="lg-late"></i>позже</span><span><i class="lg-snow">${SNOW}</i>заморозка</span></div>
      </div>
      <div class="dl-sum"><div><b>${x.total}</b><small>${plural(x.total, 'задача решена', 'задачи решено', 'задач решено')}</small></div><div><b>${x.full}</b><small>${plural(x.full, 'полный день', 'полных дня', 'полных дней')}</small></div><div><b>${x.solo}</b><small>без подсказок</small></div></div>
      <details class="dl-rules"><summary>Как считается серия</summary>
        <p>Каждый день в полночь по Москве появляются две новые задачи: Сугуру и Судоку. Они одинаковые у всех игроков и сложнее обычных.</p>
        <p>День засчитывается в серию, если в этот же день решена хотя бы одна из двух задач.</p>
        <p>Заморозка спасает серию, если пропустить день: она срабатывает сама. Одна заморозка есть сразу, ещё одна добавляется каждый понедельник, копить можно до двух.</p>
        <p>Пропущенные дни можно решить из календаря: они отмечаются и идут в достижения, но серию не восстанавливают.</p>
      </details>`, 'daily');
    el.querySelectorAll('.dl-card:not([disabled])').forEach(b => b.onclick = () => play(b.dataset.g, selDay));
    el.querySelectorAll('.cal-d:not([disabled])').forEach(b => b.onclick = () => open(b.dataset.d, true));
    $('calPrev').onclick = () => { month = prevM; open(selDay, true); };
    $('calNext').onclick = () => { month = nextM; open(selDay, true); };
  }
  function play(gid, date) {
    $('sheetRoot').innerHTML = '';
    switchTo(gid, date);
  }

  // для профиля
  function summary() { const s = streak(), x = stats(); return { streak: s.streak, best: s.best, freezes: s.freezes, total: x.total, todayDone: s.todayDone }; }

  load();
  return { today, puzzle, solved, changed, open, tick, summary, FLAME, ORDER };
})();

// ===== Список игр =====
// Код каждой игры (движок + интерфейс) лежит в отдельном файле и загружается, только когда
// игру открывают. Достижения и статистика регистрируются сразу, чтобы витрина и профиль
// знали обо всех играх ещё до их загрузки.
const GAMES = {
  suguru: { title: 'Сугуру', size: '9×9', about: 'Области с числами, одинаковые не касаются', key: 'suguru-dalya-v1', app: null },
  sudoku: { title: 'Судоку', size: '12×12', about: 'Числа 1–12 в строках, столбцах и блоках', key: 'sudoku12-dalya-v1', app: null },
  nonogram: { title: 'Нонограммы', brand: 'Ноно', size: '15–25', about: 'Японский кроссворд: закрась клетки по числам, и проступит картинка', key: 'nonogram-dalya-v1', app: null },
};

Track.register('suguru', { title: 'Сугуру', speed: [600, 360, 240] });
Track.register('sudoku', { title: 'Судоку 12×12', speed: [2100, 1380, 900] });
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
