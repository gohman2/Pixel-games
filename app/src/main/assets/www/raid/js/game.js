'use strict';
// ===== «Огненный рейд»: игровая логика =====
const cv = document.getElementById('scr'), ctx = cv.getContext('2d');
const buf = newCanvas(W, H), g = buf.getContext('2d');
let K = 2;
const GRAV = 0.24, MAXF = 5.2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), sgn = v => v < 0 ? -1 : 1, lerp = (a, b, t) => a + (b - a) * t;
function mkRng(seed) { let s = (seed * 2654435761) >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const pick = (r, arr) => arr[(r() * arr.length) | 0];
function norm(x, y) { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; }

// ----- сохранение -----
const SAVE_KEY = 'ognenny-reid-v1';
const save = { max: 0, hi: 0, hero: 0, sound: 1, diff: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { }
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }

// ----- ввод -----
const NAMES = ['l', 'r', 'u', 'd', 'a', 'b', 's', 'p'];
const IN = {}, PR = {}, PREV = {}, KEYS = {}, TOUCH = {};
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyZ: 'a', KeyJ: 'a', KeyX: 'b', KeyK: 'b', Space: 'b', Enter: 's', Escape: 'p', KeyP: 'p' };
let TAP = null;
function pollInput() { for (const k of NAMES) { const v = !!(KEYS[k] || TOUCH[k]); PR[k] = v && !PREV[k]; IN[k] = v; PREV[k] = v; } }
function anyConfirm() { return PR.a || PR.s || PR.b; }

// ----- данные -----
const HEROES = [
  { key: 'nik', name: __t('НИКИТА'), spd: 1.45, jump: 5.25, dmg: 1.3, rate: 1, desc: [__t('МЕТКИЙ СТРЕЛОК'), __t('ВЫСТРЕЛ СИЛЬНЕЕ')] },
  { key: 'vera', name: __t('ВЕРА'), spd: 1.6, jump: 5.6, dmg: 1, rate: 0.85, desc: [__t('ЛОВКАЯ И БЫСТРАЯ'), __t('ПРЫГАЕТ ВЫШЕ')] }
];
const DIFF = [
  { name: __t('ЛЕГКО'), hp: 3, lives: 4, cont: 99, shot: 0.8, fire: 1.35, boss: 0.8, keep: 1 },
  { name: __t('ТРУДНО'), hp: 1, lives: 3, cont: 3, shot: 1.05, fire: 0.9, boss: 1.15, keep: 0 }
];
const WEAP = {
  N: { cd: 10, max: 4, spd: 4.6, dmg: 1, sfx: 'gun' },
  P: { cd: 5, max: 10, spd: 5.2, dmg: 1, sfx: 'mgun' },
  V: { cd: 15, max: 20, spd: 4.2, dmg: 1, sfx: 'spread' },
  L: { cd: 20, max: 2, spd: 7, dmg: 3, sfx: 'laser' },
  F: { cd: 13, max: 6, spd: 3.4, dmg: 2, sfx: 'fire' }
};
const SCORE = { run: 100, gun: 200, drone: 300, hop: 200, mortar: 300, turret: 500, hatch: 800, crate: 200, pod: 500, mouth: 800, larva: 50, gift: 100, rock: 50 };
const HP = { run: 1, gun: 2, drone: 1, hop: 2, mortar: 3, turret: 8, hatch: 12, crate: 3, pod: 6, mouth: 12, larva: 1, gift: 1, rock: 1 };

// ===== Карта уровня =====
function mkMap(cols, rows) { return { cols, rows, t: new Uint8Array(cols * rows), sp: [], bossX: 0 }; }
function tset(M, x, y, v) { if (x >= 0 && x < M.cols && y >= 0 && y < M.rows) M.t[y * M.cols + x] = v; }
function tget(M, x, y) { if (x < 0 || x >= M.cols) return 4; if (y < 0 || y >= M.rows) return 0; return M.t[y * M.cols + x]; }
function gnd(M, x0, x1, top, v = 1) { for (let x = x0; x <= x1; x++) for (let y = top; y < M.rows; y++) tset(M, x, y, v); }
function plat(M, x0, x1, y) { for (let x = x0; x <= x1; x++) tset(M, x, y, 2); }
function blk(M, x0, y0, x1, y1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tset(M, x, y, 4); }
function SP(M, type, x, y, o) { M.sp.push(Object.assign({ type, x, y }, o || {})); }
const solidT = v => v === 1 || v === 3 || v === 4;

// Горизонтальный уровень собирается из кусочков по «семени»
function genH(d) {
  const R = mkRng(d.seed), M = mkMap(d.cols, 12);
  let x = 0, gh = 9, gi = 0, giftNext = 16;
  const flat = n => { gnd(M, x, x + n - 1, gh); x += n; };
  const foe = (tx, row) => { const t = pick(R, d.foes); if (t === 'turret') { blk(M, tx - 1, row - 1, tx, row - 1); SP(M, t, tx, row - 1); } else SP(M, t, tx, row); };
  if (d.ceil) blk(M, 0, 0, d.cols - 1, 1);
  flat(14);
  while (x < d.cols - 34) {
    const c = pick(R, d.chunks);
    if (c === 'flat') { const n = 6 + (R() * 6 | 0); flat(n); if (R() < 0.7) foe(x - 2, gh); }
    else if (c === 'gap') {
      const n = 2 + (R() * 2 | 0);
      if (d.haz) { for (let i = 0; i < n; i++) gnd(M, x + i, x + i, Math.max(gh + 1, d.hazRow), 3); }
      x += n; flat(4);
    } else if (c === 'step') {
      gh = clamp(gh + (R() < 0.5 ? -1 : 1) * (1 + (R() * 2 | 0)), 6, 9); flat(5 + (R() * 3 | 0)); if (R() < 0.5) foe(x - 2, gh);
    } else if (c === 'plats') {
      const py = gh - 2; plat(M, x + 2, x + 4, py);
      if (d.haz) for (let i = 0; i < 7; i++) gnd(M, x + i, x + i, Math.max(gh + 1, d.hazRow), 3);
      x += 7; flat(4);
    } else if (c === 'bunker') {
      flat(9); blk(M, x - 6, gh - 2, x - 4, gh - 1); SP(M, 'turret', x - 5, gh - 2); if (R() < 0.5) foe(x - 1, gh);
    } else if (c === 'upper') {
      flat(11); plat(M, x - 9, x - 3, gh - 4); SP(M, R() < 0.5 ? 'gun' : (d.foes.includes('mortar') ? 'mortar' : 'gun'), x - 5, gh - 4);
    } else if (c === 'hatch') { flat(9); SP(M, d.th === 'alien' ? 'mouth' : 'hatch', x - 4, gh); }
    else if (c === 'crate') { flat(7); SP(M, 'crate', x - 4, gh, { item: pick(R, d.gifts) }); }
    else if (c === 'spikes' && !d.haz) { flat(3); gnd(M, x, x + 1, gh, 3); x += 2; flat(4); }
    else if (c === 'rocks') { flat(10); SP(M, 'rock', x - 7, 2); SP(M, 'rock', x - 3, 2); }
    else if (c === 'pods') { flat(8); SP(M, 'pod', x - 4, gh); }
    else flat(5);
    if (x >= giftNext && x < d.cols - 50) { SP(M, 'gift', x, 0, { item: d.gifts[gi++ % d.gifts.length] }); giftNext += 22 + (R() * 10 | 0); }
  }
  gh = 9; M.bossX = x; gnd(M, x, d.cols - 1, gh);
  for (let cx = d.cols - 22; cx < d.cols; cx++) for (let y = d.ceil ? 2 : 0; y < M.rows; y++) tset(M, cx, y, y >= gh ? 1 : 0);
  M.sp = M.sp.filter(s => s.type === 'gift' || s.x < d.cols - 23);
  if (d.arena) d.arena(M, d.cols - 20);
  return M;
}
// Вертикальный уровень: ледяной водопад, лезем вверх
function genV(d) {
  const R = mkRng(d.seed), rows = d.rows, M = mkMap(20, rows);
  blk(M, 0, 0, 0, rows - 1); blk(M, 19, 0, 19, rows - 1);
  gnd(M, 1, 18, rows - 2);
  let px = 7, gi = 0, pc = 0;
  for (let r = rows - 5; r >= 13; r -= 3) {
    const len = 5 + (R() * 4 | 0);
    let nx = clamp(px + (R() < 0.5 ? -1 : 1) * (3 + (R() * 4 | 0)), 1, 18 - len);
    plat(M, nx, nx + len - 1, r);
    if (R() < 0.45) { const ox = nx + len + 3 < 16 ? nx + len + 3 : nx - 7; if (ox >= 1) plat(M, ox, ox + 3, r); }
    const k = R();
    if (k < 0.3) SP(M, 'gun', nx + (len >> 1), r);
    else if (k < 0.48) { const side = nx > 8 ? 1 : 18; blk(M, side, r - 1, side + (side === 1 ? 1 : -1), r - 1); SP(M, 'turret', side === 1 ? 1.5 : 17.5, r - 1); }
    if (++pc % 5 === 0) SP(M, 'gift', 0, r - 6, { item: d.gifts[gi++ % d.gifts.length] });
    px = nx;
  }
  plat(M, 1, 18, 10); plat(M, 2, 5, 7); plat(M, 14, 17, 7);
  M.bossX = 0;
  return M;
}
// Поезд: вагоны с промежутками
function genTrain(d) {
  const R = mkRng(d.seed), M = mkMap(d.cols, 12);
  let x = 0, gi = 0, giftNext = 18;
  const car = n => { gnd(M, x, x + n - 1, 8); for (let y = 10; y < 12; y++) for (let i = 0; i < n; i++) tset(M, x + i, y, 0); x += n; };
  car(16); x += 2;
  while (x < d.cols - 34) {
    const n = 10 + (R() * 7 | 0);
    if (R() < 0.3) { const s = x; car(n); blk(M, s + 2, 6, s + n - 3, 7); if (R() < 0.6) SP(M, 'gun', s + (n >> 1), 6); }
    else { car(n); const k = R(); if (k < 0.4) SP(M, 'gun', x - 3, 8); else if (k < 0.65) SP(M, 'mortar', x - 3, 8); else if (k < 0.8) { blk(M, x - 5, 7, x - 4, 7); SP(M, 'turret', x - 4.5, 7); } }
    if (x >= giftNext && x < d.cols - 50) { SP(M, 'gift', x, 0, { item: d.gifts[gi++ % d.gifts.length] }); giftNext += 24 + (R() * 8 | 0); }
    x += 2;
  }
  M.bossX = x; car(d.cols - x);
  return M;
}

const LV = [
  { name: __t('ЗИМНИЙ ЛЕС'), th: 'forest', mode: 'h', song: 'l1', boss: 'walker', runEvery: 170, droneEvery: 0,
    text: __t('Снежные роботы стерегут лесную дорогу.'),
    gen: () => genH({ seed: 101, cols: 250, th: 'forest', chunks: ['flat', 'flat', 'gap', 'step', 'plats', 'bunker', 'upper', 'spikes', 'crate'], foes: ['gun', 'gun', 'mortar', 'turret'], gifts: ['V', 'P', 'H', 'L', 'S', 'F', 'B'] }) },
  { name: __t('ЛЕДЯНОЙ ВОДОПАД'), th: 'falls', mode: 'v', song: 'l2', boss: 'crab', runEvery: 0, droneEvery: 260, rockEvery: 200,
    text: __t('Карабкайся вверх по ледяным уступам!'),
    gen: () => genV({ seed: 202, rows: 129, gifts: ['V', 'H', 'L', 'P', 'F', 'S'] }) },
  { name: __t('ЗАВОД РОБОТОВ'), th: 'factory', mode: 'h', song: 'l3', boss: 'tank', runEvery: 130, droneEvery: 420,
    text: __t('Здесь железяки собирают новых солдат.'),
    gen: () => genH({ seed: 303, cols: 260, th: 'factory', haz: 1, hazRow: 11, chunks: ['flat', 'gap', 'step', 'plats', 'bunker', 'upper', 'hatch', 'hatch', 'crate'], foes: ['gun', 'gun', 'mortar', 'turret'], gifts: ['P', 'V', 'H', 'F', 'B', 'L', 'S'] }) },
  { name: __t('ПОЕЗД С ЁЛКАМИ'), th: 'train', mode: 'auto', song: 'l4', boss: 'ship', runEvery: 150, droneEvery: 200,
    text: __t('Догони поезд, который увозит ёлки!'),
    gen: () => genTrain({ seed: 404, cols: 240, gifts: ['V', 'H', 'L', 'F', 'P', 'S'] }) },
  { name: __t('ЛАВОВЫЕ ПЕЩЕРЫ'), th: 'lava', mode: 'h', song: 'l5', boss: 'worm', runEvery: 160, droneEvery: 0,
    text: __t('Осторожно, не наступай в лаву!'),
    gen: () => genH({ seed: 505, cols: 260, th: 'lava', haz: 1, hazRow: 10, ceil: 1, chunks: ['flat', 'gap', 'gap', 'step', 'plats', 'rocks', 'rocks', 'upper', 'pods', 'crate'], foes: ['gun', 'hop', 'hop', 'turret'], gifts: ['V', 'H', 'L', 'P', 'F', 'S', 'B'],
      arena: (M, a) => { gnd(M, a + 6, a + 13, 10, 3); for (let x = a + 6; x <= a + 13; x++) tset(M, x, 9, 0); plat(M, a + 8, a + 11, 7); } }) },
  { name: __t('КОРАБЛЬ ПРИШЕЛЬЦЕВ'), th: 'alien', mode: 'h', song: 'l6', boss: 'king', runEvery: 140, droneEvery: 300,
    text: __t('Последний бой с Королём Железяк!'),
    gen: () => genH({ seed: 606, cols: 270, th: 'alien', haz: 1, hazRow: 10, chunks: ['flat', 'gap', 'step', 'plats', 'pods', 'hatch', 'upper', 'bunker', 'crate'], foes: ['gun', 'hop', 'pod', 'turret'], gifts: ['V', 'L', 'H', 'F', 'P', 'S', 'B'] }) }
];

// ===== Состояние =====
const G = { scene: 'title', t: 0, st: 0, menu: 0, sel: 0, lvl: 0, score: 0, lives: 3, cont: 3, nextLife: 30000,
  p: null, en: [], ps: [], es: [], picks: [], fx: [], pops: [], boss: null, cam: { x: 0, y: 0 }, M: null, L: null,
  lock: false, shake: 0, flash: 0, paused: false, items: [], banner: '', bannerT: 0, endT: 0, musicName: '', god: false, snow: [], runT: 0, droneT: 0, rockT: 0, bgOff: 0 };
for (let i = 0; i < 60; i++) G.snow.push({ x: Math.random() * W, y: Math.random() * H, s: 0.4 + Math.random() * 0.9 });
const DF = () => DIFF[save.diff] || DIFF[0];
function setMusic(n) { G.musicName = n; AU.music(n); }
function scene(s) { G.scene = s; G.st = 0; G.menu = 0; }

function newPlayer(x, y, wpn) {
  return { x, y, vx: 0, vy: 0, w: 8, h: 22, face: 1, onG: false, tuck: false, prone: false, ax: 1, ay: 0, fcd: 0, wpn: wpn || 'N', hp: DF().hp, inv: 150, shield: 0, drop: 0, dead: false, deadT: 0, anim: 0, safe: null };
}
function startGame(lvl) { G.lvl = lvl; G.score = 0; G.lives = DF().lives - 1; G.cont = DF().cont; G.nextLife = 30000; G.keepW = 'N'; scene('card'); AU.stop(); G.musicName = ''; AU.sfx('start'); }
function startLevel() {
  const L = LV[G.lvl]; G.L = L; G.M = L.gen(); const M = G.M;
  G.en = []; G.ps = []; G.es = []; G.picks = []; G.fx = []; G.pops = []; G.boss = null; G.lock = false; G.endT = 0; G.paused = false;
  G.runT = 60; G.droneT = 200; G.rockT = 120; G.shake = 0; G.flash = 0;
  if (L.mode === 'v') { G.cam.x = 0; G.cam.y = M.rows * TS - H; G.p = newPlayer(160, (M.rows - 2) * TS, G.keepW); }
  else { G.cam.x = 0; G.cam.y = M.rows * TS - H; G.p = newPlayer(48, 9 * TS - 40, G.keepW); if (L.mode === 'auto') G.p.y = 8 * TS - 30; }
  G.p.inv = 90;
  save.max = Math.max(save.max, G.lvl); store();
  scene('play'); setMusic(L.song);
  G.banner = __t('ВПЕРЁД!'); G.bannerT = 90;
}

// ===== Физика =====
function tileAtPx(x, y) { return tget(G.M, Math.floor(x / TS), Math.floor(y / TS)); }
function moveEnt(e) {
  const M = G.M, hw = e.w / 2;
  e.x += e.vx; e.hitWall = 0;
  const ys = [e.y - e.h + 2, e.y - e.h / 2, e.y - 2];
  if (e.vx > 0) { const xr = e.x + hw; for (const yy of ys) if (solidT(tileAtPx(xr, yy))) { e.x = Math.floor(xr / TS) * TS - hw - 0.01; e.hitWall = 1; break; } }
  else if (e.vx < 0) { const xl = e.x - hw; for (const yy of ys) if (solidT(tileAtPx(xl, yy))) { e.x = (Math.floor(xl / TS) + 1) * TS + hw + 0.01; e.hitWall = -1; break; } }
  const prev = e.y;
  e.vy = Math.min(e.vy + GRAV, MAXF); e.y += e.vy; e.onG = false; e.onPlat = false; e.onHaz = false;
  const xs = [e.x - hw + 1, e.x, e.x + hw - 1];
  if (e.vy >= 0) {
    for (const xx of xs) {
      const ty = Math.floor(e.y / TS), tv = tget(M, Math.floor(xx / TS), ty), top = ty * TS;
      if (solidT(tv) || (tv === 2 && prev <= top + 0.5 && !(e.drop > 0))) { e.y = top; e.vy = 0; e.onG = true; if (tv === 2) e.onPlat = true; if (tv === 3) e.onHaz = true; break; }
    }
  } else {
    const yt = e.y - e.h;
    for (const xx of xs) if (solidT(tget(M, Math.floor(xx / TS), Math.floor(yt / TS)))) { e.y = (Math.floor(yt / TS) + 1) * TS + e.h; e.vy = 0; break; }
  }
}
function groundBelow(x, fromY) { // поверхность под точкой
  const M = G.M, tx = Math.floor(x / TS);
  for (let ty = Math.max(0, Math.floor(fromY / TS)); ty < M.rows; ty++) { const v = tget(M, tx, ty); if ((solidT(v) && v !== 3) || v === 2) { if (!solidT(tget(M, tx, ty - 1))) return ty * TS; } if (v === 3) return null; }
  return null;
}
const overlap = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
function pBox() { const p = G.p; const h = p.prone ? 9 : p.tuck ? 14 : 20; return { x: p.x - 4, y: p.y - h, w: 8, h }; }
function onScreen(x, y, m) { m = m || 0; return x > G.cam.x - m && x < G.cam.x + W + m && y > G.cam.y - m && y < G.cam.y + H + m; }

// ===== Эффекты и очки =====
function fx(t, x, y, o) { G.fx.push(Object.assign({ t, x, y, age: 0, life: 14, vx: 0, vy: 0 }, o || {})); }
function boom(x, y, big) {
  fx('boom', x, y, { life: big ? 26 : 16, r: big ? 18 : 10 });
  for (let i = 0; i < (big ? 8 : 4); i++) fx('spark', x, y, { life: 20 + Math.random() * 10, vx: rnd(-2.2, 2.2), vy: rnd(-3, 0.5), c: pick(Math.random, [C.y, C.or, C.w, C.r]) });
}
function pop(txt, x, y, col) { G.pops.push({ txt, x, y, age: 0, col: col || C.w }); }
function addScore(n) {
  G.score += n;
  if (G.score >= G.nextLife) { G.nextLife += 30000; G.lives++; AU.sfx('1up'); pop(__t('+1 ЖИЗНЬ'), G.p.x, G.p.y - 30, C.gn2); }
  if (G.score > save.hi) save.hi = G.score;
}

// ===== Игрок =====
function hurtP() {
  const p = G.p; if (!p || p.dead || p.inv > 0 || p.shield > 0 || G.god) return;
  p.hp--; G.shake = 6;
  if (p.hp <= 0) killP(false);
  else { p.inv = 100; AU.sfx('hurt'); }
}
function killP(pit) {
  const p = G.p; if (p.dead) return;
  if (G.god && !pit) return;
  p.dead = true; p.deadT = 0; p.pit = pit; p.vy = pit ? 0 : -4; p.vx = pit ? 0 : -p.face * 1.2; p.tuck = false; p.prone = false;
  AU.sfx('die'); G.shake = 8;
}
function afterDeath() {
  const keep = DF().keep ? G.p.wpn : 'N';
  if (G.lives <= 0) { gameOver(); return; }
  G.lives--;
  const s = findSpawn();
  G.p = newPlayer(s.x, s.y, keep);
}
function findSpawn() {
  const p = G.p, cam = G.cam;
  if (p.safe && onScreen(p.safe.x, p.safe.y - 10, -12)) return { x: p.safe.x, y: Math.max(cam.y + 30, p.safe.y - 50) };
  const order = [];
  for (let x = cam.x + 40; x < cam.x + W - 30; x += 12) order.push(x);
  for (const x of order) {
    const gy = groundBelow(x, cam.y + 24);
    if (gy != null && gy < cam.y + H - 8) return { x, y: Math.max(cam.y + 30, gy - 50) };
  }
  return { x: cam.x + 60, y: cam.y + 30 };
}
function updPlayer() {
  const p = G.p;
  if (p.dead) {
    p.deadT++;
    if (!p.pit) { p.h = 6; moveEnt(p); p.vx *= 0.95; }
    if (p.deadT > 75) afterDeath();
    return;
  }
  if (p.inv > 0) p.inv--; if (p.shield > 0) p.shield--; if (p.fcd > 0) p.fcd--; if (p.drop > 0) p.drop--;
  const mx = (IN.r ? 1 : 0) - (IN.l ? 1 : 0);
  p.prone = p.onG && IN.d && !mx;
  if (mx) p.face = mx;
  p.vx = p.prone ? 0 : mx * G.H.spd;
  if (PR.b && p.onG) {
    if (IN.d && p.onPlat) { p.drop = 14; p.y += 3; p.onG = false; }
    else { p.vy = -G.H.jump; p.onG = false; p.tuck = true; AU.sfx('jump'); }
  }
  p.h = p.prone ? 10 : p.tuck ? 14 : 22;
  moveEnt(p);
  if (p.onG) { if (p.tuck) p.tuck = false; }
  let ax = mx, ay = IN.u ? -1 : (IN.d && (!p.onG || mx)) ? 1 : 0;
  if (!ax && !ay) ax = p.face;
  if (p.prone) { ax = p.face; ay = 0; }
  p.ax = ax; p.ay = ay;
  if (IN.a && p.fcd <= 0) fire(p);
  // рамки экрана
  const L = G.L;
  if (p.x < G.cam.x + 6) {
    p.x = G.cam.x + 6;
    if (solidT(tileAtPx(p.x, p.y - 4))) { const gy = groundBelow(p.x, G.cam.y); if (gy != null) { p.y = gy; p.vy = 0; } }
  }
  if (p.x > G.cam.x + W - 6) p.x = G.cam.x + W - 6;
  if (p.y < G.cam.y + 8 && p.vy < 0 && L.mode !== 'v') { p.vy = 0; }
  if (p.onHaz) { hurtP(); if (!p.dead) { p.vy = -6.6; p.onG = false; p.tuck = true; } }
  if (p.y > G.M.rows * TS + 24 || (L.mode === 'v' && p.y > G.cam.y + H + 20)) { if (G.god) { const s = findSpawn(); p.x = s.x; p.y = s.y; p.vy = 0; } else killP(true); }
  if (p.onG && !p.onHaz && !p.onPlatEdge) p.safe = { x: p.x, y: p.y };
  if (p.onG && p.vx) p.anim++;
  // подбор
  const b = pBox();
  for (const k of G.picks) if (!k.dead && overlap(b.x - 4, b.y - 4, b.w + 8, b.h + 8, k.x - 8, k.y - 14, 16, 14)) collect(k);
}
function collect(k) {
  k.dead = true; const p = G.p;
  AU.sfx('pick'); addScore(500);
  if (WEAP[k.item]) { p.wpn = k.item; pop(PICK_NAME[k.item], p.x, p.y - 30, C.y); }
  else if (k.item === 'S') { p.shield = 600; AU.sfx('shield'); pop(__t('ЩИТ!'), p.x, p.y - 30, C.y); }
  else if (k.item === 'H') {
    if (p.hp < DF().hp) { p.hp++; pop(__t('+СЕРДЕЧКО'), p.x, p.y - 30, C.pk); }
    else { G.lives++; AU.sfx('1up'); pop(__t('+1 ЖИЗНЬ'), p.x, p.y - 30, C.gn2); }
  } else if (k.item === 'B') {
    AU.sfx('bomb'); G.flash = 12; G.shake = 14; pop(__t('ЁЛКА-БОМБА!'), p.x, p.y - 30, C.gn2);
    for (const e of G.en) if (!e.dead && onScreen(e.x, e.y - 8, 10) && e.type !== 'gift') killEnemy(e);
    for (const s of G.es) { s.dead = true; fx('spark', s.x, s.y, { life: 12, c: C.gn2 }); }
    if (G.boss && !G.boss.dying && G.boss.ready) bossDamage(G.boss, 15);
  }
}
function muzzle(p) {
  const n = norm(p.ax, p.ay);
  if (p.prone) return { x: p.x + p.face * 17, y: p.y - 6, nx: p.face, ny: 0 };
  if (p.tuck) return { x: p.x + n.x * 9, y: p.y - 9 + n.y * 9, nx: n.x, ny: n.y };
  return { x: p.x + n.x * 13, y: p.y - 14 + n.y * 13, nx: n.x, ny: n.y };
}
function fire(p) {
  const w = WEAP[p.wpn] || WEAP.N;
  let cnt = 0; for (const s of G.ps) if (s.k === p.wpn) cnt++;
  if (cnt >= w.max) return;
  const m = muzzle(p), dmg = w.dmg * G.H.dmg;
  const add = (ang, o) => G.ps.push(Object.assign({ x: m.x, y: m.y, vx: Math.cos(ang) * w.spd, vy: Math.sin(ang) * w.spd, k: p.wpn, dmg, life: 120 }, o || {}));
  const a = Math.atan2(m.ny, m.nx);
  if (p.wpn === 'V') for (const o of [-0.3, -0.15, 0, 0.15, 0.3]) add(a + o);
  else if (p.wpn === 'L') add(a, { hit: new Set(), pierce: 1 });
  else if (p.wpn === 'F') add(a, { cx: m.x, cy: m.y, ph: 0 });
  else add(a + (p.wpn === 'P' ? rnd(-0.04, 0.04) : 0));
  p.fcd = Math.round(w.cd * G.H.rate);
  fx('flash', m.x, m.y, { life: 4 });
  AU.sfx(w.sfx);
}

// ===== Враги =====
function spawnEnemy(type, x, y, o) {
  const e = Object.assign({ type, x, y, vx: 0, vy: 0, w: 12, h: 20, hp: HP[type] || 1, face: -1, t: (Math.random() * 60) | 0, st: 'idle', flash: 0, dead: false, onG: false, fly: false, anch: false }, o || {});
  switch (type) {
    case 'run': e.w = 10; e.h = 20; break;
    case 'gun': e.w = 12; e.h = 24; e.cd = 60 + rnd(0, 60); break;
    case 'drone': e.fly = true; e.w = 16; e.h = 10; e.baseY = y; e.cd = 90; break;
    case 'hop': e.w = 14; e.h = 12; e.cd = 40; break;
    case 'mortar': e.w = 16; e.h = G.L.th === 'forest' ? 24 : 18; e.cd = 80 + rnd(0, 60); break;
    case 'turret': e.anch = true; e.w = 16; e.h = 12; e.ang = Math.PI; e.cd = 60 + rnd(0, 40); break;
    case 'hatch': e.anch = true; e.w = 24; e.h = 30; e.cd = 60; e.f = 0; break;
    case 'mouth': e.anch = true; e.w = 26; e.h = 24; e.cd = 90; break;
    case 'crate': e.anch = true; e.w = 16; e.h = 16; break;
    case 'pod': e.anch = true; e.w = 18; e.h = 18; e.cd = 80 + rnd(0, 40); break;
    case 'larva': e.w = 12; e.h = 8; break;
    case 'rock': e.anch = true; e.w = 12; e.h = 14; e.st = 'hang'; break;
    case 'gift': e.fly = true; e.w = 20; e.h = 12; e.baseY = y; break;
  }
  if (G.L.mode === 'v' && e.hp > 1 && type === 'gun') e.hp = 2;
  G.en.push(e); return e;
}
function activateSpawns() {
  const M = G.M, cam = G.cam;
  for (const s of M.sp) {
    if (s.done) continue;
    const px = s.x * TS + 8, py = s.y * TS;
    const go = G.L.mode === 'v' ? py > cam.y - 20 : px < cam.x + W + 24;
    if (!go) continue;
    s.done = true;
    if (s.type === 'gift') { if (!G.lock && !G.en.some(e => e.type === 'gift')) spawnEnemy('gift', cam.x - 14, cam.y + 40 + Math.random() * 40, { item: s.item, vx: 1.25 }); continue; }
    if (s.type === 'rock') { spawnEnemy('rock', px, py + 14); continue; }
    spawnEnemy(s.type, px, py, { item: s.item });
  }
}
function spawners() {
  if (G.lock) return;
  const L = G.L, cam = G.cam;
  if (L.runEvery && --G.runT <= 0) {
    G.runT = L.runEvery * rnd(0.7, 1.3);
    const left = Math.random() < 0.25 && L.mode === 'h';
    const x = left ? cam.x + 4 : cam.x + W + 10;
    const gy = groundBelow(x, cam.y + 30);
    if (gy != null && gy < cam.y + H) { let n = 0; for (const e of G.en) if (e.type === 'run') n++; if (n < 5) spawnEnemy(G.L.th === 'alien' && Math.random() < 0.4 ? 'larva' : 'run', x, gy, { face: left ? 1 : -1 }); }
  }
  if (L.droneEvery && --G.droneT <= 0) {
    G.droneT = L.droneEvery * rnd(0.7, 1.3);
    spawnEnemy('drone', cam.x + W + 12, cam.y + 30 + Math.random() * 50);
  }
  if (L.rockEvery && --G.rockT <= 0) {
    G.rockT = L.rockEvery * rnd(0.6, 1.4);
    const e = spawnEnemy('rock', clamp(G.p.x + rnd(-60, 60), 24, W - 24), cam.y + 14); e.st = 'warn'; e.cd = 40;
  }
}
function aim(x, y, spd) { const p = G.p, n = norm(p.x - x, p.y - 12 - y); return { vx: n.x * spd, vy: n.y * spd }; }
function eShot(x, y, vx, vy, k, o) {
  const m = DF().shot;
  G.es.push(Object.assign({ x, y, vx: vx * m, vy: vy * m, k: k || 'ball', r: 2.5, life: 400 }, o || {}));
}
function lob(x, y, tx, ty, t, k) { const gq = 0.12; eShot(x, y, (tx - x) / t / DF().shot, ((ty - y) - 0.5 * gq * t * t) / t / DF().shot, k || 'bomb', { g: gq, r: 3 }); }
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  if (e.type === 'gift') { G.picks.push({ x: e.x, y: e.y, vy: -3, item: e.item, t: 0 }); AU.sfx('gift'); fx('boom', e.x, e.y - 6, { life: 10, r: 8 }); addScore(SCORE.gift); return; }
  boom(e.x, e.y - e.h / 2, e.anch && e.type !== 'rock');
  AU.sfx(e.anch ? 'boom' : 'ehit');
  const sc = SCORE[e.type] || 100; addScore(sc); if (sc >= 300) pop(sc, e.x, e.y - e.h - 6);
  if (e.type === 'crate' && e.item) G.picks.push({ x: e.x, y: e.y - 8, vy: -3, item: e.item, t: 0 });
}
function hitEnemy(e, dmg) {
  if (e.type === 'rock' && e.st === 'hang') { e.st = 'fall'; }
  e.hp -= dmg; e.flash = 4;
  if (e.hp <= 0) killEnemy(e); else AU.sfx('tink');
}
function updEnemy(e) {
  const p = G.p; e.t++; if (e.flash > 0) e.flash--;
  const dx = p.x - e.x;
  switch (e.type) {
    case 'run':
      if (e.onG) {
        e.vx = e.face * (save.diff ? 1.35 : 1.15);
        const ahead = e.x + e.face * 8;
        if (e.hitWall) { if (Math.random() < 0.5) { e.vy = -4.2; } else e.face = -e.face; }
        else if (groundBelow(ahead, e.y - 4) == null || groundBelow(ahead, e.y - 4) > e.y + 2) { if (Math.random() < 0.5) e.vy = -4; }
      }
      moveEnt(e); break;
    case 'larva': if (e.onG) e.vx = sgn(dx) * 0.5; e.face = sgn(dx); moveEnt(e); break;
    case 'gun':
      e.face = sgn(dx); moveEnt(e); e.vx = 0;
      if (onScreen(e.x, e.y, -8) && --e.cd <= 0) {
        e.cd = (save.diff ? 85 : 120) + rnd(0, 40);
        const ang = Math.round(Math.atan2(p.y - 12 - (e.y - 15), dx) / (Math.PI / 4)) * (Math.PI / 4);
        e.ang = ang; eShot(e.x + Math.cos(ang) * 10, e.y - 15 + Math.sin(ang) * 10, Math.cos(ang) * 1.9, Math.sin(ang) * 1.9); AU.sfx('eshot');
      }
      break;
    case 'mortar':
      e.face = sgn(dx); moveEnt(e); e.vx = 0;
      if (onScreen(e.x, e.y, -8) && --e.cd <= 0 && Math.abs(dx) < 240) { e.cd = (save.diff ? 110 : 150) + rnd(0, 50); lob(e.x, e.y - e.h, p.x + rnd(-10, 10), p.y - 4, 60, G.L.th === 'forest' ? 'snow' : 'bomb'); e.f = 10; }
      if (e.f > 0) e.f--;
      break;
    case 'hop':
      moveEnt(e); if (e.onG) { e.vx = 0; if (--e.cd <= 0 && onScreen(e.x, e.y, 0)) { e.cd = 45 + rnd(0, 40); e.vy = -3.8 - Math.random(); e.vx = sgn(dx) * 1.6; e.face = sgn(dx); } }
      break;
    case 'drone':
      e.x -= 1.1; e.y = e.baseY + Math.sin(e.t / 18) * 16;
      if (--e.cd <= 0 && onScreen(e.x, e.y, -10)) { e.cd = 130 + rnd(0, 60); if (Math.random() < 0.5) eShot(e.x, e.y + 4, 0, 0.5, 'bomb', { g: 0.1, r: 3 }); else { const a = aim(e.x, e.y, 1.6); eShot(e.x, e.y + 4, a.vx, a.vy); } }
      if (e.x < G.cam.x - 40) e.dead = true;
      break;
    case 'gift':
      e.x += e.vx; e.y = e.baseY + Math.sin(e.t / 20) * 18;
      if (e.x > G.cam.x + W + 30) e.dead = true;
      break;
    case 'turret': {
      if (!onScreen(e.x, e.y, -6)) break;
      const target = Math.atan2(p.y - 12 - (e.y - 8), dx);
      if (e.t % 18 === 0) { let d = target - e.ang; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; e.ang += clamp(d, -Math.PI / 6, Math.PI / 6); }
      if (--e.cd <= 0) { e.cd = (save.diff ? 70 : 100) + rnd(0, 30); eShot(e.x + Math.cos(e.ang) * 12, e.y - 8 + Math.sin(e.ang) * 12, Math.cos(e.ang) * 1.8, Math.sin(e.ang) * 1.8); AU.sfx('eshot'); }
      break;
    }
    case 'hatch':
      if (!onScreen(e.x, e.y, 0)) break;
      if (--e.cd <= 0) { e.st = 'open'; e.cd = 170; e.ot = 0; }
      if (e.st === 'open') { e.ot++; e.f = Math.min(3, (e.ot / 6) | 0); if (e.ot === 24) spawnEnemy('run', e.x, e.y, { face: sgn(dx) }); if (e.ot > 50) { e.st = 'idle'; } }
      else e.f = Math.max(0, (e.f || 0) - (e.t % 6 === 0 ? 1 : 0));
      break;
    case 'mouth':
      if (!onScreen(e.x, e.y, 0)) break;
      if (--e.cd <= 0) { e.cd = 150; e.open = 30; spawnEnemy('larva', e.x, e.y - 6, { vy: -2.5, vx: sgn(dx) * 1 }); }
      if (e.open > 0) e.open--;
      break;
    case 'pod':
      if (!onScreen(e.x, e.y, -6)) break;
      if (--e.cd <= 0) { e.cd = (save.diff ? 100 : 140) + rnd(0, 30); const a = Math.atan2(p.y - 12 - (e.y - 10), dx); for (const o of [-0.35, 0, 0.35]) eShot(e.x, e.y - 10, Math.cos(a + o) * 1.6, Math.sin(a + o) * 1.6, 'ball', { c: C.gn2 }); }
      e.open = e.cd < 25 ? 1 : 0;
      break;
    case 'rock':
      if (e.st === 'hang') { if (Math.abs(dx) < 34 && p.y > e.y) e.st = 'fall'; }
      else if (e.st === 'warn') { if (--e.cd <= 0) e.st = 'fall'; }
      else { e.vy = Math.min(e.vy + 0.22, 5); e.y += e.vy; const v = tileAtPx(e.x, e.y); if (solidT(v) || v === 2) { e.dead = true; fx('spark', e.x, e.y, { life: 14, vx: -1, vy: -2, c: C.b3 }); fx('spark', e.x, e.y, { life: 14, vx: 1, vy: -2, c: C.b3 }); } if (e.y > G.cam.y + H + 30) e.dead = true; }
      break;
  }
  if (!e.anch && !e.fly && (e.y > G.M.rows * TS + 30)) e.dead = true;
  if (!e.anch && e.type !== 'gift' && G.L.mode !== 'v' && (e.x < G.cam.x - 60 || e.x > G.cam.x + W + 120)) e.dead = true;
  if (G.L.mode === 'v' && e.y > G.cam.y + H + 80) e.dead = true;
  if (e.anch && G.L.mode !== 'v' && e.x < G.cam.x - 80) e.dead = true;
  // касание игрока
  if (!e.dead && !p.dead && !['crate', 'hatch', 'gift', 'mouth'].includes(e.type) && !(e.type === 'rock' && e.st === 'hang')) {
    const b = pBox();
    if (overlap(b.x, b.y, b.w, b.h, e.x - e.w / 2 + 2, e.y - e.h + 2, e.w - 4, e.h - 4)) { if (p.shield > 0) killEnemy(e); else hurtP(); }
  }
}

// ===== Боссы =====
function bossDamage(b, dmg) {
  if (b.dying || !b.ready) return;
  b.hp -= dmg; b.flash = 3;
  if (b.hp <= 0) { b.hp = 0; b.dying = 1; AU.stop(); G.musicName = ''; AU.sfx('boom'); addScore(10000); pop('10000', b.x, b.y - 40, C.y); G.es.forEach(s => s.dead = true); }
}
function spawnBoss() {
  const A = G.cam.x, k = G.L.boss, mul = DF().boss;
  const b = { type: k, t: 0, st: 'enter', stT: 0, flash: 0, parts: [], dying: 0, ready: false, A };
  const hp = { walker: 70, crab: 90, tank: 100, ship: 120, worm: 130, king: 150 }[k];
  b.hp = b.max = Math.round(hp * mul);
  b.name = { walker: __t('СНЕЖНЫЙ ШАГОХОД'), crab: __t('ЛЕДЯНОЙ КРАБ'), tank: __t('ТАНК БРОНЕЁЖ'), ship: __t('ВОЗДУШНЫЙ КИТ'), worm: __t('МАГМОЗАВР'), king: __t('КОРОЛЬ ЖЕЛЕЗЯК') }[k];
  if (k === 'walker') { b.x = A + W + 50; b.y = 144; b.vy = 0; b.tx = A + 240; }
  if (k === 'crab') { b.x = 160; b.y = -60; b.claws = [-1, 1].map(s => ({ s, x: 160 + s * 58, y: 56, st: 'idle', vy: 0, t: 0 })); b.turn = 0; }
  if (k === 'tank') { b.x = A + W + 60; b.y = 144; b.tx = A + 230; }
  if (k === 'ship') { b.x = A + 160; b.y = -50; }
  if (k === 'worm') { b.x = A + 160; b.y = 200; b.st = 'under'; b.stT = 40; b.trail = []; b.ready = true; }
  if (k === 'king') { b.x = A + 262; b.y = 144; b.rise = 104; b.hands = [{ s: 0, x: A + 150, y: 50, hp: 30, st: 'hover', t: 0 }, { s: 1, x: A + 100, y: 80, hp: 30, st: 'hover', t: 60 }]; b.att = 0; }
  G.boss = b; setMusic('boss'); AU.sfx('roar');
  G.banner = b.name; G.bannerT = 120;
}
function bossShake(n) { G.shake = Math.max(G.shake, n); }
const BOSS = {
  walker(b) {
    const A = b.A, p = G.p, ph2 = b.hp < b.max / 2;
    b.parts = [{ x: b.x - 28, y: b.y - 46, w: 56, h: 36, weak: 1, harm: 1 }, { x: b.x - 24, y: b.y - 12, w: 48, h: 12, harm: 1 }];
    if (b.st === 'enter') { b.x -= 1; b.walk = 1; if (b.x <= b.tx) { b.st = 'walk'; b.ready = true; b.stT = 60; } return; }
    if (b.st === 'walk') {
      if (Math.abs(b.x - b.tx) < 2) b.tx = A + 170 + Math.random() * 110;
      b.x += sgn(b.tx - b.x) * (ph2 ? 0.9 : 0.6); b.walk = 1;
      if (--b.stT <= 0) { b.st = pick(Math.random, ['burst', 'lob', 'stomp', 'burst']); b.stT = 0; b.walk = 0; }
    } else if (b.st === 'burst') {
      b.stT++; if (b.stT % 12 === 0 && b.stT <= 36 + (ph2 ? 24 : 0)) { const a = aim(b.x - 32, b.y - 30, 2.2); eShot(b.x - 32, b.y - 30, a.vx, a.vy, 'ball', { r: 3 }); AU.sfx('eshot'); }
      if (b.stT > 70) { b.st = 'walk'; b.stT = ph2 ? 50 : 80; }
    } else if (b.st === 'lob') {
      b.stT++; if (b.stT === 10 || b.stT === 25 || b.stT === 40) { lob(b.x - 10, b.y - 48, p.x + rnd(-40, 30), 144, 55, 'snow'); AU.sfx('eshot'); }
      if (b.stT > 70) { b.st = 'walk'; b.stT = ph2 ? 50 : 80; }
    } else if (b.st === 'stomp') {
      b.stT++;
      if (b.stT === 25) b.vy = -4.5;
      if (b.stT > 25) { b.vy += 0.25; b.y += b.vy; if (b.y >= 144) { b.y = 144; b.vy = 0; bossShake(10); AU.sfx('boom'); for (const d of [-1, 1]) eShot(b.x + d * 26, 140, d * 2.4, 0, 'wave', { r: 6, life: 140 }); b.st = 'walk'; b.stT = 70; } }
    }
  },
  crab(b) {
    const p = G.p, ph2 = b.hp < b.max / 2;
    if (b.st === 'enter') { b.y += 1.5; if (b.y >= 8) { b.y = 8; b.st = 'fight'; b.ready = true; b.stT = 60; } }
    b.sx = 160 + Math.sin(b.t / 50) * 16;
    const bx = b.sx;
    b.parts = [{ x: bx - 26, y: b.y + 22, w: 52, h: 26, weak: 1 }, { x: bx - 46, y: b.y + 6, w: 92, h: 40, harm: 1, pass: 1 }];
    for (const c of b.claws) {
      c.t++;
      const hx = bx + c.s * 58, hy = 56;
      if (c.st === 'idle') { c.x += (hx - c.x) * 0.1; c.y += (hy - c.y) * 0.1; }
      else if (c.st === 'aim') { c.x += clamp(p.x - c.x, -3, 3); c.y += (44 - c.y) * 0.1; if (c.t > (ph2 ? 30 : 45)) { c.st = 'slam'; c.vy = 0; } }
      else if (c.st === 'slam') { c.vy += 0.6; c.y += c.vy; if (c.y + 28 >= 160) { c.y = 132; c.st = 'rest'; c.t = 0; bossShake(8); AU.sfx('boom'); for (const d of [-1, 1]) eShot(c.x + d * 10, 150, d * 1.8, -3, 'shard', { g: 0.15, r: 3 }); } }
      else if (c.st === 'rest') { if (c.t > 30) c.st = 'idle'; }
      if (b.ready) b.parts.push({ x: c.x - 15, y: c.y + 4, w: 30, h: 24, harm: 1 });
    }
    if (b.st !== 'fight') return;
    if (--b.stT <= 0) {
      b.stT = ph2 ? 80 : 110;
      const c = b.claws[b.turn++ % 2]; if (c.st === 'idle') { c.st = 'aim'; c.t = 0; }
      if (b.turn % 2 === 0) { for (let i = 0; i < (ph2 ? 7 : 5); i++) { const a = Math.PI * (0.25 + 0.5 * i / ((ph2 ? 7 : 5) - 1)); eShot(bx, b.y + 40, Math.cos(a) * 1.1, Math.sin(a) * 1.1, 'bubble', { r: 4 }); } AU.sfx('eshot'); }
      else if (ph2) { const a = aim(bx, b.y + 40, 2); eShot(bx, b.y + 40, a.vx, a.vy, 'shard', { r: 3 }); }
    }
  },
  tank(b) {
    const A = b.A, p = G.p, ph2 = b.hp < b.max / 2;
    b.parts = [{ x: b.x - 46, y: b.y - 46, w: 66, h: 34, weak: 1, harm: 1 }, { x: b.x - 44, y: b.y - 28, w: 88, h: 28, harm: 1 }];
    b.ang = Math.atan2(p.y - 12 - (b.y - 36), p.x - (b.x - 14));
    if (b.st === 'enter') { b.x -= 1; if (b.x <= b.tx) { b.st = 'idle'; b.ready = true; b.stT = 50; } return; }
    if (b.st === 'idle') {
      b.x += Math.sin(b.t / 40) * 0.4;
      if (--b.stT <= 0) { b.st = pick(Math.random, ['cannon', 'mines', 'charge', 'cannon']); b.stT = 0; }
    } else if (b.st === 'cannon') {
      b.stT++; if (b.stT % 16 === 0 && b.stT <= (ph2 ? 64 : 48)) { const ox = b.x - 14 + Math.cos(b.ang) * 20, oy = b.y - 36 + Math.sin(b.ang) * 20; eShot(ox, oy, Math.cos(b.ang) * 2.4, Math.sin(b.ang) * 2.4, 'ball', { r: 3 }); fx('flash', ox, oy, { life: 5 }); AU.sfx('eshot'); }
      if (b.stT > 80) { b.st = 'idle'; b.stT = ph2 ? 40 : 70; }
    } else if (b.st === 'mines') {
      b.stT++; if (b.stT === 10 || b.stT === 30) { lob(b.x, b.y - 30, p.x + rnd(-20, 40), 144, 50, 'mine'); AU.sfx('eshot'); }
      if (b.stT > 60) { b.st = 'idle'; b.stT = ph2 ? 40 : 70; }
    } else if (b.st === 'charge') {
      b.stT++;
      if (b.stT < 40) { b.warn = 1; b.x += Math.sin(b.stT) * 1; }
      else if (!b.back) { b.warn = 0; b.x -= ph2 ? 4 : 3.2; if (b.x <= A + 100) { b.x = A + 100; b.back = 1; bossShake(6); AU.sfx('hit'); } }
      else { b.x += 1.5; if (b.x >= A + 230) { b.x = A + 230; b.back = 0; b.st = 'idle'; b.stT = 60; } }
    }
  },
  ship(b) {
    const A = b.A, p = G.p, ph2 = b.hp < b.max / 2;
    if (b.st === 'enter') { b.y += 1; if (b.y >= 50) { b.st = 'fight'; b.ready = true; b.stT = 60; } }
    else b.x = A + 160 + Math.sin(b.t / 110) * 90;
    b.parts = [{ x: b.x - 12, y: b.y + 14, w: 24, h: 14, weak: 1 }, { x: b.x - 58, y: b.y - 24, w: 116, h: 40, harm: 1 }];
    if (b.st !== 'fight') return;
    if (--b.stT <= 0) {
      b.stT = ph2 ? 80 : 110; b.att = (b.att || 0) + 1;
      const k = b.att % 3;
      if (k === 0) b.bombs = ph2 ? 6 : 4;
      else if (k === 1) { for (const sx of [-40, 40]) { const a = Math.atan2(p.y - 12 - (b.y + 22), p.x - (b.x + sx)); for (const o of [-0.3, 0, 0.3]) eShot(b.x + sx, b.y + 22, Math.cos(a + o) * 1.8, Math.sin(a + o) * 1.8); } AU.sfx('eshot'); }
      else { let n = 0; for (const e of G.en) if (e.type === 'drone') n++; if (n < 3) { spawnEnemy('drone', b.x - 50, b.y + 10); spawnEnemy('drone', b.x + 50, b.y + 10); } }
    }
    if (b.bombs > 0 && b.t % 14 === 0) { b.bombs--; eShot(b.x, b.y + 26, rnd(-0.6, 0.6), 0.5, 'bomb', { g: 0.1, r: 3 }); }
  },
  worm(b) {
    const A = b.A, p = G.p, ph2 = b.hp < b.max / 2, lavaY = 160;
    b.parts = [];
    if (b.st === 'under') {
      b.vis = 0;
      if (--b.stT <= 0) {
        b.st = 'arc'; b.u = 0;
        const pool0 = A + 6 * TS, pool1 = A + 14 * TS;
        b.x0 = rnd(pool0 + 10, pool1 - 10);
        b.x1 = clamp(b.x0 + sgn(p.x - b.x0) * rnd(70, 120), A + 30, A + W - 30);
        b.hgt = rnd(95, 125); b.spat = 0; b.trail = [];
        for (let i = 0; i < 6; i++) fx('spark', b.x0, lavaY, { life: 24, vx: rnd(-1.5, 1.5), vy: rnd(-4, -2), c: C.or });
        AU.sfx('roar');
      }
    }
    if (b.st === 'arc') {
      b.vis = 1; b.u += ph2 ? 0.0125 : 0.01;
      b.x = lerp(b.x0, b.x1, b.u); b.y = lavaY + 10 - Math.sin(b.u * Math.PI) * b.hgt;
      b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 60) b.trail.shift();
      if (!b.spat && b.u > 0.45) { b.spat = 1; const n = ph2 ? 5 : 3; const a0 = Math.atan2(p.y - 12 - b.y, p.x - b.x); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.3; eShot(b.x, b.y, Math.cos(a) * 1.9, Math.sin(a) * 1.9, 'fire', { r: 3 }); } AU.sfx('fire'); }
      b.parts.push({ x: b.x - 14, y: b.y - 13, w: 28, h: 26, weak: 1, harm: 1 });
      for (let i = 1; i <= 6; i++) { const q = b.trail[b.trail.length - 1 - i * 7]; if (q && q.y < lavaY + 6) b.parts.push({ x: q.x - 9, y: q.y - 9, w: 18, h: 18, harm: 1 }); }
      if (b.u >= 1.15) { b.st = 'under'; b.stT = ph2 ? 35 : 55; for (let i = 0; i < 6; i++) fx('spark', b.x1, lavaY, { life: 24, vx: rnd(-1.5, 1.5), vy: rnd(-4, -2), c: C.or }); }
    }
  },
  king(b) {
    const A = b.A, p = G.p, gy = 144;
    if (b.rise > 0) { b.rise -= 1; if (b.rise <= 0) { b.ready = true; b.stT = 80; } }
    b.phase = b.hp <= b.max / 2 ? 2 : 1;
    if (b.phase === 2 && !b.opened) { b.opened = 1; bossShake(16); AU.sfx('bomb'); for (let i = 0; i < 6; i++) boom(b.x + rnd(-30, 30), gy - 50 + rnd(-30, 30), 1); G.banner = __t('СЕРДЦЕ КОРОЛЯ!'); G.bannerT = 90; }
    const hy = gy + b.rise;
    b.parts = [];
    if (b.phase === 1) b.parts.push({ x: b.x - 30, y: hy - 74, w: 60, h: 62, weak: 1 });
    else b.parts.push({ x: b.x - 26, y: hy - 74, w: 52, h: 62, weak: 1 });
    b.parts.push({ x: b.x - 50, y: hy - 100, w: 100, h: 100, harm: 1, pass: 1 });
    for (const h of b.hands) {
      if (h.hp <= 0) continue;
      h.t++;
      if (h.st === 'hover') { const tx = clamp(p.x + (h.s ? -30 : 30), A + 20, A + 200), ty = 50 + h.s * 20; h.x += clamp(tx - h.x, -1.6, 1.6); h.y += (ty - h.y) * 0.05; }
      else if (h.st === 'slam') { h.vy += 0.5; h.y += h.vy; if (h.y >= gy - 15) { h.y = gy - 15; h.st = 'rest'; h.t = 0; bossShake(8); AU.sfx('boom'); for (const d of [-1, 1]) eShot(h.x + d * 14, gy - 4, d * 2, 0, 'wave', { r: 5, life: 90 }); } }
      else if (h.st === 'rest') { if (h.t > 35) h.st = 'hover'; }
      else if (h.st === 'sweepIn') { h.x += clamp(A + 205 - h.x, -3, 3); h.y += clamp(gy - 14 - h.y, -3, 3); if (Math.abs(h.x - (A + 205)) < 3 && Math.abs(h.y - (gy - 14)) < 3) { h.st = 'sweep'; h.t = 0; } }
      else if (h.st === 'sweep') { h.x -= 3; if (h.x < A + 18) { h.st = 'hover'; } }
      if (b.ready) b.parts.push({ x: h.x - 15, y: h.y - 13, w: 30, h: 26, weak: 1, harm: 1, hand: h });
    }
    if (!b.ready) return;
    if (--b.stT <= 0) {
      b.att++; b.stT = b.phase === 2 ? 70 : 100;
      const alive = b.hands.filter(h => h.hp > 0 && h.st === 'hover');
      if (alive.length && b.att % 2 === 1) { const h = alive[(b.att >> 1) % alive.length]; if (Math.random() < 0.6) { h.st = 'slam'; h.vy = 0; h.x = clamp(p.x, A + 20, A + 200); } else h.st = 'sweepIn'; }
      else if (b.phase === 1) { for (const ex of [-20, 20]) { const a = aim(b.x + ex, hy - 60, 2.6); eShot(b.x + ex, hy - 60, a.vx, a.vy, 'bolt', { r: 3 }); } AU.sfx('laser'); }
      else { for (let i = 0; i < 5; i++) { const a = Math.PI * (0.75 + i * 0.12); eShot(b.x - 10, hy - 48, Math.cos(a) * 1.8, Math.sin(a) * 1.8, 'fire', { r: 3 }); } }
    }
    if (b.phase === 2) {
      if (b.t % 7 === 0) for (const o of [0, Math.PI]) { const a = b.t * 0.09 + o; eShot(b.x, hy - 48, Math.cos(a) * 1.3, Math.sin(a) * 1.3, 'ball', { c: C.pk }); }
      if (b.t % 220 === 0) spawnEnemy('larva', b.x - 40, gy, { vy: -3, vx: -1.5 });
    }
  }
};
function updBoss() {
  const b = G.boss; if (!b) return;
  b.t++; if (b.flash > 0) b.flash--;
  if (b.dying) {
    b.dying++;
    if (b.dying % 6 === 0) { const q = b.parts[b.parts.length - 1] || { x: b.x - 20, y: b.y - 40, w: 40, h: 40 }; boom(q.x + Math.random() * q.w, q.y + Math.random() * q.h, true); AU.sfx('boom'); bossShake(4); }
    if (b.dying === 150) { G.flash = 10; levelClear(); }
    return;
  }
  BOSS[b.type](b);
  const p = G.p;
  if (b.ready && !p.dead) { const pb = pBox(); for (const q of b.parts) if (q.harm && overlap(pb.x, pb.y, pb.w, pb.h, q.x + 3, q.y + 3, q.w - 6, q.h - 6)) { hurtP(); break; } }
}

// ===== Выстрелы и подборы =====
function shotHits(s, rx, ry, rw, rh) { return s.x > rx - 2 && s.x < rx + rw + 2 && s.y > ry - 2 && s.y < ry + rh + 2; }
function updShots() {
  const cam = G.cam;
  for (const s of G.ps) {
    if (s.k === 'F') { s.cx += s.vx; s.cy += s.vy; s.ph += 0.35; const sp = Math.hypot(s.vx, s.vy); s.x = s.cx - s.vy / sp * Math.cos(s.ph) * 6; s.y = s.cy + s.vx / sp * Math.cos(s.ph) * 6; if (G.t % 3 === 0) fx('spark', s.x, s.y, { life: 8, c: pick(Math.random, [C.y, C.pk, C.c, C.gn2]) }); }
    else { s.x += s.vx; s.y += s.vy; }
    if (--s.life <= 0 || !onScreen(s.x, s.y, 16)) { s.dead = true; continue; }
    for (const e of G.en) {
      if (e.dead || (s.hit && s.hit.has(e))) continue;
      if (shotHits(s, e.x - e.w / 2, e.y - e.h, e.w, e.h)) {
        hitEnemy(e, s.dmg); fx('spark', s.x, s.y, { life: 8, c: C.w });
        if (s.pierce) s.hit.add(e); else { s.dead = true; break; }
      }
    }
    if (s.dead) continue;
    const b = G.boss;
    if (b && b.ready && !b.dying) {
      for (const q of b.parts) {
        if (q.pass || !(q.weak || q.harm)) continue;
        if (shotHits(s, q.x, q.y, q.w, q.h)) {
          if (s.hit && s.hit.has(q.hand || q.weak && b)) break;
          if (q.weak) {
            if (q.hand) { q.hand.hp -= s.dmg; q.hand.fl = 3; if (q.hand.hp <= 0) { boom(q.hand.x, q.hand.y, true); AU.sfx('boom'); addScore(3000); pop('3000', q.hand.x, q.hand.y - 16, C.y); } else AU.sfx('ehit'); }
            else { bossDamage(b, s.dmg); AU.sfx('ehit'); }
            fx('spark', s.x, s.y, { life: 8, c: C.y });
          } else { AU.sfx('tink'); fx('spark', s.x, s.y, { life: 6, c: C.g2 }); }
          if (s.pierce) { s.hit.add(q.hand || (q.weak ? b : q)); if (!q.weak) s.dead = true; } else s.dead = true;
          break;
        }
      }
    }
  }
  G.ps = G.ps.filter(s => !s.dead);
  const p = G.p, pb = pBox();
  for (const s of G.es) {
    if (s.g) s.vy += s.g;
    if (s.k === 'bubble') s.x += Math.sin((s.life + s.y) / 10) * 0.4;
    s.x += s.vx; s.y += s.vy; s.life--;
    if (s.k === 'bomb' || s.k === 'snow' || s.k === 'shard') { const v = tileAtPx(s.x, s.y + s.r); if ((solidT(v) || v === 2) && s.vy > 0) { s.dead = true; fx('boom', s.x, s.y, { life: 10, r: 6 }); } }
    if (s.k === 'mine') { const v = tileAtPx(s.x, s.y + s.r); if ((solidT(v) || v === 2) && s.vy > 0) { s.y = Math.floor((s.y + s.r) / TS) * TS - s.r; s.vy = 0; s.g = 0; s.vx = sgn(p.x - s.x) * 1.3; s.k = 'roll'; s.life = 220; } }
    if (s.k === 'roll') { s.vy = 0; if (s.life <= 0) { boom(s.x, s.y); } }
    if (s.life <= 0 || !onScreen(s.x, s.y, 60)) { s.dead = true; continue; }
    if (!p.dead) {
      const r = s.r;
      if (s.x + r > pb.x && s.x - r < pb.x + pb.w && s.y + r > pb.y && s.y - r < pb.y + pb.h) {
        if (p.shield > 0) { s.dead = true; fx('spark', s.x, s.y, { life: 8, c: C.y }); }
        else if (p.inv <= 0) { s.dead = true; hurtP(); }
      }
    }
  }
  G.es = G.es.filter(s => !s.dead);
  for (const k of G.picks) {
    k.t++;
    if (!k.land) { k.vy = Math.min(k.vy + 0.15, 3); k.y += k.vy; const v = tileAtPx(k.x, k.y); if ((solidT(v) && v !== 3) || (v === 2 && k.vy > 0)) { k.y = Math.floor(k.y / TS) * TS; k.land = 1; } }
    if (k.y > G.M.rows * TS + 20 || k.t > 900 || (G.L.mode !== 'v' && k.x < cam.x - 30)) k.dead = true;
  }
  G.picks = G.picks.filter(k => !k.dead);
}
function updFx() {
  for (const f of G.fx) { f.age++; f.x += f.vx; f.y += f.vy; if (f.t === 'spark') f.vy += 0.12; }
  G.fx = G.fx.filter(f => f.age < f.life);
  for (const q of G.pops) { q.age++; q.y -= 0.4; }
  G.pops = G.pops.filter(q => q.age < 60);
}

// ===== Камера и ход уровня =====
function updCamera() {
  const M = G.M, L = G.L, p = G.p, cam = G.cam;
  if (L.mode === 'v') {
    if (!G.lock) {
      const ty = p.y - 110; if (ty < cam.y) cam.y = Math.max(0, lerp(cam.y, ty, 0.15));
      if (cam.y <= 0.5 && p.y < 11 * TS) { cam.y = 0; G.lock = true; G.lockT = 40; }
    } else if (!G.boss && --G.lockT <= 0) { for (const e of G.en) if (!e.anch && e.type !== 'gift') e.dead = true; spawnBoss(); }
    return;
  }
  const maxX = M.cols * TS - W;
  if (!G.lock) {
    if (L.mode === 'auto') cam.x = Math.min(maxX, cam.x + 0.8);
    const tx = p.x - 130; if (tx > cam.x) cam.x = Math.min(maxX, lerp(cam.x, tx, 0.2));
    if (cam.x >= M.bossX * TS - 40 || cam.x >= maxX - 1) { G.lock = true; G.lockT = 50; }
  } else if (cam.x < maxX) cam.x = Math.min(maxX, cam.x + 1.5);
  if (G.lock && !G.boss && cam.x >= maxX - 0.5) { cam.x = maxX; if (--G.lockT <= 0) { for (const e of G.en) if (!e.anch && e.type !== 'gift') e.dead = true; spawnBoss(); } }
  cam.y = M.rows * TS - H;
}
function levelClear() {
  if (G.scene !== 'play') return;
  const p = G.p; G.keepW = p.wpn;
  const bonus = (p.hp || 0) * 1000 + G.lives * 500;
  G.clearBonus = bonus; addScore(bonus);
  save.max = Math.max(save.max, G.lvl + 1 < LV.length ? G.lvl + 1 : G.lvl); save.hi = Math.max(save.hi, G.score); store();
  if (G.lvl + 1 >= LV.length) { scene('ending'); setMusic('win'); }
  else { scene('clear'); AU.clear(); G.musicName = ''; }
}
function gameOver() { save.hi = Math.max(save.hi, G.score); store(); scene('over'); AU.over(); G.musicName = ''; }

function step() {
  G.t++;
  pollInput();
  if (PR.p && G.scene === 'play') { G.paused = !G.paused; G.menu = 0; AU.sfx('select'); }
  switch (G.scene) {
    case 'title': updTitle(); break;
    case 'select': updSelect(); break;
    case 'card': G.st++; if (G.st > 200 || (G.st > 30 && anyConfirm()) || (G.st > 30 && TAP)) startLevel(); break;
    case 'play': if (G.paused) updPause(); else updPlay(); break;
    case 'clear': G.st++; if (G.st > 260 || (G.st > 60 && (anyConfirm() || TAP))) { G.lvl++; scene('card'); } break;
    case 'over': updOver(); break;
    case 'ending': G.st++; if (G.st % 24 === 0) for (let i = 0; i < 3; i++) fx('firework', rnd(30, W - 30), rnd(20, 90), { life: 40, c: pick(Math.random, [C.y, C.pk, C.c, C.gn2, C.o]) }); updFx(); if (G.st > 300 && (anyConfirm() || TAP)) { scene('title'); setMusic('title'); } break;
  }
  TAP = null;
  if (G.shake > 0) G.shake--; if (G.flash > 0) G.flash--; if (G.bannerT > 0) G.bannerT--;
  for (const f of G.snow) { f.y += f.s * 0.6; f.x += Math.sin((G.t + f.y) / 40) * 0.3 - (G.L && G.L.mode === 'auto' ? 1.2 : 0); if (f.y > H) { f.y = -2; f.x = Math.random() * W; } if (f.x < 0) f.x += W; if (f.x > W) f.x -= W; }
}
function updPlay() {
  activateSpawns(); spawners();
  updPlayer();
  for (const e of G.en) if (!e.dead) updEnemy(e);
  G.en = G.en.filter(e => !e.dead);
  updBoss(); updShots(); updFx(); updCamera();
}

// ===== Меню =====
function menuNav(n) { if (PR.u) { G.menu = (G.menu + n - 1) % n; AU.sfx('select'); } if (PR.d) { G.menu = (G.menu + 1) % n; AU.sfx('select'); } }
function tapItem(items) { if (!TAP) return -1; for (let i = 0; i < items.length; i++) if (Math.abs(TAP.y - (items[i].y + 4)) < 9) return i; return -1; }
function runItem(items, i) { G.menu = i; items[i].act(); }
function titleItems() {
  const it = [{ label: __t('НАЧАТЬ ИГРУ'), act: () => { G.startLvl = 0; scene('select'); AU.sfx('select'); } }];
  if (save.max > 0) it.push({ label: __t('УРОВЕНЬ: ') + ((G.startPick || 0) + 1) + ' ' + LV[G.startPick || 0].name, act: () => { G.startLvl = G.startPick || 0; scene('select'); AU.sfx('select'); }, lr: d => { G.startPick = clamp((G.startPick || 0) + d, 0, save.max); AU.sfx('select'); } });
  it.push({ label: __t('СЛОЖНОСТЬ: ') + DF().name, act: () => { save.diff = save.diff ? 0 : 1; store(); AU.sfx('select'); }, lr: () => { save.diff = save.diff ? 0 : 1; store(); AU.sfx('select'); } });
  it.push({ label: __t('ЗВУК: ') + (save.sound ? __t('ВКЛ') : __t('ВЫКЛ')), act: () => { save.sound = save.sound ? 0 : 1; AU.on = !!save.sound; store(); AU.sfx('select'); } });
  it.forEach((x, i) => x.y = 90 + i * 11);
  return it;
}
function updTitle() {
  G.st++; if (G.musicName !== 'title') setMusic('title');
  if (G.startPick == null) G.startPick = save.max;
  const it = titleItems(); G.items = it; menuNav(it.length); G.menu = Math.min(G.menu, it.length - 1);
  if ((PR.l || PR.r) && it[G.menu].lr) it[G.menu].lr(PR.l ? -1 : 1);
  const ti = tapItem(it); if (ti >= 0) { runItem(it, ti); return; }
  if (PR.a || PR.s) it[G.menu].act();
}
function updSelect() {
  G.st++;
  if (PR.l || PR.r) { save.hero = save.hero ? 0 : 1; AU.sfx('select'); }
  if (TAP) { const k = TAP.x < W / 2 ? 0 : 1; if (k === save.hero && TAP.y > 30 && TAP.y < 150) { confirmHero(); return; } save.hero = k; AU.sfx('select'); if (TAP.y > 150) { confirmHero(); return; } }
  if (G.st > 10 && (PR.a || PR.s)) confirmHero();
  if (PR.b) { scene('title'); }
}
function confirmHero() { store(); G.H = HEROES[save.hero]; startGame(G.startLvl || 0); }
function pauseItems() {
  const it = [
    { label: __t('ПРОДОЛЖИТЬ'), act: () => { G.paused = false; } },
    { label: __t('ЗВУК: ') + (save.sound ? __t('ВКЛ') : __t('ВЫКЛ')), act: () => { save.sound = save.sound ? 0 : 1; AU.on = !!save.sound; store(); } },
    { label: __t('В ГЛАВНОЕ МЕНЮ'), act: () => { G.paused = false; scene('title'); setMusic('title'); } }
  ];
  it.forEach((x, i) => x.y = 86 + i * 14); return it;
}
function updPause() {
  const it = pauseItems(); G.items = it; menuNav(it.length);
  const ti = tapItem(it); if (ti >= 0) { runItem(it, ti); AU.sfx('select'); return; }
  if (PR.a || PR.s) { it[G.menu].act(); AU.sfx('select'); }
}
function overItems() {
  const it = [];
  if (G.cont > 0) it.push({ label: __t('ПРОДОЛЖИТЬ') + (G.cont < 50 ? ' (' + G.cont + ')' : ''), act: () => { G.cont--; G.score = 0; G.lives = DF().lives - 1; G.nextLife = 30000; G.keepW = 'N'; scene('card'); } });
  it.push({ label: __t('В ГЛАВНОЕ МЕНЮ'), act: () => { scene('title'); setMusic('title'); } });
  it.forEach((x, i) => x.y = 110 + i * 14); return it;
}
function updOver() {
  G.st++; if (G.st < 50) return;
  const it = overItems(); G.items = it; menuNav(it.length);
  const ti = tapItem(it); if (ti >= 0) { runItem(it, ti); AU.sfx('select'); return; }
  if (PR.a || PR.s) { it[G.menu].act(); AU.sfx('select'); }
}

// ===== Рисование =====
const sx = x => Math.round(x - G.cam.x), sy = y => Math.round(y - G.cam.y);
function drawBG() {
  const L = G.L, th = L.th, cam = G.cam;
  const extra = L.mode === 'auto' ? G.t * 1.6 : 0;
  g.drawImage(bgLayer(th, 0), 0, 0);
  const lay = (n, f, e) => {
    const c = bgLayer(th, n);
    if (L.mode === 'v') { const oy = ((cam.y * f) % H + H) % H; g.drawImage(c, 0, -oy); g.drawImage(c, 0, H - oy); }
    else { const ox = ((cam.x * f + e) % W + W) % W; g.drawImage(c, -Math.round(ox), 0); g.drawImage(c, W - Math.round(ox), 0); }
  };
  lay(1, 0.15, extra * 0.3); lay(2, 0.4, extra);
  if (th === 'train') { // рельсы мчатся назад
    const ry = sy(186); g.fillStyle = '#3c2c2c'; g.fillRect(0, ry, W, 3); g.fillStyle = C.g1; g.fillRect(0, ry - 1, W, 1);
    g.fillStyle = '#5c3c2c'; const o = (G.t * 4) % 20; for (let x = -o; x < W; x += 20) g.fillRect(x, ry + 2, 8, 3);
  }
}
function drawTiles() {
  const M = G.M, cam = G.cam, th = G.L.th, T = THEMES[th];
  const x0 = Math.floor(cam.x / TS), y0 = Math.max(0, Math.floor(cam.y / TS));
  for (let ty = y0; ty <= y0 + 12; ty++) for (let tx = x0; tx <= x0 + 20; tx++) {
    const v = tget(M, tx, ty); if (!v || tx < 0 || tx >= M.cols) continue;
    const X = tx * TS - Math.round(cam.x), Y = ty * TS - Math.round(cam.y);
    const above = tget(M, tx, ty - 1), open = !solidT(above);
    if (v === 1) g.drawImage(tileSpr(th, open ? 'top' : 'fill'), X, Y);
    else if (v === 2) g.drawImage(tileSpr(th, 'plat'), X, Y);
    else if (v === 4) g.drawImage(tileSpr(th, 'block'), X, Y);
    else if (v === 3) {
      if (T.haz === 'lava' || T.haz === 'acid') {
        const c1 = T.haz === 'lava' ? '#f87818' : '#58d838', c2 = T.haz === 'lava' ? '#fcd848' : '#c8f878', c0 = T.haz === 'lava' ? '#c83000' : '#2c8c1c';
        g.fillStyle = c0; g.fillRect(X, Y, TS, TS);
        if (open) { g.fillStyle = c1; g.fillRect(X, Y + 2, TS, 6); for (let i = 0; i < TS; i += 2) { const h = Math.round(2 + Math.sin((tx * TS + i) / 5 + G.t / 8) * 2); g.fillStyle = c2; g.fillRect(X + i, Y + 2 - h + 2, 2, 2); } }
      } else { if (open) { g.drawImage(tileSpr(th, 'fill'), X, Y); g.drawImage(tileSpr(th, 'spike'), X, Y - 6); } else g.drawImage(tileSpr(th, 'fill'), X, Y); }
    }
    if (th === 'train' && v === 1 && ty === 9 && !tget(M, tx, 10) && tx % 3 === 1) { g.fillStyle = C.d; g.fillRect(X + 2, Y + 16, 12, 6); g.fillStyle = C.g1; g.fillRect(X + 4, Y + 17, 8, 4); g.fillStyle = C.g2; g.fillRect(X + 7, Y + 18 + ((G.t >> 2) & 1), 2, 2); }
  }
}
function drawArm(x, y, nx, ny, col, gcol, key) {
  const P = pen(g), ex = x + nx * 5, ey = y + ny * 5, gx = ex + nx * 7, gy = ey + ny * 7;
  P.L(x, y, gx, gy, 5, C.k);
  P.L(x, y, ex, ey, 2, col); P.L(ex, ey, gx, gy, 3, C.g1); P.L(ex + nx, ey + ny, gx - nx, gy - ny, 1, C.g2);
  P.R(gx - 1, gy - 1, 2, 2, gcol);
}
function drawPlayer() {
  const p = G.p; if (!p) return;
  const key = G.H.key, s = KIDS[key], X = sx(p.x), Y = sy(p.y);
  if (p.dead) { if (p.pit) return; if ((p.deadT >> 2) & 1 || p.deadT < 30) blit(g, kidProne(key, true), X, Y, p.face < 0, false, 'v'); return; }
  if (p.inv > 0 && (p.inv >> 2) & 1) return;
  const n = norm(p.ax, p.ay);
  if (p.tuck) { blit(g, kidTuck(key, ((G.t / 4) | 0) % 4), X, Y - 9, p.face < 0); }
  else if (p.prone) { blit(g, kidProne(key), X, Y, p.face < 0); drawArm(X + p.face * 8, Y - 6, p.face, 0, s.top, s.gun); }
  else {
    const pose = !p.onG ? 'air' : p.vx ? 1 + ((p.anim / 6) | 0) % 4 : 0;
    const back = n.y < -0.5 && Math.abs(n.x) < 0.5;
    blit(g, kidSpr(key, pose), X, Y + 1, p.face < 0);
    const shx = X + (p.face > 0 ? 1 : -1) * (back ? 1 : 0), shy = Y - 14 + (pose === 1 || pose === 3 ? 1 : 0);
    drawArm(shx, shy, n.x, n.y, s.top, s.gun);
  }
  if (p.shield > 0 && ((p.shield > 120) || (G.t >> 2) & 1)) {
    g.strokeStyle = (G.t >> 2) & 1 ? C.y : C.w; g.lineWidth = 1; g.beginPath(); g.arc(X, Y - 12, 15 + Math.sin(G.t / 5), 0, Math.PI * 2); g.stroke();
  }
}
function drawEnemy(e) {
  const X = sx(e.x), Y = sy(e.y), fl = e.face > 0, wh = e.flash > 0;
  const f = (G.t >> 3) & 3;
  switch (e.type) {
    case 'run': blit(g, EN_SPR.run(e.onG ? f : 1), X, Y + 1, fl, wh); break;
    case 'larva': blit(g, EN_SPR.larva(f & 1), X, Y + 1, fl, wh); break;
    case 'gun': {
      blit(g, EN_SPR.gun(0), X, Y + 1, fl, wh);
      const a = e.ang != null ? e.ang : (fl ? 0 : Math.PI);
      const P = pen(g); P.L(X + e.face * 2, Y - 14, X + e.face * 2 + Math.cos(a) * 9, Y - 14 + Math.sin(a) * 9, 4, C.k); P.L(X + e.face * 2, Y - 14, X + e.face * 2 + Math.cos(a) * 8, Y - 14 + Math.sin(a) * 8, 2, C.g1);
      break;
    }
    case 'drone': blit(g, EN_SPR.drone(G.t & 1), X, Y + 5, false, wh); break;
    case 'hop': blit(g, EN_SPR.hop(e.onG ? 0 : 1), X, Y + 1, fl, wh); break;
    case 'mortar': if (G.L.th === 'forest') blit(g, EN_SPR.snowman(e.f > 0 ? 1 : 0), X, Y + 1, fl, wh); else blit(g, EN_SPR.mortar(e.f > 0 ? 1 : 0), X, Y + 1, fl, wh); break;
    case 'turret': {
      const P = pen(g), a = e.ang;
      P.L(X, Y - 8, X + Math.cos(a) * 12, Y - 8 + Math.sin(a) * 12, 5, C.k); P.L(X, Y - 8, X + Math.cos(a) * 11, Y - 8 + Math.sin(a) * 11, 3, C.g0);
      blit(g, EN_SPR.turretB(), X, Y + 1, false, wh); break;
    }
    case 'hatch': blit(g, EN_SPR.hatch(e.f || 0), X, Y, false, wh); break;
    case 'mouth': blit(g, EN_SPR.mouth(e.open > 0 ? 1 : 0), X, Y + 1, false, wh); break;
    case 'crate': blit(g, EN_SPR.crate(e.hp < 2 ? 1 : 0), X, Y + 1, false, wh); break;
    case 'pod': blit(g, EN_SPR.pod(e.open), X, Y + 2, false, wh); break;
    case 'rock': {
      const ice = G.L.th === 'forest' || G.L.th === 'falls';
      if (e.st === 'warn' && (G.t >> 2) & 1) { g.fillStyle = C.r; g.fillRect(X - 1, 22, 3, 6); }
      blit(g, EN_SPR.rock(ice ? 1 : 0), X + (e.st === 'hang' && Math.abs(G.p.x - e.x) < 50 ? ((G.t >> 1) & 1) : 0), Y, false, wh); break;
    }
    case 'gift': blit(g, EN_SPR.gift((G.t >> 3) & 1), X, Y + 4, false, wh); break;
  }
}
function drawBoss() {
  const b = G.boss; if (!b) return;
  const wh = b.flash > 0 && (b.flash & 1), P = pen(g);
  const dy = b.dying ? ((G.t >> 1) & 1) : 0;
  switch (b.type) {
    case 'walker': {
      const X = sx(b.x), Y = sy(b.y), ph = b.walk ? Math.sin(G.t / 8) * 4 : 0;
      blit(g, BOSS_SPR.leg(), X + 14 + ph, Y, true); blit(g, BOSS_SPR.leg(), X - 14 - ph, Y, true);
      blit(g, BOSS_SPR.walker(), X, Y - 8 + Math.abs(ph) * 0.3 + dy, true, wh); break;
    }
    case 'crab': {
      const bx = sx(b.sx || b.x), by = sy(b.y);
      for (const c of b.claws) { P.L(bx + c.s * 36, by + 30, sx(c.x), sy(c.y) + 2, 7, C.k); P.L(bx + c.s * 36, by + 30, sx(c.x), sy(c.y) + 2, 5, '#3c8cc8'); }
      blit(g, BOSS_SPR.crab(), bx, by + 48 + dy, false, wh);
      for (const c of b.claws) blit(g, BOSS_SPR.claw(), sx(c.x), sy(c.y) + 30, c.s < 0, false);
      break;
    }
    case 'tank': {
      const X = sx(b.x), Y = sy(b.y), w2 = b.warn && (G.t >> 2) & 1;
      P.L(X - 14, Y - 36, X - 14 + Math.cos(b.ang) * 22, Y - 36 + Math.sin(b.ang) * 22, 6, C.k); P.L(X - 14, Y - 36, X - 14 + Math.cos(b.ang) * 21, Y - 36 + Math.sin(b.ang) * 21, 4, '#4c5c2c');
      blit(g, BOSS_SPR.tankTop(), X - 14, Y - 24 + dy, true, wh || w2);
      blit(g, BOSS_SPR.tank(), X, Y + 1, true, w2);
      break;
    }
    case 'ship': {
      const X = sx(b.x), Y = sy(b.y);
      blitC(g, BOSS_SPR.ship(), X, Y + dy, wh ? 'W' : '');
      blitC(g, BOSS_SPR.shipGun(), X - 40, Y + 22); blitC(g, BOSS_SPR.shipGun(), X + 40, Y + 22);
      if ((G.t >> 1) & 1) { g.fillStyle = C.or; g.fillRect(X - 62, Y - 2, 4, 6); g.fillRect(X + 58, Y - 2, 4, 6); }
      break;
    }
    case 'worm': {
      if (!b.vis) break;
      for (let i = 6; i >= 1; i--) { const q = b.trail[b.trail.length - 1 - i * 7]; if (q && q.y < 168) blitC(g, BOSS_SPR.wormSeg(), sx(q.x), sy(q.y)); }
      blitC(g, BOSS_SPR.wormHead(), sx(b.x), sy(b.y), wh ? 'W' : '');
      break;
    }
    case 'king': {
      const X = sx(b.x), Y = sy(b.y + b.rise);
      blit(g, b.phase === 2 ? BOSS_SPR.kingOpen() : BOSS_SPR.king(), X, Y + dy, false, wh);
      if (b.phase === 1) { const on = (G.t >> 3) & 1; g.fillStyle = on ? C.r : C.or; g.fillRect(X - 26, Y - 66, 16, 8); g.fillRect(X + 10, Y - 66, 16, 8); }
      else { const r = 8 + Math.sin(G.t / 6) * 3; P.C(X, Y - 48, r + 3, C.m); P.C(X, Y - 48, r, wh ? C.w : C.pk); P.C(X - 2, Y - 50, 2, C.w); }
      for (const h of b.hands) if (h.hp > 0) blitC(g, BOSS_SPR.hand(h.st === 'slam' || h.st === 'rest' ? 1 : 0), sx(h.x), sy(h.y), h.fl > 0 && (h.fl-- & 1) ? 'W' : '');
      break;
    }
  }
}
function drawShots() {
  const P = pen(g);
  for (const s of G.ps) {
    const X = sx(s.x), Y = sy(s.y);
    if (s.k === 'L') { const n = norm(s.vx, s.vy); P.L(X - n.x * 14, Y - n.y * 14, X, Y, 3, C.b); P.L(X - n.x * 14, Y - n.y * 14, X, Y, 1, C.w); }
    else if (s.k === 'F') { P.C(X, Y, 3, C.or); P.C(X, Y, 1, C.y); }
    else if (s.k === 'V') { P.C(X, Y, 2, C.r); P.X(X, Y, C.w); }
    else { g.fillStyle = C.k; g.fillRect(X - 2, Y - 2, 4, 4); g.fillStyle = C.w; g.fillRect(X - 1, Y - 1, 3, 3); }
  }
  for (const s of G.es) {
    const X = sx(s.x), Y = sy(s.y), bl = (G.t >> 2) & 1;
    switch (s.k) {
      case 'wave': P.R(X - 5, Y - 9, 10, 10, bl ? C.w : C.b3); P.R(X - 3, Y - 12, 6, 3, C.w); break;
      case 'bubble': P.C(X, Y, 4, C.b2); P.C(X - 1, Y - 1, 1, C.w); break;
      case 'snow': P.C(X, Y, 3, C.w); P.X(X - 1, Y - 1, C.b3); break;
      case 'fire': P.C(X, Y, 3, bl ? C.or : C.r); P.X(X, Y, C.y); break;
      case 'shard': P.T(X - 2, Y + 3, X + 2, Y + 3, X, Y - 4, C.b3); break;
      case 'bolt': P.C(X, Y, 3, C.r); P.C(X, Y, 1, C.w); break;
      case 'bomb': case 'mine': case 'roll': P.C(X, Y, 3, C.d); P.X(X - 1, Y - 1, C.g1); P.X(X + 1, Y - 4, bl ? C.y : C.r); break;
      default: P.C(X, Y, 2, s.c || (bl ? C.or : C.y)); P.X(X, Y, C.w);
    }
  }
}
function drawPicks() {
  for (const k of G.picks) { if (k.t > 780 && (G.t >> 2) & 1) continue; blit(g, pickupSpr(k.item), sx(k.x), sy(k.y) + 1 + (k.land ? Math.sin(G.t / 8) : 0)); }
}
function drawFx() {
  const P = pen(g);
  for (const f of G.fx) {
    const X = sx(f.x), Y = sy(f.y), u = f.age / f.life;
    if (f.t === 'boom') { P.C(X, Y, f.r * (0.4 + u * 0.8), u < 0.3 ? C.w : u < 0.6 ? C.y : C.or); if (u > 0.5) P.C(X, Y, f.r * (u - 0.4), C.r0); }
    else if (f.t === 'spark') P.R(X, Y, 2, 2, f.c || C.y);
    else if (f.t === 'flash') P.C(X, Y, 3 - f.age * 0.5, f.age < 2 ? C.w : C.y);
  }
}
function drawSnow() {
  const th = G.L ? G.L.th : 'forest';
  if (!(THEMES[th] && THEMES[th].snow) && th !== 'train') { if (th === 'lava') { g.fillStyle = C.or; for (const f of G.snow) if (f.s > 1) g.fillRect(f.x | 0, (H - f.y) | 0, 1, 1); } return; }
  g.fillStyle = C.w; for (const f of G.snow) g.fillRect(f.x | 0, f.y | 0, f.s > 0.9 ? 2 : 1, f.s > 0.9 ? 2 : 1);
}
function drawHUD() {
  const p = G.p;
  g.drawImage(faceIcon(G.H.key), 3, 3);
  if (DF().hp > 1) for (let i = 0; i < DF().hp; i++) { const x = 40 + i * 9, on = i < p.hp; const P = pen(g); P.C(x, 8, 2, on ? C.r : C.g0); P.C(x + 3, 8, 2, on ? C.r : C.g0); P.T(x - 2, 9, x + 5, 9, x + 1.5, 13, on ? C.r : C.g0); }
  if (p.wpn !== 'N') blit(g, pickupSpr(p.wpn), 78 + (DF().hp > 1 ? 0 : -30), 18);
  const b = G.boss;
  if (b && b.ready) { g.fillStyle = C.k; g.fillRect(98, 170, 124, 7); g.fillStyle = C.g0; g.fillRect(100, 172, 120, 3); g.fillStyle = b.flash ? C.w : C.r; g.fillRect(100, 172, Math.round(120 * b.hp / b.max), 3); }
}
function T(s, x, y, col, sz, al, sh) {
  sz = sz || 8;
  ctx.font = (sz * K) + 'px "Press Start 2P", monospace';
  ctx.textAlign = al || 'left'; ctx.textBaseline = 'top';
  const X = __t.x(ctx, String(s).length * sz * K, Math.round(x * K), al || 'left', W * K, sz * K), Y = Math.round(y * K);
  if (sh !== false) { ctx.fillStyle = '#000'; const o = Math.max(1, Math.round(K * sz / 8)); ctx.fillText(s, X + o, Y + o); }
  ctx.fillStyle = col || C.w; ctx.fillText(s, X, Y);
}
function TB(s, x, y, col, sz, ocol) {
  sz = sz || 16;
  ctx.font = (sz * K) + 'px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const X = __t.x(ctx, String(s).length * sz * K, Math.round(x * K), 'center', W * K, sz * K), Y = Math.round(y * K), o = K * 2;
  ctx.fillStyle = '#000'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) ctx.fillText(s, X + dx * o, Y + dy * o + K * 2);
  ctx.fillStyle = ocol || C.r; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillText(s, X + dx * K, Y + dy * K);
  ctx.fillStyle = col || C.y; ctx.fillText(s, X, Y);
}
function wrap(s, n) { const out = []; let line = ''; for (const w of s.split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line.trim()); line = w; } else line += ' ' + w; } if (line.trim()) out.push(line.trim()); return out; }
function pad(n, k) { return String(Math.max(0, n | 0)).padStart(k, '0'); }
function drawOverlay() {
  const p = G.p;
  T('x' + G.lives, 19, 5, C.w, 8);
  if (p.wpn !== 'N') T(PICK_LETTER[p.wpn] || '', 78 + (DF().hp > 1 ? 0 : -30), 7, C.w, 6, 'center');
  T(pad(G.score, 7), W - 4, 4, C.w, 8, 'right');
  T((G.lvl + 1) + '-' + LV.length, W - 4, 14, C.g2, 6, 'right');
  for (const k of G.picks) if (PICK_LETTER[k.item] && !(k.t > 780 && (G.t >> 2) & 1)) T(PICK_LETTER[k.item], sx(k.x), sy(k.y) - 11 + (k.land ? Math.sin(G.t / 8) : 0), C.w, 6, 'center');
  if (G.boss && G.boss.ready) T(G.boss.name, W / 2, 162, C.w, 6, 'center');
  for (const q of G.pops) T(String(q.txt), sx(q.x), sy(q.y), q.col, 6, 'center');
  if (G.bannerT > 0) TB(G.banner, W / 2, 54, C.y, G.banner.length > 12 ? 10 : 14);
  if (G.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, cv.width, cv.height);
    TB(__t('ПАУЗА'), W / 2, 50, C.y, 16);
    G.items.forEach((it, i) => T((G.menu === i ? '> ' : '  ') + it.label, W / 2, it.y, G.menu === i ? C.y : C.w, 8, 'center'));
  }
}
function render() {
  ctx.imageSmoothingEnabled = false; g.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  switch (G.scene) {
    case 'title': renderTitle(); break;
    case 'select': renderSelect(); break;
    case 'card': renderCard(); break;
    case 'play': renderPlay(); break;
    case 'clear': renderClear(); break;
    case 'over': renderOver(); break;
    case 'ending': renderEnding(); break;
  }
}
function present() { ctx.drawImage(buf, 0, 0, W * K, H * K); }
function renderPlay() {
  const shx = G.shake ? Math.round(rnd(-2, 2)) : 0, shy = G.shake ? Math.round(rnd(-2, 2)) : 0;
  g.save(); g.translate(shx, shy);
  drawBG(); drawTiles(); drawPicks();
  for (const e of G.en) drawEnemy(e);
  drawBoss(); drawPlayer(); drawShots(); drawFx(); drawSnow();
  g.restore();
  drawHUD();
  if (G.flash) { g.fillStyle = 'rgba(255,255,255,' + (G.flash / 14) + ')'; g.fillRect(0, 0, W, H); }
  present(); drawOverlay();
}
function sceneBG(th, scroll) {
  g.drawImage(bgLayer(th, 0), 0, 0);
  for (const [n, f] of [[1, 0.3], [2, 0.7]]) { const c = bgLayer(th, n), o = Math.round((G.t * f * scroll) % W); g.drawImage(c, -o, 0); g.drawImage(c, W - o, 0); }
  g.fillStyle = '#e8f0f8'; g.fillRect(0, 150, W, 30); g.fillStyle = C.b3; g.fillRect(0, 150, W, 2);
}
function renderTitle() {
  G.L = null; sceneBG('forest', 1); drawSnow();
  const bob = Math.round(Math.sin(G.t / 20) * 2);
  blit(g, portrait('nik'), 46, 112 + bob); blit(g, portrait('vera'), 274, 112 - bob);
  const run = 1 + ((G.t / 6) | 0) % 4;
  blit(g, kidSpr('nik', run), 120 + Math.sin(G.t / 60) * 6, 168); blit(g, kidSpr('vera', run), 200 + Math.sin(G.t / 60 + 2) * 6, 168);
  present();
  TB(__t('ОГНЕННЫЙ'), W / 2, 14, C.y, 18, C.r); TB(__t('РЕЙД'), W / 2, 38, C.or, 22, C.r);
  T(__t('НИКИТА И ВЕРА ПРОТИВ РОБОТОВ'), W / 2, 70, C.w, 6, 'center');
  const it = G.items.length && G.scene === 'title' ? G.items : titleItems();
  it.forEach((x, i) => T((G.menu === i ? '> ' : '') + x.label + (G.menu === i && x.lr ? ' <>' : ''), W / 2, x.y, G.menu === i ? C.y : C.w, 6, 'center'));
  T(TOUCHUI ? __t('ДЖОЙСТИК: БЕГ И ПРИЦЕЛ. ВНИЗ+ПРЫЖОК: СПРЫГНУТЬ') : __t('СТРЕЛКИ: БЕГ И ПРИЦЕЛ  Z: ОГОНЬ  X: ПРЫЖОК'), W / 2, 133, C.g2, 5, 'center');
  T(__t('РЕКОРД ') + pad(save.hi, 7), W / 2, 172, C.g2, 6, 'center');
}
function renderSelect() {
  sceneBG('forest', 0.4);
  for (let i = 0; i < 2; i++) {
    const k = HEROES[i], on = save.hero === i, cx = i ? 240 : 80;
    g.fillStyle = on ? 'rgba(248,184,0,0.35)' : 'rgba(0,0,0,0.45)'; g.fillRect(cx - 56, 26, 112, 120);
    g.fillStyle = on ? C.y : C.g1; g.fillRect(cx - 56, 26, 112, 2); g.fillRect(cx - 56, 144, 112, 2); g.fillRect(cx - 56, 26, 2, 120); g.fillRect(cx + 54, 26, 2, 120);
    blit(g, portrait(k.key), cx, 100 + (on ? Math.round(Math.sin(G.t / 8)) : 0));
    blit(g, kidSpr(k.key, on ? 1 + ((G.t / 6) | 0) % 4 : 0), cx, 170, i === 1 && !on);
  }
  present();
  TB(__t('ВЫБЕРИ ГЕРОЯ'), W / 2, 6, C.y, 12, C.r);
  for (let i = 0; i < 2; i++) {
    const k = HEROES[i], on = save.hero === i, cx = i ? 240 : 80;
    T(k.name, cx, 106, on ? C.y : C.w, 8, 'center');
    T(k.desc[0], cx, 120, C.w, 6, 'center'); T(k.desc[1], cx, 130, C.g2, 6, 'center');
  }
  if ((G.t >> 4) & 1) T(TOUCHUI ? __t('КОСНИСЬ ГЕРОЯ') : __t('< >  ВЫБОР   Z  СТАРТ'), W / 2, 152, C.w, 6, 'center');
}
function renderCard() {
  g.fillStyle = C.k; g.fillRect(0, 0, W, H);
  const L = LV[G.lvl]; g.drawImage(bgLayer(L.th, 0), 0, 0); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, W, H);
  blit(g, kidSpr(G.H.key, 1 + ((G.t / 6) | 0) % 4), W / 2, 150);
  present();
  T(__t('УРОВЕНЬ ') + (G.lvl + 1), W / 2, 30, C.w, 8, 'center');
  TB(L.name, W / 2, 46, C.y, L.name.length > 12 ? 11 : 14, C.r);
  const lines = wrap((G.lvl === 0 ? __t('Роботы с планеты Железяка украли все новогодние ёлки! ') : '') + L.text, 34);
  lines.forEach((s, i) => T(s, W / 2, 76 + i * 11, C.w, 6, 'center'));
  T(__t('ЖИЗНИ x') + (G.lives + 1) + '   ' + DF().name, W / 2, 162, C.g2, 6, 'center');
}
function renderClear() {
  sceneBG(LV[G.lvl].th, 0.2);
  blit(g, kidSpr(G.H.key, 0), W / 2, 150);
  present();
  TB(__t('УРОВЕНЬ ПРОЙДЕН!'), W / 2, 36, C.y, 12, C.r);
  T(__t('БОНУС  ') + (G.clearBonus || 0), W / 2, 74, C.w, 8, 'center');
  T(__t('ОЧКИ   ') + pad(G.score, 7), W / 2, 88, C.w, 8, 'center');
  if (G.st > 60 && (G.t >> 4) & 1) T(__t('ДАЛЬШЕ >'), W / 2, 166, C.y, 6, 'center');
}
function renderOver() {
  g.fillStyle = C.k; g.fillRect(0, 0, W, H);
  blit(g, kidProne(G.H.key, true), W / 2, 150, false, false, 'v');
  present();
  TB(__t('ИГРА ОКОНЧЕНА'), W / 2, 40, C.r, 14, C.r0);
  T(__t('ОЧКИ ') + pad(G.score, 7), W / 2, 76, C.w, 8, 'center');
  if (G.st >= 50) { const it = overItems(); it.forEach((x, i) => T((G.menu === i ? '> ' : '  ') + x.label, W / 2, x.y, G.menu === i ? C.y : C.w, 8, 'center')); }
}
function renderEnding() {
  sceneBG('forest', 0.3);
  const P = pen(g);
  // большая ёлка
  for (let i = 0; i < 4; i++) P.T(160, 40 + i * 22, 130 - i * 8, 78 + i * 22, 190 + i * 8, 78 + i * 22, '#1c8c3c');
  P.R(155, 144, 10, 8, C.br0);
  for (let i = 0; i < 14; i++) { const a = mkRngG(i + 3); P.C(140 + a() * 40, 60 + a() * 80, 2, pick(a, [C.r, C.y, C.b2, C.pk])); }
  P.C(160, 38, 4, C.y);
  blit(g, portrait('nik'), 70, 150); blit(g, portrait('vera'), 250, 150);
  for (const f of G.fx) if (f.t === 'firework') { const u = f.age / f.life; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; P.R(f.x + Math.cos(a) * u * 22, f.y + Math.sin(a) * u * 22 + u * u * 6, 2, 2, f.c); } }
  present();
  TB(__t('ПОБЕДА!'), W / 2, 6, C.y, 16, C.r);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 26 * K, cv.width, 12 * K);
  if (G.st > 40) T(__t('ВСЕ ЁЛКИ ВЕРНУЛИСЬ ДОМОЙ!'), W / 2, 29, C.w, 6, 'center');
  if (G.st > 100) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 154 * K, cv.width, 26 * K); T(__t('НОВЫЙ ГОД СПАСЁН!'), W / 2, 156, C.y, 6, 'center'); T(__t('НИКИТА И ВЕРА — ГЕРОИ!  ') + pad(G.score, 7), W / 2, 165, C.w, 6, 'center'); }
  if (G.st > 300 && (G.t >> 4) & 1) T(__t('СПАСИБО ЗА ИГРУ!'), W / 2, 174, C.g2, 5, 'center');
}

// ===== Экран, касания, цикл =====
let TOUCHUI = false;
const pad_ = document.getElementById('pad'), knob = document.getElementById('knob');
function setTouchUI(on) { TOUCHUI = on; document.body.classList.toggle('touch', on); layout(); }
function layout() {
  const vw = window.innerWidth, vh = window.innerHeight, portraitM = vh > vw;
  let s;
  if (TOUCHUI && !portraitM) { const side = Math.min(170, vw * 0.19); s = Math.min((vw - 2 * side) / W, vh / H); if (s < (vh / H) * 0.62) s = Math.min(vw / W, vh / H); }
  else if (TOUCHUI && portraitM) s = Math.min(vw / W, (vh * 0.55) / H);
  else s = Math.min(vw / W, vh / H);
  const cw = Math.floor(W * s), ch = Math.floor(H * s);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  cv.style.left = Math.round((vw - cw) / 2) + 'px';
  cv.style.top = Math.round(TOUCHUI && portraitM ? Math.max(6, Math.min(40, (vh - ch) / 2 - 120)) : (vh - ch) / 2) + 'px';
  K = Math.max(1, Math.min(6, Math.ceil(s * (window.devicePixelRatio || 1))));
  cv.width = W * K; cv.height = H * K;
  document.body.classList.toggle('portrait', portraitM);
}
window.addEventListener('resize', layout);
function unlockAudio() { AU.init(); AU.resume(); AU.on = !!save.sound; if (G.musicName) AU.music(G.musicName); }
window.addEventListener('keydown', e => {
  const k = KEYMAP[e.code]; unlockAudio();
  if (k) { KEYS[k] = true; e.preventDefault(); }
  if (TOUCHUI && k) setTouchUI(false);
});
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) KEYS[k] = false; });
window.addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; for (const k in TOUCH) TOUCH[k] = false; if (G.scene === 'play') G.paused = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.scene === 'play') G.paused = true; });
window.addEventListener('pointerdown', e => { unlockAudio(); if (e.pointerType === 'touch' && !TOUCHUI) setTouchUI(true); }, true);
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect();
  TAP = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  if (G.scene === 'play' && !G.paused) TAP = null;
});
const padIds = new Set();
function padSet(e) {
  const r = pad_.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), R = r.width / 2;
  TOUCH.l = TOUCH.r = TOUCH.u = TOUCH.d = false;
  if (d > R * 0.18) { TOUCH.r = dx > d * 0.38; TOUCH.l = dx < -d * 0.38; TOUCH.d = dy > d * 0.38; TOUCH.u = dy < -d * 0.38; }
  const m = Math.min(d, R * 0.55) / (d || 1); knob.style.transform = `translate(${dx * m}px,${dy * m}px)`;
}
function padClear() { TOUCH.l = TOUCH.r = TOUCH.u = TOUCH.d = false; knob.style.transform = ''; }
pad_.addEventListener('pointerdown', e => { e.preventDefault(); padIds.add(e.pointerId); try { pad_.setPointerCapture(e.pointerId); } catch (_) { } padSet(e); });
pad_.addEventListener('pointermove', e => { if (padIds.has(e.pointerId)) padSet(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad_.addEventListener(ev, e => { if (padIds.delete(e.pointerId) && padIds.size === 0) padClear(); });
document.querySelectorAll('.btn').forEach(b => {
  const k = b.dataset.k; const ids = new Set();
  b.addEventListener('pointerdown', e => { e.preventDefault(); ids.add(e.pointerId); try { b.setPointerCapture(e.pointerId); } catch (_) { } TOUCH[k] = true; b.classList.add('on'); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, e => { if (ids.delete(e.pointerId) && ids.size === 0) { TOUCH[k] = false; b.classList.remove('on'); } });
});
document.getElementById('pz').addEventListener('pointerdown', e => { e.preventDefault(); if (G.scene === 'play') { G.paused = !G.paused; G.menu = 0; AU.sfx('select'); } });
document.addEventListener('contextmenu', e => e.preventDefault());

let acc = 0, last = 0;
function frame(now) {
  if (!last) last = now;
  acc += Math.min(100, now - last); last = now;
  let n = 0;
  while (acc >= 1000 / 60 && n < 4) { step(); acc -= 1000 / 60; n++; }
  if (n) render();
  requestAnimationFrame(frame);
}
try {
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ save: Object.assign({}, save) }));
  if (hot && hot.ready) hot.ready(d => { if (d && d.save && !(localStorage.getItem(SAVE_KEY))) Object.assign(save, d.save); });
} catch (e) { }
G.H = HEROES[save.hero] || HEROES[0];
setTouchUI(!!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
layout();
if (document.fonts && document.fonts.load) document.fonts.load('16px "Press Start 2P"', __t('РЕЙД')).catch(() => { });
requestAnimationFrame(frame);
window.GAME = { G, step, render, IN, KEYS, TOUCH, LV, startGame, startLevel, spawnBoss, save, HEROES };
