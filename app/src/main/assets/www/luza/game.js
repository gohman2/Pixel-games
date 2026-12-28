{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = $('cv'), cx = cv.getContext('2d'), buf = document.createElement('canvas'), bx = buf.getContext('2d');
const KEY = 'nochnaya-luza-1';
let save = { best: {}, open: 0, music: true, sfx: true };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
Snd.vol.music = save.music; Snd.vol.sfx = save.sfx;

let sc = 'title', g = null, view = { k: 1, s: 1, rot: false }, clock = 0, shake = 0, img = null;
const fails = {};
const pic = (rows, c) => `<svg viewBox="0 0 ${rows[0].length} ${rows.length}">${rows.map((r, y) => [...r].map((v, x) => v === '.' ? '' : `<path fill="${v === '#' ? c : v === 'o' ? '#fff3d8' : '#12060a'}" d="M${x} ${y}h1.02v1.02h-1.02z"/>`).join('')).join('')}</svg>`;
const HEART = ['.##.##.', '#o#####', '#######', '.#####.', '..###..', '...#...'];
const STAR = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.##...##.', '.#.....#.'];
const stars = n => `<div class="st" role="img" aria-label="${__t('Звёзд:')} ${n} ${__t('из 3')}">${[1, 2, 3].map(i => pic(STAR, i <= n ? '#f0b63c' : '#5a3440')).join('')}</div>`;
const worldOf = i => WORLDS[Math.floor(i / 6)];
const par = L => L.one ? 1 : L.b.length + 1;

// ---------- экран
function resize() {
  const st = $('stage'), w = st.clientWidth, h = st.clientHeight, dpr = window.devicePixelRatio || 1;
  if (!w || !h) return;
  let vw, vh, s;
  if (sc !== 'play') { s = Math.min(w, h) / 270; vw = Math.ceil(w / s); vh = Math.ceil(h / s); view.rot = false; G.size(vw, vh); G.bgT = null; }
  else {
    // стол вписываем по его настоящим краям, чтобы он занимал весь экран
    const q = g.L.p.flat(), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs) - 17, x1 = Math.max(...xs) + 17, y0 = Math.min(...ys) - 16, y1 = Math.max(...ys) + 18;
    const side = lying.matches ? Math.max($('top').offsetWidth, $('bot').offsetWidth) * 2 : 0, tw = Math.max(x1 - x0, 350), th = Math.max(y1 - y0, 190);
    const a = Math.min((w - side) / tw, h / th), b = side ? 0 : Math.min(w / th, h / tw);
    view.rot = b > a; s = Math.max(a, b);
    vw = Math.min(1100, Math.ceil((view.rot ? h : w) / s)); vh = Math.min(1100, Math.ceil((view.rot ? w : h) / s));
    G.size(vw, vh, Math.round((vw - x0 - x1) / 2), Math.round((vh - y0 - y1) / 2));
    g.bg = drawTable(g.T, g.world);
  }
  view.s = s; view.k = Math.max(1, Math.min(4, Math.ceil(s * dpr)));
  buf.width = vw; buf.height = vh; img = bx.createImageData(vw, vh);
  cv.width = (view.rot ? vh : vw) * view.k; cv.height = (view.rot ? vw : vh) * view.k;
  cv.style.width = cv.width / view.k * s + 'px'; cv.style.height = cv.height / view.k * s + 'px';
}
const lying = matchMedia('(max-height:480px) and (orientation:landscape)');
const ro = new ResizeObserver(resize); ro.observe($('stage'));
function toWorld(e) {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / view.s, y = (e.clientY - r.top) / view.s;
  return view.rot ? { x: y - G.ox, y: G.h - x - G.oy } : { x: x - G.ox, y: y - G.oy };
}
function blit() {
  new Uint32Array(img.data.buffer).set(G.px); bx.putImageData(img, 0, 0);
  const k = view.k, q = shake > 0 && !calm ? shake : 0, sx = Math.round((Math.random() - .5) * q) * k, sy = Math.round((Math.random() - .5) * q) * k;
  cx.imageSmoothingEnabled = false;
  if (view.rot) cx.setTransform(0, k, -k, 0, G.h * k + sx, sy); else cx.setTransform(k, 0, 0, k, sx, sy);
  cx.drawImage(buf, 0, 0); cx.setTransform(1, 0, 0, 1, 0, 0);
}
const toScreen = (x, y) => view.rot ? [(G.h - y - G.oy) * view.k, (x + G.ox) * view.k] : [(x + G.ox) * view.k, (y + G.oy) * view.k];

// ---------- уровень
function show(name) {
  if (document.activeElement) document.activeElement.blur();
  sc = name;
  $('title').hidden = name !== 'title'; $('map').hidden = name !== 'map';
  $('top').hidden = $('bot').hidden = name !== 'play'; $('card').hidden = true;
  if (name !== 'play') $('tip').hidden = true;
  if (name === 'map') drawMap();
  resize();
}
function begin(i) {
  const L = LEVELS[i], T = buildTable(L), world = worldOf(i);
  g = { i, L, T, world, S: newState(T), lives: LIVES(L), max: LIVES(L), score: 0, shots: 0, combo: 0, ang: 0, pow: 0, spin: [0, 0], ph: 'aim', pots: [], pops: [], parts: [], sinks: [], hot: new Map(), acc: 0, trail: [], shown: 0 };
  dress(); aimNearest();
  document.documentElement.style.setProperty('--ui', world.ui);
  show('play'); hud(); setSpin(0, 0); setPow(0);
  Snd.music(world.floor);
  tip(L.tip + (i === 0 ? (matchMedia('(pointer: coarse)').matches ? __t(' Веди пальцем по столу, чтобы целиться.') : __t(' Мышью целься, зажми и тяни назад, отпусти.')) : ''));
}
function dress() { for (const b of g.S.balls) { b.M = mkM(); spinM(b.M, hash(b.id, 3) * 14 - 7, hash(b.id, 5) * 14 - 7, R); } }
let tipT = 0;
function tip(t) { $('tip').textContent = t; $('tip').hidden = false; clearTimeout(tipT); tipT = setTimeout(() => { $('tip').hidden = true; }, g.i ? 5000 : 9000); }
function aimNearest() {
  const c = g.S.balls[0]; let m = 1e9;
  for (const b of g.S.balls) if (b.id && b.on) { const d = Math.hypot(b.x - c.x, b.y - c.y); if (d < m) { m = d; g.ang = Math.atan2(b.y - c.y, b.x - c.x); } }
}
function hud() {
  $('hName').innerHTML = `<b>${g.i + 1}</b><span>. ${g.L.n}</span>`;
  $('hLives').innerHTML = Array.from({ length: g.max }, (_, i) => pic(HEART, i < g.lives ? '#f2542d' : '#3a0c18')).join('');
  $('hLives').setAttribute('aria-label', __t('Жизни: ') + g.lives);
  $('hShots').textContent = g.shots + '/' + par(g.L);
  const live = g.S.balls.filter(b => b.id && b.on);
  $('left').innerHTML = live.map(b => `<i class="${b.id > 8 ? 's' : ''}" style="--c:${['', '#f0b323', '#2464c8', '#d9322e', '#7a3fa8', '#f07820', '#1f8f4e', '#8f2430', '#2b2730'][b.id > 8 ? b.id - 8 : b.id]}"></i>`).join('');
  $('left').setAttribute('aria-label', __t('Осталось шаров: ') + live.length);
}
function setPow(p) { if (g) g.pow = p; $('pow').style.setProperty('--p', p * 100 + '%'); $('pow').classList.toggle('on', p > 0); $('pow').setAttribute('aria-valuenow', Math.round(p * 100)); }
function setSpin(x, y) { const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } g.spin = [x, y]; const i = $('spin').firstChild; i.style.left = 50 + x * 36 + '%'; i.style.top = 50 - y * 36 + '%'; }
function pop(x, y, t, c = '#ffe9c4', big) { g.pops.push({ x, y, t, c, big, a: 0 }); }
function burst(x, y, c, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random()); g.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c, l: .25 + Math.random() * .4 }); } }

function fire() {
  if (g.ph !== 'aim') return;
  if (g.pow < .04) { setPow(0); return; }
  g.ph = 'strike'; g.st = 0; g.shotPow = g.pow; $('tip').hidden = true;
}
const events = (type, b, v, o) => {
  if (type === 'hit') { Snd.play('hit', v, b.x); if (v > 420) { shake = Math.max(shake, 5); burst((b.x + o.x) / 2, (b.y + o.y) / 2, CREAM, 6, 90); } }
  else if (type === 'rail') Snd.play('rail', v, b.x);
  else if (type === 'bump') { Snd.play('bump', v, b.x); g.hot.set(o, .15); burst((b.x + o.x) / 2, (b.y + o.y) / 2, GOLD, 8, 120); shake = Math.max(shake, 3); if (b.id) g.score += 10; }
  else if (type === 'rock') Snd.play('rock', v, b.x);
  else if (type === 'port') { Snd.play('port', v, b.x); burst(b.x, b.y, col('#6fd8c8'), 14, 110); burst(o[0], o[1], col('#6fd8c8'), 10, 80); }
  else if (type === 'pot') {
    g.sinks.push({ b, p: b.pk, a: 0 });
    if (!b.id) { Snd.play('scratch'); pop(b.pk.x, b.pk.y, __t('Биток упал!'), '#ff8a5a'); return; }
    const left = g.S.balls.some(q => q.id && q.on && q.id !== 8);
    g.pots.push(b);
    if (g.L.eight && b.id === 8 && left) { Snd.play('miss'); pop(b.pk.x, b.pk.y, __t('Рано!'), '#ff8a5a'); g.early = b; return; }
    const m = Math.min(5, g.combo + g.pots.length), pts = 100 * m + (b.rails ? 50 : 0);
    g.score += pts; Snd.play('pot', Math.min(6, m), b.x);
    pop(b.pk.x, b.pk.y, '+' + pts, m > 2 ? '#f0b63c' : '#ffe9c4');
    if (b.rails) pop(b.pk.x, b.pk.y + 12, __t('от борта'));
    burst(b.pk.x, b.pk.y, BALLC[b.id > 8 ? b.id - 8 : b.id], 18, 100); shake = Math.max(shake, 2);
    hud();
  }
};
function free(b) { // ближайшее свободное место у стартовой точки
  for (let r = 0; r < 160; r += 4) for (let a = 0; a < 12; a++) {
    const x = b.x0 + Math.cos(a * .5236) * r, y = b.y0 + Math.sin(a * .5236) * r;
    if (signedDist(g.T.segs, x, y) < R + 1) continue;
    if (g.S.balls.some(q => q !== b && q.on && Math.hypot(q.x - x, q.y - y) < 2 * R + 1)) continue;
    if (g.T.bumpers.concat(g.T.movers.map(m => moverPos(m, g.S.t))).some(o => Math.hypot(o.x - x, o.y - y) < R + o.r + 2)) continue;
    if (g.T.pockets.some(p => Math.hypot(p.x - x, p.y - y) < (p.g || CAP) + 3)) continue;
    if (g.T.portals.flat().some(p => Math.hypot(p[0] - x, p[1] - y) < 18)) continue;
    b.x = x; b.y = y; break;
  }
  b.on = true; b.vx = b.vy = b.wx = b.wy = b.s = 0; b.port = null;
  g.sinks = g.sinks.filter(s => s.b !== b);
}
function endShot() {
  const cue = g.S.balls[0], scratch = !cue.on, n = g.pots.length - (g.early ? 1 : 0);
  const clear = !g.S.balls.some(b => b.id && b.on) && !g.early;
  let hurt = false;
  if (g.L.one) {
    if (clear && !scratch) return win();
    hurt = true;
  } else {
    if (g.early) { free(g.early); hurt = true; }
    if (scratch) { free(cue); hurt = true; }
    if (clear && !(scratch && g.lives <= 1)) { if (scratch) g.lives--; return win(); }
    if (!n) hurt = true;
    g.combo = hurt ? 0 : g.combo + n;
    if (n > 1 && !hurt) {
      const x = W / 2, y = H / 2, t = ['', '', __t('Дубль!'), __t('Триплет!')][n] || __t('Разгром!');
      g.score += 200 * (n - 1); pop(x, y, t, '#f0b63c', 1);
      if (g.lives < g.max) { g.lives++; Snd.play('life'); pop(x, y + 22, __t('+1 жизнь')); }
    }
  }
  if (hurt) {
    g.lives--; if (!scratch && !g.early) { Snd.play('miss'); pop(cue.x, cue.y - 12, g.L.one ? __t('Не все!') : __t('Мимо'), '#ff8a5a'); }
    if (g.lives <= 0) { hud(); return lose(); }
    if (g.L.one) { g.S = newState(g.T); dress(); g.score = 0; g.sinks = []; if (g.shots === 2 && g.L.hint) tip(__t('Нажми H или на имя стола, и я покажу линию удара.')); }
  }
  g.pots = []; g.early = null; g.ph = 'aim'; setPow(0); setSpin(0, 0);
  if (!g.L.one) aimNearest(); hud();
}
function hint() { if (g && g.ph === 'aim' && g.L.hint) { g.ang = g.L.hint[0]; g.ghost = g.L.hint[1]; g.hinted = 1; tip(__t('Линия выставлена. Сила: ') + Math.round(g.ghost * 100) + '%.'); setSpin(0, 0); } }
function win() {
  g.ph = 'over'; const i = g.i, p = par(g.L);
  let s = g.L.one ? (g.shots === 1 ? 3 : g.shots <= 3 ? 2 : 1) : g.shots <= p ? 3 : g.shots <= p + 3 ? 2 : 1;
  if (g.hinted) s = 1;
  const bonus = g.lives * 200; g.score += bonus;
  const old = save.best[i] || { s: 0, p: 0 }, rec = g.score > old.p;
  save.best[i] = { s: Math.max(old.s, s), p: Math.max(old.p, g.score) }; save.open = Math.max(save.open, Math.min(i + 1, LEVELS.length - 1)); store(); hud();
  Snd.play('win'); shake = 4;
  const me = g; setTimeout(() => {
    if (g !== me) return;
    const last = i === LEVELS.length - 1, all = Object.values(save.best).reduce((a, b) => a + b.p, 0);
    card(`<h2>${last ? __t('Ночь пройдена!') : g.L.one ? __t('Трюк удался!') : __t('Стол чист!')}</h2>${stars(s)}<dl><dt>${__t('Ударов')}</dt><dd>${g.shots}</dd><dt>${__t('За жизни')}</dt><dd>+${bonus}</dd><dt>${__t('Очки')}${rec && old.p ? __t(', рекорд') : ''}</dt><dd>${g.score}</dd>${last ? `<dt>${__t('Очки за всю игру')}</dt><dd>${all}</dd>` : ''}</dl><div class="col">${last ? '' : __t('<button class="big" data-a="next">Дальше</button>')}<button data-a="again">${__t('Ещё раз')}</button><button data-a="map">${__t('Столы')}</button></div>`);
    for (let q = 0; q < s; q++) setTimeout(() => Snd.play('star', q), 150 + q * 180);
  }, 1000);
}
function lose() {
  g.ph = 'over'; fails[g.i] = (fails[g.i] || 0) + 1; Snd.play('lose');
  const me = g, skip = fails[g.i] > 1 && g.i < LEVELS.length - 1;
  setTimeout(() => g === me && card(`<h2>${__t('Жизни кончились')}</h2><p>${__t('Осталось шаров:')} ${g.S.balls.filter(b => b.id && b.on).length}. ${g.L.tip}</p><div class="col"><button class="big" data-a="again">${__t('Ещё раз')}</button>${skip ? __t('<button data-a="skip">Пропустить стол</button>') : ''}<button data-a="map">${__t('Столы')}</button></div>`), 800);
}
function pause() {
  if (sc !== 'play' || g.ph === 'over') return;
  g.paused = true;
  card(`<h2>${__t('Пауза')}</h2><p>${g.L.tip}</p><div class="col"><button class="big" data-a="go">${__t('Продолжить')}</button><button data-a="again">${__t('Заново')}</button><button data-a="map">${__t('Столы')}</button><button data-a="music">${__t('Музыка:')} ${save.music ? __t('да') : __t('нет')}</button><button data-a="sfx">${__t('Звуки:')} ${save.sfx ? __t('да') : __t('нет')}</button><button data-a="help">${__t('Управление')}</button>${fsCan ? `<button data-a="full">${fsOn() ? __t('Свернуть экран') : __t('Во весь экран')}</button>` : ''}</div>`);
}
const HELP = [
  [__t('Телефон'), [[__t('Прицел'), __t('Веди пальцем по столу. Коснись точки, и кий повернётся к ней.')], [__t('Удар'), __t('Потяни полосу силы и отпусти. Передумал: верни палец в начало полосы.')], [__t('Винт'), __t('Коснись белого шара рядом с полосой: верх, низ или бок.')], [__t('Ускорить'), __t('Держи палец на столе, пока шары катятся.')], [__t('Подсказка'), __t('В трюках коснись номера или названия стола.')], [__t('Пауза'), __t('Кнопка в углу экрана.')]]],
  [__t('Компьютер'), [[__t('Прицел'), __t('Веди мышью. Точнее: стрелки ← →, с Shift совсем медленно.')], [__t('Удар'), __t('Зажми левую кнопку, оттяни назад и отпусти. Или ↑ ↓ для силы и пробел.')], [__t('Отмена'), __t('Правая кнопка мыши, пока тянешь.')], [__t('Винт'), __t('Щёлкни по белому шару внизу или жми W, A, S, D.')], [__t('Ускорить'), __t('Держи кнопку мыши или пробел, пока шары катятся.')], [__t('Клавиши'), __t('H подсказка в трюках, R заново, M музыка, Esc пауза.')]]],
];
// Полный экран: на телефоне включается сам с первой кнопкой «Играть», где браузер разрешает
const root = document.documentElement, fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsReq = root.requestFullscreen || root.webkitRequestFullscreen, fsCan = !!fsReq && (document.fullscreenEnabled || document.webkitFullscreenEnabled);
let fsAsked = false;
$('bFull').hidden = !fsCan;
function full(on) {
  if (!fsCan) return;
  try { const r = on ? fsReq.call(root, { navigationUI: 'hide' }) : (document.exitFullscreen || document.webkitExitFullscreen).call(document); r && r.catch && r.catch(() => {}); } catch (e) {}
}
for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => {
  $('bFull').textContent = fsOn() ? __t('Свернуть экран') : __t('Во весь экран');
  const b = $('box').querySelector('[data-a=full]'); if (b) b.textContent = $('bFull').textContent;
});
let helpNext = null;
function help(next) { // next — что сделать после закрытия
  helpNext = next;
  const h = matchMedia('(pointer: coarse)').matches ? HELP : [HELP[1], HELP[0]];
  card(`<h2>${__t('Управление')}</h2><div class="help">${h.map(([n, r]) => `<div><h3>${n}</h3><dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`).join('')}</div><p>${__t('Верхний винт ведёт биток вперёд после удара, нижний возвращает назад, боковой меняет отскок от борта.')}</p><button class="big" data-a="helped">${__t('Понятно')}</button>`);
  $('box').className = 'wide'; $('card').scrollTop = 0;
  save.helped = true; store();
}
function card(h) { $('box').className = ''; $('box').innerHTML = h; $('card').hidden = false; const b = $('box').querySelector('button'); b && b.focus({ preventScroll: true }); }
function toggle(k) { save[k] = !save[k]; Snd.vol[k] = save[k]; Snd.levels(); store(); }
function act(a) {
  if (a === 'go') { document.activeElement.blur(); g.paused = false; $('card').hidden = true; }
  else if (a === 'full') { fsAsked = true; full(!fsOn()); }
  else if (a === 'help') help(pause);
  else if (a === 'helped') { document.activeElement.blur(); $('card').hidden = true; const n = helpNext; helpNext = null; n && n(); }
  else if (a === 'again') begin(g.i);
  else if (a === 'next') begin(g.i + 1);
  else if (a === 'skip') { save.open = Math.max(save.open, g.i + 1); store(); begin(g.i + 1); }
  else if (a === 'map') show('map');
  else if (a === 'music' || a === 'sfx') { toggle(a); pause(); }
}
function drawMap() {
  const sum = Object.values(save.best).reduce((a, b) => a + b.s, 0);
  $('mStars').textContent = sum + __t(' из ') + LEVELS.length * 3 + __t(' звёзд');
  $('worlds').innerHTML = WORLDS.map((w, k) => `<div class="w" style="--ui:${w.ui}"><h2>${w.name}</h2><p>${w.sub}</p><div class="g">${LEVELS.slice(k * 6, k * 6 + 6).map((L, j) => {
    const i = k * 6 + j, T = buildTable(L), b = save.best[i];
    return `<button data-l="${i}" ${i > save.open ? 'disabled' : ''}><svg class="t" viewBox="8 8 464 254"><path fill="${w.felt[2]}" stroke="${w.wood[3]}" stroke-width="16" stroke-linejoin="round" fill-rule="evenodd" paint-order="stroke" d="${L.p.map(p => 'M' + p.map(q => q.map(v => v.toFixed(0))).join('L') + 'Z').join('')}"/>${T.pockets.map(p => `<circle cx="${p.x | 0}" cy="${p.y | 0}" r="${p.g ? 24 : 14}" fill="#120a0e"/>`).join('')}</svg><span>${i + 1}. ${L.n}</span>${stars(b ? b.s : 0)}</button>`;
  }).join('')}</div></div>`).join('');
}

// ---------- ввод
let drag = null, fast = false;
cv.addEventListener('contextmenu', e => { e.preventDefault(); if (drag) { drag = null; setPow(0); } });
cv.addEventListener('pointerdown', e => {
  if (sc !== 'play' || e.button) return;
  if (g.ph === 'roll') { fast = true; return; }
  if (g.ph !== 'aim' || drag) return;
  if (g.i) $('tip').hidden = true;
  const p = toWorld(e), c = g.S.balls[0]; try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  if (e.pointerType === 'mouse') { g.ang = Math.atan2(p.y - c.y, p.x - c.x); drag = { k: 'pull', id: e.pointerId, p }; }
  else drag = { k: 'aim', id: e.pointerId, p, a: Math.atan2(p.y - c.y, p.x - c.x), g: g.ang, moved: 0 };
});
cv.addEventListener('pointermove', e => {
  if (sc !== 'play' || g.ph !== 'aim' || g.paused) return;
  const p = toWorld(e), c = g.S.balls[0], a = Math.atan2(p.y - c.y, p.x - c.x);
  if (!drag) { if (e.pointerType === 'mouse' && Math.hypot(p.x - c.x, p.y - c.y) > 4) { g.ang = a; } return; }
  if (drag.id !== e.pointerId) return;
  if (drag.k === 'pull') setPow(Math.max(0, Math.min(1, ((drag.p.x - p.x) * Math.cos(g.ang) + (drag.p.y - p.y) * Math.sin(g.ang) - 3) / 85)));
  else if (drag.k === 'aim') {
    drag.moved = Math.max(drag.moved, Math.hypot(p.x - drag.p.x, p.y - drag.p.y));
    if (drag.moved > 4) { let d = a - drag.a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.hypot(p.x - c.x, p.y - c.y) > 12) g.ang += d; drag.a = a; }
  }
});
const up = e => {
  fast = false; if (!drag || drag.id !== e.pointerId || drag.k === 'pow') return;
  const d = drag; drag = null; if (sc !== 'play') return;
  if (e.type === 'pointercancel') { setPow(0); return; }
  if (d.k === 'pull') { if (g.pow < .04) { setPow(0); tip(__t('Зажми кнопку, оттяни мышь назад и отпусти.')); } else fire(); }
  else if (d.moved <= 4) g.ang = d.a;
};
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, up);
addEventListener('blur', () => { fast = false; });
const pw = $('pow'), powAt = e => { const r = pw.getBoundingClientRect(), v = r.height > r.width ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; setPow(Math.max(0, Math.min(1, v * 1.06 - .04))); };
pw.addEventListener('pointerdown', e => { if (g.ph !== 'aim' || drag) return; pw.setPointerCapture(e.pointerId); drag = { k: 'pow', id: e.pointerId }; powAt(e); });
pw.addEventListener('pointermove', e => { if (drag && drag.k === 'pow' && drag.id === e.pointerId) powAt(e); });
pw.addEventListener('pointerup', e => { if (drag && drag.k === 'pow' && drag.id === e.pointerId) { drag = null; fire(); } });
pw.addEventListener('pointercancel', () => { if (drag && drag.k === 'pow') { drag = null; setPow(0); } });
const sp = $('spin'), spAt = e => { const r = sp.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width * .36), y = -(e.clientY - r.top - r.height / 2) / (r.height * .36); if (Math.hypot(x, y) < .22) x = y = 0; setSpin(x, y); };
let sd = false;
sp.addEventListener('pointerdown', e => { sd = true; sp.setPointerCapture(e.pointerId); spAt(e); });
sp.addEventListener('pointermove', e => { if (sd) spAt(e); });
for (const t of ['pointerup', 'pointercancel']) sp.addEventListener(t, () => { sd = false; });
const keys = {};
addEventListener('keydown', e => {
  Snd.init();
  if (e.code === 'KeyM' && !e.repeat) { toggle('music'); return; }
  if (helpNext !== null || $('box').className === 'wide' && !$('card').hidden) { if (e.code === 'Escape') act('helped'); return; }
  if (sc !== 'play') { if (sc === 'map' && e.code === 'Escape') show('title'); return; }
  if (!$('card').hidden) { if (e.code === 'Escape' && g.paused) act('go'); return; }
  if (e.target.tagName === 'BUTTON' && e.target.offsetParent && (e.code === 'Space' || e.code === 'Enter')) return;
  if (/^Arrow|^Space$/.test(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') pause();
  else if (e.code === 'KeyR') begin(g.i);
  else if (e.code === 'KeyH') hint();
  else if (e.code === 'Space' && g.ph === 'aim') { if (g.pow < .04) setPow(.5); fire(); }
  else if (/Key[WASD]/.test(e.code)) { const [x, y] = g.spin, q = .34; setSpin(x + (e.code === 'KeyD' ? q : e.code === 'KeyA' ? -q : 0), y + (e.code === 'KeyW' ? q : e.code === 'KeyS' ? -q : 0)); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('pointerdown', () => Snd.init(), true);
addEventListener('pointerup', () => Snd.init(), true);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (e.target.closest('#hName')) hint(); if (!b) return;
  Snd.init(); if (!b.dataset.a || !/music|sfx/.test(b.dataset.a)) Snd.play('ui');
  if (!fsAsked && (b.id === 'bPlay' || b.dataset.l) && matchMedia('(pointer: coarse)').matches) { fsAsked = true; full(true); }
  if (b.id === 'bPlay') save.helped ? begin(save.open) : help(() => begin(save.open)); else if (b.id === 'bHelp') help(null); else if (b.id === 'bMap') show('map'); else if (b.id === 'bBack') show('title'); else if (b.id === 'bPause') { b.blur(); pause(); }
  else if (b.dataset.a) act(b.dataset.a); else if (b.dataset.l) begin(+b.dataset.l);
});

// ---------- кадр
function update(dt) {
  for (const p of g.pops) p.a += dt; g.pops = g.pops.filter(p => p.a < 1.3);
  for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; p.l -= dt; } g.parts = g.parts.filter(p => p.l > 0);
  for (const s of g.sinks) s.a += dt; g.sinks = g.sinks.filter(s => s.a < .3);
  for (const [o, t] of g.hot) t > dt ? g.hot.set(o, t - dt) : g.hot.delete(o);
  shake = Math.max(0, shake - dt * 18);
  if (g.shown < g.score) { g.shown = Math.min(g.score, g.shown + Math.ceil((g.score - g.shown) * .15)); $('hScore').textContent = g.shown; } else if (g.shown > g.score) { g.shown = g.score; $('hScore').textContent = g.shown; }
  if (g.ph === 'aim') {
    const f = (keys.ShiftLeft || keys.ShiftRight ? .12 : .9) * dt;
    if (keys.ArrowLeft) g.ang -= f; if (keys.ArrowRight) g.ang += f;
    if (keys.ArrowUp) setPow(Math.min(1, g.pow + dt * .7)); if (keys.ArrowDown) setPow(Math.max(0, g.pow - dt * .7));
  } else if (g.ph === 'strike') {
    g.st += dt;
    if (g.st > .07) {
      const c = g.S.balls[0]; Snd.play('cue', g.shotPow); strike(g.S, g.ang, g.shotPow, g.spin[0], g.spin[1]);
      burst(c.x - Math.cos(g.ang) * R, c.y - Math.sin(g.ang) * R, col('#7ec4e0'), 8, 50);
      g.shots++; g.pots = []; g.early = null; g.ghost = 0; g.ph = 'roll'; g.acc = 0; g.after = 0; hud(); setPow(0);
    }
  }
  if (g.ph === 'roll') {
    let sp = fast || keys.Space ? 3 : 1;
    // замедление, когда последний шар подкатывается к лузе
    const live = g.S.balls.filter(b => b.id && b.on);
    if (live.length === 1 && sp === 1 && !calm) { const b = live[0]; for (const p of g.T.pockets) { const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy); if (d < 42 && b.vx * dx + b.vy * dy > 25 * d) sp = .35; } }
    g.acc += dt * sp;
    let mov = true;
    while (g.acc >= DT && mov) { g.acc -= DT; mov = step(g.T, g.S, events); for (const b of g.S.balls) if (b.on) spinM(b.M, (b.wx) * DT, (b.wy) * DT, R); }
    const c = g.S.balls[0]; if (c.on && Math.hypot(c.vx, c.vy) > 260) g.trail.push([c.x, c.y]);
    if (g.trail.length > 7 || !mov || Math.hypot(c.vx, c.vy) <= 260) g.trail.shift();
    if (!mov) { g.after += dt; if (g.after > .25) { g.trail = []; endShot(); } }
  }
}
function draw() {
  G.px.set(g.bg);
  const T = g.T, S = g.S, t = clock;
  for (const z of T.boosts) drawBoost(z, calm ? 0 : t);
  for (const p of T.pockets) if (p.g) drawHole(p, calm ? 0 : t);
  T.portals.forEach((q, i) => q.forEach(e => drawPortal(e, calm ? 0 : t, col(i ? '#f0b63c' : '#4fd0c0'))));
  const c = S.balls[0], mv = T.movers.map(m => moverPos(m, S.t));
  if (g.ph === 'aim' && c.on) {
    const h = trace(T, S, g.ang), dx = Math.cos(g.ang), dy = Math.sin(g.ang), dark = g.world.floor === 'snow', lc = dark ? col('#1d3557') : CREAM;
    const dot = (x, y, i) => { if ((i + (calm ? 0 : Math.floor(t * 12))) % 6 < 3) { G.dim(x + 1, y + 1, .7); G.set(x, y, lc); } };
    G.line(c.x + dx * 9, c.y + dy * 9, h.x, h.y, dot);
    if (h.k !== 'pocket' && h.k !== 'none') for (let a = 0; a < 44; a++) G.set(h.x + Math.cos(a / 7) * R, h.y + Math.sin(a / 7) * R, lc);
    if (h.k === 'ball') {
      const cs = dx * h.nx + dy * h.ny, L = 12 + 44 * cs, ox = dx - h.nx * cs, oy = dy - h.ny * cs;
      G.line(h.b.x + h.nx * 9, h.b.y + h.ny * 9, h.b.x + h.nx * (9 + L), h.b.y + h.ny * (9 + L), (x, y) => { G.dim(x + 1, y + 1, .6); G.set(x, y, dark ? SPOT : GOLD); });
      if (Math.hypot(ox, oy) > .15) G.line(h.x + ox * 9, h.y + oy * 9, h.x + ox * 36, h.y + oy * 36, (x, y, i) => i % 3 || G.set(x, y, lc));
    } else if (h.k === 'wall' || h.k === 'round') { const d = 2 * (dx * h.nx + dy * h.ny), rx = dx - d * h.nx, ry = dy - d * h.ny; G.line(h.x + rx * 9, h.y + ry * 9, h.x + rx * 46, h.y + ry * 46, dot); }
  }
  g.trail.forEach((p, i) => G.disc(p[0], p[1], 1.5 + i * .6, (a, b, d, x, y) => (x + y) & 1 ? undefined : CREAM));
  for (const s of g.sinks) { const k = s.a / .3, b = s.b; G.ball(b.x + (s.p.x - b.x) * Math.min(1, k * 2), b.y + (s.p.y - b.y) * Math.min(1, k * 2), R * (1 - k * .7), b.id, b.M); }
  for (const b of S.balls) if (b.on) G.shadow(b.x + 3, b.y + 4, R);
  for (const o of T.bumpers) drawBumper(o, g.hot.has(o));
  for (const o of mv) drawRock(o);
  for (const b of S.balls) if (b.on) G.ball(b.x, b.y, R, b.id, b.M);
  if (c.on && (g.ph === 'aim' || g.ph === 'strike')) {
    const base = g.ph === 'strike' ? g.shotPow : g.pow, pull = 10 + base * 46 + (g.ph === 'aim' && !base && !calm ? Math.sin(t * 3) * 1.5 : 0);
    drawCue(c, g.ang, g.ph === 'strike' ? 8 + (pull - 8) * (1 - Math.min(1, g.st / .07)) : pull);
  }
  for (const p of g.parts) G.set(p.x, p.y, p.c), G.set(p.x + 1, p.y, p.c);
  blit();
  cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'miter';
  for (const p of g.pops) {
    const k = view.k, z = (p.big ? 18 : 8) * k; cx.font = z + 'px "Press Start 2P",monospace';
    let [x, y] = toScreen(p.x, p.y); y -= Math.round(Math.min(1, p.a * 2) * 14) * k;
    const w = cx.measureText(p.t).width / 2 + 4 * k; x = Math.max(w, Math.min(cv.width - w, x)); y = Math.max(z, y);
    if (p.a > 1 && Math.floor(p.a * 20) & 1) continue;
    cx.fillStyle = '#12060a'; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 2], [0, 2]]) cx.fillText(p.t, x + a * k, y + b * k);
    cx.fillStyle = p.c; cx.fillText(p.t, x, y);
  }
}
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now;
  if (document.hidden || !img) return;
  if (sc === 'title') { clock += dt; titleScene(calm ? 1 : clock, G.w, G.h); blit(); }
  else if (sc === 'play') { if (!g.paused) { clock += dt; update(dt); } if (g.bg) draw(); }
}
Snd.music('bar');
const hot = window.claude && window.claude.hot;
const boot = d => { show('title'); if (d && d.sc === 'play' && LEVELS[d.i]) begin(d.i); requestAnimationFrame(frame); };
if (hot && hot.snapshot) hot.snapshot(() => ({ sc, i: g ? g.i : 0 }));
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
window.LUZA = { begin, get g() { return g; }, fire, setPow, show, save, win };
}
