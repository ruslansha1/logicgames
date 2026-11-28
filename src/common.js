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
