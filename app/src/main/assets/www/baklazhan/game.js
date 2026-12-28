{
const $ = i => document.getElementById(i), cv = $('cv'), out = cv.getContext('2d'), buf = document.createElement('canvas'), c = buf.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, KEY = 'baklazhan-1';
let save = { open: 0, gold: {}, peas: {}, music: true, sfx: true };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
Snd.vol.music = save.music; Snd.vol.sfx = save.sfx;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), sgn = Math.sign, PI = Math.PI;
let VW = 480, K = 1, S = 1, sc = 'title', T = 0, L, G, p, cam = { x: 0, y: 0 }, shake = 0, wipe = 0, btns = [], sel = 0, bg = {}, dlg = null, paused = false, res = null, touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);

// ---------- экран
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; const tall = h > w * 1.05; document.body.classList.toggle('tall', tall);
  VW = Math.round(clamp(VH * w / h, tall ? 300 : 400, 600)); S = Math.min(w / VW, h / VH); if (!tall) S = Math.min(w / VW, h / VH);
  K = clamp(Math.ceil(S * (devicePixelRatio || 1)), 1, 5); buf.width = VW; buf.height = VH; cv.width = VW * K; cv.height = VH * K;
  cv.style.width = VW * S + 'px'; cv.style.height = VH * S + 'px'; cv.style.left = (w - VW * S) / 2 + 'px'; cv.style.top = (tall ? Math.min((h - VH * S) / 2, 70) : (h - VH * S) / 2) + 'px'; c.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();
const FONT = '8px "Press Start 2P",monospace';
let texts = []; // надписи рисуем поверх в полном разрешении
const text = (s, x, y, col = '#3a2430', size = 8, al = 'left', ol) => texts.push([s, x, y, col, size, al, ol]);
function wrap(s, w) { const o = []; let l = ''; for (const k of s.split(' ')) { if ((l + ' ' + k).length * 8 > w && l) { o.push(l); l = k; } else l = l ? l + ' ' + k : k; } if (l) o.push(l); return o; }
const img = (s, x, y, fl, cx = c) => cx.drawImage(fl ? flipC(s) : s, Math.round(x), Math.round(y));
const foot = (s, x, y, fl) => img(s, x - s.width / 2, y - s.height + 1, fl);
function box(x, y, w, h, col = '#fdf8ea') { c.fillStyle = INK; c.fillRect(x + 2, y, w - 4, h); c.fillRect(x, y + 2, w, h - 4); c.fillStyle = col; c.fillRect(x + 2, y + 2, w - 4, h - 4); }
function flush() {
  out.imageSmoothingEnabled = false; const q = shake > 0 && !calm ? shake : 0; out.setTransform(1, 0, 0, 1, 0, 0); out.drawImage(buf, 0, 0, VW, VH, Math.round(rnd(-q, q)) * K, Math.round(rnd(-q, q)) * K, VW * K, VH * K);
  out.textBaseline = 'top';
  for (const [s, x, y, col, z, al, ol] of texts) { out.font = z * K + 'px "Press Start 2P",monospace'; out.textAlign = al; const X = __t.x(out, String(s).length * z * K, Math.round(x) * K, al, VW * K, z * K), Y = Math.round(y) * K; if (ol) { out.fillStyle = ol; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2]]) out.fillText(s, X + a * K, Y + b * K); } out.fillStyle = col; out.fillText(s, X, Y); }
  texts = [];
}
const theme = n => bg[n] || (bg[n] = THEMES[n]());
function backdrop(n) {
  const t = theme(n), til = (s, f, fy) => { const o = -(((cam.x * f) % TW) + TW) % TW, y = Math.round(-cam.y * fy); for (let x = Math.round(o - TW); x < VW; x += TW) { if (x + TW > 0) c.drawImage(s, x, y); } if (y > 0 && fy === 0) return; };
  til(t.sky, .04, 0); if (t.sun) img(th('sun'), VW * (sc === 'title' ? .92 : t.sun[0]) - 32, t.sun[1] - 10 + (sc === 'title' ? 40 : 0) + (calm ? 0 : Math.sin(T) * 1.5));
  for (const [s, f] of t.L) { til(s, f, f * .35); const y = Math.round(-cam.y * f * .35) + VH; if (y < VH) { const o = Math.round(-(((cam.x * f) % TW) + TW) % TW); c.drawImage(s, 0, VH - 1, TW, 1, 0, y, VW, VH - y); } }
}
const who = n => n === 'hero' ? hero({ hat: 1, mus: 1 }) : n === 'snowman0' ? ch('snowman', 0) : n === 'redis1' ? ch('redis', 1) : n === 'corn0' ? ch('corn', 0, 0) : n === 'zina' ? ch('zina', 1) : n === 'corn' ? ch('corn') : ch(n);
const NAME = { hero: __t('Мистер Баклажан'), cuke: __t('Огурец Петрович'), dog: __t('Барбос'), onion: __t('Лук Вонифатий'), gena: __t('Картошка Гена'), zina: __t('Баба Зина'), cat: __t('Кот Мурзик'), corn: __t('Кукуруза'), corn0: __t('Кукуруза'), holodets: __t('Холодец'), pumpkin: __t('Тыква Тамара'), boy: __t('Мальчик'), mitya: __t('Дед Митя'), snowman: __t('Снежан Снежанович'), snowman0: __t('Снеговик'), hen: __t('Курица Ряба'), redis: __t('Редис Одноглазый'), redis1: __t('Редис Одноглазый'), carrot: __t('Морковка Лариса'), tomato: __t('Синьора Роза') };
const PITCH = { hero: 55, cuke: 50, dog: 45, gena: 43, zina: 67, cat: 72, corn: 64, corn0: 64, hen: 76, redis: 48, redis1: 48, pumpkin: 52, boy: 74, mitya: 46, snowman: 57, snowman0: 57, holodets: 60, onion: 62 };

// ---------- уровень
function begin(i, skip) {
  L = LV[i]; const m = L.map ? build(L.map) : { H: new Int16Array(10), W: 10, ents: [], plats: [], marks: {} };
  G = { i, ...m, t: 0, chunks: {}, fx: [], shots: [], pops: [], peas: 0, gold: [0, 0, 0], falls: 0, parts: 0, cp: null, watch: 0, wt: 0, done: 0, chase: null, boss: null, styleAt: L.styleAt ? x => L.styleAt(x, m.marks) : () => L.style };
  let gi = 0; G.total = 0;
  G.ents = m.ents.map(e => init({ vx: 0, vy: 0, f: 0, ...e }));
  for (const e of G.ents) { if (e.t === 'gold') e.gi = gi++; if (e.t === 'pea') G.total++; if (e.t === 'goal') G.goalX = e.x; }
  const cp = G.ents.find(e => e.t === 'puddle'); G.cp = cp || { x: 60, y: 200 };
  p = { x: 40, y: G.H[40] || 0, vx: 0, vy: 0, on: true, face: 1, hp: 2, inv: 0, roll: 0, ang: 0, act: 0, co: 0, jb: 0, leg: 0, sq: 0, dead: 0, spots: 0, wet: 0, ride: null };
  cam = { x: 0, y: 0 }; paused = false; dlg = null; res = null; Snd.music(L.song); Snd.tempo = 1;
  if (L.boat) boatInit(); go('play'); $('bA').textContent = L.act;
  G.card = 2.4; if (!skip) talk(L.intro);
}
function init(e) {
  const g = x => { const h = G.H[clamp(Math.round(x), 0, G.W - 1)]; return h; }, SZ = { beetle: [24, 14], snail: [24, 18], wasp: [22, 16], mole: [24, 22], shaker: [20, 32], kid: [20, 42], melon: [28, 28], pigeon: [22, 14], gull: [26, 18], cloud: [36, 20], rake: [30, 6], grater: [26, 22], flame: [12, 20], knife: [12, 40], crate: [32, 32], apple: [14, 15], pea: [12, 12], gold: [26, 18], part: [28, 28], spring: [34, 18], holo: [38, 28], puddle: [54, 12], goal: [40, 60], icicle: [10, 28], npc: [30, 50], fix: [22, 16] };
  [e.w, e.h] = SZ[e.t] || [16, 16]; e.y0 = e.y; e.x0 = e.x; e.ph = e.ph || 0; e.dir = -1;
  if (['beetle', 'snail', 'mole', 'shaker', 'kid', 'melon', 'rake', 'grater', 'flame', 'npc', 'puddle', 'goal', 'spring', 'holo'].includes(e.t) || (e.t === 'crate' && e.y >= g(e.x) - 2)) { const h = g(e.x); if (h !== NONE) e.y = e.y0 = h; }
  if (e.t === 'knife') { e.y = e.y0 = g(e.x); } if (e.t === 'gull') e.y0 = e.y; return e;
}
const groundAt = x => { x = Math.round(x); return x < 0 ? G.H[0] : x >= G.W ? G.H[G.W - 1] : G.H[x]; };
function go(s) { sc = s; sel = 0; document.body.classList.toggle('play', s === 'play'); wipe = 1; if (s !== 'play') Snd.music('title'); }
function talk(lines, cb) { dlg = { lines, i: 0, n: 0, cb }; document.body.classList.remove('play'); }
function nextLine() { const l = dlg.lines[dlg.i][1]; if (dlg.n < l.length) { dlg.n = l.length; return; } Snd.play('ui'); if (++dlg.i >= dlg.lines.length) { const cb = dlg.cb; dlg = null; if (sc === 'play') document.body.classList.add('play'); cb && cb(); } else dlg.n = 0; }
const pop = (x, y, s, col = '#fff8e0', z = 8) => G.pops.push({ x, y, s, col, z, a: 0 });
const bit = (x, y, col, n, v, g = 500) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = v * rnd(.3, 1); G.fx.push({ k: 'bit', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .5, g, col, l: rnd(.3, .7), z: Math.random() < .5 ? 2 : 3 }); } };
const splash = (x, y, n = 22) => { for (let i = 0; i < n; i++) G.fx.push({ k: 'bit', x: x + rnd(-16, 16), y: y - 4, vx: rnd(-110, 110), vy: rnd(-290, -110), g: 720, col: ['#6fbce6', '#b4e2f6', '#ffffff'][i % 3], l: rnd(.4, .9), z: 2 + (i % 2) }); Snd.play('splash'); };
const toss = (s, x, y, vx, vy) => G.fx.push({ k: 'spr', s, x, y, vx, vy, g: 800, l: 1.6, a: 0 });

function hurt(from, why) {
  if (p.inv > 0 || p.dead || G.done) return;
  shake = 5; Snd.play('hurt'); p.inv = 1.6; p.vy = -210; p.on = false; p.vx = (from > p.x ? -1 : 1) * 130; p.roll = 0; if (L.auto) p.vx = 40;
  if (p.hp === 2) toss(th('hat'), p.x, p.y - 44, rnd(-80, 80), -260); else if (p.hp === 1) toss(th('mus'), p.x, p.y - 24, rnd(-80, 80), -260);
  if (--p.hp < 0) { fall(); return; } pop(p.x, p.y - 58, why || [__t('Мои усы!'), __t('Мой котелок!')][p.hp] || __t('Ай!'), '#fff8e0');
}
function fall() { if (p.dead) return; p.dead = 1.1; p.hp = Math.max(p.hp, 0); G.falls++; Snd.play('nb'); pop(p.x, Math.min(p.y - 50, cam.y + 170), __t('Нахрен блин!'), '#ffe07a', 12); }
function respawn() {
  const q = G.cp; Object.assign(p, { x: q.x, y: (q.y || 200) - 150, vx: 0, vy: 120, hp: 2, inv: 1.4, dead: 0, on: false, roll: 0, wet: .1, ride: null }); G.shots = []; cam.x = clamp(p.x - VW * .4, 0, G.W - VW); wipe = .7; G.watch = 0; G.wt = 0;
  if (G.chase) { G.chase.x = q.x - 190; G.chase.wait = 1.2; if (q.x < G.marks.chase) { G.chase = null; Snd.music(L.song); } }
  for (const e of G.ents) if (e.t === 'icicle' || e.t === 'melon' || e.t === 'crate' || e.t === 'apple') { if (e.gone && e.t !== 'apple') { e.gone = 0; } if (!e.gone) { e.x = e.x0; e.y = e.y0; e.vx = e.vy = 0; e.st = 0; } }
  if (G.boss) { G.boss.x = G.marks.arena + 330; G.boss.y = 40; G.boss.st = 0; G.boss.tm = 1.5; }
}
const kill = (e, sp) => { e.gone = 1; toss(sp, e.x, e.y - e.h / 2, rnd(-60, 60) + p.vx * .5, -230); };

// ---------- игрок
const K_ = {}, press = { j: 0, a: 0 };
const inp = () => ({ x: (K_.r ? 1 : 0) - (K_.l ? 1 : 0), j: !!K_.j, a: !!K_.a, d: !!K_.d });
function player(dt) {
  const i = BOT ? BOT(p, G) : inp(), icy = L.slip || (p.on && G.styleAt(p.x) === 'ice');
  p.inv = Math.max(0, p.inv - dt); p.wet = Math.max(0, p.wet - dt); p.sq = Math.max(0, p.sq - dt * 5); p.act = Math.max(0, p.act - dt); p.jb = i.jp || press.j ? .13 : Math.max(0, p.jb - dt); const pa = press.a || i.ap; press.j = press.a = 0;
  if (p.dead) { p.dead -= dt; p.vy += 700 * dt; p.y += p.vy * dt; if (p.dead <= 0) respawn(); return; }
  const frozen = G.done; if (frozen) { i.x = 0; i.j = i.a = i.d = false; p.jb = 0; }
  p.bun = 0;
  if (L.hold && (i.a || i.d) && p.on) { p.bun = 1; i.x = 0; }
  else if (!L.hold && !L.slip && !L.auto && p.on && !p.roll && ((pa || i.d) && Math.abs(p.vx) > 20 || i.a && Math.abs(p.vx) > 80)) { p.roll = 1; p.vx = p.face * Math.max(Math.abs(p.vx), 190); Snd.play('roll'); }
  else if (L.auto && pa && !p.act) { p.act = .7; p.vx = 270; Snd.play('throw'); }
  else if (L.slip && pa && !p.act) { p.act = .28; G.shots.push({ k: 'ball', x: p.x + p.face * 12, y: p.y - 26, vx: p.face * 250 + p.vx * .5, vy: -90, g: 420, mine: 1 }); Snd.play('throw'); }
  if (L.auto && !frozen) p.roll = p.x > 110 ? 1 : 0;
  if (p.roll && !L.auto && ((!i.a && !i.d && p.on) || Math.abs(p.vx) < 30)) p.roll = 0;
  const top = p.roll ? 190 : 122;
  if (L.auto && !frozen) { const t = p.act > .35 ? 260 : 158 + i.x * 34; p.vx += clamp(t - p.vx, -500 * dt, 420 * dt); }
  else if (p.roll) { const sl = p.on ? (groundAt(p.x + 5) - groundAt(p.x - 5)) : 0; if (Math.abs(sl) < 30) p.vx += sl * 42 * dt; p.vx -= sgn(p.vx) * 34 * dt; if (i.x && sgn(i.x) !== sgn(p.vx)) p.vx += i.x * 300 * dt; p.vx = clamp(p.vx, -270, 270); }
  else if (i.x) { p.face = i.x; const ac = icy ? (p.on ? 330 : 520) : p.on ? 900 : 620; if (Math.abs(p.vx) < top || sgn(p.vx) !== i.x) p.vx = clamp(p.vx + i.x * ac * dt * (sgn(p.vx) !== i.x && !icy ? 1.6 : 1), -Math.max(top, Math.abs(p.vx)), Math.max(top, Math.abs(p.vx))); else p.vx -= sgn(p.vx) * 160 * dt; }
  else { const fr = (p.on ? (icy ? 130 : 1000) : 260) * dt * (p.bun ? 1.6 : 1); p.vx = Math.abs(p.vx) < fr ? 0 : p.vx - sgn(p.vx) * fr; }
  if (p.jb && (p.on || p.co > 0)) { p.vy = -335; p.on = false; p.co = 0; p.jb = 0; p.ride = null; p.sq = -.6; p.cut = 1; Snd.play('jump'); bit(p.x, p.y, '#fdf8ea', 4, 40); }
  if (!i.j && p.cut && p.vy < -130) { p.vy = -130; p.cut = 0; } if (p.vy >= 0) p.cut = 0;
  p.vy = Math.min(p.vy + (p.vy > 0 ? 1010 : 880) * dt, 430);
  if (p.ride) { p.x += p.ride.ddx; }
  // по горизонтали: уступы и ящики
  const nx = p.x + p.vx * dt, s = sgn(p.vx) || 1, edge = groundAt(nx + s * 8), feet = p.y;
  let block = edge !== NONE && edge < feet - 9;
  for (const e of G.ents) if (e.t === 'crate' && !e.gone && Math.abs(nx - e.x) < 25 && feet > e.y - e.h + 6 && feet - 34 < e.y && sgn(e.x - p.x) === s) { if (p.roll && Math.abs(p.vx) > 150) breakCrate(e); else block = 1; }
  if (block) { if (p.roll && !L.auto) { p.vx *= -.4; if (Math.abs(p.vx) > 40) { shake = 2; Snd.play('land'); } p.roll = 0; } else { p.vx = L.auto && p.on ? 0 : 0; } if (L.auto && p.on && edge < feet - 9) { p.vy = -300; p.on = false; } } else p.x = nx;
  p.x = clamp(p.x, 12, G.W - 14); if (G.boss && !G.boss.dead) p.x = clamp(p.x, G.marks.arena + 14, G.marks.arenaEnd - 14);
  const py = p.y; if (!p.on) p.y += p.vy * dt;
  // по вертикали
  const fl = Math.min(groundAt(p.x - 5), groundAt(p.x), groundAt(p.x + 5)); const was = p.on; let land = false; const oride = p.ride; p.ride = null;
  if (p.vy >= 0 || was) {
    if (oride && Math.abs(p.x - oride.x - oride.w / 2) < oride.w / 2 + 6 && was) { p.y = oride.y; p.ride = oride; land = true; }
    else {
      if (fl !== NONE && ((was && fl - p.y <= 9 && fl - p.y > -10) || (!was && p.y >= fl && p.y - fl < 26))) { p.y = fl; land = true; }
      if (!land || !was) for (const q of G.plats) if (p.x > q.x - 5 && p.x < q.x + q.w + 5 && py <= q.y + 4 && p.y + (was ? 2 : 0) >= q.y && p.vy >= 0) { p.y = q.y; p.ride = q; land = true; break; }
      if (!land) for (const e of G.ents) if (e.t === 'crate' && !e.gone && Math.abs(p.x - e.x) < 21 && py <= e.y - e.h + 5 && p.y + (was ? 2 : 0) >= e.y - e.h) { p.y = e.y - e.h; land = true; break; }
    }
  }
  if (land) { if (!was) { if (p.vy > 200) { Snd.play('land'); p.sq = .8; bit(p.x, p.y, '#e8d8b8', 5, 50); } } p.on = true; p.vy = 0; p.co = .09; } else { if (was) p.vy = Math.max(0, p.vy * .1); p.on = false; p.co -= dt; }
  if (p.y > cam.y + VH + 60 || p.y > 400) { p.vy = -300; fall(); }
  p.leg += Math.abs(p.vx) * dt * .11; p.ang += p.vx * dt / 14; if (p.roll && p.on) Snd.play('roll');
}
function breakCrate(e) { e.gone = 1; Snd.play('crack'); shake = 3; bit(e.x, e.y - 16, '#c89a5c', 14, 150); for (let k = 0; k < 3; k++) loot(e.x + k * 9 - 9, e.y - 20); }
function loot(x, y) { G.ents.push(init({ t: 'pea', x, y, vx: rnd(-50, 50), vy: rnd(-230, -150), loose: 1, f: 0, x0: x })); }

// ---------- все остальные
const over = (e, m = 0) => { const h = p.roll ? 24 : 40; return Math.abs(p.x - e.x) < e.w / 2 + 9 - m && p.y > e.y - e.h + m && p.y - h < e.y - m; };
function stompable(e, sp) { // прыжок сверху или кувырок
  if (!over(e, 2)) return;
  if (p.vy > 30 && p.y < e.y - e.h * .35) { kill(e, sp); p.vy = K_.j ? -330 : -240; p.on = false; p.cut = 0; Snd.play('stomp'); pop(e.x, e.y - e.h - 8, '+3'); G.peas += 3; }
  else if (p.roll) { kill(e, sp); Snd.play('stomp'); shake = 2; pop(e.x, e.y - e.h - 8, '+3'); G.peas += 3; } else hurt(e.x);
}
const hitBall = e => { for (const s of G.shots) if (s.mine && !s.gone && Math.abs(s.x - e.x) < e.w / 2 + 5 && s.y > e.y - e.h - 5 && s.y < e.y + 4) { s.gone = 1; Snd.play('poof'); bit(s.x, s.y, '#ffffff', 7, 90); return true; } };
const walk = (e, v, dt) => { const nx = e.x + e.dir * v * dt, a = groundAt(nx + e.dir * 10); if (a === NONE || Math.abs(a - e.y) > 7 || Math.abs(nx - e.x0) > 70 || G.ents.some(q => q.t === 'crate' && !q.gone && Math.abs(q.x - nx) < 28 && Math.abs(q.y - e.y) < 8)) e.dir *= -1; else { e.x = nx; e.y = groundAt(nx); } };
const near = d => Math.abs(p.x - d.x);
const E = {
  pea(e, dt) { if (e.loose) { e.vy += 600 * dt; e.x += e.vx * dt; e.y += e.vy * dt; const g = groundAt(e.x); if (g !== NONE && e.y > g - 4 && e.vy > 0) { e.y = g - 4; e.vy *= -.45; e.vx *= .7; } e.f += dt; if (e.f > 7 || e.y > 420) e.gone = 1; if (e.f < .25) return; } if (over({ ...e, y: e.y + 6 })) { e.gone = 1; G.peas++; if (!e.loose) G.got = (G.got || 0) + 1; Snd.play('pea'); G.fx.push({ k: 'ring', x: e.x, y: e.y, l: .25, col: '#dcf5a4' }); } },
  gold(e) { if (over({ ...e, y: e.y + 9 }, -3)) { e.gone = 1; G.gold[e.gi] = 1; Snd.play('gold'); bit(e.x, e.y, '#f5c334', 16, 130, 200); pop(e.x, e.y - 16, __t('Золотые усы!'), '#ffe07a'); } },
  puddle(e) { if (Math.abs(p.x - e.x) < 26 && Math.abs(p.y - e.y) < 6 && !p.dead) { if (G.cp !== e || p.wet > 0 && p.wet < .06 || (!e.on && G.cp === e)) { const f = G.cp !== e || !e.on; G.cp = e; e.on = 1; if (f) { splash(e.x, e.y); p.spots = 0; if (p.hp < 2) { p.hp = 2; Snd.play('hat'); } pop(e.x, e.y - 62, e.said ? '' : __t('Буль!'), '#d8f2ff'); Snd.play('cp'); } } if (Math.abs(p.vx) > 40 && Math.random() < .25) G.fx.push({ k: 'bit', x: p.x, y: p.y - 2, vx: rnd(-50, 50), vy: rnd(-120, -40), g: 600, col: '#b4e2f6', l: .3, z: 2 }); } },
  npc(e) { if (near(e) < 90 && !e.said && Math.abs(p.y - e.y) < 90) { e.said = 1; e.bt = 4.2; } if (e.bt > 0) { e.bt -= 1 / 60; if (e.bt > 3 && G.t * 60 % 4 < 1) Snd.play('blah', PITCH[e.c] || 60); } },
  beetle(e, dt) { walk(e, 26, dt); stompable(e, th('beetle', 0)); }, snail(e, dt) { walk(e, 9, dt); stompable(e, th('snail', 0)); },
  wasp(e) { e.x = e.x0 + Math.sin(G.t * 1.1 + e.x0) * 46; e.y = e.y0 + Math.sin(G.t * 2.7) * 14; e.dir = Math.cos(G.t * 1.1 + e.x0) > 0 ? 1 : -1; if (hitBall(e)) return kill(e, th('wasp', 0)); stompable(e, th('wasp', 0)); },
  mole(e, dt) { e.f += dt; const c = (e.f + e.x0 * .01) % 3; e.up = c < 1.5 ? Math.min(1, c * 5) : Math.max(0, 1 - (c - 1.5) * 5); if (e.up > .6) stompable(e, th('mole')); },
  rake(e, dt) { if (e.st > 0) { e.st -= dt; return; } if (p.on && Math.abs(p.x - e.x) < 17 && Math.abs(p.y - e.y) < 8) { if (p.roll) return; e.st = 1.2; Snd.play('rake'); hurt(e.x, __t('Грабли!')); } },
  shaker(e, dt) { e.f -= dt; if (near(e) < 260 && e.f <= 0) { e.f = 1.9; e.dir = p.x < e.x ? -1 : 1; G.shots.push({ k: 'pepper', x: e.x + e.dir * 10, y: e.y - 30, vx: e.dir * 135, vy: -150, g: 330 }); Snd.play('poof'); } stompable(e, th('shaker', 1)); },
  grater(e) { if (over(e, 5)) hurt(e.x, __t('Ай, тёрка!')); },
  flame(e) { const c = (G.t + e.ph) % 3.3; e.lit = c > 1.5; e.warn = c > 1 && c <= 1.5; if (e.lit && over(e, 2)) hurt(e.x, __t('Горячо!')); },
  knife(e) { const c = (G.t + e.ph) % 2.6; e.d = c < 1.3 ? 0 : c < 1.45 ? (c - 1.3) / .15 : c < 1.9 ? 1 : 1 - (c - 1.9) / .7; e.sh = c > .9 && c < 1.3; if (c >= 1.43 && !e.hit) { e.hit = 1; if (near(e) < 260) { Snd.play('knife'); if (near(e) < 120) shake = 2; } } if (c < 1.3) e.hit = 0; if (e.d > .6 && over({ ...e, h: 60 }, 3)) hurt(e.x, __t('Нож!')); },
  crate(e) { if (hitBall(e)) { e.hp = (e.hp || 2) - 1; if (!e.hp) breakCrate(e); } },
  apple(e) { if (over(e, 0)) { e.gone = 1; G.peas++; Snd.play('pop'); toss(th('apple'), e.x, e.y - 8, rnd(20, 160) * (p.face), rnd(-300, -120)); if (!L.auto && !p.roll) p.vx *= .8; } },
  melon(e, dt) { if (!e.st) { if (e.x - p.x < VW * .72 && e.x > p.x) e.st = 1; return; } e.x -= 74 * dt; e.f -= dt * 5; const g = groundAt(e.x); if (g === NONE) { e.vy += 700 * dt; e.y += e.vy * dt; } else if (e.y > g + 20) { e.y += 200 * dt; } else { e.y = g; e.vy = 0; } if (e.y > 420) e.gone = 1; if (over(e, 3)) { if (p.vy > 30 && p.y < e.y - e.h * .4) { kill(e, th('melon')); p.vy = -330; p.on = false; Snd.play('stomp'); bit(e.x, e.y - 14, '#e8505a', 16, 160); G.peas += 5; pop(e.x, e.y - 40, '+5'); } else if (p.act > .3) { kill(e, th('melon')); Snd.play('crack'); bit(e.x, e.y - 14, '#e8505a', 20, 180); G.peas += 5; } else hurt(e.x, __t('Арбуз!')); } },
  pigeon(e, dt) { if (!e.st) { if (e.x - p.x < VW * .75 && e.x > p.x) e.st = 1; return; } e.x -= 60 * dt; e.y = e.y0 + Math.sin(G.t * 4 + e.x0) * 10; if (over(e, 3)) { if (p.vy > 30 && p.y < e.y) { kill(e, th('pigeon', 1)); p.vy = -320; p.on = false; Snd.play('stomp'); G.peas += 3; } else hurt(e.x, __t('Голубь!')); } },
  gull(e, dt) { // галка пикирует
    if (hitBall(e)) { Snd.play('caw'); return kill(e, th('pigeon', 1)); } if (!e.st) { e.x = e.x0 + Math.sin(G.t * 1.2 + e.x0) * 30; e.y = e.y0 + Math.sin(G.t * 2) * 5; if (near(e) < 110) { e.st = 1; e.vx = (p.x - e.x) * 1.1; e.vy = 130; } } else { e.x += e.vx * dt; e.vy -= 150 * dt; e.y += e.vy * dt; if (e.y < e.y0) { e.st = 0; e.x0 = e.x; } } e.dir = e.vx > 0 ? 1 : -1; stompable(e, th('pigeon', 1)); },
  cloud(e, dt) { const d = p.x - e.x; if (Math.abs(d) < 200) e.x += clamp(d, -1, 1) * 34 * dt; e.x = clamp(e.x, e.x0 - 130, e.x0 + 130); e.y = e.y0 + Math.sin(G.t * 1.5) * 4; e.f -= dt; if (Math.abs(d) < 130 && e.f <= 0) { e.f = .55; G.shots.push({ k: 'drop', x: e.x + rnd(-14, 14), y: e.y + 2, vx: 0, vy: 40, g: 300 }); } if (over(e, 4) && p.vy > 30) { kill(e, th('cloud')); p.vy = -330; p.on = false; Snd.play('boing'); pop(e.x, e.y - 24, __t('Прочь, грусть!'), '#ffe07a'); G.peas += 5; } },
  icicle(e, dt) { if (e.st === 2) { e.vy += 700 * dt; e.y += e.vy * dt; const g = groundAt(e.x); if (over(e, 2)) { hurt(e.x, __t('Сосулька!')); e.st = 3; } if (g !== NONE && e.y >= g || e.y > 420) e.st = 3; if (e.st === 3) { e.gone = 1; Snd.play('crack'); bit(e.x, Math.min(e.y, 300), '#dff2f8', 10, 110); } } else if (e.st === 1) { e.f -= dt; if (e.f <= 0) e.st = 2; } else if (Math.abs(p.x + p.vx * .35 - e.x) < 26) { e.st = 1; e.f = .4; e.vy = 0; } },
  kid(e, dt) { if (e.hp === 0) return; e.f -= dt; if (hitBall(e)) { e.hp = 0; G.peas += 4; pop(e.x, e.y - 60, __t('Ха-ха! Сдаюсь!')); Snd.play('stomp'); return; } e.dir = p.x < e.x ? -1 : 1; if (near(e) < 230 && e.f <= 0) { e.f = 2.1; e.th = .3; } if (e.th > 0) { e.th -= dt; if (e.th <= 0) { const d = Math.abs(p.x - e.x); G.shots.push({ k: 'ball', x: e.x + e.dir * 10, y: e.y - 38, vx: e.dir * clamp(d * .95, 70, 190), vy: -170, g: 360 }); Snd.play('throw'); } } },
  spring(e, dt) { e.st = Math.max(0, (e.st || 0) - dt); bounce(e, -520); }, holo(e, dt) { e.st = Math.max(0, (e.st || 0) - dt); bounce(e, -515); },
  part(e, dt) { e.f += dt; if (over({ ...e, y: e.y + 14 })) { e.gone = 1; G.parts |= e.c; Snd.play('gold'); pop(e.x, e.y - 30, { 1: __t('Ведро!'), 2: __t('Пуговицы!'), 4: __t('Руки-веточки!') }[e.c], '#ffe07a'); bit(e.x, e.y, '#ffffff', 14, 120); } },
  goal(e) { if (G.done || p.dead) return; const big = L.goal === 'big'; if (big ? p.on && Math.abs(p.x - e.x) < 96 : p.x > e.x - 34 && p.on && (!G.boss || G.boss.dead)) finish(e); },
};
function bounce(e, v) { if (p.vy > 20 && Math.abs(p.x - e.x) < 25 && p.y >= e.y - e.h && p.y < e.y - 1) { p.vy = v; p.on = false; p.cut = 0; p.roll = 0; e.st = .25; Snd.play('boing'); } else if (p.on && Math.abs(p.x - e.x) < 14 && Math.abs(p.y - e.y) < 4 && !L.auto) { p.vy = v; p.on = false; p.cut = 0; e.st = .25; Snd.play('boing'); } else if (L.auto && p.on && Math.abs(p.x - e.x) < 18 && Math.abs(p.y - e.y) < 6) { p.vy = v; p.on = false; p.cut = 0; e.st = .25; Snd.play('boing'); } }

function finish(e) {
  G.done = 1; p.roll = 0; p.act = 0; p.face = 1; p.vx = 0; p.inv = 0; if (G.chase) G.chase = null; Snd.music(null);
  if (L.goal === 'big') { splash(p.x, p.y, 50); Snd.play('nb'); pop(p.x, p.y - 70, __t('Нахрен блин!'), '#ffe07a', 12); const g0 = G; setTimeout(() => { if (G === g0 && sc === 'play') party(); }, 1300); return; }
  if (L.goal === 'photo') { Snd.play('flash'); G.flash = 1; }
  if (L.goal === 'dog') { Snd.play('bark'); if (!G.i) setTimeout(() => { splash(p.x, p.y - 30, 34); p.spots = 0; }, 500); }
  if (L.goal === 'snowman') { Snd.play('gold'); G.built = 1; }
  const me = G; setTimeout(() => { if (G === me && sc === 'play') talk(L.outro, () => complete()); }, 1200);
}
function complete() {
  const i = G.i, g = save.gold[i] || [0, 0, 0]; save.gold[i] = g.map((v, k) => v || G.gold[k]); save.peas[i] = Math.max(save.peas[i] || 0, G.peas); save.open = Math.max(save.open, Math.min(5, i + 1)); store();
  Snd.play('win'); res = { i, t: 0 }; sel = 0; document.body.classList.remove('play'); setTimeout(() => { if (res) Snd.music('title'); }, 1600);
}

// ---------- особые сцены уровней
function special(dt) {
  const m = G.marks;
  if (G.i === 0) { // погоня Кукурузы
    if (!G.chase && p.x > m.chase && p.x < m.chaseEnd && !G.chased) { G.chased = 1; talk([['corn', __t('ЭТО МОИ УСЫ! КТО ВОР?!')], ['hero', __t('Нахрен блин! Это я их нашёл! Хотел вернуть! Через три месяца!')]], () => { Snd.music('chase'); }); G.chase = { x: p.x - 190, y: p.y, wait: .8, f: 0 }; }
    if (!G.chase && G.chased && p.x > m.chase + 40 && p.x < m.chaseEnd) { G.chase = { x: p.x - 210, y: p.y, wait: 0, f: 0 }; Snd.music('chase'); }
    const k = G.chase; if (k && !p.dead) { k.f += dt * 14; if (k.wait > 0) k.wait -= dt; else { const d = p.x - k.x; k.x += clamp(d * .75, 88, 170) * dt; } const g = groundAt(k.x); const ty = g === NONE ? k.y - 30 * dt : g; k.y += clamp(ty - k.y, -260 * dt, 260 * dt); if (Math.abs(p.x - k.x) < 24 && Math.abs(p.y - k.y) < 50 && !p.inv) { hurt(k.x, __t('Отдай усы!')); k.wait = 1; } if (p.x > m.chaseEnd) { G.chase = null; Snd.music(L.song); pop(p.x, p.y - 60, __t('Оторвался!'), '#ffe07a'); } }
  }
  if (G.i === 1) { // баба Зина смотрит
    const z = [['w0', 'w0e'], ['w1', 'w1e'], ['w2', 'w2e']].some(([a, b]) => p.x > m[a] && p.x < m[b]);
    G.zin = clamp((G.zin || 0) + (z ? dt * 2 : -dt * 2), 0, 1); G.look = 0; G.warn = 0;
    if (p.on && !p.ride && groundAt(p.x) === p.y) G.zy = p.y; if (z && !p.dead) { G.wt += dt; const c = G.wt % 5.2; if (c > 2.4 && c < 3.4) { G.warn = 1; if (!G.al) { G.al = 1; Snd.play('alert'); } } else G.al = 0; if (c >= 3.4 && c < 4.8) { G.look = 1; if (!p.bun && !p.inv && (Math.abs(p.vx) > 12 || !p.on || c > 3.55)) { hurt(p.x - p.face, __t('Баклажанчик!')); p.vx = -90; } } } else G.wt = 1;
    if (p.x > m.fridge && !G.cold) { G.cold = 1; Snd.play('flash'); wipe = 1; pop(p.x, p.y - 64, __t('Тут же холодно!'), '#d8f2ff'); }
  }
  if (G.i === 3 && !G.boss && p.x > m.arena + 70) { G.boss = { x: m.arena + 380, y: 20, hp: 5, st: 0, tm: 1.6, f: 0, w: 40, h: 24, dir: -1, inv: 0 }; talk([['crow', __t('О, слива. Зимой. Повезло!')], ['hero', __t('Я не слива! Снежком в тебя, Клава!')]], () => Snd.music('boss')); }
  const b = G.boss; if (b) {
    b.f += dt * 9; b.inv = Math.max(0, b.inv - dt); const mid = (m.arena + m.arenaEnd) / 2, gy = groundAt(mid);
    if (b.dead) { b.y -= 90 * dt; b.x += 120 * dt; return; } b.tm -= dt; const fury = b.hp < 4 ? 1.3 : 1;
    if (b.st === 0) { const tx = mid + Math.sin(G.t * 1.1 * fury) * 170; b.dir = tx > b.x ? 1 : -1; b.x += clamp(tx - b.x, -190, 190) * dt * 2; b.y += (gy - 128 + Math.sin(G.t * 3) * 8 - b.y) * dt * 3; if (b.tm < 0) { if (Math.random() < .5) { b.st = 1; b.tm = .55; Snd.play('caw'); } else { b.st = 3; b.tm = 1.5; b.n = 0; } } }
    else if (b.st === 1) { b.y -= 26 * dt; if (b.tm < 0) { b.st = 2; const d = p.x - b.x; b.dir = d > 0 ? 1 : -1; b.vx = clamp(d * 1.5, -230, 230) * fury; b.vy = 235; } }
    else if (b.st === 2) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > gy - 6) b.vy = -170; if (b.vy < 0 && b.y < gy - 118) { b.st = 0; b.tm = 1.5 / fury; } }
    else { b.x += clamp(p.x - b.x, -110, 110) * dt * 1.4; if (b.tm < 1.2 - b.n * .4 && b.n < 3) { b.n++; G.shots.push({ k: 'cone', x: b.x, y: b.y, vx: 0, vy: 20, g: 420 }); Snd.play('pop'); } if (b.tm < 0) { b.st = 0; b.tm = 1.4 / fury; } }
    b.x = clamp(b.x, m.arena + 10, m.arenaEnd - 10);
    const st = over(b, 3) && p.vy > 30 && p.y < b.y - 8; if (st) { p.vy = -340; p.on = false; }
    if (!b.inv && (hitBall(b) || st)) { b.hp--; b.inv = .5; shake = 3; Snd.play('stomp'); bit(b.x, b.y - 10, '#3d3a4c', 12, 130); if (b.hp <= 0) { b.dead = 1; Snd.play('caw'); Snd.music(L.song); pop(b.x, b.y - 30, __t('Кар-раул!'), '#ffe07a', 12); for (let i = 0; i < 12; i++) loot(b.x + rnd(-20, 20), b.y); } } else if (over(b, 6) && b.st === 2 && !st) hurt(b.x, __t('Клюётся!'));
  }
}
function shotsUp(dt) {
  for (const s of G.shots) { s.vy += (s.g || 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a = (s.a || 0) + dt; const g = L.boat ? 999 : groundAt(s.x); if (g !== NONE && s.y > g) { s.gone = 1; bit(s.x, g, { ball: '#ffffff', pepper: '#5a4a44', drop: '#b4d8f0', cone: '#8a5a34' }[s.k], 4, 50); if (s.k === 'ball') Snd.play('poof'); } if (s.a > 4) s.gone = 1;
    if (!s.mine && !s.gone && !L.boat && Math.abs(s.x - p.x) < 14 && s.y < p.y && s.y > p.y - (p.roll ? 26 : 42)) { s.gone = 1; if (p.roll && s.k !== 'cone') { Snd.play('pop'); continue; } if (s.k === 'drop' && p.hp > 0 && !p.inv) { p.inv = .6; p.vx *= .3; Snd.play('pop'); pop(p.x, p.y - 58, __t('Грустно...'), '#cfd6ee'); } else if (s.k !== 'drop') hurt(s.x, { pepper: __t('Апчхи!'), ball: __t('Холодно!'), cone: __t('Шишка!') }[s.k]); } }
  G.shots = G.shots.filter(s => !s.gone);
}
function fxUp(dt) {
  for (const f of G.fx) { f.l -= dt; if (f.k !== 'ring') { f.vy += (f.g || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; } if (f.k === 'spr') f.a += dt * 9; } G.fx = G.fx.filter(f => f.l > 0);
  for (const q of G.pops) q.a += dt; G.pops = G.pops.filter(q => q.a < 1.5);
}
function update(dt) {
  G.t += dt; G.card -= dt; shake = Math.max(0, shake - dt * 16); fxUp(dt); if (G.flash) G.flash = Math.max(0, G.flash - dt * 1.4);
  if (L.boat) return boat(dt);
  for (const q of G.plats) { const ox = q.x; q.x0 = q.x0 ?? q.x; q.y0 = q.y0 ?? q.y; if (q.dx) q.x = q.x0 + Math.sin(G.t * 6.283 / q.per) * q.dx; if (q.dy) q.y = q.y0 + Math.sin(G.t * 6.283 / q.per) * q.dy; q.ddx = q.x - ox; if (p.ride === q && p.on) p.y = q.y; }
  player(dt); special(dt); shotsUp(dt);
  for (const e of G.ents) if (!e.gone && Math.abs(e.x - p.x) < VW + 40 && (!p.dead || e.t === 'pea' && e.loose)) E[e.t] && E[e.t](e, dt);
  if (G.ents.length > 200) G.ents = G.ents.filter(e => !e.gone || !e.loose);
  const la = L.auto ? VW * .28 : VW * .42 - p.face * 24; let tx = p.x - la; if (G.boss && !G.boss.dead) tx = (G.marks.arena + G.marks.arenaEnd) / 2 - VW / 2; cam.x += (clamp(tx, 0, G.W - VW) - cam.x) * Math.min(1, dt * (L.auto ? 9 : 5)); const ty = clamp(p.y - 178, -400, 86); if (!p.dead) cam.y += (ty - cam.y) * Math.min(1, dt * (Math.abs(p.vy) > 300 ? 9 : 4));
}

// ---------- кадр уровня
function heroDraw(x, y) {
  if (p.inv > 0 && !p.dead && !G.done && (T * 20 | 0) & 1) return; const fl = L.flour && !(G.done && p.wet), o = { hat: p.hp > 1 ? 1 : 0, mus: p.hp > 0 ? 1 : 0, flour: fl ? 1 : 0, spots: p.spots };
  if (p.bun) { const s = memo('bun', () => spr(48, 34, P => { P.p('M4 28 C2 12 14 5 24 5 C34 5 46 12 44 28 Q24 35 4 28Z', '#f2d6a0'); P.p('M8 16 C12 8 20 6 26 7 C38 8 42 16 42 20 C34 13 18 11 8 16Z', '#fff6e0', 0); P.l('M13 14 Q17 10 21 11 M27 11 Q33 12 36 16', '#d8b070', 1.3); P.eyes(24, 21, 5, '-', 1); stache(P, 24, 26, '#4a3a40'); })); return foot(s, x, y); }
  if (p.roll) return img(heroRoll(Math.floor(p.ang / (PI / 6)), o), x - 20, y - 36);
  if (p.dead) o.eye = 'o', o.leg = 'j', o.arm = 'up'; else if (!p.on) o.leg = 'j', o.arm = p.vy < 60 ? 'up' : 'out'; else if (Math.abs(p.vx) > 14) o.leg = 1 + (p.leg * 1.27 | 0) % 8 % 8, o.leg = o.leg % 8; if (G.done && p.on) o.eye = '^', o.arm = 'up';
  const s = hero(o), q = p.sq; if (Math.abs(q) < .08) foot(s, x, y + 1, p.face < 0); else { const w = 52 * (1 + q * .22), h = 60 * (1 - q * .2); c.drawImage(p.face < 0 ? flipC(s) : s, Math.round(x - w / 2), Math.round(y + 2 - h), Math.round(w), Math.round(h)); }
}
function entDraw(e) {
  const x = e.x - cam.x, y = e.y - cam.y, f2 = (T * 8 | 0) & 1, right = e.dir > 0;
  switch (e.t) {
    case 'pea': return img(th('pea'), x - 5, y - 5 + (e.loose ? 0 : Math.sin(T * 4 + e.x * .05) * 1.5)); case 'gold': return img(th('gold'), x - 15, y - 9 + Math.sin(T * 3) * 2);
    case 'puddle': return img(puddleS(58, (T * 2 | 0) & 1), x - 29, y - 5);
    case 'npc': foot(who(e.c), x, y, p.x > e.x && e.c !== 'gena'); return; case 'beetle': return foot(th('beetle', f2), x, y, right); case 'snail': return foot(th('snail', (T * 2 | 0) & 1), x, y, right); case 'wasp': return img(th('wasp', (T * 20 | 0) & 1), x - 15, y - 21, right);
    case 'mole': { const s = th('mole'), h = Math.round(30 * (e.up || 0)); if (h) c.drawImage(s, 0, 0, 32, h, Math.round(x - 16), Math.round(y - h + 1), 32, h); c.fillStyle = '#7c4c32'; c.fillRect(Math.round(x - 18), Math.round(y - 2), 36, 4); return; }
    case 'rake': return e.st > .3 ? foot(th('rake2'), x - 10, y) : foot(th('rake'), x, y); case 'shaker': return foot(th('shaker', e.f > 1.6 ? 1 : 0), x, y); case 'grater': return foot(th('grater'), x, y);
    case 'flame': c.fillStyle = '#5b5866'; c.fillRect(Math.round(x - 11), Math.round(y - 3), 22, 4); if (e.lit) foot(th('flame', f2), x, y - 3); else if (e.warn) { c.fillStyle = '#ee7a2c'; c.fillRect(Math.round(x - 6), Math.round(y - 6), 12, 3); } return;
    case 'knife': { const s = th('knife'); return img(s, x - 11 + (e.sh ? (T * 30 | 0) % 3 - 1 : 0), y - 74 - (1 - (e.d || 0)) * 66); }
    case 'crate': return foot(th('crate'), x, y); case 'apple': return foot(th('apple'), x, y + 1); case 'melon': c.save(); c.translate(Math.round(x), Math.round(y - 16)); c.rotate(Math.round(e.f / .3927) * .3927); c.drawImage(th('melon'), -17, -17); c.restore(); return;
    case 'pigeon': return img(th('pigeon', f2), x - 15, y - 18); case 'gull': return img(th('pigeon', f2), x - 15, y - 20, e.dir > 0 && e.st);
    case 'cloud': return img(th('cloud'), x - 24, y - 26); case 'icicle': return img(th('icicle'), x - 7 + (e.st === 1 ? (T * 30 | 0) % 3 - 1 : 0), y - 33);
    case 'kid': return foot(ch('kid', e.th > 0 ? 1 : 0, e.hp === 0 ? 1 : 0), x, y, right); case 'spring': return foot(th('spring', e.st > .1 ? 1 : 0), x, y); case 'holo': return foot(ch('holodets', Math.round(Math.sin(T * 22) * 1.6) + (e.st > 0 ? 3 : 0)), x, y);
    case 'part': { const s = memo('part' + e.c, () => spr(34, 34, P => { if (e.c === 1) { P.p('M6 26 L10 8 L25 8 L28 26Z', '#8b98a8'); P.l('M7.4 21 L27 21', '#657282', 1.4); } else if (e.c === 2) for (const [a, b] of [[10, 12], [22, 11], [16, 23]]) { P.e(a, b, 5, 5, '#4a4552'); P.e(a - 1.4, b - 1.4, 1, 1, '#c8c4d0', 0); } else P.l('M6 28 L26 6 M14 19 L10 10 M20 12 L28 14 M10 30 L30 24', '#6a4a34', 2.6); })); return img(s, x - 17, y - 17 + Math.sin(T * 3) * 2); }
    case 'goal': return goalDraw(e, x, y);
  }
}
function goalDraw(e, x, y) {
  if (L.goal === 'dog') { foot(ch('dog', G.done ? (T * 8 | 0) % 8 : 0), x + 30, y, 0); if (G.i === 0) { foot(ch('onion'), x + 92, y); foot(ch('gena', 1), x + 140, y); } else { foot(ch('corn', 0, 0), x + 86, y); foot(ch('gena'), x + 132, y); } }
  else if (L.goal === 'photo') { foot(ch('boy'), x + 96, y, 1); foot(ch('mitya'), x + 140, y); foot(th('photo'), x + 60, y); }
  else if (L.goal === 'snowman') { foot(ch('snowman', G.built ? 7 : G.parts), x + 34, y); if (G.done) foot(ch('cuke'), x + 96, y, 1); }
  else { img(puddleS(200, (T * 2 | 0) & 1), x - 100, y - 6); for (let i = 0; i < 9; i++) { c.fillStyle = ['#dc4038', '#f5c334', '#8cd8a4'][i % 3]; c.fillRect(Math.round(x - 80 + i * 20), Math.round(y - 1 + i % 3 * 2), 4, 2); } foot(th('cake'), x + 130, y); }
}
function bubble(x, y, s) { const ls = wrap(s, 136), w = Math.max(...ls.map(l => l.length)) * 8 + 14, h = ls.length * 11 + 10; x = Math.round(clamp(x - w / 2, 4, VW - w - 4)); y = Math.round(Math.max(26, y - h)); box(x, y, w, h); c.fillStyle = INK; c.fillRect(x + w / 2 - 4, y + h, 8, 2); c.fillRect(x + w / 2 - 2, y + h + 2, 4, 2); ls.forEach((l, i) => text(l, x + 8, y + 7 + i * 11)); }
function drawLevel() {
  if (L.boat) return boatDraw();
  const th0 = G.i === 1 && cam.x + VW * .4 > G.marks.fridge ? 'fridge' : L.theme; backdrop(th0); if (G.zin > 0) zinaDraw();
  for (let n = Math.floor(cam.x / 256); n <= Math.floor((cam.x + VW) / 256); n++) c.drawImage(G.chunks[n] || (G.chunks[n] = chunk(G, n)), Math.round(n * 256 - Math.round(cam.x)), Math.round(CY0 - Math.round(cam.y)));
  const cx = cam.x, cy = cam.y; cam.x = Math.round(cam.x); cam.y = Math.round(cam.y);
  if (L.theme === 'garden' || L.theme === 'dusk') for (let i = Math.floor(cam.x / 46); i < (cam.x + VW) / 46 + 1; i++) if (hsh(i, 3) > .55) { const x = i * 46 + hsh(i, 9) * 30 | 0, g = groundAt(x); if (g !== NONE) foot(th('daisy', hsh(i, 5) > .5 ? 1 : 0), x - cam.x, g - cam.y + 2); }
  for (const q of G.plats) if (q.x < cam.x + VW && q.x + q.w > cam.x) { if (q.sun) { c.fillStyle = INK; c.fillRect(Math.round(q.x + q.w / 2 - cam.x - 3), Math.round(q.y - cam.y + 8), 6, 60); c.fillStyle = '#5b8f38'; c.fillRect(Math.round(q.x + q.w / 2 - cam.x - 2), Math.round(q.y - cam.y + 8), 4, 60); } img(platS(G.styleAt(q.x), q.w), q.x - cam.x, q.y - cam.y - 3); }
  for (const e of G.ents) if (!e.gone && e.x > cam.x - 160 && e.x < cam.x + VW + 100) entDraw(e);
  if (G.chase) { const k = G.chase; foot(ch('corn', k.wait > 0 ? 0 : (k.f | 0) % 8, 1), k.x - cam.x, k.y - cam.y, 0); }
  if (G.boss) { const b = G.boss; if (!(b.inv && (T * 20 | 0) & 1)) img(ch('crow', b.st === 2 ? 0 : [0, 1, 2, 1][(b.f | 0) % 4]), b.x - cam.x - 27, b.y - cam.y - 34, b.dir > 0); if (!b.dead) { for (let i = 0; i < 5; i++) { c.fillStyle = INK; c.fillRect(VW / 2 - 50 + i * 20, 46, 18, 8); c.fillStyle = i < b.hp ? '#dc4038' : '#8b98a8'; c.fillRect(VW / 2 - 48 + i * 20, 48, 14, 4); } text(__t('Ворона Клава'), VW / 2, 34, '#fff8e0', 8, 'center', INK); } }
  heroDraw(p.x - cam.x, p.y - cam.y); if (G.done && L.goal === 'photo') img(th('pigeon', 0), p.x - cam.x - 13, p.y - cam.y - 74);
  shotsDraw(); fxDraw(); weather();
  for (const e of G.ents) if (e.t === 'npc' && e.bt > 0 && e.x > cam.x - 10 && e.x < cam.x + VW + 10) bubble(e.x - cam.x, e.y - cam.y - who(e.c).height - 4, e.say);
  if (G.flash > 0) { c.globalAlpha = G.flash; c.fillStyle = '#fff'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
  cam.x = cx; cam.y = cy; hud();
}
function zinaDraw() { const s = memo('bigZ' + (G.look ? 1 : 0), () => { const a = ch('zina', G.look ? 1 : 0), o = document.createElement('canvas'); o.width = 116; o.height = 184; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(a, 0, 0, 116, 184); return o; }); const x = VW * .72 - 58, y = 262 - 200 * (G.zin * G.zin * (3 - 2 * G.zin)) - cam.y * .4; { const vis = Math.min(184, Math.round((G.zy || GY) + 4 - cam.y - y)); if (vis > 0) c.drawImage(s, 0, 0, 116, vis, Math.round(x), Math.round(y), 116, vis); } if (G.look) { c.globalAlpha = .16; c.fillStyle = '#ffe07a'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; } if (G.warn && (T * 8 | 0) & 1) text('!', x + 58, y - 22, '#dc4038', 24, 'center', '#fff8e0'); if (G.warn) text(__t('Замри!'), VW / 2, 44, '#fff8e0', 12, 'center', INK); }
function shotsDraw() { for (const s of G.shots) { const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y); if (s.k === 'ball') img(th('ball'), x - 5, y - 5); else if (s.k === 'pea' || s.k === 'epea') img(th('pea'), x - 5, y - 5); else { c.fillStyle = INK; const w = s.k === 'drop' ? 3 : 7; c.fillRect(x - w / 2 | 0, y - 4, w, 8); c.fillStyle = { pepper: '#8a7a6a', drop: '#b4d8f0', cone: '#a8703c' }[s.k]; c.fillRect((x - w / 2 | 0) + 1, y - 3, w - 2, 6); } } }
function fxDraw() {
  for (const f of G.fx) { const x = Math.round(f.x - cam.x), y = Math.round(f.y - cam.y); if (f.k === 'bit') { c.fillStyle = f.col; c.fillRect(x, y, f.z, f.z); } else if (f.k === 'ring') { c.strokeStyle = f.col; c.lineWidth = 1; const r = Math.round((.25 - f.l) * 50) + 3; c.strokeRect(x - r + .5, y - r + .5, r * 2, r * 2); } else { c.save(); c.translate(x, y); c.rotate(Math.round(f.a / .7854) * .7854); c.drawImage(f.s, -f.s.width / 2 | 0, -f.s.height / 2 | 0); c.restore(); } }
  for (const q of G.pops) if (q.s) { const k = Math.min(1, q.a * 7), x = clamp(q.x - cam.x, q.s.length * q.z / 2 + 4, VW - q.s.length * q.z / 2 - 4); if (q.a < 1.2 || (q.a * 20 | 0) & 1) text(q.s, x, Math.max(26, q.y - cam.y - Math.min(q.a * 26, 18)), q.col, Math.round(q.z * k) || 1, 'center', INK); }
}
function weather() {
  const t = theme(L.theme); if (t.snow) for (let i = 0; i < 46; i++) { const s = 1 + i % 3, x = ((i * 97 - cam.x * (.3 + s * .25) + Math.sin(T + i) * 12) % VW + VW) % VW, y = ((i * 53 + T * (18 + s * 12) - cam.y) % VH + VH) % VH; c.fillStyle = '#ffffff'; c.fillRect(x | 0, y | 0, s, s); }
  if (t.flies) for (let i = 0; i < 16; i++) { const x = ((i * 83 - cam.x * .8 + Math.sin(T * .7 + i * 2) * 24) % VW + VW) % VW, y = 90 + i * 31 % 110 + Math.sin(T * 1.1 + i) * 12; if (Math.sin(T * 2.4 + i * 1.7) > -.2) { c.fillStyle = '#ffe98a'; c.fillRect(x | 0, y | 0, 2, 2); } }
}
function hud() {
  box(6, 6, 104, 20); c.globalAlpha = p.hp > 1 ? 1 : .22; img(th('hat'), 9, 7); c.globalAlpha = p.hp > 0 ? 1 : .22; img(th('mus'), 34, 11); c.globalAlpha = 1; img(th('pea'), 64, 11); text(String(G.peas), 77, 12);
  const w = 78; box(114, 6, w, 20); for (let i = 0; i < 3; i++) { c.globalAlpha = G.gold[i] ? 1 : .22; c.drawImage(th('gold'), 0, 0, 30, 18, 118 + i * 24, 9, 23, 14); } c.globalAlpha = 1;
  if (L.slip) { box(196, 6, 64, 20); [1, 2, 4].forEach((b, i) => { c.fillStyle = G.parts & b ? '#74b854' : '#d8ccb4'; c.fillRect(203 + i * 18, 12, 14, 8); }); }
  if (G.card > 0 && !dlg) { const a = Math.min(1, G.card * 3), t = L.n, ls = wrap(t, VW - 60), w2 = Math.max(...ls.map(l => l.length)) * 8 + 40, y = 60 - (1 - a) * 100; box(VW / 2 - w2 / 2, y, w2, 34 + ls.length * 12, '#fdf8ea'); text(__t('Сказка ') + (G.i + 1), VW / 2, y + 10, '#ee7a2c', 8, 'center'); ls.forEach((l, i) => text(l, VW / 2, y + 26 + i * 12, '#64307a', 8, 'center')); }
  if (G.i === 0 && p.x < 330 && !dlg && G.card <= 0) tipBar(touch ? __t('ПРЫГ прыгать, КАТИСЬ в кувырок') : __t('Стрелки: идти, Z: прыжок, X: кувырок'));
  if (G.i === 1 && G.t < 9 && !dlg && G.card <= 0) tipBar(touch ? __t('Зина смотрит? Держи БУЛОЧКА') : __t('Зина смотрит? Держи X или стрелку вниз')); if (G.i === 2 && G.t < 7 && !dlg && G.card <= 0) tipBar(touch ? __t('ПРЫГ через ямы, РЫВОК сквозь ящики') : __t('Z прыжок, X рывок сквозь ящики')); if (G.i === 3 && G.t < 8 && !dlg && G.card <= 0) tipBar(touch ? __t('СНЕЖОК бросает снежки') : __t('X бросить снежок')); if (L.boat && G.t < 9 && !dlg && G.card <= 0) tipBar(touch ? __t('Стреляем сами. НОСОК, когда полон') : __t('Стреляем сами. X носок, когда полон'));
}
const tipBar = s => { if (paused || res || G.done) return; const ls = wrap(s, VW - 50), w = Math.max(...ls.map(l => l.length)) * 8 + 20, h = ls.length * 12 + 10, y = VH - h - 8; box(Math.round(VW / 2 - w / 2), y, w, h); ls.forEach((l, i) => text(l, VW / 2, y + 7 + i * 12, INK, 8, 'center')); };

// ---------- морской бой
function boatInit() {
  Object.assign(p, { x: 90, y: 0, hop: 0, vh: 0 }); G.sea = { t: 0, q: [], foes: [], fire: 0, sock: 0, boss: null, wave: 0 }; const q = G.sea.q, add = (t, k, o = {}) => q.push({ t, k, ...o });
  for (let i = 0; i < 4; i++) add(3 + i * 1.1, 'sk', { y: 90 + i % 2 * 34 }); add(8, 'peas', { y: 150 }); add(9, 'nut'); add(12, 'stone'); add(14, 'peas', { y: 96 }); for (let i = 0; i < 5; i++) add(15 + i * .7, 'sk', { y: 70 + i * 24 }); add(19.5, 'frog'); add(20, 'gold', { y: 96, gi: 0 }); add(20, 'stone'); add(22, 'nut'); add(24, 'nut'); add(27, 'stone'); add(27.2, 'peas', { y: 92 }); add(29, 'frog'); add(30.5, 'frog');
  for (let i = 0; i < 6; i++) add(33 + i * .6, 'sk', { y: 100 + Math.sin(i) * 44 }); add(37, 'nut', { hp: 4 }); add(38, 'stone'); add(39.6, 'stone'); add(39.7, 'gold', { y: 92, gi: 1 }); add(41, 'peas', { y: 150 }); add(43, 'nut'); add(44, 'frog'); add(45, 'sk', { y: 70 }); add(45.6, 'sk', { y: 100 }); add(46.2, 'sk', { y: 130 }); add(48, 'nut'); add(49.5, 'stone'); add(51, 'gold', { y: 84, gi: 2 }); add(51, 'nut', { hp: 4 }); add(53, 'peas', { y: 120 }); add(55, 'frog'); add(56, 'stone'); add(61, 'boss');
}
const wave = x => 206 + Math.sin(x * .03 + T * 2) * 3 + Math.sin(x * .013 - T * 1.3) * 3;
function boat(dt) {
  const z = G.sea, i = BOT ? BOT(p, G) : inp(); p.inv = Math.max(0, p.inv - dt); p.jb = i.jp || press.j ? .15 : Math.max(0, p.jb - dt); const pa = press.a || i.ap; press.j = press.a = 0; z.t += z.boss ? 0 : dt; cam.x += (G.done ? 10 : 64) * dt; cam.y = 0;
  if (!G.done) { p.vx += clamp(i.x * 130 - p.vx, -420 * dt, 420 * dt); p.x = clamp(p.x + p.vx * dt, 54, VW * .62); if (p.jb && p.hop === 0) { p.vh = 265; p.hop = .1; p.jb = 0; splash(p.x + cam.x, 204, 10); Snd.play('jump'); } } if (p.hop > 0) { p.vh -= (i.j && p.vh > 0 ? 520 : 760) * dt; p.hop += p.vh * dt; if (p.hop <= 0) { p.hop = 0; splash(p.x + cam.x, 206, 12); } } p.y = wave(p.x + cam.x) - p.hop;
  const bx = p.x, by = p.y; if (p.dead) { p.dead -= dt; if (p.dead <= 0) { p.dead = 0; p.hp = 2; p.inv = 2.5; } }
  z.fire -= dt; if (z.fire <= 0 && !G.done && !p.dead) { z.fire = .27; G.shots.push({ k: 'pea', mine: 1, x: bx + 50 + cam.x, y: by - 26, vx: 300 + 64, vy: -28, g: 60 }); Snd.play('pop'); }
  if (pa && z.sock >= 1 && !z.wv && !p.dead && !G.done) { z.sock = 0; z.wv = { x: bx + 20, l: 1.8 }; Snd.play('sock'); shake = 3; pop(bx + cam.x, by - 70, __t('Нюхайте носок!'), '#d8f29a'); }
  if (z.wv) { z.wv.x += 260 * dt; z.wv.l -= dt; if (z.wv.l <= 0) z.wv = null; }
  while (z.q.length && z.q[0].t <= z.t) { const o = z.q.shift(); const e = { ...o, x: VW + 40, f: rnd(.6, 1.4), a: 0 }; if (o.k === 'boss') { z.boss = { x: VW + 80, hp: 46, max: 46, tm: 2, st: 0, inv: 0, a: 0 }; talk([['redis', __t('Арррр! Я Редис Одноглазый, гроза всех луж!')], ['hero', __t('Полный вперёд! И держите носок наготове.')]], () => Snd.music('boss')); continue; } if (o.k === 'peas') { for (let k = 0; k < 6; k++) z.foes.push({ k: 'coin', x: e.x + k * 16, y: o.y + Math.sin(k) * 8, a: 0 }); continue; } e.hp = o.hp || { sk: 1, nut: 3, frog: 2, stone: 99, gold: 1 }[o.k]; e.y0 = o.y; z.foes.push(e); }
  if (z.boss && !z.boss.dead && (z.lt = (z.lt || 0) - dt) <= 0) { z.lt = 5; z.foes.push({ k: Math.random() < .5 ? 'sk' : 'stone', x: VW + 30, y: 100, y0: rnd(70, 130), hp: 1, f: 1, a: 0 }); z.foes[z.foes.length - 1].hp = z.foes[z.foes.length - 1].k === 'stone' ? 99 : 1; }
  const R = { sk: [16, 14], nut: [44, 34], frog: [30, 22], stone: [34, 28] };
  for (const e of z.foes) { e.a += dt; const sea = wave(e.x + cam.x);
    if (e.k === 'coin' || e.k === 'gold') { e.x -= 64 * dt; if (e.k === 'gold') e.y = e.y0 + Math.sin(T * 3) * 4; if (Math.abs(e.x - bx) < (e.k === 'gold' ? 56 : 52) && e.y < by + 6 && e.y > by - 62) { e.gone = 1; if (e.k === 'gold') { G.gold[e.gi] = 1; Snd.play('gold'); pop(e.x + cam.x, e.y - 10, __t('Золотые усы!'), '#ffe07a'); } else { G.peas++; Snd.play('pea'); } } if (e.x < -30) e.gone = 1; continue; }
    const v = { sk: 84, nut: e.x > VW * .72 ? 70 : 20, frog: 100, stone: 64 }[e.k]; e.x -= v * dt; if (e.k === 'sk') e.y = e.y0 + Math.sin(e.a * 4) * 16; else if (e.k === 'frog') e.y = sea - Math.abs(Math.sin(e.a * 2.6)) * 74; else e.y = sea; if (e.k === 'nut') { e.f -= dt; if (e.f <= 0 && e.x > bx + 60) { e.f = 1.9; const d = e.x - bx; G.shots.push({ k: 'epea', x: e.x - 16 + cam.x, y: e.y - 40, vx: 64 - d * .82, vy: -200, g: 360 }); Snd.play('throw'); } if (e.a > 11) e.x -= 80 * dt; } if (e.x < -50) e.gone = 1;
    const [w, h] = R[e.k]; for (const s of G.shots) if (s.mine && !s.gone && Math.abs(s.x - cam.x - e.x) < w / 2 + 4 && s.y < e.y + 4 && s.y > e.y - h - 6) { s.gone = 1; bit(s.x, s.y, '#8cc84a', 3, 60); if (e.k !== 'stone' && --e.hp <= 0) sink(e); }
    if (z.wv && e.k !== 'stone' && e.x < z.wv.x && e.x > z.wv.x - 90 && !e.gone) sink(e);
    if (!e.gone && Math.abs(e.x - bx) < w / 2 + 38 && e.y - h < by - 4 && e.y > by - 34) boatHit(e.x);
  }
  z.foes = z.foes.filter(e => !e.gone);
  for (const s of G.shots) if (s.k === 'epea' && !s.gone) { if (Math.abs(s.x - cam.x - bx) < 40 && s.y > by - 40 && s.y < by) { s.gone = 1; boatHit(s.x - cam.x); } if (s.y > 214) { s.gone = 1; bit(s.x, 206, '#b4e2f6', 4, 60); } for (const m of G.shots) if (m.mine && !m.gone && Math.hypot(m.x - s.x, m.y - s.y) < 9) { m.gone = s.gone = 1; bit(s.x, s.y, '#8cc84a', 5, 80); } } for (const s of G.shots) if (s.x - cam.x > VW + 20 || s.y > 216) s.gone = 1;
  const b = z.boss; if (b) { b.a += dt; b.inv = Math.max(0, b.inv - dt); if (b.dead) { b.x += 26 * dt; } else { const hx = VW - 74 + Math.sin(b.a * .8) * 22; b.x += clamp(hx - b.x, -70 * dt, 70 * dt); b.y = wave(b.x + cam.x); b.tm -= dt; const fury = b.hp < 24 ? 1.35 : 1;
    if (b.tm <= 0) { b.st = (b.st + 1) % 3; b.tm = 2.3 / fury; if (b.st === 0) b.n = 1; else if (b.st === 1) b.n = 3; else b.n = 5; b.g = 0; Snd.play('throw'); } if (b.n > 0 && (b.g -= dt) <= 0) { b.n--; b.g = .22; const d = b.x - bx; if (b.st === 2) G.shots.push({ k: 'epea', x: b.x - 30 + cam.x, y: b.y - 50, vx: 64 - 70 - b.n * 44, vy: -190, g: 330 }); else G.shots.push({ k: 'epea', x: b.x - 30 + cam.x, y: b.y - 50, vx: 64 - d * (b.st ? .8 : .95), vy: b.st ? -170 : -215, g: 360 }); }
    for (const s of G.shots) if (s.mine && !s.gone && Math.abs(s.x - cam.x - b.x) < 34 && s.y > b.y - 84 && s.y < b.y) { s.gone = 1; b.hp = Math.max(1, b.hp - 1); bit(s.x, s.y, '#dc3d64', 3, 70); z.sock = Math.min(1, z.sock + .022); }
    if (b.hp <= 1 && !b.last) { b.last = 1; z.sock = 1; pop(b.x + cam.x - 60, 70, __t('Добивай носком!'), '#ffe07a', 12); Snd.play('alert'); } if (b.last) z.sock = 1;
    if (z.wv && !b.inv && z.wv.x > b.x - 30) { b.inv = 2; if (b.hp <= 1) { b.dead = 1; b.hp = 0; G.done = 1; Snd.play('win'); Snd.music(null); pop(b.x + cam.x - 20, 60, __t('ФУУУ! Сдаёмся!'), '#ffe07a', 12); for (let k = 0; k < 4; k++) toss(ch('radish', 1), b.x + cam.x, b.y - 30, rnd(-120, 120), rnd(-320, -200)); G.shots = []; z.foes = []; const me = G; setTimeout(() => { if (G === me && sc === 'play') talk(L.outro, () => complete()); }, 2200); } else { b.hp = Math.max(1, b.hp - 14); shake = 5; pop(b.x + cam.x - 20, 80, __t('Фу-у-у!'), '#d8f29a'); } } } }
  shotsUp(dt);
}
function sink(e) { e.gone = 1; const z = G.sea; Snd.play('stomp'); G.peas += e.k === 'nut' ? 5 : 2; z.sock = Math.min(1, z.sock + (e.k === 'nut' ? .2 : .1)); toss(e.k === 'nut' ? ch('radish', 1) : e.k === 'sk' ? th('skeeter', 0) : th('frog', 1), e.x + cam.x, e.y - 16, rnd(-20, 120), -260); splash(e.x + cam.x, 206, 8); if (z.sock >= 1 && !z.told) { z.told = 1; pop(p.x + cam.x, p.y - 74, touch ? __t('Носок готов! Жми НОСОК') : __t('Носок готов! Жми X'), '#d8f29a'); } }
function boatHit(x) { if (p.inv || p.dead || G.done) return; p.inv = 1.8; shake = 5; Snd.play('hurt'); const X = p.x + cam.x; if (p.hp === 2) toss(th('hat'), X, p.y - 60, 0, -260); else if (p.hp === 1) toss(th('mus'), X, p.y - 50, 0, -260); if (--p.hp < 0) { p.hp = 0; p.dead = 1.2; G.falls++; splash(X, 206, 30); Snd.play('nb'); pop(X, p.y - 80, __t('Нахрен блин!'), '#ffe07a', 12); } else pop(X, p.y - 76, [__t('Мои усы!'), __t('Мой котелок!')][p.hp]); }
function boatDraw() {
  const z = G.sea; backdrop('sea'); const cx = cam.x; cam.x = Math.round(cam.x);
  c.fillStyle = '#5aa6d2'; for (let x = 0; x < VW; x += 2) { const y = Math.round(wave(x + cam.x) - 7); c.fillRect(x, y, 2, VH - y); }
  for (const e of z.foes) { const x = e.x, y = e.y; if (e.k === 'coin') img(th('pea'), x - 5, y - 5); else if (e.k === 'gold') img(th('gold'), x - 15, y - 9); else if (e.k === 'sk') img(th('skeeter', (T * 20 | 0) & 1), x - 12, y - 14); else if (e.k === 'frog') foot(th('frog', e.y < wave(x + cam.x) - 8 ? 1 : 0), x, y + 4); else if (e.k === 'stone') foot(th('stone'), x, y + 10); else { foot(ch('radish', 1), x, y - 10, 0); foot(th('nut'), x, y + 8); if (e.hp > 3) img(th('flag'), x + 8, y - 54); } }
  const b = z.boss; if (b && b.x < VW + 90) { const y = b.y || 206; if (!(b.inv && (T * 20 | 0) & 1)) { c.fillStyle = INK; c.fillRect(Math.round(b.x + 30), Math.round(y - 104), 4, 90); img(th('flag'), b.x + 34, y - 104); foot(ch('radish', 1), b.x + 32, y - 14); foot(ch('redis', b.dead ? 1 : 0), b.x - 4, y - 8); const s = th('nut'); c.drawImage(s, Math.round(b.x - 62), Math.round(y - 26), 128, 48); } }
  boatSelf();
  c.globalAlpha = .82; c.fillStyle = '#6fbce6'; for (let x = 0; x < VW; x += 2) { const y = Math.round(wave(x + cam.x)); c.fillRect(x, y, 2, VH - y); } c.globalAlpha = 1; c.fillStyle = '#d2effa'; for (let x = 0; x < VW; x += 2) c.fillRect(x, Math.round(wave(x + cam.x)), 2, 2); c.fillStyle = '#4b93c0'; for (let i = 0; i < 26; i++) { const x = ((i * 71 - cam.x * (1 + i % 3 * .12)) % (VW + 40) + VW + 40) % (VW + 40) - 20; c.fillRect(x | 0, 222 + i * 17 % 44, 12 + i % 4 * 4, 2); }
  if (z.wv) for (let i = 0; i < 16; i++) { c.fillStyle = i & 1 ? '#a8d05a' : '#8cb83e'; const x = z.wv.x - i * 7; c.fillRect(x | 0, (p.y - 56 + Math.sin(i * .8 + T * 14) * 12) | 0, 9, 4); c.fillRect(x | 0, (p.y - 32 + Math.sin(i * .8 + T * 14 + 2) * 12) | 0, 9, 4); c.fillRect(x | 0, (p.y - 80 + Math.sin(i * .8 + T * 14 + 4) * 12) | 0, 9, 4); }
  shotsDraw(); fxDraw(); hud(); box(196, 6, 84, 20); img(th('sock'), 198, 3); c.fillStyle = '#d8ccb4'; c.fillRect(222, 12, 52, 8); c.fillStyle = z.sock >= 1 ? ((T * 6 | 0) & 1 ? '#f5c334' : '#74b854') : '#8cc84a'; c.fillRect(222, 12, 52 * z.sock, 8);
  if (b && !b.dead && !dlg) { box(VW / 2 - 80, 30, 160, 12); c.fillStyle = '#dc3d64'; c.fillRect(VW / 2 - 77, 33, 154 * b.hp / b.max, 6); }
  cam.x = cx;
}
function boatSelf() {
  const bl = p.inv > 0 && !G.done && (T * 20 | 0) & 1; const x = p.x, y = p.y + (p.dead ? Math.sin(p.dead * 2.6) * 34 : 0); if (!bl) { img(th('sail'), x - 14, y - 86); if (!(G.sea.wv)) img(th('sock'), x - 12, y - 96); foot(hero({ hat: p.hp > 1 ? 1 : 0, mus: p.hp > 0 ? 1 : 0, eye: G.done ? '^' : 'o', arm: G.done ? 'up' : 0 }), x - 26, y - 10); img(ch('gena'), x - 10, y - 38); foot(ch('hen', 0, (T * 10 | 0) & 1), x + 32, y - 20, 1); foot(th('shoe'), x, y + 10); }
  foot(ch('dog', 0, 'o'), x - 78 + Math.sin(T) * 4, y + 26 + p.hop);
}

// ---------- финал
let pt = 0; const GUESTS = ['cuke', 'corn0', 'dog', 'hen', 'carrot', 'tomato', 'pumpkin', 'radish', 'redis1', 'onion'];
function party() { go('party'); pt = 0; Snd.music('party'); talk([['dog', __t('СЮРПРИ-И-ИЗ! Мы неделю готовились!')], ['cuke', __t('Чего? Купаемся? Ну давай!')], ['corn0', __t('Держи настоящие усы. Чтобы больше не воровал.')], ['gena', __t('А я лежал тут с самого утра. Занимал место.')], ['hero', __t('Вы... вы не забыли? Нахрен блин, как же хорошо!')]], () => { pt = .01; const i = 5, g = save.gold[i] || [0, 0, 0]; save.gold[i] = g.map((v, k) => v || G.gold[k]); save.peas[i] = Math.max(save.peas[i] || 0, G.peas); save.fin = 1; store(); }); }
function partyDraw(dt) {
  cam.x = 40; cam.y = 0; backdrop('dusk'); c.fillStyle = '#46704e'; c.fillRect(0, 206, VW, 64); c.fillStyle = '#5f9a5c'; c.fillRect(0, 204, VW, 4); if (pt) pt += dt;
  const mx = VW / 2, W2 = Math.min(VW - 40, 340), pd = memo('bigpd' + W2, () => spr(W2, 42, P => { P.e(W2 / 2, 21, W2 / 2 - 3, 18, '#5aa6d2', 1.6); P.e(W2 / 2, 18, W2 / 2 - 12, 13, '#6fbce6', 0); P.e(W2 * .4, 13, W2 * .26, 5, '#b4e2f6', 0); P.l(`M${W2 * .2} 30 h30 M${W2 * .62} 32 h42 M${W2 * .74} 12 h24`, '#d2effa', 1.6); })); img(pd, mx - W2 / 2, 214); const jp = i => { const s = pt - .4 - i * .32; return pt ? s : -1; };
  const list = GUESTS.map((n, i) => ({ n, i, x0: 26 + (VW - 52) * i / 9, y0: 204 - (i % 2) * 6 })); if (pt === 0) foot(th('cake'), mx + W2 / 2 - 10, 224); else foot(th('cake'), VW - 34, 262);
  for (const g of list) { const s = jp(g.i), tx = mx + (g.i - 4.5) * W2 / 13, k = clamp(s / .8, 0, 1), sp = who(g.n); let y = g.y0, x = g.x0; if (k > 0) { x += (tx - x) * k; y = g.y0 + (236 - g.y0 + (g.i % 2) * 6) * k - Math.sin(k * PI) * 90; } if (k >= 1) { if (!GUESTS['s' + g.i + (pt | 0)] && s < .86) { GUESTS['s' + g.i + (pt | 0)] = 1; splash(tx + cam.x, 236, 16); } y += Math.sin(T * 5 + g.i) * 3; const h = Math.round(sp.height * .72); c.drawImage(sp, 0, 0, sp.width, h, Math.round(x - sp.width / 2), Math.round(y - h), sp.width, h); } else foot(sp, x, y + Math.abs(Math.sin(T * 4 + g.i)) * -4); }
  const hy = 240 + Math.sin(T * 4) * 3, hs = hero({ hat: 1, mus: 1, eye: '^', arm: 'up' }); c.drawImage(hs, 0, 0, 52, 44, Math.round(mx - 26), Math.round(hy - 44), 52, 44); if (pt) c.drawImage(ch('gena'), 0, 0, 48, 16, Math.round(mx + 26), Math.round(246 + Math.sin(T * 3) * 2 - 16), 48, 16); else foot(ch('gena'), mx + 60, 262);
  fxUp(dt); fxDraw(); if (pt) for (let i = 0; i < 40; i++) { c.fillStyle = ['#dc4038', '#f5c334', '#8cd8a4', '#7cb4e0', '#c88ad0'][i % 5]; c.fillRect(((i * 61 + Math.sin(T * 2 + i) * 14) % VW + VW) % VW | 0, (i * 37 + T * (24 + i % 4 * 9)) % 210 | 0, 3, 2 + (T * 6 + i & 1) * 2); }
  if (pt > 5) { const ls = wrap(LV[5].moral, VW - 90), h = ls.length * 13 + 62; box(26, 30, VW - 52, h); ls.forEach((l, i) => text(l, VW / 2, 42 + i * 13, '#64307a', 8, 'center')); const g = Object.values(save.gold).flat().filter(Boolean).length; text(__t('Золотых усов: ') + g + __t(' из 18'), VW / 2, 42 + ls.length * 13 + 6, '#c07a18', 8, 'center'); btn(__t('К оглавлению'), VW / 2 - 74, 30 + h - 32, 148, () => go('map')); }
}

// ---------- меню
function btn(s, x, y, w, fn, big, icon) { const i = btns.length; btns.push({ x, y, w, h: big ? 32 : 24, fn }); const on = sel === i; box(Math.round(x), Math.round(y), w, big ? 32 : 24, on ? '#f5c334' : big ? '#74b854' : '#fdf8ea'); text(s, x + w / 2, y + (big ? 11 : 8), INK, __t.z(big ? 10 : 8, s, w - 6), 'center'); }
function titleDraw() {
  cam.x = T * 12; cam.y = 0; backdrop('garden'); const n = VW < 380; c.fillStyle = '#8dc05a'; c.fillRect(0, 212, VW, 58); c.fillStyle = '#c4e08c'; c.fillRect(0, 210, VW, 3); c.fillStyle = '#649a40'; for (let i = 0; i < 40; i++) c.fillRect((i * 73) % VW, 218 + i * 29 % 50, 5, 1);
  const mx = VW / 2, j = (T % 2.6) / 2.6, up = j < .45 ? Math.sin(j / .45 * PI) * 22 : 0, wide = Math.min(1, VW / 480);
  foot(ch('corn', 0, 0), mx + 128 * wide, 222); foot(ch('dog'), mx - 128 * wide, 236 + (up > 14 ? -2 : 0)); foot(ch('hen', 0, up > 12 ? 1 : 0), mx - 74 * wide, 214, 1); foot(ch('cuke'), mx + 82 * wide, 232); if (!n) { foot(ch('carrot'), mx - 182, 224); foot(ch('tomato'), mx + 180, 236); }
  img(puddleS(120, (T * 2 | 0) & 1), mx - 60, 226); foot(hero({ hat: 1, mus: 1, eye: up ? 'o' : '^', leg: up ? 'j' : 0, arm: up ? 'up' : 0 }), mx, 238 - up); if (j > .44 && !titleDraw.s) { titleDraw.s = 1; tfx.push(...Array.from({ length: 18 }, (_, i) => ({ x: mx + rnd(-20, 20), y: 232, vx: rnd(-110, 110), vy: rnd(-230, -80), l: .8, col: ['#6fbce6', '#b4e2f6', '#fff'][i % 3] }))); } if (j < .4) titleDraw.s = 0; foot(ch('gena'), mx + 56, 262);
  for (const f of tfx) { f.vy += 600 / 60; f.x += f.vx / 60; f.y += f.vy / 60; f.l -= 1 / 60; c.fillStyle = f.col; c.fillRect(f.x | 0, f.y | 0, 2, 2); } while (tfx.length && tfx[0].l < 0) tfx.shift();
  const z = n ? 16 : 24; text(__t('Приключения'), mx, n ? 22 : 16, '#64307a', n ? 16 : 20, 'center', '#fffaf0'); if (n) { text(__t('Мистера'), mx, 46, '#e8671c', z, 'center', '#fffaf0'); text(__t('Баклажана'), mx, 68, '#e8671c', z, 'center', '#fffaf0'); } else text(__t('Мистера Баклажана'), mx, 42, '#e8671c', z > VW / 18 ? VW / 18 | 0 : z, 'center', '#fffaf0');
  const y = n ? 90 : 76; btn(save.open || save.gold[0] ? __t('Продолжить') : __t('Играть'), mx - 76, y, 152, () => begin(save.open), 1); btn(__t('Шесть сказок'), mx - 76, y + 38, 152, () => go('map')); btn(__t('Управление'), mx - 76, y + 66, 152, () => go('help')); if (fsCan) btn(fsOn() ? __t('Свернуть экран') : __t('Весь экран'), mx - 76, y + 94, 152, () => { fsAsk = true; full(!fsOn()); });
}
const tfx = [];
function mapDraw() {
  cam.x = 0; cam.y = 0; c.drawImage(theme('garden').sky, 0, 0); if (VW > TW) c.drawImage(theme('garden').sky, TW, 0); text(__t('Оглавление'), VW / 2, 14, '#64307a', 14, 'center'); const col = VW > 440 ? 2 : 1, w = col === 2 ? Math.min(230, VW / 2 - 14) : VW - 24, h = col === 2 ? 58 : 28, x0 = VW / 2 - (col * w + (col - 1) * 8) / 2;
  LV.forEach((l, i) => { const x = Math.round(x0 + (i % col) * (w + 8)), y = 38 + Math.floor(i / col) * (h + (col === 2 ? 6 : 4)), open = i <= save.open, k = btns.length; btns.push({ x, y, w, h, fn: () => { if (open) begin(i); else Snd.play('miss'); } }); box(x, y, w, h, sel === k ? '#ffe49a' : open ? '#fffaf0' : '#d8ccb4'); const s = th(l.ic); if (!open) c.globalAlpha = .3; if (col === 2) img(s, x + 20 - s.width / 2, y + 28 - s.height / 2); else c.drawImage(s, x + 16 - s.width * .35, y + 14 - s.height * .35, s.width * .7, s.height * .7); c.globalAlpha = 1; const g = save.gold[i] || [0, 0, 0];
    const ls = wrap(open ? l.n.replace(__t('Мистер Баклажан'), __t('Баклажан')).replace(__t('День рождения Мистера Баклажана'), __t('День рождения')) : __t('Сначала прочти прошлую'), col === 2 ? w - 48 : w - 116).slice(0, 2); ls.forEach((q, r) => text(q, x + (col === 2 ? 40 : 32), y + (col === 2 ? 10 : ls.length > 1 ? 5 : 11) + r * 11, open ? INK : '#8a7a6a')); if (open) for (let q = 0; q < 3; q++) { c.globalAlpha = g[q] ? 1 : .2; c.drawImage(th('gold'), col === 2 ? x + 40 + q * 28 : x + w - 82 + q * 26, col === 2 ? y + 36 : y + 7, 25, 15); } c.globalAlpha = 1; });
  btn(__t('Назад'), VW / 2 - 50, 240, 100, () => go('title'));
}
function helpDraw() {
  cam.x = 0; c.drawImage(theme('garden').sky, 0, 0); if (VW > TW) c.drawImage(theme('garden').sky, TW, 0); text(__t('Управление'), VW / 2, 12, '#64307a', 14, 'center'); const R = [[__t('Телефон'), __t('Стрелки слева: идти. ПРЫГ: прыгать. Вторая кнопка в каждой сказке своя: катиться, стать булочкой, кинуть снежок.')], [__t('Компьютер'), __t('Стрелки или A и D: идти. Z или пробел: прыжок. X или стрелка вниз: действие. Esc: пауза, M: музыка, F: весь экран.')], [__t('Лужа спасает'), __t('Ударили раз: слетел котелок. Два: усы. Три: обратно в лужу. В луже всё возвращается.')], [__t('Золотые усы'), __t('По три пары спрятано в каждой сказке.')]]; let y = 34; for (const [a, b] of R) { text(a, 20, y, '#e8671c'); y += 12; for (const l of wrap(b, VW - 44)) { text(l, 20, y); y += 11; } y += 5; }
  btn(__t('Назад'), 14, 242, 90, () => go('title')); btn(__t('Музыка: ') + (save.music ? __t('да') : __t('нет')), 112, 242, VW < 380 ? 92 : 124, () => tog('music')); btn(__t('Звуки: ') + (save.sfx ? __t('да') : __t('нет')), VW < 380 ? 208 : 244, 242, VW < 380 ? 86 : 116, () => tog('sfx'));
}
function tog(k) { save[k] = !save[k]; Snd.vol[k] = save[k]; Snd.levels(); store(); }
const dim = a => { c.globalAlpha = a; c.fillStyle = '#2a1626'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; texts = []; };
function pauseDraw() { dim(.6); const x = VW / 2 - 90; box(x, 34, 180, 204); text(__t('Пауза'), VW / 2, 46, '#64307a', 14, 'center'); btn(__t('Дальше'), x + 14, 70, 152, () => pause(0), 1); btn(__t('Сказка сначала'), x + 14, 108, 152, () => begin(G.i, 1)); btn(__t('Музыка: ') + (save.music ? __t('да') : __t('нет')), x + 14, 136, 152, () => tog('music')); btn(fsCan ? __t('Весь экран') : __t('Звуки: ') + (save.sfx ? __t('да') : __t('нет')), x + 14, 164, 152, () => fsCan ? full(!fsOn()) : tog('sfx')); btn(__t('Оглавление'), x + 14, 204 - 12, 152, () => { paused = false; go('map'); }); }
function pause(v) { if (sc !== 'play' || dlg || res || G.done) return; paused = v; sel = 0; document.body.classList.toggle('play', !v); }
function resDraw(dt) {
  res.t += dt; dim(.5); const w = Math.min(VW - 24, 400), x = Math.round(VW / 2 - w / 2), ls = wrap(LV[res.i].moral, w - 40); const h = 128 + ls.length * 12, y = Math.max(6, Math.round((VH - h) / 2)); box(x, y, w, h); text(__t('Конец сказки ') + (res.i + 1), VW / 2, y + 12, '#e8671c', VW < 380 ? 10 : 12, 'center');
  for (let i = 0; i < 3; i++) { const on = G.gold[i] && res.t > .3 + i * .3; if (on && !res['s' + i]) { res['s' + i] = 1; Snd.play('gold'); } c.globalAlpha = on ? 1 : .18; c.drawImage(th('gold'), VW / 2 - 78 + i * 54, y + 32, 48, 29); } c.globalAlpha = 1; text(__t('Горошин ') + G.peas + __t('  Падений ') + G.falls, VW / 2, y + 68, INK, 8, 'center'); ls.forEach((l, i) => text(l, VW / 2, y + 84 + i * 12, '#64307a', 8, 'center'));
  const by = y + h - 32; btn(__t('Дальше'), x + 14, by, (w - 36) / 2, () => begin(res.i + 1)); btn(__t('Оглавление'), x + 22 + (w - 36) / 2, by, (w - 36) / 2, () => { res = null; go('map'); });
}
function dlgDraw(dt) {
  const [n, s] = dlg.lines[dlg.i], sp = who(n), was = dlg.n | 0; dlg.n = Math.min(s.length, dlg.n + dt * 46); if ((dlg.n | 0) > was && s[dlg.n | 0] !== ' ') Snd.play('blah', PITCH[n] || 60); const h = 74, y = VH - h - 6; texts = texts.filter(t => t[2] < y - 4); box(8, y, VW - 16, h); c.save(); c.beginPath(); c.rect(12, y - 40, 76, h + 36); c.clip(); const k = sp.height > 70 ? 66 : sp.height; foot(sp, 50, y + h - 4 + (sp.height - k) + (dlg.n < s.length ? Math.sin(T * 24) : 0), n !== 'dog' && n !== 'hen' ? 0 : 0); c.restore(); text(NAME[n] || (n === 'crow' ? __t('Ворона Клава') : ''), 96, y + 9, '#e8671c'); let left = dlg.n | 0; wrap(s, VW - 116).forEach((l, i) => { if (left > 0) text(l.slice(0, left), 96, y + 24 + i * 11); left -= l.length + 1; }); if (dlg.n >= s.length && (T * 3 | 0) & 1) { c.fillStyle = '#e8671c'; c.fillRect(VW - 24, y + h - 14, 8, 3); c.fillRect(VW - 22, y + h - 11, 4, 3); }
}

// ---------- ввод
const root = document.documentElement, fsReq = root.requestFullscreen || root.webkitRequestFullscreen, fsCan = !!fsReq && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), fsOn = () => document.fullscreenElement || document.webkitFullscreenElement; let fsAsk = false;
function full(on) { if (!fsCan) return; try { const r = on ? fsReq.call(root, { navigationUI: 'hide' }) : (document.exitFullscreen || document.webkitExitFullscreen).call(document); r && r.catch && r.catch(() => {}); } catch (e) {} }
const inPlay = () => sc === 'play' && !dlg && !paused && !res;
const fire = () => { const b = btns[sel]; if (b) { Snd.play('ui'); b.fn(); } };
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', KeyZ: 'j', Space: 'j', KeyX: 'a', ShiftLeft: 'a', ShiftRight: 'a', KeyC: 'a', ArrowDown: 'd', KeyS: 'd' };
addEventListener('keydown', e => {
  Snd.init(); if (/^Arrow|^Space$/.test(e.code)) e.preventDefault(); if (e.repeat) return; const k = MAP[e.code]; if (e.code === 'KeyM') return tog('music'); if (e.code === 'KeyF') return full(!fsOn()); if (e.code === 'Escape' || e.code === 'KeyP') { if (sc === 'play') pause(!paused); else if (sc !== 'title' && !dlg && sc !== 'party') go('title'); return; }
  if (dlg) { if (k === 'j' || k === 'a' || e.code === 'Enter') nextLine(); return; }
  if (!inPlay()) { const c2 = sc === 'map' && VW > 440 ? 2 : 1, n = btns.length; if (e.code === 'ArrowDown' || e.code === 'KeyS') sel = Math.min(n - 1, sel + c2); else if (e.code === 'ArrowUp' || e.code === 'KeyW') sel = Math.max(0, sel - c2); else if (k === 'l') sel = Math.max(0, sel - 1); else if (k === 'r') sel = Math.min(n - 1, sel + 1); else if (k || e.code === 'Enter') fire(); return; }
  if (k) { K_[k] = 1; if (k === 'j') press.j = 1; if (k === 'a') press.a = 1; }
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) K_[k] = 0; });
addEventListener('blur', () => { for (const k in K_) K_[k] = 0; if (inPlay()) pause(1); });
cv.addEventListener('pointerdown', e => {
  Snd.init(); if (e.pointerType !== 'mouse' && !touch) { touch = true; document.body.classList.add('touch'); } if (dlg) return nextLine(); const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / S, y = (e.clientY - r.top) / S; if (inPlay()) return; const i = btns.findIndex(b => x > b.x - 3 && x < b.x + b.w + 3 && y > b.y - 3 && y < b.y + b.h + 3); if (i >= 0) sel = i, cv._go = i; else cv._go = -1;
});
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || inPlay() || dlg) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / S, y = (e.clientY - r.top) / S, i = btns.findIndex(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); if (i >= 0) sel = i; cv.style.cursor = i >= 0 ? 'pointer' : ''; });
cv.addEventListener('click', () => { Snd.init(); if (cv._go >= 0 && !inPlay() && !dlg && btns[cv._go]) { if (touch && !fsAsk && matchMedia('(pointer: coarse)').matches) { fsAsk = true; full(true); } sel = cv._go; cv._go = -1; fire(); } });
const PB = { bL: 'l', bR: 'r', bJ: 'j', bA: 'a' }, live = {};
function touchAt(id, x, y, first) { let h = null; for (const b in PB) { const r = $(b).getBoundingClientRect(), m = first ? 12 : 18; if (x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m) { const d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (!h || d < h.d) h = { b, d }; } } const o = live[id]; const n = h && h.b; if (o === n) return; if (o) { K_[PB[o]] = 0; $(o).classList.remove('on'); } if (n) { live[id] = n; K_[PB[n]] = 1; $(n).classList.add('on'); if (PB[n] === 'j') press.j = 1; if (PB[n] === 'a') press.a = 1; } else live[id] = null; }
$('ui').addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); if (e.target.id === 'bP') return pause(1); live[e.pointerId] = null; try { e.target.releasePointerCapture(e.pointerId); } catch (_) {} touchAt(e.pointerId, e.clientX, e.clientY, 1); });
addEventListener('pointermove', e => { if (e.pointerId in live) touchAt(e.pointerId, e.clientX, e.clientY); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { Snd.init(); if (e.pointerId in live) { const o = live[e.pointerId]; if (o) { K_[PB[o]] = 0; $(o).classList.remove('on'); } delete live[e.pointerId]; } });
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- цикл
let BOT = null, prev = 0, acc = 0; const DT = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; if (document.hidden) return; T += dt; draw(dt);
}
function draw(dt) {
  btns = []; c.imageSmoothingEnabled = false;
  if (sc === 'title') titleDraw(); else if (sc === 'map') mapDraw(); else if (sc === 'help') helpDraw(); else if (sc === 'party') { partyDraw(dt); }
  else { if (!dlg && !paused && !res) { acc = Math.min(acc + dt, .1); while (acc >= DT) { acc -= DT; update(DT); if (dlg || res || sc !== 'play') { acc = 0; break; } } } if (sc === 'play') { drawLevel(); if (paused) pauseDraw(); else if (res) resDraw(dt); } }
  if (dlg) dlgDraw(dt); if (wipe > 0) { wipe = Math.max(0, wipe - dt * 2.6); if (!calm) { const h = Math.ceil(VH / 2 * Math.min(1, wipe * wipe)); c.fillStyle = '#64307a'; c.fillRect(0, 0, VW, h); c.fillRect(0, VH - h, VW, h); } } sel = Math.min(sel, Math.max(0, btns.length - 1)); flush();
}
go('title'); Snd.music('title');
const hot = window.claude && window.claude.hot, boot = d => { if (d && d.sc === 'play' && LV[d.i]) begin(d.i, 1); requestAnimationFrame(frame); };
if (hot && hot.snapshot) hot.snapshot(() => ({ sc, i: G ? G.i : 0 })); hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
window.MB = { begin, go, save, update, get G() { return G; }, get p() { return p; }, get dlg() { return dlg; }, set dlg(v) { dlg = v; }, get sc() { return sc; }, get res() { return res; }, set res(v) { res = v; }, get cam() { return cam; }, set bot(f) { BOT = f; }, nextLine, party, set paused(v) { paused = v; }, K_ };
}
