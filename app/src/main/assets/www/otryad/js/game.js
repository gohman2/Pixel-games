'use strict';
// ===== «Дикий отряд»: игровая логика =====
const cv = document.getElementById('scr'), ctx = cv.getContext('2d');
const buf = newCanvas(W, H), g = buf.getContext('2d');
let K = 2;
const FT = 112, FB = 166, LANES = [124, 145, 166];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), sgn = v => v < 0 ? -1 : 1, lerp = (a, b, t) => a + (b - a) * t;
function mkRng(seed) { let s = (seed * 2654435761) >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ----- сохранение -----
const SAVE_KEY = 'dikiy-otryad-v1';
const save = { max: 0, hi: 0, hero: 0, sound: 1 };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { }
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }

// ----- ввод -----
const NAMES = ['l', 'r', 'u', 'd', 'a', 'b', 'c', 's', 'p'];
const IN = {}, PR = {}, PREV = {}, KEYS = {}, TOUCH = {};
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyZ: 'a', KeyJ: 'a', KeyX: 'b', KeyK: 'b', Space: 'b', KeyC: 'c', KeyL: 'c', Enter: 's', Escape: 'p', KeyP: 'p' };
let TAP = null;
function pollInput() {
  for (const k of NAMES) { const v = !!(KEYS[k] || TOUCH[k]); PR[k] = v && !PREV[k]; IN[k] = v; PREV[k] = v; }
}
function anyConfirm() { return PR.a || PR.s || PR.c; }

// ----- данные -----
const HEROES = [
  { name: __t('ВИХРЬ'), spec: 'fox', spd: 1.55, pow: 1, jump: 4.5, kind: __t('ЛИС'), desc: __t('БЫСТРЫЙ И ЛОВКИЙ'), st: [3, 2], board: C.c },
  { name: __t('БУЛАТ'), spec: 'bear', spd: 1.2, pow: 1.45, jump: 4.15, kind: __t('МЕДВЕДЬ'), desc: __t('МЕДЛЕННЫЙ, НО МОЩНЫЙ'), st: [2, 3], board: C.y }
];
const EN = {
  rat: { spec: 'rat', hp: 10, spd: 0.8, dmg: 2, reach: 22, wind: 16, score: 100, ai: 'melee' },
  rat2: { spec: 'rat2', hp: 14, spd: 1.0, dmg: 3, reach: 22, wind: 12, score: 150, ai: 'melee' },
  spring: { spec: 'spring', hp: 9, spd: 0.9, dmg: 3, score: 150, ai: 'leap' },
  gunner: { spec: 'gunner', hp: 9, spd: 0.8, dmg: 2, score: 200, ai: 'gun' },
  shield: { spec: 'shield', hp: 16, spd: 0.6, dmg: 3, reach: 24, wind: 18, score: 250, ai: 'melee', guard: true },
  brute: { spec: 'brute', hp: 34, spd: 0.5, dmg: 5, reach: 30, wind: 26, score: 400, ai: 'melee', armor: true, h: 42, w: 10 },
  blade: { spec: 'blade', hp: 12, spd: 1.5, dmg: 3, reach: 26, wind: 10, score: 300, ai: 'blade' },
  drone: { hp: 4, spd: 1.2, dmg: 2, score: 150, ai: 'fly', h: 14, w: 9 }
};
const LV = [
  { name: __t('РЖАВЫЙ КАНЬОН'), story: __t('Крысоботы Профессора Шестерни перекрыли каньон. Пробейся к их заводу!'), mode: 'brawl', theme: 'canyon', len: 1650, music: 'l1', boss: 'dozer',
    waves: [{ x: 140, e: ['rat', 'rat'] }, { x: 420, e: ['rat', 'rat', 'rat'] }, { x: 720, e: ['spring', 'rat', 'spring'] }, { x: 1020, e: ['rat', 'spring', 'rat', 'rat'] }],
    props: [[300, 140, 'crate'], [580, 160, 'barrel'], [880, 128, 'crate'], [1200, 150, 'crate']] },
  { name: __t('ТУРБО-ТОННЕЛЬ'), story: __t('Завод связан с городом длинным тоннелем. Вставай на доску и жми на газ!'), mode: 'runner', theme: 'tunnel', dist: 11000, v0: 3.2, v1: 5.0, music: 'l2', boss: 'biker', arena: 'tunnelB' },
  { name: __t('ЛИФТОВАЯ ШАХТА'), story: __t('Грузовой лифт едет в глубину. Сверху прыгают крысоботы и летят дроны.'), mode: 'elev', theme: 'shaft', music: 'l3', boss: 'crane',
    waves: [['rat', 'rat', 'drone'], ['gunner', 'rat', 'spring'], ['drone', 'drone', 'rat', 'rat'], ['gunner', 'gunner', 'spring', 'rat'], ['spring', 'drone', 'rat2', 'gunner', 'drone']] },
  { name: __t('ЛЕДЯНАЯ РЕКА'), story: __t('Шахта вывела к замёрзшей реке. Держись на доске и следи за сосульками!'), mode: 'runner', theme: 'river', dist: 13000, v0: 3.6, v1: 5.6, music: 'l4', boss: 'crab', arena: 'iceB' },
  { name: __t('НЕОНОВЫЙ КВАРТАЛ'), story: __t('Город захватила банда Диджея Вольта. Тут враги с щитами и клинками.'), mode: 'brawl', theme: 'city', len: 2300, music: 'l5', boss: 'volt',
    waves: [{ x: 140, e: ['rat2', 'rat2', 'gunner'] }, { x: 440, e: ['shield', 'rat2', 'rat2'] }, { x: 760, e: ['blade', 'blade', 'drone'] }, { x: 1080, e: ['brute', 'rat2', 'gunner'] }, { x: 1400, e: ['shield', 'blade', 'drone', 'rat2'] }, { x: 1720, e: ['brute', 'shield', 'gunner', 'blade'] }],
    props: [[300, 150, 'barrel'], [650, 125, 'crate'], [1200, 160, 'barrel'], [1600, 130, 'crate'], [1900, 150, 'crate']] },
  { name: __t('КРЕПОСТЬ ШЕСТЕРНИ'), story: __t('Логово Профессора. Верни кристалл Долины. Это последний бой!'), mode: 'brawl', theme: 'fortress', len: 2150, music: 'l6', boss: 'mech',
    waves: [{ x: 140, e: ['rat2', 'rat2', 'blade', 'gunner'] }, { x: 450, e: ['shield', 'shield', 'drone', 'drone'] }, { x: 760, e: ['brute', 'blade', 'blade'] }, { x: 1060, e: ['gunner', 'gunner', 'shield', 'rat2', 'spring'] }, { x: 1360, e: ['brute', 'brute', 'drone'] }, { x: 1600, e: ['blade', 'shield', 'gunner', 'spring', 'rat2', 'drone'] }],
    props: [[300, 140, 'barrel'], [900, 160, 'crate'], [1450, 130, 'barrel'], [1750, 150, 'crate']] }
];
const ATK = [
  { dur: 11, a0: 3, a1: 5, reach: 24, dmg: 2, kind: 'jab', pose: 'jab' },
  { dur: 12, a0: 3, a1: 5, reach: 25, dmg: 2, kind: 'jab', pose: 'cross' },
  { dur: 20, a0: 5, a1: 8, reach: 28, dmg: 4, kind: 'heavy', knock: true, pose: 'heavy' }
];
ATK.kick = { reach: 24, dmg: 4, kind: 'kick', knock: true };
ATK.spin = { reach: 44, back: 44, dmg: 4, kind: 'spin', knock: true, dy: 16 };

// ----- состояние -----
const G = { scene: 'title', t: 0, st: 0, menu: 0, sel: 0, lvl: 0, hero: 0, score: 0, lives: 3, nextLife: 20000,
  p: null, en: [], fx: [], shots: [], picks: [], props: [], pops: [], cam: 0, len: W, lockX: null, wi: 0, queue: [], spawnT: 0, waitT: 0,
  mode: 'brawl', theme: 'canyon', L: null, boss: null, bossSpawned: false, shake: 0, hitstop: 0, go: 0, paused: false, banner: '', bannerT: 0,
  run: null, elevY: 0, endT: 0, musicName: '', items: [], tally: 0 };
function setMusic(n) { G.musicName = n; AU.music(n); }
function scene(s) { G.scene = s; G.st = 0; G.menu = 0; }

function newPlayer() {
  const h = HEROES[G.hero];
  return { k: 'p', x: 60, y: 140, z: 0, vx: 0, vz: 0, f: 1, hp: 20, max: 20, st: 'idle', t: 0, inv: 90, flash: 0, combo: 0, comboT: 0, atkId: 0, queued: false, air: false, meter: 0, h, lane: 1, punch: 0, hold: 0, w: 7, h2: 30 };
}
function startGame(lvl) { G.lvl = lvl; G.score = 0; G.lives = 3; G.nextLife = 20000; scene('card'); setMusic(''); AU.stop(); AU.sfx('start'); }
function startLevel() {
  const L = LV[G.lvl]; G.L = L;
  Object.assign(G, { en: [], fx: [], shots: [], picks: [], pops: [], boss: null, bossSpawned: false, lockX: null, wi: 0, queue: [], spawnT: 0, waitT: 0, cam: 0, elevY: 0, go: 0, endT: 0, bannerT: 0, paused: false, hitstop: 0, shake: 0 });
  G.mode = L.mode; G.theme = L.theme; G.len = L.len || W;
  const meter = G.p ? G.p.meter : 0;
  G.p = newPlayer(); G.p.meter = meter;
  G.props = (L.props || []).map(([x, y, t]) => ({ k: 'prop', t, x, y, z: 0, hp: 2, f: 1, flash: 0, w: 9, h: 22, hitId: -1 }));
  if (L.mode === 'runner') { G.run = { d: 0, v: L.v0, next: 260, rng: mkRng(G.lvl * 77 + 5), done: false, obs: [], endT: 0 }; Object.assign(G.p, { x: 70, y: LANES[1], lane: 1, st: 'ride' }); }
  else G.run = null;
  if (L.mode === 'elev') { G.waitT = 30; G.p.x = 160; }
  setMusic(L.music); scene('play');
  save.max = Math.max(save.max, G.lvl); save.hero = G.hero; store();
}

// ----- эффекты -----
function fx(t, x, y, z, o) { G.fx.push(Object.assign({ t, x, y, z, age: 0, life: 10, vx: 0, vy: 0, vz: 0 }, o || {})); }
function pop(txt, x, y, z, col, scr) { G.pops.push({ txt, x, y: y - z - 30, age: 0, col: col || C.w, scr }); }
function boom(x, y, z, big) { fx('boom', x, y, z, { life: big ? 26 : 18, r: big ? 22 : 14 }); for (let i = 0; i < 5; i++) fx('debris', x, y, z + 6, { life: 30, vx: rnd(-2, 2), vz: rnd(1, 3), c: i % 2 ? C.g1 : C.or }); }
function dust(x, y) { for (let i = 0; i < 3; i++) fx('dust', x + rnd(-8, 8), y, 0, { life: 16, vx: rnd(-0.6, 0.6), vz: 0.3 }); }
function addScore(n) {
  G.score += n;
  if (G.score >= G.nextLife) { G.nextLife += 25000; G.lives++; AU.sfx('1up'); if (G.p) pop(__t('+1 ЖИЗНЬ'), G.p.x, G.p.y, G.p.z, C.gn2, G.mode === 'runner'); }
}
function drop(x, y) {
  const r = Math.random();
  const t = r < 0.45 ? 'food' : r < 0.8 ? 'gem' : r < 0.95 ? 'cake' : '1up';
  G.picks.push({ k: 'pick', t, x, y: clamp(y, FT, FB), z: 6, vz: 2.5, age: 0 });
}

// ----- игрок получает урон -----
function hurtP(dmg, dir, knock) {
  const p = G.p;
  if (p.inv > 0 || ['down', 'air', 'dead', 'spin', 'respawn', 'getup'].includes(p.st) || G.endT > 0) return false;
  if (G.mode === 'runner') return false;
  p.hp -= dmg; p.flash = 8; G.shake = Math.max(G.shake, 5); AU.sfx('hurt');
  fx('spark', p.x, p.y, p.z + 18, { life: 8 });
  if (p.hp <= 0) { p.hp = 0; knock = true; }
  if (knock) { p.st = 'air'; p.vx = dir * 2.2; p.vz = 3; p.t = 0; }
  else { p.st = 'hurt'; p.t = 0; p.vx = dir * 2; p.inv = 26; }
  return true;
}
function loseLife() {
  const p = G.p;
  G.lives--;
  if (G.lives <= 0) { G.lives = 0; gameOver(); return; }
  p.hp = p.max; p.inv = 170; p.t = 0; p.flash = 0;
  if (G.mode === 'runner') { G.banner = __t('ЕЩЁ ПОПЫТКА!'); G.bannerT = 70; return; }
  p.st = 'respawn'; p.z = 110; p.vz = 0; p.x = clamp(p.x, G.cam + 40, G.cam + W - 40);
}
function gameOver() { save.hi = Math.max(save.hi, G.score); store(); scene('over'); AU.over(); G.musicName = ''; }

// ----- удары игрока -----
function playerHit(p, A) {
  const dmg = Math.round(A.dmg * p.h.pow);
  const x0 = A.back ? p.x - A.back : (p.f > 0 ? p.x - 2 : p.x - A.reach), x1 = A.back ? p.x + A.reach : (p.f > 0 ? p.x + A.reach : p.x + 2);
  const dy = A.dy || 8, z0 = p.z, z1 = p.z + 32;
  let hit = false;
  const tryHit = e => {
    if (e.hitId === p.atkId || e.dead) return;
    if (e.x + e.w < x0 || e.x - e.w > x1) return;
    if (Math.abs(e.y - p.y) > dy + (e.dyx || 0)) return;
    if (e.z > z1 || e.z + e.h < z0) return;
    e.hitId = p.atkId;
    const dir = A.back ? sgn(e.x - p.x) : p.f;
    const r = e.k === 'boss' ? hitBoss(e, dmg, A.kind, dir) : e.k === 'prop' ? hitProp(e, dir) : hitEnemy(e, dmg, !!A.knock, dir, A.kind);
    if (r) { hit = true; if (r !== 'block' && e.k !== 'prop') p.meter = Math.min(100, p.meter + 7); }
  };
  G.en.forEach(tryHit); if (G.boss) tryHit(G.boss); G.props.forEach(tryHit);
  if (hit) { AU.sfx(A.kind === 'jab' ? 'punch' : 'hit'); G.hitstop = A.kind === 'jab' ? 2 : 4; }
}
function hitProp(e, dir) {
  e.hp--; e.flash = 6; fx('spark', e.x, e.y, 12, { life: 6 });
  if (e.hp <= 0) { e.dead = true; for (let i = 0; i < 6; i++) fx('debris', e.x, e.y, 10, { life: 34, vx: rnd(-2, 2), vz: rnd(1, 3.5), c: e.t === 'barrel' ? C.r : C.br }); drop(e.x, e.y); addScore(50); }
  return true;
}
function hitEnemy(e, dmg, knock, dir, kind) {
  if (['dying', 'down', 'getup', 'air'].includes(e.st) || e.inv > 0) return false;
  const d = e.d;
  if (d.guard && kind !== 'kick' && kind !== 'spin' && !['wind', 'atk', 'hurt', 'air', 'drop'].includes(e.st) && e.f === -dir) {
    fx('clink', e.x + e.f * 8, e.y, e.z + 18, { life: 8 }); AU.sfx('block'); e.flash = 3; e.x += dir * 2; return 'block';
  }
  e.hp -= dmg; e.flash = 6; addScore(dmg * 10);
  fx('spark', e.x - dir * 3, e.y, e.z + 18, { life: 8 });
  if (e.type === 'drone') {
    if (e.hp <= 0) { e.dead = true; boom(e.x, e.y, e.z); AU.sfx('boom'); addScore(d.score); pop(d.score, e.x, e.y, e.z); if (Math.random() < 0.15) drop(e.x, e.y); }
    else { e.st = 'hurt'; e.t = 0; e.vx = dir * 2; }
    return true;
  }
  if (e.hp <= 0) knock = true;
  if (d.armor && e.hp > 0 && kind !== 'kick' && kind !== 'spin') {
    e.armorN++;
    if (kind === 'heavy' || e.armorN % 3 === 0) { e.st = 'hurt'; e.t = 0; e.vx = dir * 1.5; }
    return true;
  }
  if (knock) { e.st = 'air'; e.vx = dir * (kind === 'spin' ? 3.2 : 2.6); e.vz = 3; e.t = 0; e.bounced = false; e.z = Math.max(e.z, 1); }
  else { e.st = 'hurt'; e.t = 0; e.vx = dir * 1.6; }
  return true;
}
function hitBoss(b, dmg, kind, dir) {
  if (b.st === 'die' || b.st === 'intro' || b.inv > 0 || b.guard) { fx('clink', b.x - dir * 10, b.y, b.z + 24, { life: 8 }); AU.sfx('block'); return 'block'; }
  b.hp -= dmg; b.flash = 6; addScore(dmg * 10);
  fx('spark', b.x - dir * 12, b.y, b.z + 24, { life: 8 });
  if (b.hp <= 0) { b.hp = 0; b.st = 'die'; b.t = 0; G.shots = []; G.en.forEach(e => { if (e.st !== 'dying') { e.hp = 0; e.st = 'air'; e.vz = 2; e.vx = sgn(e.x - b.x) * 2; e.t = 0; } }); AU.sfx('roar'); }
  return true;
}

// ----- враги -----
function alive() { let n = 0; for (const e of G.en) if (e.st !== 'dying' && !e.dead) n++; return n; }
function tokens() { let n = 0; for (const e of G.en) if (['wind', 'wind2', 'atk', 'leap', 'dash', 'swoop'].includes(e.st)) n++; return n; }
function spawnEnemy(type, x, y) {
  const d = EN[type];
  const side = Math.random() < 0.65 ? 1 : -1;
  const e = { k: 'en', type, d, hp: d.hp, x: 0, y: y != null ? y : rnd(FT + 4, FB - 4), z: 0, vx: 0, vy: 0, vz: 0, f: -side, st: 'enter', t: 0, inv: 0, flash: 0, cd: 40 + Math.random() * 60, w: d.w || 7, h: d.h || 30, hitId: -1, armorN: 0, mv: 0 };
  if (x != null) { e.x = x; }
  else if (G.mode === 'elev' && type !== 'drone') { e.x = rnd(40, W - 40); e.z = 150; e.st = 'drop'; }
  else e.x = side > 0 ? G.cam + W + 18 : G.cam - 18;
  if (type === 'drone') e.z = 36;
  G.en.push(e); return e;
}
function moveTo(e, tx, ty, spd) {
  const dx = tx - e.x, dy = ty - e.y; let mv = 0;
  if (Math.abs(dx) > 2) { e.x += sgn(dx) * Math.min(spd, Math.abs(dx)); mv = 1; }
  if (Math.abs(dy) > 1.5) { e.y += sgn(dy) * Math.min(spd * 0.7, Math.abs(dy)); mv = 1; }
  for (const o of G.en) if (o !== e && o.type !== 'drone' && o.st !== 'dying' && o.st !== 'air' && Math.abs(o.x - e.x) < 14 && Math.abs(o.y - e.y) < 8) { e.y += e.y < o.y ? -0.5 : 0.5; e.x += e.x < o.x ? -0.3 : 0.3; }
  e.mv = mv;
}
function pDown() { const p = G.p; return ['down', 'air', 'dead', 'respawn', 'getup'].includes(p.st); }
function enemyStrike(e, reach, dmg, knock) {
  const p = G.p, dx = (p.x - e.x) * e.f;
  if (dx < -4 || dx > reach || Math.abs(p.y - e.y) > 8 || p.z > 24) return false;
  return hurtP(dmg, e.f, knock);
}
function touchP(e, rx, ry, rz, dmg, knock, dir) {
  const p = G.p;
  if (Math.abs(p.x - e.x) < rx && Math.abs(p.y - e.y) < ry && p.z < e.z + rz && e.z < p.z + 28) return hurtP(dmg, dir || sgn(p.x - e.x), knock);
  return false;
}
function commonState(e) {
  const d = e.d;
  switch (e.st) {
    case 'enter': {
      const tx = clamp(e.x, G.cam + 24, G.cam + W - 24);
      if (Math.abs(tx - e.x) < 2) { e.st = 'idle'; e.t = 0; } else { e.x += sgn(tx - e.x) * Math.max(1, d.spd); e.f = sgn(tx - e.x); e.mv = 1; }
      if (e.type === 'drone') e.z = 36 + Math.sin(G.t / 10) * 3;
      return true;
    }
    case 'drop': e.z += e.vz; e.vz -= 0.3; if (e.z <= 0) { e.z = 0; e.vz = 0; e.st = 'idle'; e.t = 0; G.shake = 3; AU.sfx('land'); dust(e.x, e.y); } return true;
    case 'hurt': e.x += e.vx; e.vx *= 0.8; if (e.t >= 14) { e.st = 'idle'; e.t = 0; e.cd = Math.max(e.cd, 24); } return true;
    case 'air':
      e.z += e.vz; e.vz -= 0.25; e.x += e.vx;
      if (Math.abs(e.vx) > 1.5) for (const o of G.en) {
        if (o !== e && o.type !== 'drone' && !['air', 'down', 'dying', 'getup', 'enter', 'drop'].includes(o.st) && Math.abs(o.x - e.x) < 14 && Math.abs(o.y - e.y) < 9 && o.z < 20) {
          o.hp -= 3; o.st = 'air'; o.vx = sgn(e.vx) * 2.2; o.vz = 2.6; o.t = 0; o.bounced = false; o.z = 1; fx('spark', o.x, o.y, 18, { life: 8 }); AU.sfx('hit'); addScore(50);
        }
      }
      if (e.x < G.cam + 8 || e.x > G.cam + W - 8) { e.vx = -e.vx * 0.5; e.x = clamp(e.x, G.cam + 8, G.cam + W - 8); }
      if (e.z <= 0 && e.vz < 0) {
        e.z = 0;
        if (!e.bounced) { e.bounced = true; e.vz = 1.6; e.vx *= 0.5; G.shake = Math.max(G.shake, 3); AU.sfx('land'); dust(e.x, e.y); }
        else { e.st = 'down'; e.t = 0; e.vx = 0; }
      }
      return true;
    case 'down': if (e.t >= 40) { if (e.hp <= 0) { e.st = 'dying'; e.t = 0; } else { e.st = 'getup'; e.t = 0; e.inv = 20; } } return true;
    case 'getup': if (e.t >= 16) { e.st = 'idle'; e.t = 0; e.cd = Math.max(e.cd, 30); } return true;
    case 'dying': if (e.t >= 36) { e.dead = true; addScore(d.score); pop(d.score, e.x, e.y, 0); if (Math.random() < 0.18) drop(e.x, e.y); } return true;
  }
  return false;
}
const AI = {
  melee(e) {
    const p = G.p, d = e.d, dx = p.x - e.x, dy = p.y - e.y;
    if (e.st === 'idle') {
      const side = dx > 0 ? -1 : 1, pd = pDown();
      moveTo(e, p.x + side * (pd ? 60 : d.reach - 6), p.y, d.spd);
      e.f = dx > 0 ? 1 : -1;
      if (!pd && Math.abs(dx) <= d.reach && Math.abs(dy) < 6 && e.cd <= 0 && tokens() < 2) { e.st = 'wind'; e.t = 0; }
    } else if (e.st === 'wind') { if (e.t >= d.wind) { e.st = 'atk'; e.t = 0; e.hitDone = false; AU.sfx('swing'); } }
    else if (e.st === 'atk') {
      if (e.t >= 3 && e.t <= 6 && !e.hitDone && enemyStrike(e, d.reach + 4, d.dmg, d.dmg >= 4)) e.hitDone = true;
      if (e.t >= 16) { e.st = 'idle'; e.t = 0; e.cd = 40 + Math.random() * 70; }
    } else { e.st = 'idle'; }
  },
  leap(e) {
    const p = G.p, dx = p.x - e.x, dy = p.y - e.y;
    if (e.st === 'idle') {
      moveTo(e, p.x - sgn(dx) * 70, p.y, e.d.spd); e.f = sgn(dx);
      if (!pDown() && Math.abs(dy) < 8 && Math.abs(dx) > 36 && Math.abs(dx) < 110 && e.cd <= 0 && tokens() < 2) { e.st = 'wind'; e.t = 0; }
    } else if (e.st === 'wind') { if (e.t >= 18) { e.st = 'leap'; e.t = 0; e.vx = sgn(dx) * clamp(Math.abs(dx) / 34, 1, 3); e.vz = 3.8; e.hitDone = false; e.f = sgn(dx); AU.sfx('jump'); } }
    else if (e.st === 'leap') {
      e.x += e.vx; e.z += e.vz; e.vz -= 0.23;
      if (!e.hitDone && touchP(e, 12, 8, 22, 3, true, sgn(e.vx))) e.hitDone = true;
      if (e.z <= 0) { e.z = 0; e.st = 'recover'; e.t = 0; dust(e.x, e.y); }
    } else if (e.st === 'recover') { if (e.t >= 32) { e.st = 'idle'; e.t = 0; e.cd = 60 + Math.random() * 60; } }
    else e.st = 'idle';
  },
  gun(e) {
    const p = G.p, dx = p.x - e.x, dy = p.y - e.y;
    if (e.st === 'idle') {
      const side = dx > 0 ? -1 : 1;
      const tx = clamp(p.x + side * 90, G.cam + 14, G.cam + W - 14);
      moveTo(e, tx, p.y, Math.abs(dx) < 34 ? e.d.spd * 1.5 : e.d.spd); e.f = sgn(dx);
      if (!pDown() && Math.abs(dy) < 5 && e.cd <= 0 && Math.abs(dx) > 40 && tokens() < 3) { e.st = 'wind'; e.t = 0; }
    } else if (e.st === 'wind') {
      if (e.t >= 24) { G.shots.push({ t: 'bolt', x: e.x + e.f * 14, y: e.y, z: 15, vx: e.f * 2.8, vy: 0, vz: 0, dmg: 2, age: 0 }); AU.sfx('shot'); e.st = 'recover'; e.t = 0; }
    } else if (e.st === 'recover') { if (e.t >= 24) { e.st = 'idle'; e.t = 0; e.cd = 90 + Math.random() * 80; } }
    else e.st = 'idle';
  },
  blade(e) {
    const p = G.p, d = e.d, dx = p.x - e.x, dy = p.y - e.y;
    if (e.st === 'idle') {
      if (p.st === 'atk' && Math.abs(dx) < 34 && Math.abs(dy) < 10 && Math.random() < 0.06) { e.st = 'hop'; e.t = 0; e.vx = -sgn(dx) * 2.6; e.vz = 2.4; return; }
      const side = dx > 0 ? -1 : 1;
      moveTo(e, p.x + side * (pDown() ? 70 : 24), p.y, d.spd); e.f = sgn(dx);
      if (!pDown() && Math.abs(dy) < 6 && e.cd <= 0 && tokens() < 2) {
        if (Math.abs(dx) <= d.reach) { e.st = 'wind'; e.t = 0; }
        else if (Math.abs(dx) < 110 && Math.random() < 0.03) { e.st = 'wind2'; e.t = 0; }
      }
    } else if (e.st === 'wind') { if (e.t >= d.wind) { e.st = 'atk'; e.t = 0; e.hitDone = false; AU.sfx('swing'); } }
    else if (e.st === 'atk') { if (e.t >= 2 && e.t <= 5 && !e.hitDone && enemyStrike(e, d.reach + 4, d.dmg, false)) e.hitDone = true; if (e.t >= 14) { e.st = 'idle'; e.t = 0; e.cd = 30 + Math.random() * 50; } }
    else if (e.st === 'wind2') { if (e.t >= 16) { e.st = 'dash'; e.t = 0; e.vx = e.f * 4.6; e.hitDone = false; AU.sfx('swing'); } }
    else if (e.st === 'dash') { e.x += e.vx; if (!e.hitDone && touchP(e, 12, 8, 30, 3, true, sgn(e.vx))) e.hitDone = true; if (e.t >= 18) { e.st = 'recover'; e.t = 0; } }
    else if (e.st === 'hop') { e.x += e.vx; e.z += e.vz; e.vz -= 0.25; if (e.z <= 0) { e.z = 0; e.st = 'idle'; e.t = 0; } }
    else if (e.st === 'recover') { if (e.t >= 22) { e.st = 'idle'; e.t = 0; e.cd = 50 + Math.random() * 50; } }
    else e.st = 'idle';
  },
  fly(e) {
    const p = G.p, dx = p.x - e.x;
    if (e.st === 'idle') {
      const tz = 36 + Math.sin((G.t + e.x) / 12) * 3;
      e.z += clamp(tz - e.z, -1, 1);
      moveTo(e, p.x + (dx > 0 ? -44 : 44), p.y - 2, e.d.spd); e.f = sgn(dx);
      if (!pDown() && e.cd <= 0 && tokens() < 3 && e.z > 26) { e.st = 'wind'; e.t = 0; AU.sfx('warn'); }
    } else if (e.st === 'wind') {
      if (e.t >= 26) { e.st = 'swoop'; e.t = 0; e.sx = (p.x - e.x) / 28; e.sy = (p.y - e.y) / 28; e.sz = (5 - e.z) / 28; e.hitDone = false; }
    } else if (e.st === 'swoop') {
      e.x += e.sx; e.y += e.sy; e.z += e.sz;
      if (!e.hitDone && touchP(e, 12, 8, 14, e.d.dmg, false, sgn(e.sx))) e.hitDone = true;
      if (e.t >= 30) { e.st = 'rise'; e.t = 0; }
    } else if (e.st === 'rise') { e.z += 1; e.x += e.sx * 0.5; if (e.z >= 34) { e.st = 'idle'; e.t = 0; e.cd = 90 + Math.random() * 70; } }
    else e.st = 'idle';
  }
};
function updEnemy(e) {
  e.t++; if (e.inv > 0) e.inv--; if (e.flash > 0) e.flash--; if (e.cd > 0) e.cd--;
  if (G.boss && G.boss.st === 'die') { if (!['air', 'down', 'dying'].includes(e.st)) { e.st = 'air'; e.vz = 2; e.vx = 0; e.hp = 0; } }
  if (!commonState(e)) AI[e.d.ai](e);
  if (e.st !== 'enter') e.x = clamp(e.x, G.cam + 6, G.cam + W - 6);
  if (e.st !== 'enter') e.y = clamp(e.y, FT, FB);
}

// ----- боссы -----
function bossStrike(b, reach, dmg, knock, ry) {
  const p = G.p, dx = (p.x - b.x) * b.f;
  if (dx < -10 || dx > reach || Math.abs(p.y - b.y) > (ry || 12) || p.z > 22) return false;
  return hurtP(dmg, b.f, knock);
}
function summon(types) { types.forEach((t, i) => { const e = spawnEnemy(t, null, null); if (G.mode === 'elev' || G.L.mode === 'runner') { e.x = i % 2 ? G.cam - 18 : G.cam + W + 18; } }); }
const BOSS = {
  dozer: {
    make: () => ({ name: __t('БУЛЬДОЗЕР'), hp: 72, w: 26, h: 50, dyx: 6, x: G.cam + W + 50, y: 140, timer: 200 }),
    upd(b) {
      const p = G.p, dx = p.x - b.x, dy = p.y - b.y, angry = b.hp < b.max / 2;
      if (angry && !b.summoned) { b.summoned = true; summon(['rat', 'rat']); }
      switch (b.st) {
        case 'intro': b.x -= 1; if (b.x <= G.cam + W - 64) { b.st = 'walk'; b.t = 0; } break;
        case 'walk':
          b.f = sgn(dx); b.timer--;
          if (Math.abs(dx) > 40) b.x += sgn(dx) * (angry ? 0.85 : 0.6);
          if (Math.abs(dy) > 2) b.y += sgn(dy) * 0.5;
          if (Math.abs(dx) < 48 && Math.abs(dy) < 9 && b.t > 30 && !pDown()) { b.st = 'wind'; b.t = 0; }
          else if (b.timer <= 0 && Math.abs(dx) > 70) { b.st = 'rev'; b.t = 0; AU.sfx('roar'); }
          break;
        case 'wind': if (b.t >= 26) { b.st = 'smash'; b.t = 0; G.shake = 6; AU.sfx('boom'); bossStrike(b, 56, 4, true); dust(b.x + b.f * 40, b.y); } break;
        case 'smash': if (b.t >= 26) { b.st = 'walk'; b.t = 0; } break;
        case 'rev': b.x += (b.t % 4 < 2 ? 1 : -1); if (b.t % 6 === 0) fx('dust', b.x - b.f * 30, b.y, 40, { life: 20, vz: 0.6 }); if (b.t >= 44) { b.st = 'charge'; b.t = 0; b.vx = b.f * (angry ? 5.2 : 4.4); } break;
        case 'charge':
          b.x += b.vx; touchP(b, 30, 11, 50, 5, true, sgn(b.vx));
          if (b.t % 4 === 0) dust(b.x - b.f * 30, b.y);
          if (b.x < G.cam + 34 || b.x > G.cam + W - 34) { b.x = clamp(b.x, G.cam + 34, G.cam + W - 34); b.st = 'stun'; b.t = 0; G.shake = 14; AU.sfx('boom'); b.timer = 200 + Math.random() * 100; }
          break;
        case 'stun': if (b.t >= 120) { b.st = 'walk'; b.t = 0; } break;
      }
    },
    draw(b, x, y, white) {
      const fr = b.st === 'wind' ? 'wind' : b.st === 'smash' ? 'smash' : b.st === 'charge' ? 'charge' : b.st === 'stun' ? 'stun' : ((G.t >> 3) & 1 ? 'w1' : 'w0');
      blit(g, dozerSpr(fr), x, y, b.f < 0, white);
      if (b.st === 'stun') stars(x, y - 64);
      if (b.st === 'rev' && (G.t >> 2) & 1) blit(g, dozerSpr(fr), x, y, b.f < 0, false, true);
    }
  },
  biker: {
    make: () => ({ name: __t('КЛЫК-БАЙКЕР'), hp: 80, w: 12, h: 44, dyx: 4, x: W + 60, y: 140, mounted: true, guard: true, runs: 0, side: 1 }),
    upd(b) {
      const p = G.p, dx = p.x - b.x, dy = p.y - b.y;
      switch (b.st) {
        case 'intro': b.x -= 3; b.f = -1; if (b.x <= W - 70) { b.st = 'exit'; b.t = 0; b.side = -1; } break;
        case 'exit': b.x += b.side * 4; b.f = b.side; if (b.x < -60 || b.x > W + 60) { b.st = 'aim'; b.t = 0; b.side = b.x < 0 ? -1 : 1; b.y = clamp(p.y, FT, FB); AU.sfx('warn'); } break;
        case 'aim': b.y += clamp(p.y - b.y, -0.8, 0.8); if (b.t >= 50) { b.st = 'charge'; b.t = 0; b.x = b.side < 0 ? -50 : W + 50; b.f = -b.side; AU.sfx('roar'); } break;
        case 'charge':
          b.x += b.f * 5.6; touchP(b, 22, 10, 40, 4, true, b.f);
          if (b.t % 5 === 0) dust(b.x - b.f * 20, b.y);
          if ((b.f > 0 && b.x > W + 60) || (b.f < 0 && b.x < -60)) {
            b.runs++;
            if (b.runs >= 2) { b.st = 'land'; b.t = 0; b.runs = 0; b.x = b.f > 0 ? W + 40 : -40; b.f = -b.f; }
            else { b.st = 'aim'; b.t = 0; b.side = b.f > 0 ? 1 : -1; b.y = clamp(p.y, FT, FB); AU.sfx('warn'); }
          }
          break;
        case 'land': b.x += b.f * 3; if (b.x > 60 && b.x < W - 60) { b.mounted = false; b.guard = false; b.st = 'fight'; b.t = 0; b.cd = 40; G.shake = 4; dust(b.x, b.y); } break;
        case 'fight':
          b.f = sgn(dx); if (b.cd > 0) b.cd--;
          if (Math.abs(dx) > 30) b.x += sgn(dx) * 1.0;
          if (Math.abs(dy) > 2) b.y += sgn(dy) * 0.7;
          if (b.cd <= 0 && !pDown()) {
            if (Math.abs(dx) < 36 && Math.abs(dy) < 8) { b.st = 'wind'; b.t = 0; }
            else if (Math.abs(dx) > 60) { b.st = 'throw'; b.t = 0; }
          }
          if (b.t > 320) { b.st = 'mount'; b.t = 0; b.mounted = true; b.guard = true; AU.sfx('roar'); }
          break;
        case 'wind': if (b.t >= 16) { b.st = 'atk'; b.t = 0; AU.sfx('swing'); bossStrike(b, 40, 4, true, 9); } break;
        case 'atk': if (b.t >= 18) { b.st = 'fight'; b.cd = 40; } break;
        case 'throw':
          if (b.t === 14) { const tt = 44; G.shots.push({ t: 'wrench', x: b.x + b.f * 10, y: b.y, z: 34, vx: (p.x - b.x) / tt, vy: (p.y - b.y) / tt, vz: 3.3, grav: 0.15, dmg: 3, knock: false, age: 0 }); AU.sfx('swing'); }
          if (b.t >= 26) { b.st = 'fight'; b.cd = 50; }
          break;
        case 'mount': if (b.t >= 30) { b.st = 'exit'; b.t = 0; b.side = b.x < W / 2 ? -1 : 1; } break;
      }
      if (!b.mounted) b.x = clamp(b.x, 20, W - 20);
    },
    draw(b, x, y, white) {
      if (b.mounted) {
        if (b.st === 'aim') { if ((G.t >> 2) & 1) { const ex = b.side < 0 ? 12 : W - 12; g.fillStyle = C.r; g.fillRect(ex - 4, b.y - 28, 8, 18); g.fillRect(ex - 4, b.y - 6, 8, 4); } return; }
        blit(g, bikeSpr((G.t >> 2) & 1), x, y + 1, b.f < 0, white);
        blit(g, human('biker', 'ride'), x - b.f * 4, y - 12, b.f < 0, white);
      } else {
        const pose = b.st === 'wind' ? 'wind' : b.st === 'atk' ? 'heavy' : b.st === 'throw' ? 'throw' : b.st === 'mount' ? 'cheer' : (b.t >> 3) % 4 === 0 ? 'walk0' : ['walk0', 'walk1', 'walk2', 'walk3'][(b.t >> 3) & 3];
        blit(g, human('biker', pose), x, y, b.f < 0, white);
      }
    }
  },
  crane: {
    make: () => ({ name: __t('ПАУК-КРАН'), hp: 90, w: 30, h: 30, dyx: 8, x: W / 2, y: 136, z: 140, guard: true, bombs: 0 }),
    upd(b) {
      const p = G.p, dx = p.x - b.x, dy = p.y - b.y;
      if (b.hp < b.max / 2 && !b.summoned) { b.summoned = true; summon(['drone', 'drone']); }
      switch (b.st) {
        case 'intro': b.z -= 1; if (b.z <= 52) { b.st = 'hover'; b.t = 0; } break;
        case 'hover':
          b.guard = true; b.z = 50 + Math.sin(G.t / 15) * 3;
          b.x += clamp(dx, -0.9, 0.9); b.y += clamp(dy, -0.4, 0.4);
          if (b.t % 62 === 40) {
            const tx = clamp(p.x + rnd(-14, 14), 20, W - 20), ty = clamp(p.y + rnd(-6, 6), FT, FB), tt = 38;
            G.shots.push({ t: 'bomb', x: b.x, y: b.y, z: b.z - 10, vx: (tx - b.x) / tt, vy: (ty - b.y) / tt, vz: 0.6, grav: 0.12, tx, ty, dmg: 3, age: 0 });
            b.bombs++; AU.sfx('shot');
          }
          if (b.bombs >= 3 && b.t % 62 === 60) { b.bombs = 0; b.st = 'aim'; b.t = 0; AU.sfx('warn'); }
          break;
        case 'aim': b.x += clamp(dx, -1.4, 1.4); b.y += clamp(dy, -0.8, 0.8); b.z = 50; if (b.t >= 54) { b.st = 'slam'; b.t = 0; b.vz = -2; } break;
        case 'slam':
          b.z += b.vz; b.vz -= 0.5;
          if (b.z <= 0) { b.z = 0; G.shake = 12; AU.sfx('boom'); touchP(b, 34, 14, 30, 5, true); dust(b.x - 20, b.y); dust(b.x + 20, b.y); b.st = 'ground'; b.t = 0; b.guard = false; }
          break;
        case 'ground':
          b.f = sgn(dx);
          if (Math.abs(dx) > 30) b.x += sgn(dx) * 0.5;
          if (b.t % 70 === 50 && Math.abs(dx) < 50 && Math.abs(dy) < 12) { bossStrike(b, 48, 3, true, 12); AU.sfx('swing'); fx('spark', b.x + b.f * 34, b.y, 6, { life: 8 }); }
          if (b.t >= 170) { b.st = 'rise'; b.t = 0; b.guard = true; }
          break;
        case 'rise': b.z += 1.6; if (b.z >= 50) { b.st = 'hover'; b.t = 0; } break;
      }
      b.x = clamp(b.x, 30, W - 30); b.y = clamp(b.y, FT, FB);
    },
    draw(b, x, y, white) {
      const fr = b.st === 'slam' || b.st === 'ground' ? 'slam' : ((G.t >> 3) & 1 ? 'w1' : 'w0');
      if (b.st === 'aim' && (G.t >> 2) & 1) { g.fillStyle = C.r; g.fillRect(x - 30, b.y - 1, 60, 3); g.fillRect(x - 1, b.y - 8, 3, 16); }
      g.fillStyle = C.g0; g.fillRect(x - 1, 0, 3, Math.max(0, y - 62));
      blit(g, craneSpr(fr), x, y, false, white);
    }
  },
  crab: {
    make: () => ({ name: __t('ЛЕДЯНОЙ КРАБ'), hp: 100, w: 30, h: 36, dyx: 6, x: W + 60, y: 140, n: 0 }),
    upd(b) {
      const p = G.p, dx = p.x - b.x, dy = p.y - b.y;
      switch (b.st) {
        case 'intro': b.x -= 1.2; b.f = -1; if (b.x <= W - 70) { b.st = 'walk'; b.t = 0; } break;
        case 'walk':
          b.f = sgn(dx);
          if (Math.abs(dy) > 2) b.y += sgn(dy) * 0.8;
          if (Math.abs(dx) > 70) b.x += sgn(dx) * 0.8; else if (Math.abs(dx) < 50) b.x -= sgn(dx) * 0.6;
          if (b.t > 70 && !pDown()) {
            b.n++;
            if (b.n % 3 === 0) { b.st = 'wshell'; b.t = 0; }
            else if (Math.abs(dx) < 80 && Math.abs(dy) < 10) { b.st = 'wsnap'; b.t = 0; }
            else { b.st = 'wshard'; b.t = 0; }
          }
          break;
        case 'wsnap': if (b.t >= 22) { b.st = 'snap'; b.t = 0; AU.sfx('swing'); bossStrike(b, 74, 4, true, 10); } break;
        case 'snap': if (b.t >= 20) { b.st = 'walk'; b.t = 0; } break;
        case 'wshard': if (b.t >= 24) { for (const vy of [-0.7, 0, 0.7]) G.shots.push({ t: 'shard', x: b.x + b.f * 30, y: b.y, z: 8, vx: b.f * 2.6, vy, vz: 0, dmg: 3, age: 0 }); AU.sfx('shot'); b.st = 'walk'; b.t = 0; } break;
        case 'wshell': if (b.t >= 22) { b.st = 'roll'; b.t = 0; b.vx = b.f * 4.6; b.guard = true; b.bounces = 0; } break;
        case 'roll':
          b.x += b.vx; b.y += clamp(p.y - b.y, -0.6, 0.6); touchP(b, 30, 11, 30, 4, true, sgn(b.vx));
          if (b.x < 34 || b.x > W - 34) { b.x = clamp(b.x, 34, W - 34); b.vx = -b.vx; b.bounces++; G.shake = 6; AU.sfx('boom'); if (b.bounces >= 3) { b.st = 'dizzy'; b.t = 0; b.guard = false; } }
          break;
        case 'dizzy': if (b.t >= 110) { b.st = 'walk'; b.t = 0; } break;
      }
      b.x = b.st === 'intro' ? b.x : clamp(b.x, 30, W - 30); b.y = clamp(b.y, FT, FB);
    },
    draw(b, x, y, white) {
      const fr = b.st === 'roll' || b.st === 'wshell' ? ((G.t >> 2) & 1 ? 'shell' : 'shell2') : b.st === 'snap' ? 'snap' : b.st === 'dizzy' ? 'dizzy' : ((G.t >> 3) & 1 ? 'w1' : 'w0');
      blit(g, crabSpr(fr), x, y, b.f < 0, white, (b.st === 'wsnap' || b.st === 'wshard') && (G.t >> 2) & 1);
      if (b.st === 'dizzy') stars(x, y - 52);
    }
  },
  volt: {
    make: () => ({ name: __t('ДИДЖЕЙ ВОЛЬТ'), hp: 110, w: 12, h: 44, dyx: 4, x: G.cam + W - 60, y: 140, timer: 140 }),
    upd(b) {
      const p = G.p, dx = p.x - b.x, dy = p.y - b.y, angry = b.hp < b.max / 2;
      if (angry && !b.summoned) { b.summoned = true; summon(['drone', 'drone']); }
      switch (b.st) {
        case 'intro': b.x -= 0.5; if (b.t > 60) { b.st = 'idle'; b.t = 0; } break;
        case 'idle':
          b.f = sgn(dx); b.timer--;
          if (Math.abs(dx) > 28) b.x += sgn(dx) * 0.9; if (Math.abs(dy) > 2) b.y += sgn(dy) * 0.7;
          if (Math.abs(dx) < 34 && Math.abs(dy) < 8 && b.t > 30 && !pDown()) { b.st = 'wind'; b.t = 0; }
          else if (b.timer <= 0) { b.st = 'fade'; b.t = 0; b.guard = true; AU.sfx('zap'); }
          break;
        case 'wind': if (b.t >= 14) { b.st = 'atk'; b.t = 0; AU.sfx('swing'); bossStrike(b, 38, 4, true, 9); } break;
        case 'atk': if (b.t >= 18) { b.st = 'idle'; b.t = 0; } break;
        case 'fade': if (b.t >= 20) { b.x = G.cam + rnd(50, W - 50); b.y = rnd(FT, FB); b.st = 'appear'; b.t = 0; } break;
        case 'appear': if (b.t >= 20) { b.st = 'cast'; b.t = 0; b.guard = false; } break;
        case 'cast':
          b.f = sgn(dx);
          if (b.t === 10) {
            const n = angry ? 5 : 3;
            for (let i = 0; i < n; i++) { const ox = i === 0 ? 0 : rnd(-60, 60), oy = i === 0 ? 0 : rnd(-20, 20); G.shots.push({ t: 'strike', x: clamp(p.x + ox, G.cam + 10, G.cam + W - 10), y: clamp(p.y + oy, FT, FB), z: 0, age: 0, delay: 50 + i * 6, dmg: 4 }); }
          }
          if (b.t >= 50) { b.st = 'idle'; b.t = 0; b.timer = angry ? 110 : 160; }
          break;
      }
      b.x = clamp(b.x, G.cam + 20, G.cam + W - 20); b.y = clamp(b.y, FT, FB);
    },
    draw(b, x, y, white) {
      if ((b.st === 'fade' || b.st === 'appear') && (G.t >> 1) & 1) return;
      const pose = b.st === 'wind' ? 'wind' : b.st === 'atk' ? 'jab' : b.st === 'cast' ? 'cheer' : ['walk0', 'walk1', 'walk2', 'walk3'][(G.t >> 3) & 3];
      blit(g, human('volt', pose), x, y, b.f < 0, white);
      if (b.st === 'cast' && (G.t >> 1) & 1) { g.fillStyle = C.c; g.fillRect(x + b.f * 4 - 1, y - 72, 2, 10); g.fillRect(x + b.f * 4 - 4, y - 66, 8, 2); }
    }
  },
  mech: {
    make: () => ({ name: __t('ПРОФЕССОР ШЕСТЕРНЯ'), hp: 160, w: 30, h: 70, dyx: 8, x: G.cam + W + 60, y: 140, ph: 0, timer: 100, n: 0 }),
    upd(b) {
      const p = G.p, dx = p.x - b.x, dy = p.y - b.y;
      if (b.hp <= b.max / 2 && !b.ph) { b.ph = 1; AU.sfx('roar'); G.shake = 20; G.banner = __t('ПРОФЕССОР В ЯРОСТИ!'); G.bannerT = 90; }
      const sp = b.ph ? 1.4 : 1;
      if (b.ph && b.st !== 'die' && G.t % 400 === 0 && alive() < 2) summon(Math.random() < 0.5 ? ['drone'] : ['blade']);
      switch (b.st) {
        case 'intro': b.x -= 0.8; b.f = -1; if (b.x <= G.cam + W - 70) { b.st = 'walk'; b.t = 0; } break;
        case 'walk':
          b.f = sgn(dx); b.timer -= sp;
          if (Math.abs(dx) > 80) b.x += sgn(dx) * 0.5 * sp; else if (Math.abs(dx) < 50) b.x -= sgn(dx) * 0.3;
          if (Math.abs(dy) > 2) b.y += sgn(dy) * 0.4 * sp;
          if (Math.abs(dx) < 54 && Math.abs(dy) < 14 && b.t > 40 && !pDown()) { b.st = 'wstomp'; b.t = 0; }
          else if (b.timer <= 0 && !pDown()) { b.n++; b.st = b.n % 2 ? 'wlaser' : 'wmis'; b.t = 0; b.timer = 150; AU.sfx('warn'); }
          break;
        case 'wlaser': if (b.t >= (b.ph ? 36 : 48)) { b.st = 'beam'; b.t = 0; AU.sfx('zap'); } break;
        case 'beam': {
          const inFront = (p.x - b.x) * b.f > 0;
          if (inFront && Math.abs(p.y - b.y) < 9 && p.z < 16) hurtP(4, b.f, true);
          if (b.t >= 34) { b.st = 'walk'; b.t = 0; }
          break;
        }
        case 'wmis':
          if (b.t === 20) {
            const n = b.ph ? 6 : 4;
            for (let i = 0; i < n; i++) { const tx = clamp(p.x + (i ? rnd(-70, 70) : 0), G.cam + 12, G.cam + W - 12), ty = clamp(p.y + (i ? rnd(-24, 24) : 0), FT, FB); G.shots.push({ t: 'missile', x: tx, y: ty, z: 190, vx: 0, vy: 0, vz: -4.5, tx, ty, delay: 20 + i * 10, dmg: 4, age: 0 }); }
            AU.sfx('shot');
          }
          if (b.t >= 40) { b.st = 'walk'; b.t = 0; }
          break;
        case 'wstomp': if (b.t >= (b.ph ? 18 : 26)) { b.st = 'stomp'; b.t = 0; G.shake = 12; AU.sfx('boom'); fx('ring', b.x, b.y, 0, { life: 20 }); if (Math.abs(p.x - b.x) < 62 && Math.abs(p.y - b.y) < 16 && p.z < 6) hurtP(4, sgn(p.x - b.x), true); } break;
        case 'stomp': if (b.t >= 24) { b.st = 'walk'; b.t = 0; } break;
      }
      if (b.st !== 'intro') b.x = clamp(b.x, G.cam + 34, G.cam + W - 34);
      b.y = clamp(b.y, FT, FB);
    },
    draw(b, x, y, white) {
      const fr = b.st === 'wlaser' || b.st === 'beam' ? 'charge' : b.st === 'wstomp' ? 'stomp' : ((G.t >> 4) & 1 ? 'w1' : 'w0');
      blit(g, mechSpr(fr, b.ph), x, y, b.f < 0, white, b.st === 'wmis' && (G.t >> 2) & 1);
      if (b.st === 'beam') {
        const cx = x + b.f * 50, cy = y - 54, gx = x + b.f * 78;
        const col = (G.t >> 1) & 1 ? C.w : C.pk;
        g.fillStyle = C.r; for (let i = 0; i <= 10; i++) g.fillRect(Math.round(cx + (gx - cx) * i / 10) - 3, Math.round(cy + (y - 6 - cy) * i / 10) - 3, 7, 7);
        const x0 = b.f > 0 ? gx : 0, x1 = b.f > 0 ? W : gx;
        g.fillStyle = C.r; g.fillRect(x0, y - 11, x1 - x0, 9); g.fillStyle = col; g.fillRect(x0, y - 9, x1 - x0, 4);
      }
      if (b.st === 'wlaser' && (G.t >> 2) & 1) { g.fillStyle = C.r; const x0 = b.f > 0 ? x + 70 : 0, x1 = b.f > 0 ? W : x - 70; for (let xx = x0; xx < x1; xx += 10) g.fillRect(xx, y - 1, 5, 2); }
    }
  }
};
function spawnBoss() {
  const L = G.L, def = BOSS[L.boss];
  const b = Object.assign({ k: 'boss', type: L.boss, z: 0, vx: 0, vz: 0, f: -1, st: 'intro', t: 0, inv: 0, flash: 0, hitId: -1 }, def.make());
  b.max = b.hp; G.boss = b; G.bossSpawned = true;
  setMusic('boss'); G.banner = __t('БОСС: ') + b.name; G.bannerT = 130; AU.sfx('roar');
}
function updBoss(b) {
  b.t++; if (b.inv > 0) b.inv--; if (b.flash > 0) b.flash--;
  if (b.st === 'die') {
    if (b.t % 7 === 0) { boom(b.x + rnd(-24, 24), b.y + rnd(-4, 4), (b.z || 0) + rnd(4, 44), b.t % 21 === 0); AU.sfx('boom'); G.shake = 6; }
    if (b.z > 0) b.z = Math.max(0, b.z - 1);
    if (b.t >= 120) { b.dead = true; G.boss = null; addScore(5000); pop('5000', b.x, b.y, 40, C.y); G.endT = 1; AU.stop(); AU.clear(); G.musicName = ''; }
    return;
  }
  BOSS[b.type].upd(b);
}

// ----- снаряды и подборы -----
function explode(x, y, r, dmg) {
  boom(x, y, 2, true); AU.sfx('boom'); G.shake = Math.max(G.shake, 6);
  const p = G.p; if (Math.abs(p.x - x) < r && Math.abs(p.y - y) < r * 0.6 && p.z < 18) hurtP(dmg, sgn(p.x - x), true);
}
function updShots() {
  const p = G.p;
  for (const s of G.shots) {
    s.age++;
    switch (s.t) {
      case 'bolt': case 'shard':
        s.x += s.vx; s.y += s.vy || 0;
        if (Math.abs(p.x - s.x) < 8 && Math.abs(p.y - s.y) < 6 && s.z < p.z + 28 && s.z + 6 > p.z) { if (hurtP(s.dmg, sgn(s.vx), false)) s.dead = true; }
        if (s.x < G.cam - 30 || s.x > G.cam + W + 30 || s.y < FT - 10 || s.y > FB + 10) s.dead = true;
        break;
      case 'wrench':
        s.x += s.vx; s.y += s.vy; s.z += s.vz; s.vz -= s.grav;
        if (Math.abs(p.x - s.x) < 9 && Math.abs(p.y - s.y) < 7 && s.z < p.z + 30 && s.z + 8 > p.z) { if (hurtP(s.dmg, sgn(s.vx), false)) s.dead = true; }
        if (s.z <= 0) { s.dead = true; fx('spark', s.x, s.y, 2, { life: 6 }); }
        break;
      case 'bomb':
        s.x += s.vx; s.y += s.vy; s.z += s.vz; s.vz -= s.grav;
        if (s.z <= 0) { s.dead = true; explode(s.x, s.y, 22, s.dmg); }
        break;
      case 'missile':
        if (s.delay > 0) { s.delay--; break; }
        s.z += s.vz; if (s.z <= 0) { s.dead = true; explode(s.x, s.y, 20, s.dmg); }
        break;
      case 'strike':
        if (s.age === s.delay) { AU.sfx('zap'); fx('zap', s.x, s.y, 0, { life: 14 }); if (Math.abs(p.x - s.x) < 13 && Math.abs(p.y - s.y) < 10) hurtP(s.dmg, sgn(p.x - s.x), true); }
        if (s.age > s.delay + 14) s.dead = true;
        break;
    }
    if (s.age > 600) s.dead = true;
  }
  G.shots = G.shots.filter(s => !s.dead);
}
function updPicks() {
  const p = G.p;
  for (const k of G.picks) {
    k.age++;
    if (k.z > 0 || k.vz > 0) { k.z += k.vz; k.vz -= 0.2; if (k.z <= 0) { k.z = 0; k.vz = 0; } }
    if (k.age > 20 && Math.abs(p.x - k.x) < 12 && Math.abs(p.y - k.y) < 9 && p.z < 12 && !pDown()) {
      k.dead = true;
      switch (k.t) {
        case 'food': p.hp = Math.min(p.max, p.hp + 6); AU.sfx('pick'); pop(__t('+ЗДОРОВЬЕ'), k.x, k.y, 0, C.gn2); break;
        case 'cake': p.hp = p.max; AU.sfx('pick'); pop(__t('ВСЁ ЗДОРОВЬЕ'), k.x, k.y, 0, C.gn2); break;
        case 'gem': addScore(500); AU.sfx('coin'); pop('500', k.x, k.y, 0, C.c); break;
        case '1up': G.lives++; AU.sfx('1up'); pop(__t('+1 ЖИЗНЬ'), k.x, k.y, 0, C.gn2); break;
      }
    }
    if (k.age > 700) k.dead = true;
  }
  G.picks = G.picks.filter(k => !k.dead);
}
function updFx() {
  for (const f of G.fx) { f.age++; f.x += f.vx; f.y += f.vy; if (f.t === 'debris') { f.z += f.vz; f.vz -= 0.2; if (f.z < 0) { f.z = 0; f.vz = -f.vz * 0.4; f.vx *= 0.6; } } else f.z += f.vz; }
  G.fx = G.fx.filter(f => f.age < f.life);
  for (const q of G.pops) { q.age++; q.y -= 0.5; }
  G.pops = G.pops.filter(q => q.age < 50);
}

// ----- игрок -----
function updPlayer() {
  const p = G.p, h = p.h; p.t++;
  if (p.inv > 0) p.inv--; if (p.comboT > 0) p.comboT--; if (p.flash > 0) p.flash--;
  const dx = (IN.r ? 1 : 0) - (IN.l ? 1 : 0), dy = (IN.d ? 1 : 0) - (IN.u ? 1 : 0);
  if (G.endT > 0) { p.st = p.z > 0 ? p.st : 'cheer'; if (p.z > 0) { p.z = Math.max(0, p.z + p.vz); p.vz -= 0.25; } return; }
  switch (p.st) {
    case 'idle': case 'walk': case 'cheer':
      if (dx || dy) { p.x += dx * h.spd; p.y += dy * h.spd * 0.7; if (dx) p.f = dx; p.st = 'walk'; } else p.st = 'idle';
      if (PR.a) startAtk(p);
      else if (PR.b) { p.st = 'jump'; p.vz = h.jump; p.vx = dx * h.spd * 1.15; p.air = false; p.t = 0; AU.sfx('jump'); }
      else if (PR.c) {
        if (p.meter >= 100) { p.st = 'spin'; p.t = 0; p.meter = 0; p.inv = 56; AU.sfx('special'); p.atkId++; }
        else { AU.sfx('block'); pop(__t('НЕТ ЭНЕРГИИ'), p.x, p.y, p.z, C.g2); }
      }
      break;
    case 'atk': {
      if (PR.a && p.t > 3) p.queued = true;
      const A = ATK[p.combo];
      if (p.t >= A.a0 && p.t <= A.a1) playerHit(p, A);
      if (p.t >= A.dur) {
        if (p.queued && p.combo < 2) { p.combo++; p.t = 0; p.queued = false; p.atkId++; AU.sfx('swing'); }
        else { p.st = 'idle'; p.comboT = p.combo < 2 ? 14 : 0; }
      }
      break;
    }
    case 'jump':
      p.z += p.vz; p.vz -= 0.24; p.x += p.vx; p.y += dy * 0.6;
      if (PR.a && !p.air) { p.air = true; p.atkId++; AU.sfx('swing'); }
      if (p.air) playerHit(p, ATK.kick);
      if (p.z <= 0) { p.z = 0; p.st = 'land'; p.t = 0; AU.sfx('land'); }
      break;
    case 'land': if (p.t >= 5) p.st = 'idle'; break;
    case 'spin':
      if (p.t % 8 === 0) p.atkId++;
      playerHit(p, ATK.spin); p.x += dx * 0.8; p.y += dy * 0.5;
      if (p.t >= 48) { p.st = 'idle'; p.inv = 10; }
      break;
    case 'hurt': p.x += p.vx; p.vx *= 0.8; if (p.t >= 16) p.st = 'idle'; break;
    case 'air': p.z += p.vz; p.vz -= 0.25; p.x += p.vx; if (p.z <= 0) { p.z = 0; p.st = 'down'; p.t = 0; p.vx = 0; AU.sfx('land'); G.shake = Math.max(G.shake, 4); } break;
    case 'down': if (p.t >= 40) { if (p.hp <= 0) { p.st = 'dead'; p.t = 0; } else { p.st = 'getup'; p.t = 0; p.inv = 70; } } break;
    case 'getup': if (p.t >= 14) p.st = 'idle'; break;
    case 'dead': if (p.t >= 60) loseLife(); break;
    case 'respawn': p.z += p.vz; p.vz -= 0.3; if (p.z <= 0) { p.z = 0; p.st = 'idle'; AU.sfx('land'); dust(p.x, p.y); } break;
  }
  p.y = clamp(p.y, FT, FB); p.x = clamp(p.x, G.cam + 10, G.cam + W - 10);
}
function startAtk(p) {
  if (p.comboT > 0 && p.combo < 2) p.combo++; else p.combo = 0;
  p.st = 'atk'; p.t = 0; p.queued = false; p.atkId++; AU.sfx('swing');
}

// ----- режим драки -----
function updBrawl() {
  updPlayer();
  for (const e of G.en) updEnemy(e);
  G.en = G.en.filter(e => !e.dead);
  if (G.boss) updBoss(G.boss);
  for (const pr of G.props) if (pr.flash > 0) pr.flash--;
  G.props = G.props.filter(pr => !pr.dead);
  const p = G.p, L = G.L;
  if (G.mode === 'elev') {
    G.cam = 0; G.elevY += G.boss ? 0.6 : 1.2;
    if (!G.bossSpawned && G.queue.length === 0 && alive() === 0) {
      if (++G.waitT > 80) { if (G.wi < L.waves.length) { G.queue = L.waves[G.wi].slice(); G.wi++; G.waitT = 0; } else spawnBoss(); }
    }
  } else {
    let target = clamp(p.x - W * 0.42, G.cam, G.len - W);
    const wv = L.waves && L.waves[G.wi];
    if (G.lockX == null && wv && target >= wv.x) { G.lockX = wv.x; G.queue = wv.e.slice(); G.wi++; G.go = 0; G.spawnT = 10; }
    if (G.lockX == null && !wv && !G.bossSpawned && target >= G.len - W - 0.5) { G.lockX = G.len - W; spawnBoss(); }
    if (G.lockX != null) target = Math.min(target, G.lockX);
    G.cam += clamp(target - G.cam, 0, 2.4);
    if (G.lockX != null && !G.bossSpawned && G.queue.length === 0 && alive() === 0) { G.lockX = null; G.go = 160; }
  }
  if (G.queue.length && --G.spawnT <= 0 && alive() < 4) { spawnEnemy(G.queue.shift()); G.spawnT = 34; }
  if (G.go > 0) G.go--;
  if (G.endT > 0) { G.endT++; if (G.endT > 150) levelClear(); }
}

// ----- режим гонки на доске -----
function updRunner() {
  const R = G.run, L = G.L, p = G.p;
  const prog = clamp(R.d / L.dist, 0, 1);
  if (!R.done) { R.v = lerp(L.v0, L.v1, prog); R.d += R.v; } else R.v = Math.max(1.2, R.v - 0.04);
  G.cam += R.v;
  if (!R.done && R.d >= R.next && R.d < L.dist - 300) pattern();
  if (R.d >= L.dist) R.done = true;
  p.t++; if (p.inv > 0) p.inv--; if (p.flash > 0) p.flash--;
  if (PR.u && p.lane > 0) p.lane--;
  if (PR.d && p.lane < 2) p.lane++;
  if (IN.u || IN.d) { p.hold++; if (p.hold > 18 && p.hold % 10 === 0) p.lane = clamp(p.lane + (IN.d ? 1 : -1), 0, 2); } else p.hold = 0;
  p.y += clamp(LANES[p.lane] - p.y, -3.2, 3.2);
  const dx = (IN.r ? 1 : 0) - (IN.l ? 1 : 0); p.x = clamp(p.x + dx * 1.6, 36, 170); if (dx) p.f = 1;
  if (PR.b && p.z <= 0) { p.vz = 4.3; AU.sfx('jump'); }
  if (p.z > 0 || p.vz > 0) { p.z += p.vz; p.vz -= 0.22; if (p.z <= 0) { p.z = 0; p.vz = 0; AU.sfx('land'); } }
  if (PR.a && p.punch <= 0) { p.punch = 14; AU.sfx('swing'); }
  if (p.punch > 0) p.punch--;
  if (PR.c && p.meter >= 100) { p.meter = 0; p.inv = Math.max(p.inv, 240); AU.sfx('special'); G.banner = __t('ЩИТ!'); G.bannerT = 50; }
  for (const o of R.obs) { o.x -= R.v * (o.sm || 1); o.age = (o.age || 0) + 1; runCol(o); }
  R.obs = R.obs.filter(o => !o.dead && o.x > -70);
  if (R.done && R.obs.length === 0) {
    R.endT++;
    if (R.endT === 1) { G.banner = __t('ФИНИШ!'); G.bannerT = 80; AU.sfx('start'); }
    if (R.endT > 90) toArena();
  }
}
function pattern() {
  const R = G.run, L = G.L, r = R.rng, d = R.d / L.dist, river = L.theme === 'river', X = W + 30;
  const lane = () => (r() * 3) | 0;
  const add = o => R.obs.push(Object.assign({ z: 0, age: 0 }, o));
  let pool = d < 0.15 ? ['single', 'coins', 'single', 'double'] : d < 0.4 ? ['single', 'double', 'wall', 'coins', 'drone', 'gap', 'double'] : ['single', 'double', 'wall', 'gap', 'coins', 'drone', 'zig', 'ramp', 'double'];
  if (river && d > 0.1) pool = pool.concat(['icicle', 'icicle']);
  const pick = pool[(r() * pool.length) | 0];
  let len = 0;
  switch (pick) {
    case 'single': add({ t: r() < 0.45 ? 'low' : r() < 0.5 ? 'tall' : 'mine', lane: lane(), x: X }); break;
    case 'double': { const free = lane(); for (let i = 0; i < 3; i++) if (i !== free) add({ t: 'tall', lane: i, x: X }); break; }
    case 'wall': for (let i = 0; i < 3; i++) add({ t: 'low', lane: i, x: X }); break;
    case 'gap': add({ t: 'gap', lane: -1, x: X + 20, w: 46 }); len = 30; break;
    case 'coins': { const l = lane(); for (let i = 0; i < 5; i++) add({ t: 'coin', lane: l, x: X + i * 22 }); len = 110; break; }
    case 'drone': add({ t: 'drone', lane: lane(), x: X, sm: 1.25, z: 10 }); break;
    case 'zig': { const a = lane(), b = (a + 1 + ((r() * 2) | 0)) % 3; add({ t: 'tall', lane: a, x: X }); add({ t: 'tall', lane: b, x: X + 120 }); len = 120; break; }
    case 'ramp': { const l = lane(); add({ t: 'ramp', lane: l, x: X }); add({ t: 'gap', lane: -1, x: X + 110, w: 60 }); len = 140; break; }
    case 'icicle': { const l = lane(); add({ t: 'icicle', lane: l, x: X + 30, z: 120 }); if (r() < 0.5) add({ t: 'icicle', lane: (l + 1 + ((r() * 2) | 0)) % 3, x: X + 90, z: 120 }); len = 60; break; }
  }
  if (r() < 0.07 && pick !== 'double' && pick !== 'wall') add({ t: 'heart', lane: lane(), x: X + 70 });
  else if (r() < 0.18 && pick === 'single') add({ t: 'crate', lane: lane(), x: X + 80 });
  R.next = R.d + len + lerp(270, 180, d) * (R.v / 4) + r() * 90;
}
function runCol(o) {
  const p = G.p;
  const inLane = o.lane < 0 || Math.abs(p.y - LANES[o.lane]) < 10;
  const near = Math.abs(o.x - p.x) < (o.w ? o.w / 2 : 9) + 5;
  const punchHit = p.punch >= 4 && p.punch <= 11 && inLane && o.x - p.x > -4 && o.x - p.x < 32;
  switch (o.t) {
    case 'coin': if (inLane && near && p.z < 22) { o.dead = true; addScore(100); AU.sfx('coin'); } break;
    case 'heart': if (inLane && near && p.z < 22) { o.dead = true; p.hp = Math.min(p.max, p.hp + 5); AU.sfx('pick'); pop(__t('+ЗДОРОВЬЕ'), p.x, p.y, 0, C.gn2, true); } break;
    case 'low': if (inLane && near && p.z < 11) runHit(o, 3); break;
    case 'crate':
      if (punchHit) { o.dead = true; addScore(200); AU.sfx('hit'); p.meter = Math.min(100, p.meter + 20); for (let i = 0; i < 6; i++) fx('debris', o.x + G.cam, LANES[o.lane], 8, { life: 30, vx: rnd(-1, 3), vz: rnd(1, 3), c: C.br }); }
      else if (inLane && near && p.z < 14) runHit(o, 3);
      break;
    case 'mine': if (inLane && near && p.z < 8) { o.dead = true; boom(o.x + G.cam, LANES[o.lane], 2, false); AU.sfx('boom'); runHit(o, 4); } break;
    case 'tall': if (inLane && near) runHit(o, 4); break;
    case 'gap': if (p.z <= 0 && p.x > o.x - o.w / 2 + 3 && p.x < o.x + o.w / 2 - 3) { runHit(o, 4); p.vz = 5.6; p.z = 1; AU.sfx('fall'); } break;
    case 'ramp': if (inLane && near && p.z < 4) { p.vz = 6.2; p.z = 1; AU.sfx('jump'); } break;
    case 'drone':
      o.z = 10 + Math.sin(o.age / 6) * 3;
      if (punchHit) { o.dead = true; boom(o.x + G.cam, LANES[o.lane], o.z, false); AU.sfx('boom'); addScore(300); p.meter = Math.min(100, p.meter + 25); }
      else if (inLane && near && p.z < o.z + 14) { o.dead = true; boom(o.x + G.cam, LANES[o.lane], o.z, false); runHit(o, 3); }
      break;
    case 'icicle':
      if (o.x < 230 && o.z > 0) { o.z = Math.max(0, o.z - 5); if (o.z === 0) { AU.sfx('block'); for (let i = 0; i < 4; i++) fx('debris', o.x + G.cam, LANES[o.lane], 4, { life: 20, vx: rnd(-2, 2), vz: rnd(1, 2), c: C.w }); } }
      if (inLane && near && ((o.z > 0 && o.z < 30) || (o.z === 0 && p.z < 10))) runHit(o, 3);
      break;
  }
}
function runHit(o, dmg) {
  const p = G.p;
  if (p.inv > 0 || o.hit) return;
  o.hit = true; p.hp -= dmg; p.inv = 80; p.flash = 10; AU.sfx('hurt'); G.shake = 7;
  fx('spark', p.x + G.cam, p.y, p.z + 14, { life: 8 });
  if (p.hp <= 0) { p.hp = 0; loseLife(); }
}
function toArena() {
  const p = G.p;
  G.mode = 'brawl'; G.theme = G.L.arena; G.cam = 0; G.len = W; G.lockX = 0; G.run = null;
  Object.assign(p, { st: 'idle', x: 70, z: 0, vz: 0, inv: 60 });
  spawnBoss();
}
function levelClear() {
  G.tally = G.p.hp * 50; addScore(G.tally);
  save.hi = Math.max(save.hi, G.score); save.max = Math.max(save.max, Math.min(G.lvl + 1, LV.length - 1)); store();
  scene('clear');
}

// ----- главный шаг -----
function step() {
  pollInput();
  G.st++;
  switch (G.scene) {
    case 'title': updTitle(); break;
    case 'select': updSelect(); break;
    case 'card': if (G.st > 40 && (anyConfirm() || TAP)) { TAP = null; startLevel(); } else if (G.st > 300) startLevel(); break;
    case 'play': updPlay(); break;
    case 'clear':
      G.t++;
      if ((G.st > 90 && (anyConfirm() || TAP)) || G.st > 330) { TAP = null; if (G.lvl + 1 >= LV.length) { scene('win'); setMusic('win'); save.hi = Math.max(save.hi, G.score); store(); } else { G.lvl++; scene('card'); } }
      break;
    case 'over':
      if (G.st > 40 && (anyConfirm() || TAP)) { TAP = null; G.score = 0; G.lives = 3; G.nextLife = 20000; G.p = null; scene('card'); AU.sfx('start'); }
      else if (G.st > 600) { scene('title'); }
      break;
    case 'win': G.t++; if (G.st > 240 && (anyConfirm() || TAP)) { TAP = null; scene('title'); } break;
  }
  TAP = null;
}
function updPlay() {
  if (PR.p || PR.s) { G.paused = !G.paused; G.menu = 0; AU.sfx('select'); }
  if (G.paused) { updPause(); return; }
  if (G.hitstop > 0) { G.hitstop--; return; }
  G.t++;
  if (G.mode === 'runner') updRunner(); else updBrawl();
  if (!G.p) return;
  updShots(); updPicks(); updFx();
  if (G.shake > 0) G.shake--;
  if (G.bannerT > 0) G.bannerT--;
}

// ----- меню -----
function menuNav(n) {
  if (PR.u) { G.menu = (G.menu + n - 1) % n; AU.sfx('select'); }
  if (PR.d) { G.menu = (G.menu + 1) % n; AU.sfx('select'); }
}
function tapItem() {
  if (!TAP) return -1;
  for (let i = 0; i < G.items.length; i++) { const it = G.items[i]; if (TAP.y >= it.y - 4 && TAP.y <= it.y + 12 && TAP.x > 40 && TAP.x < W - 40) return i; }
  return -1;
}
function titleItems() {
  const it = [{ label: __t('НОВАЯ ИГРА'), act: () => { scene('select'); G.sel = save.hero || 0; G.next = 0; } }];
  if (save.max > 0) it.push({ label: __t('ПРОДОЛЖИТЬ: УРОВЕНЬ ') + (save.max + 1), act: () => { scene('select'); G.sel = save.hero || 0; G.next = save.max; } });
  it.push({ label: __t('ЗВУК: ') + (save.sound ? __t('ВКЛ') : __t('ВЫКЛ')), act: () => { save.sound = save.sound ? 0 : 1; AU.on = !!save.sound; store(); } });
  return it;
}
function updTitle() {
  G.t++;
  G.items = titleItems(); G.items.forEach((it, i) => it.y = 112 + i * 16);
  if (G.musicName !== 'title') setMusic('title');
  menuNav(G.items.length);
  const ti = tapItem(); if (ti >= 0) { G.menu = ti; }
  if (anyConfirm() || ti >= 0) { AU.sfx('select'); G.items[G.menu].act(); }
}
function updSelect() {
  G.t++;
  if (PR.l || PR.r) { G.sel = 1 - G.sel; AU.sfx('select'); }
  if (TAP && TAP.y > 20) { const s = TAP.x < W / 2 ? 0 : 1; if (s !== G.sel) { G.sel = s; AU.sfx('select'); return; } G.hero = G.sel; startGame(G.next || 0); return; }
  if (PR.b && G.st > 10) { scene('title'); return; }
  if (anyConfirm() && G.st > 10) { G.hero = G.sel; startGame(G.next || 0); }
}
function updPause() {
  G.items = [
    { label: __t('ПРОДОЛЖИТЬ'), act: () => { G.paused = false; } },
    { label: __t('ЗВУК: ') + (save.sound ? __t('ВКЛ') : __t('ВЫКЛ')), act: () => { save.sound = save.sound ? 0 : 1; AU.on = !!save.sound; store(); } },
    { label: __t('ВЫЙТИ В МЕНЮ'), act: () => { G.paused = false; scene('title'); AU.stop(); G.musicName = ''; } }
  ];
  G.items.forEach((it, i) => it.y = 86 + i * 16);
  menuNav(G.items.length);
  const ti = tapItem(); if (ti >= 0) G.menu = ti;
  if (PR.a || PR.c || ti >= 0) { AU.sfx('select'); G.items[G.menu].act(); }
}

// ===== Отрисовка =====
function shadow(x, y, rx) {
  g.fillStyle = 'rgba(0,0,0,0.42)';
  x = Math.round(x); y = Math.round(y);
  g.fillRect(x - rx + 2, y - 2, rx * 2 - 4, 1); g.fillRect(x - rx, y - 1, rx * 2, 2); g.fillRect(x - rx + 2, y + 1, rx * 2 - 4, 1);
}
function stars(x, y) { for (let i = 0; i < 3; i++) { const a = G.t / 8 + i * 2.1; g.fillStyle = i % 2 ? C.y : C.w; g.fillRect(Math.round(x + Math.cos(a) * 14) - 1, Math.round(y + Math.sin(a) * 4) - 1, 3, 3); } }
function playerPose(p) {
  switch (p.st) {
    case 'idle': return (G.t >> 4) & 1 ? 'idle1' : 'idle0';
    case 'walk': return 'walk' + ((G.t >> 3) & 3);
    case 'atk': return p.t < ATK[p.combo].dur - 2 ? ATK[p.combo].pose : 'idle0';
    case 'jump': return p.air ? 'kick' : 'jump';
    case 'respawn': return 'jump';
    case 'land': case 'getup': return 'kneel';
    case 'spin': return 'spin';
    case 'hurt': case 'air': return 'hurt';
    case 'down': case 'dead': return 'down';
    case 'cheer': return (G.t >> 4) & 1 ? 'cheer' : 'idle0';
    case 'ride': return p.punch > 2 ? 'jab' : p.z > 0 ? 'jump' : 'ride';
  }
  return 'idle0';
}
function enemyPose(e) {
  const ai = e.d.ai;
  switch (e.st) {
    case 'hurt': case 'air': return 'hurt';
    case 'down': case 'dying': return 'down';
    case 'getup': return 'kneel';
    case 'drop': case 'hop': return 'jump';
    case 'enter': return 'walk' + ((G.t >> 3) & 3);
    case 'wind': return ai === 'leap' ? 'kneel' : ai === 'gun' ? 'shoot' : 'wind';
    case 'wind2': return 'wind';
    case 'atk': return e.type === 'brute' ? 'heavy' : e.type === 'shield' ? 'jab' : 'jab';
    case 'leap': return 'kick';
    case 'dash': return 'jab';
    case 'recover': return ai === 'gun' ? 'shoot' : 'kneel';
  }
  return e.mv ? 'walk' + (((G.t + e.x | 0) >> 3) & 3) : ((G.t >> 4) & 1 ? 'idle1' : 'idle0');
}
function drawEnt(e) {
  const x = e.x - G.cam;
  if (e.k === 'p') {
    const p = e;
    if (p.inv > 0 && p.st !== 'spin' && (G.t >> 1) & 1 && G.endT === 0) return;
    if (G.mode === 'runner') {
      blit(g, boardSpr((G.t >> 2) & 1, p.h.board), x, p.y - p.z + 3);
      blit(g, human(p.h.spec, playerPose(p)), x, p.y - p.z - 4, false, p.flash > 0);
      return;
    }
    const pose = playerPose(p), flip = p.st === 'spin' ? ((G.t >> 2) & 1) === 1 : p.f < 0;
    blit(g, human(p.h.spec, pose), x, p.y - p.z, flip, p.flash > 0);
    if (p.st === 'spin') { for (let i = 0; i < 6; i++) { const a = G.t / 3 + i * 1.05; g.fillStyle = i % 2 ? C.y : C.w; g.fillRect(Math.round(x + Math.cos(a) * 22), Math.round(p.y - 16 + Math.sin(a) * 6), 3, 2); } }
    return;
  }
  if (e.k === 'en') {
    if (e.st === 'dying' && (G.t >> 1) & 1) return;
    if (e.type === 'drone') { blit(g, droneSpr((G.t >> 1) & 1), x, e.y - e.z, false, e.flash > 0, e.st === 'wind' && (G.t >> 2) & 1); return; }
    blit(g, human(e.d.spec, enemyPose(e)), x, e.y - e.z, e.f < 0, e.flash > 0, e.st === 'wind' && (G.t >> 2) & 1);
    return;
  }
  if (e.k === 'boss') { if (e.st === 'die' && (G.t >> 2) & 1) { BOSS[e.type].draw(e, x, e.y - e.z, true); return; } BOSS[e.type].draw(e, x, e.y - e.z, e.flash > 0); return; }
  if (e.k === 'prop') { blit(g, crateSpr(e.t), x, e.y, false, e.flash > 0); return; }
  if (e.k === 'pick') { if (e.age > 560 && (G.t >> 2) & 1) return; blit(g, pickSpr(e.t, (G.t >> 3) & 3 % 2), x, e.y - e.z - (e.z === 0 ? ((G.t >> 4) & 1) : 0)); return; }
  if (e.k === 'shot') {
    const s = e.s;
    switch (s.t) {
      case 'bolt': blit(g, shotSpr('bolt', (G.t >> 2) & 1), x, s.y - s.z + 3); break;
      case 'shard': blit(g, s.vx < 0 ? shotSpr('shard') : variant(shotSpr('shard'), 'f'), x, s.y - s.z + 4); break;
      case 'wrench': blit(g, shotSpr('wrench', (G.t >> 2) & 3), x, s.y - s.z + 8); break;
      case 'bomb': blit(g, shotSpr('bomb', (G.t >> 2) & 1), x, s.y - s.z + 8); break;
      case 'missile': if (s.delay <= 0) blit(g, shotSpr('missile', (G.t >> 2) & 1), x, s.y - s.z); break;
    }
  }
}
function drawFx() {
  for (const f of G.fx) {
    const x = Math.round(f.x - G.cam), y = Math.round(f.y - f.z), a = f.age;
    switch (f.t) {
      case 'spark': { const r = 7 - a * 0.6; g.fillStyle = a % 2 ? C.y : C.w; g.fillRect(x - r, y - 1, r * 2, 2); g.fillRect(x - 1, y - r, 2, r * 2); g.fillRect(x - r / 2, y - r / 2, 2, 2); g.fillRect(x + r / 2 - 2, y + r / 2 - 2, 2, 2); g.fillRect(x + r / 2 - 2, y - r / 2, 2, 2); g.fillRect(x - r / 2, y + r / 2 - 2, 2, 2); break; }
      case 'clink': g.fillStyle = C.w; g.fillRect(x - 4, y, 8, 1); g.fillRect(x, y - 4, 1, 8); g.fillStyle = C.b2; g.fillRect(x - 1, y - 1, 3, 3); break;
      case 'dust': g.fillStyle = a < 8 ? C.g2 : C.g1; g.beginPath(); g.arc(x, y - 2, 2 + a * 0.2, 0, 7); g.fill(); break;
      case 'debris': g.fillStyle = f.c; g.fillRect(x - 1, y - 1, 3, 3); break;
      case 'boom': { const r = (f.r || 14) * Math.min(1, a / 8 + 0.3); const cols = [C.w, C.y, C.or, C.r, C.g1]; g.fillStyle = cols[Math.min(4, a >> 2)]; g.beginPath(); g.arc(x, y - 6, r, 0, 7); g.fill(); g.fillStyle = cols[Math.min(4, (a >> 2) + 1)]; g.beginPath(); g.arc(x - 2, y - 8, r * 0.5, 0, 7); g.fill(); break; }
      case 'zap': { g.fillStyle = a % 2 ? C.w : C.c; let px = x; for (let yy = 0; yy < y; yy += 8) { const nx = x + ((yy * 7 + a * 13) % 9) - 4; g.fillRect(Math.min(px, nx) - 2, yy, Math.abs(nx - px) + 5, 9); px = nx; } g.fillStyle = C.w; g.fillRect(x - 10, y - 2, 20, 4); break; }
      case 'ring': { const r = 10 + a * 3; g.strokeStyle = a % 2 ? C.w : C.y; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r, r * 0.3, 0, 0, 7); g.stroke(); break; }
    }
  }
}
function drawWorld() {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  BG[G.theme](g, G.cam, G.t, G.elevY);
  const list = [];
  if (G.mode === 'runner') {
    const R = G.run;
    for (const o of R.obs) if (o.t === 'gap') {
      const x = Math.round(o.x - o.w / 2);
      g.fillStyle = G.L.theme === 'river' ? C.b0 : C.k; g.fillRect(x, FLOOR_Y + 2, o.w, 76);
      g.fillStyle = G.L.theme === 'river' ? C.w : C.y; g.fillRect(x - 2, FLOOR_Y + 2, 2, 76); g.fillRect(x + o.w, FLOOR_Y + 2, 2, 76);
    }
    for (const o of R.obs) {
      if (o.t === 'gap') continue;
      const ly = LANES[o.lane];
      if (o.t === 'icicle' && o.z > 0) shadow(o.x, ly, 6 + (o.z < 60 ? 3 : 0));
      else if (o.t !== 'coin') shadow(o.x, ly, o.t === 'tall' ? 11 : 8);
      list.push({ y: ly + (o.t === 'tall' ? 0.5 : 0), d: () => drawObs(o, ly) });
    }
    const p = G.p; shadow(p.x, p.y, 12);
    list.push({ y: p.y + 0.1, d: () => drawEnt(Object.assign({}, p, { x: p.x + G.cam })) });
  } else {
    const all = [G.p, ...G.en, ...G.props, ...G.picks];
    if (G.boss) all.push(G.boss);
    for (const e of all) {
      const rx = e.k === 'boss' ? (e.type === 'crane' ? 26 : e.w + 4) : e.k === 'pick' ? 6 : e.type === 'brute' ? 13 : e.type === 'drone' ? 7 : 10;
      if (!(e.k === 'en' && e.st === 'dying' && (G.t >> 1) & 1)) shadow(e.x - G.cam, e.y, rx);
      list.push({ y: e.y, d: () => drawEnt(e) });
    }
    for (const s of G.shots) {
      if (s.t === 'bomb' || s.t === 'missile') { if ((G.t >> 2) & 1) { g.fillStyle = C.r; const x = Math.round(s.tx - G.cam), y = Math.round(s.ty); g.fillRect(x - 8, y - 1, 16, 2); g.fillRect(x - 1, y - 5, 2, 10); } }
      if (s.t === 'strike' && s.age < s.delay) { g.fillStyle = (G.t >> 2) & 1 ? C.c : C.b; const x = Math.round(s.x - G.cam); g.fillRect(x - 10, s.y - 1, 20, 3); g.fillRect(x - 6, s.y - 3, 12, 7); }
      if (s.t !== 'strike') { shadow(s.x - G.cam, s.y, 4); list.push({ y: s.y, d: () => drawEnt({ k: 'shot', s, x: s.x }) }); }
    }
  }
  list.sort((a, b) => a.y - b.y);
  for (const it of list) it.d();
  drawFx();
}
function drawObs(o, ly) {
  const x = o.x, river = G.L.theme === 'river';
  switch (o.t) {
    case 'low': if (river) blit(g, spr('log', 30, 14, p => { p.R(2, 3, 26, 9, C.br); p.R(2, 3, 26, 2, C.sk); p.E(26, 7, 3, 4, C.y2); p.C(26, 7, 1, C.br0); }), x, ly + 1); else blit(g, spr('barrier', 28, 18, p => { p.R(3, 4, 3, 13, C.g1); p.R(22, 4, 3, 13, C.g1); p.R(1, 4, 26, 6, C.w); for (let i = 0; i < 4; i++) p.R(3 + i * 6, 4, 3, 6, C.r); }), x, ly + 1); break;
    case 'tall': if (river) blit(g, spr('icewall', 26, 44, p => { p.T(2, 43, 12, 2, 24, 43, C.b3); p.T(6, 43, 12, 12, 18, 43, C.w); p.L(12, 6, 12, 40, 1, C.b2); }), x, ly + 1); else blit(g, spr('pillar', 24, 46, p => { p.R(3, 4, 18, 41, C.g1); p.R(5, 4, 4, 41, C.g2); p.R(1, 2, 22, 5, C.g0); for (let i = 0; i < 3; i++) p.R(3, 20 + i * 6, 18, 3, i % 2 ? C.k : C.y); }), x, ly + 1); break;
    case 'mine': blit(g, spr('mine' + ((G.t >> 3) & 1), 16, 12, (p) => { p.E(8, 7, 7, 4, river ? C.g0 : C.d); p.R(7, 1, 2, 3, C.g1); p.X(8, 1, (G.t >> 3) & 1 ? C.r : C.y); }), x, ly + 1); break;
    case 'ramp': blit(g, spr('ramp' + river, 36, 18, p => { p.T(1, 17, 34, 17, 34, 2, river ? C.w : C.y); p.L(6, 16, 33, 4, 1, river ? C.b3 : C.k); }), x, ly + 1); break;
    case 'crate': blit(g, crateSpr('crate'), x, ly + 1); break;
    case 'coin': blit(g, pickSpr('coin', (G.t >> 3) & 3), x, ly - 4 - ((G.t >> 3) & 1)); break;
    case 'heart': blit(g, pickSpr('heart'), x, ly - 4); break;
    case 'drone': blit(g, droneSpr((G.t >> 1) & 1), x, ly - o.z); break;
    case 'icicle': blit(g, spr('icicle', 12, 24, p => { p.T(1, 1, 11, 1, 6, 23, C.b3); p.L(5, 2, 6, 18, 1, C.w); }), x, ly - o.z + 1); break;
  }
}
function drawHUD() {
  const p = G.p;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, 22);
  blit(g, face(p.h.spec), 11, 21);
  for (let i = 0; i < 10; i++) { g.fillStyle = p.hp >= (i + 1) * 2 ? C.r : p.hp >= i * 2 + 1 ? C.o : C.g0; g.fillRect(24 + i * 6, 3, 5, 7); }
  g.fillStyle = C.g0; g.fillRect(24, 14, 59, 4);
  g.fillStyle = p.meter >= 100 ? ((G.t >> 3) & 1 ? C.y : C.w) : C.b2; g.fillRect(24, 14, Math.round(59 * p.meter / 100), 4);
  const b = G.boss;
  if (b || G.mode === 'runner') { g.fillStyle = '#000'; g.fillRect(0, 170, W, 10); }
  if (b) { g.fillStyle = C.g0; g.fillRect(152, 172, 164, 6); g.fillStyle = C.r; g.fillRect(152, 172, Math.round(164 * b.hp / b.max), 6); }
  if (G.mode === 'runner') {
    const pr = clamp(G.run.d / G.L.dist, 0, 1);
    g.fillStyle = C.g0; g.fillRect(60, 173, 240, 4); g.fillStyle = C.gn; g.fillRect(60, 173, Math.round(240 * pr), 4);
    blit(g, face(p.h.spec), 60 + Math.round(240 * pr), 180);
    g.fillStyle = C.w; g.fillRect(302, 170, 2, 9); g.fillStyle = C.r; g.fillRect(304, 170, 7, 4);
  }
}
// ----- текст поверх -----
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
  T('x' + G.lives, 88, 3, C.w);
  T(pad(G.score, 7), W - 4, 3, C.w, 8, 'right');
  if (p.meter >= 100 && (G.t >> 4) & 1) T(__t('СУПЕР!'), 88, 13, C.y, 8);
  T(G.lvl + 1 + '-' + LV.length, W - 4, 13, C.g2, 8, 'right');
  if (G.boss) T(G.boss.name.length > 18 ? G.boss.name.slice(0, 18) : G.boss.name, 4, 171, C.w, 8);
  if (G.mode === 'runner') T(__t('ПУТЬ'), 4, 171, C.w, 8);
  for (const q of G.pops) T(String(q.txt), q.scr ? q.x : q.x - G.cam, q.y, q.col, 8, 'center');
  if (G.go > 0 && (G.go >> 4) & 1) TB(__t('ВПЕРЁД! >>'), W - 90, 50, C.w, 12, C.b);
  if (G.bannerT > 0) TB(G.banner, W / 2, 46, C.y, G.banner.length > 16 ? 10 : 12);
  if (G.endT > 0) TB(__t('ПОБЕДА!'), W / 2, 50, C.y, 16);
  if (G.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, cv.width, cv.height);
    TB(__t('ПАУЗА'), W / 2, 50, C.y, 16);
    G.items.forEach((it, i) => T((G.menu === i ? '> ' : '  ') + it.label, W / 2, it.y, G.menu === i ? C.y : C.w, 8, 'center'));
  }
}

// ----- экраны -----
function render() {
  ctx.imageSmoothingEnabled = false; g.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  switch (G.scene) {
    case 'title': renderTitle(); break;
    case 'select': renderSelect(); break;
    case 'card': renderCard(); break;
    case 'play': {
      drawWorld(); drawHUD();
      const s = G.shake > 0 ? G.shake * 0.5 : 0, sx = Math.round(rnd(-s, s)), sy = Math.round(rnd(-s, s));
      ctx.drawImage(buf, sx * K, sy * K, W * K, H * K);
      drawOverlay();
      break;
    }
    case 'clear': {
      drawWorld(); ctx.drawImage(buf, 0, 0, W * K, H * K);
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, cv.width, cv.height);
      TB(__t('УРОВЕНЬ ПРОЙДЕН!'), W / 2, 40, C.y, 14);
      T(LV[G.lvl].name, W / 2, 70, C.w, 8, 'center');
      T(__t('БОНУС ЗА ЗДОРОВЬЕ: ') + G.tally, W / 2, 92, C.gn2, 8, 'center');
      T(__t('ОЧКИ: ') + pad(G.score, 7), W / 2, 108, C.w, 8, 'center');
      if (G.st > 90 && (G.st >> 4) & 1) T(__t('ЖМИ УДАР'), W / 2, 140, C.y, 8, 'center');
      break;
    }
    case 'over': {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      if (G.p) blit(g, human(G.p.h.spec, 'down'), W / 2, 130);
      ctx.drawImage(buf, 0, 0, W * K, H * K);
      TB(__t('ИГРА ОКОНЧЕНА'), W / 2, 36, C.r, 16, C.r0);
      const sec = Math.max(0, 9 - Math.floor(G.st / 60));
      T(__t('ПРОДОЛЖИТЬ?  ') + sec, W / 2, 80, C.w, 8, 'center');
      T(__t('(НАЧНЁШЬ ЭТОТ УРОВЕНЬ ЗАНОВО)'), W / 2, 96, C.g2, 8, 'center');
      T(__t('РЕКОРД: ') + pad(save.hi, 7), W / 2, 150, C.y, 8, 'center');
      break;
    }
    case 'win': renderWin(); break;
  }
}
function renderTitle() {
  BG.canyon(g, G.t * 0.5, G.t);
  blit(g, human('fox', (G.t >> 4) & 1 ? 'idle1' : 'idle0'), 70, 166);
  blit(g, human('bear', (G.t >> 4) & 1 ? 'idle0' : 'idle1'), 250, 166, true);
  blit(g, human('rat', 'walk' + ((G.t >> 3) & 3)), 160 + Math.sin(G.t / 60) * 30, 150, Math.cos(G.t / 60) < 0);
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(84, 104, 152, 52);
  ctx.drawImage(buf, 0, 0, W * K, H * K);
  TB(__t('ДИКИЙ ОТРЯД'), W / 2, 18, C.y, 22);
  T(__t('БОЕВИК В СТИЛЕ 8 БИТ'), W / 2, 52, C.w, 8, 'center');
  G.items.forEach((it, i) => T((G.menu === i ? '> ' : '  ') + it.label, W / 2, it.y, G.menu === i ? C.y : C.w, 8, 'center'));
  T(__t('РЕКОРД ') + pad(save.hi, 7), W / 2, 70, C.y2, 8, 'center');
  if (!TOUCHUI) T(__t('СТРЕЛКИ, Z УДАР, X ПРЫЖОК, C СУПЕР'), W / 2, 168, C.w, 6, 'center');
}
function renderSelect() {
  bands(g, [[180, C.b0]]);
  for (let i = 0; i < 2; i++) {
    const cx = i ? 240 : 80, sel = G.sel === i;
    g.fillStyle = sel ? C.b : C.p0; g.fillRect(cx - 70, 24, 140, 146);
    if (sel && (G.t >> 3) & 1) { g.fillStyle = C.y; g.fillRect(cx - 70, 24, 140, 2); g.fillRect(cx - 70, 168, 140, 2); g.fillRect(cx - 70, 24, 2, 146); g.fillRect(cx + 68, 24, 2, 146); }
    const s = human(HEROES[i].spec, sel ? ((G.t >> 3) % 2 ? 'cheer' : 'idle0') : 'idle0');
    g.drawImage(s, Math.round(cx - s.width), Math.round(112 - s.height * 2), s.width * 2, s.height * 2);
  }
  ctx.drawImage(buf, 0, 0, W * K, H * K);
  TB(__t('ВЫБЕРИ БОЙЦА'), W / 2, 4, C.y, 12);
  for (let i = 0; i < 2; i++) {
    const h = HEROES[i], cx = i ? 240 : 80;
    T(h.name, cx, 118, G.sel === i ? C.y : C.w, 12, 'center');
    T(h.kind, cx, 134, C.g2, 8, 'center');
    T(__t('СКОРОСТЬ ') + '*'.repeat(h.st[0]), cx - 62, 146, C.w, 8);
    T(__t('СИЛА     ') + '*'.repeat(h.st[1]), cx - 62, 157, C.w, 8);
  }
}
function renderCard() {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const h = HEROES[G.hero], x = (G.st * 1.2) % (W + 60) - 30;
  blit(g, human(h.spec, 'walk' + ((G.st >> 3) & 3)), x, 168);
  ctx.drawImage(buf, 0, 0, W * K, H * K);
  const L = LV[G.lvl];
  T(__t('УРОВЕНЬ ') + (G.lvl + 1) + __t(' ИЗ ') + LV.length, W / 2, 22, C.g2, 8, 'center');
  TB(L.name, W / 2, 40, C.y, L.name.length > 15 ? 12 : 14);
  wrap(L.story.toUpperCase(), 34).forEach((ln, i) => T(ln, W / 2, 80 + i * 12, C.w, 8, 'center'));
  T(__t('ЖИЗНИ: ') + G.lives + __t('   ОЧКИ: ') + pad(G.score, 7), W / 2, 130, C.gn2, 8, 'center');
  if (G.st > 40 && (G.st >> 4) & 1) T(__t('ЖМИ УДАР'), W / 2, 146, C.y, 8, 'center');
}
function renderWin() {
  BG.canyon(g, 0, G.t);
  g.fillStyle = 'rgba(0,0,40,0.35)'; g.fillRect(0, 0, W, H);
  const cy = 92 + Math.sin(G.t / 20) * 3;
  g.fillStyle = (G.t >> 3) & 1 ? C.w : C.c;
  g.beginPath(); g.moveTo(160, cy - 16); g.lineTo(172, cy); g.lineTo(160, cy + 16); g.lineTo(148, cy); g.fill();
  g.fillStyle = C.t; g.beginPath(); g.moveTo(160, cy - 8); g.lineTo(166, cy); g.lineTo(160, cy + 8); g.lineTo(154, cy); g.fill();
  blit(g, human('fox', (G.t >> 4) & 1 ? 'cheer' : 'idle0'), 110, 166);
  blit(g, human('bear', (G.t >> 4) & 1 ? 'idle0' : 'cheer'), 210, 166, true);
  ctx.drawImage(buf, 0, 0, W * K, H * K);
  TB(__t('ПОБЕДА!'), W / 2, 8, C.y, 20);
  const lines = [__t('ПРОФЕССОР ШЕСТЕРНЯ ПОВЕРЖЕН.'), __t('КРИСТАЛЛ ВЕРНУЛСЯ В ДОЛИНУ,'), __t('А ДИКИЙ ОТРЯД ВЕРНУЛСЯ ДОМОЙ.'), __t('СПАСИБО ЗА ИГРУ!')];
  lines.forEach((l, i) => { if (G.st > 40 + i * 50) T(l, W / 2, 38 + i * 11, i === 3 ? C.y : C.w, 8, 'center'); });
  T(__t('ИТОГ: ') + pad(G.score, 7) + __t('   РЕКОРД: ') + pad(save.hi, 7), W / 2, 172, C.w, 6, 'center');
}

// ===== Экран, касания, цикл =====
let TOUCHUI = false;
const pad_ = document.getElementById('pad'), knob = document.getElementById('knob'), ui = document.getElementById('ui');
function setTouchUI(on) { TOUCHUI = on; document.body.classList.toggle('touch', on); layout(); }
function layout() {
  const vw = window.innerWidth, vh = window.innerHeight, portrait = vh > vw;
  let s;
  if (TOUCHUI && !portrait) { const side = Math.min(170, vw * 0.19); s = Math.min((vw - 2 * side) / W, vh / H); if (s < (vh / H) * 0.62) s = Math.min(vw / W, vh / H); }
  else if (TOUCHUI && portrait) s = Math.min(vw / W, (vh * 0.55) / H);
  else s = Math.min(vw / W, vh / H);
  const cw = Math.floor(W * s), ch = Math.floor(H * s);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  cv.style.left = Math.round((vw - cw) / 2) + 'px';
  cv.style.top = Math.round(TOUCHUI && portrait ? Math.max(6, Math.min(40, (vh - ch) / 2 - 120)) : (vh - ch) / 2) + 'px';
  K = Math.max(1, Math.min(6, Math.ceil(s * (window.devicePixelRatio || 1))));
  cv.width = W * K; cv.height = H * K;
  document.body.classList.toggle('portrait', portrait);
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
// крестовина
const padIds = new Set();
function padSet(e) {
  const r = pad_.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), R = r.width / 2;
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
document.getElementById('pz').addEventListener('pointerdown', e => {
  e.preventDefault();
  if (G.scene === 'play') { G.paused = !G.paused; G.menu = 0; AU.sfx('select'); }
});
document.addEventListener('contextmenu', e => e.preventDefault());
setInterval(() => { const sb = document.querySelector('.btn[data-k="c"]'); if (sb) sb.classList.toggle('ready', !!(G.scene === 'play' && G.p && G.p.meter >= 100)); }, 200);

let acc = 0, last = 0;
function frame(now) {
  if (!last) last = now;
  acc += Math.min(100, now - last); last = now;
  let n = 0;
  while (acc >= 1000 / 60 && n < 4) { step(); acc -= 1000 / 60; n++; }
  if (n) render();
  requestAnimationFrame(frame);
}
// состояние для перезагрузки страницы
try {
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ save: Object.assign({}, save) }));
  if (hot && hot.ready) hot.ready(d => { if (d && d.save && !(localStorage.getItem(SAVE_KEY))) { Object.assign(save, d.save); } });
} catch (e) { }
setTouchUI(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
layout();
if (document.fonts && document.fonts.load) document.fonts.load('16px "Press Start 2P"', __t('ДИКИЙ')).catch(() => { });
requestAnimationFrame(frame);
window.GAME = { G, step, render, IN, KEYS, TOUCH, LV, startGame, startLevel, spawnBoss, save };
