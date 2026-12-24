'use strict';
// ===== Графика: палитра в духе 8-бит, пиксельные спрайты рисуются кодом =====
const W = 320, H = 180;
const C = {
  k: '#000000', w: '#f8f8f8', g0: '#3c3c3c', g1: '#7c7c7c', g2: '#bcbcbc', d: '#202020',
  r0: '#881400', r: '#d82800', o: '#f87858', or: '#e45c10', y: '#f8b800', y2: '#fce0a8',
  br0: '#503000', br: '#ac7c00', gn0: '#005800', gn: '#00a800', gn2: '#b8f818',
  b0: '#0000bc', b: '#0058f8', b2: '#3cbcfc', b3: '#a4e4fc', p0: '#4428bc', p: '#6844fc', p2: '#9878f8',
  m: '#d800cc', pk: '#f878f8', t: '#008888', c: '#00e8d8', sk: '#fca044', cl: '#c84c0c'
};

function pen(g) {
  const P = {
    R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); },
    L(x1, y1, x2, y2, t, c) {
      g.fillStyle = c; t = Math.max(1, Math.round(t)); const o = t >> 1;
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
      for (let i = 0; i <= n; i++) g.fillRect(Math.round(x1 + (x2 - x1) * i / n) - o, Math.round(y1 + (y2 - y1) * i / n) - o, t, t);
    },
    E(cx, cy, rx, ry, c) {
      g.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy); rx = Math.max(0, Math.round(rx)); ry = Math.max(0, Math.round(ry));
      for (let dy = -ry; dy <= ry; dy++) {
        const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5)))));
        g.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
      }
    },
    C(cx, cy, r, c) { P.E(cx, cy, r, r, c); },
    T(ax, ay, bx, by, cx, cy, c) {
      g.fillStyle = c;
      const x0 = Math.floor(Math.min(ax, bx, cx)), x1 = Math.ceil(Math.max(ax, bx, cx));
      const y0 = Math.floor(Math.min(ay, by, cy)), y1 = Math.ceil(Math.max(ay, by, cy));
      const s = (px, py, qx, qy, rx, ry) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const d1 = s(px, py, ax, ay, bx, by), d2 = s(px, py, bx, by, cx, cy), d3 = s(px, py, cx, cy, ax, ay);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) g.fillRect(x, y, 1, 1);
      }
    },
    X(x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
  };
  return P;
}

function outline(g, w, h) {
  const im = g.getImageData(0, 0, w, h), d = im.data, o = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3]) continue;
    if ((x > 0 && d[i - 1]) || (x < w - 1 && d[i + 7]) || (y > 0 && d[i - w * 4 + 3]) || (y < h - 1 && d[i + w * 4 + 3])) {
      o[i] = 0; o[i + 1] = 0; o[i + 2] = 0; o[i + 3] = 255;
    }
  }
  im.data.set(o); g.putImageData(im, 0, 0);
}

const CACHE = new Map();
function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function spr(key, w, h, fn, ol = true) {
  let c = CACHE.get(key); if (c) return c;
  c = newCanvas(w, h); const g = c.getContext('2d');
  fn(pen(g), g, w, h);
  if (ol) outline(g, w, h);
  c.__k = key; CACHE.set(key, c); return c;
}
function variant(base, mode) {
  const key = base.__k + '|' + mode; let c = CACHE.get(key); if (c) return c;
  c = newCanvas(base.width, base.height); const g = c.getContext('2d');
  if (mode.includes('f')) { g.translate(base.width, 0); g.scale(-1, 1); }
  g.drawImage(base, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  if (mode.includes('W')) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
  if (mode.includes('R')) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(216,40,0,0.55)'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
  c.__k = key; c.__ay = base.__ay; CACHE.set(key, c); return c;
}
// x,y: точка опоры (низ по центру)
function blit(ctx, c, x, y, flip, white, tint) {
  let s = c;
  const m = (flip ? 'f' : '') + (white ? 'W' : '') + (tint ? 'R' : '');
  if (m) s = variant(c, m);
  const ay = s.__ay != null ? s.__ay : s.height;
  ctx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - ay));
}

// ===== Персонажи-«куклы» =====
const SPEC = {
  fox: { s: 1, head: 'fox', tail: 'fox', col: { fur: C.or, fur0: '#a83800', fur2: C.w, body: C.t, body2: C.c, pants: C.b, pants2: C.b0, boots: C.br0, acc: C.r } },
  bear: { s: 1.12, head: 'bear', tail: 'bear', col: { fur: '#9c5420', fur0: '#6c3410', fur2: C.y2, body: C.r, body2: C.o, pants: C.g0, pants2: C.d, boots: C.br0, acc: C.y } },
  rat: { s: 1, head: 'rat', tail: 'rat', col: { fur: C.g1, fur0: C.g0, fur2: C.g2, body: C.p, body2: C.p2, pants: C.g0, pants2: C.d, boots: C.d, acc: C.r } },
  rat2: { s: 1, head: 'rat', tail: 'rat', col: { fur: C.g2, fur0: C.g1, fur2: C.w, body: C.r, body2: C.o, pants: C.d, pants2: C.k, boots: C.d, acc: C.y } },
  spring: { s: 1, head: 'dome', col: { fur: C.gn, fur0: C.gn0, fur2: C.gn2, body: C.gn0, body2: C.gn, pants: C.y, pants2: C.br, boots: C.g0, acc: C.r } },
  gunner: { s: 1, head: 'helm', tail: 'rat', wpn: 'gun', col: { fur: C.g1, fur0: C.g0, fur2: C.g2, body: C.gn0, body2: C.gn, pants: C.br0, pants2: C.d, boots: C.d, acc: C.c } },
  shield: { s: 1.1, head: 'helm', tail: 'rat', wpn: 'shield', col: { fur: C.g1, fur0: C.g0, fur2: C.g2, body: C.b0, body2: C.b, pants: C.g0, pants2: C.d, boots: C.d, acc: C.b2 } },
  brute: { s: 1.45, head: 'brute', col: { fur: C.cl, fur0: C.r0, fur2: C.o, body: C.g0, body2: C.g1, pants: C.br0, pants2: C.d, boots: C.d, acc: C.y } },
  blade: { s: 1, head: 'hood', tail: 'rat', wpn: 'blade', col: { fur: C.g0, fur0: C.d, fur2: C.g1, body: C.d, body2: C.g0, pants: C.d, pants2: C.k, boots: C.k, acc: C.r } },
  biker: { s: 1.5, head: 'biker', tail: 'rat', col: { fur: C.g1, fur0: C.g0, fur2: C.g2, body: C.d, body2: C.g0, pants: C.b0, pants2: C.d, boots: C.br0, acc: C.r } },
  volt: { s: 1.4, head: 'volt', tail: 'rat', col: { fur: C.p2, fur0: C.p, fur2: C.pk, body: C.m, body2: C.pk, pants: C.d, pants2: C.k, boots: C.c, acc: C.c } }
};
const POSES = {
  idle0: { fb: [-4, 0], ff: [4, 0], hb: [4, 5], hf: [7, 3] },
  idle1: { fb: [-4, 0], ff: [4, 0], hb: [4, 6], hf: [7, 4], by: 1 },
  walk0: { fb: [-6, 0], ff: [6, 0], hb: [2, 6], hf: [8, 4] },
  walk1: { fb: [-2, -3], ff: [2, 0], hb: [4, 5], hf: [6, 4], by: 1 },
  walk2: { fb: [6, 0], ff: [-6, 0], hb: [6, 5], hf: [5, 5] },
  walk3: { fb: [2, 0], ff: [-2, -3], hb: [4, 5], hf: [6, 4], by: 1 },
  jab: { fb: [-5, 0], ff: [6, 0], hb: [3, 5], hf: [13, 0], lean: 2 },
  cross: { fb: [-6, 0], ff: [5, 0], hb: [14, 0], hf: [3, 5], lean: 3 },
  heavy: { fb: [-6, 0], ff: [7, 0], hb: [0, 6], hf: [11, -9], lean: 3, by: 1 },
  wind: { fb: [-5, 0], ff: [5, 0], hb: [-6, 3], hf: [-3, -3], lean: -2 },
  jump: { fb: [-3, -6], ff: [4, -5], hb: [-5, -7], hf: [6, -7], by: -1 },
  kick: { fb: [-4, -5], ff: [14, -9], hb: [-6, 0], hf: [2, 2], lean: -2 },
  hurt: { fb: [-3, 0], ff: [5, 0], hb: [-7, -3], hf: [-5, -5], lean: -4, by: 1 },
  downbase: { fb: [-1, 0], ff: [2, 0], hb: [-5, -8], hf: [-3, -9] },
  down: { rot: 'downbase' },
  kneel: { fb: [-6, 0], ff: [5, -1], hb: [2, 6], hf: [6, 5], by: 6 },
  spin: { fb: [-5, 0], ff: [5, 0], hb: [-13, 0], hf: [13, 0] },
  ride: { fb: [-6, 0], ff: [6, 0], hb: [3, 5], hf: [9, 3], lean: 3, by: 4 },
  cheer: { fb: [-5, 0], ff: [5, 0], hb: [-4, 6], hf: [3, -15] },
  shoot: { fb: [-5, 0], ff: [5, 0], hb: [6, 2], hf: [12, 0], lean: 1 },
  throw: { fb: [-5, 0], ff: [6, 0], hb: [-6, 4], hf: [8, -12], lean: 2 }
};

function drawTail(p, t, hip, S, c) {
  const [x, y] = hip;
  if (t === 'fox') { p.E(x - S(8), y - S(2), S(6), S(3), c.fur); p.E(x - S(13), y - S(3), S(2), S(2), c.fur2); }
  else if (t === 'bear') p.C(x - S(5), y - S(1), S(2), c.fur);
  else if (t === 'rat') { p.L(x - S(3), y, x - S(9), y + S(3), Math.max(1, S(1)), C.pk); p.L(x - S(9), y + S(3), x - S(13), y - S(2), Math.max(1, S(1)), C.pk); }
}
function drawHead(p, t, h, S, c) {
  const [x, y] = h, K = '#000000';
  switch (t) {
    case 'fox':
      p.T(x - S(5), y - S(3), x - S(1), y - S(4), x - S(4), y - S(12), c.fur);
      p.T(x, y - S(4), x + S(4), y - S(3), x + S(2), y - S(12), c.fur);
      p.X(x - S(3), y - S(7), c.fur0); p.X(x + S(2), y - S(7), c.fur0);
      p.E(x, y, S(6), S(5), c.fur);
      p.R(x + S(3), y, S(6), S(3), c.fur2);
      p.R(x + S(3), y - S(2), S(5), S(2), c.fur);
      p.R(x + S(8), y - S(1), S(2), S(2), K);
      p.R(x - S(2), y + S(2), S(4), S(2), c.fur2);
      p.R(x + S(1), y - S(3), S(2), S(2), K);
      p.R(x - S(6), y - S(5), S(12), S(2), c.acc);
      p.L(x - S(6), y - S(4), x - S(11), y - S(1), S(2), c.acc);
      break;
    case 'bear':
      p.C(x - S(4), y - S(5), S(2.5), c.fur); p.C(x + S(2), y - S(6), S(2.5), c.fur);
      p.E(x, y, S(6), S(5.5), c.fur);
      p.E(x + S(5), y + S(1), S(3), S(2.5), c.fur2);
      p.R(x + S(7), y - S(1), S(2), S(2), K);
      p.R(x + S(1), y - S(3), S(2), S(2), K);
      p.R(x - S(6), y - S(4), S(11), S(2), c.acc);
      p.L(x - S(6), y - S(3), x - S(10), y + S(1), S(2), c.acc);
      break;
    case 'rat': case 'biker': case 'volt':
      p.C(x - S(3), y - S(5), S(3.5), c.fur);
      p.C(x - S(3), y - S(5), S(1.5), C.pk);
      p.E(x, y, S(5), S(4.5), c.fur);
      p.T(x + S(3), y - S(3), x + S(3), y + S(3), x + S(11), y + S(1), c.fur);
      p.R(x + S(10), y, S(2), S(2), C.pk);
      p.R(x, y - S(2), S(6), S(2), c.acc);
      if (t === 'rat') { p.L(x - S(1), y - S(4), x - S(2), y - S(9), 1, c.fur2); p.X(x - S(2), y - S(10), C.r); }
      if (t === 'biker') {
        p.T(x - S(4), y - S(4), x, y - S(5), x - S(3), y - S(10), C.r);
        p.T(x - S(1), y - S(5), x + S(3), y - S(4), x + S(1), y - S(10), C.r);
        p.R(x, y - S(2), S(7), S(2), K);
      }
      if (t === 'volt') {
        p.L(x - S(4), y - S(5), x + S(2), y - S(7), S(1.5), C.g2);
        p.C(x - S(3), y - S(1), S(2.5), C.d); p.C(x - S(3), y - S(1), S(1), C.c);
        p.L(x - S(1), y - S(6), x - S(3), y - S(11), 1, C.y); p.L(x - S(3), y - S(11), x, y - S(13), 1, C.y);
      }
      break;
    case 'dome':
      p.E(x, y, S(6), S(5), c.fur);
      p.E(x, y - S(2), S(4), S(3), C.b3);
      p.R(x + S(2), y, S(4), S(2), c.acc);
      p.R(x - S(1), y + S(3), S(5), S(1), c.fur0);
      break;
    case 'helm':
      p.E(x + S(1), y + S(1), S(5), S(4), c.fur);
      p.T(x + S(3), y - S(1), x + S(3), y + S(4), x + S(9), y + S(2), c.fur);
      p.E(x, y - S(2), S(6), S(4), c.body);
      p.R(x - S(6), y - S(1), S(13), S(1), c.body2);
      p.R(x + S(1), y, S(5), S(2), c.acc);
      break;
    case 'brute':
      p.R(x - S(5), y - S(6), S(11), S(10), c.fur);
      p.R(x - S(2), y + S(2), S(10), S(4), c.fur0);
      p.R(x + S(1), y + S(2), S(6), S(1), C.w);
      p.R(x + S(2), y - S(3), S(3), S(2), c.acc);
      p.T(x - S(5), y - S(6), x - S(2), y - S(6), x - S(6), y - S(10), C.g2);
      break;
    case 'hood':
      p.E(x, y, S(6), S(5.5), c.body);
      p.R(x + S(1), y - S(2), S(6), S(3), K);
      p.X(x + S(3), y - S(1), C.r); p.X(x + S(5), y - S(1), C.r);
      break;
  }
}
function drawHuman(p, sp, pose, Wd, Hd) {
  const s = sp.s || 1, S = v => v * s, c = sp.col;
  const ox = Wd >> 1, gy = Hd - 2, by = S(pose.by || 0), ln = S(pose.lean || 0);
  const hip = [ox, gy - S(13) + by], sh = [ox + ln, gy - S(24) + by];
  const fb = [ox + S(pose.fb[0]), gy + S(pose.fb[1])], ff = [ox + S(pose.ff[0]), gy + S(pose.ff[1])];
  const hb = [sh[0] + S(pose.hb[0]), sh[1] + S(pose.hb[1])], hf = [sh[0] + S(pose.hf[0]), sh[1] + S(pose.hf[1])];
  const lt = S(4.2), at = S(3.2);
  const leg = (f, col) => {
    const k = [(hip[0] + f[0]) / 2 + S(2), (hip[1] + f[1]) / 2];
    p.L(hip[0], hip[1], k[0], k[1], lt, col); p.L(k[0], k[1], f[0], f[1] - S(2), lt, col);
    p.R(f[0] - S(2), f[1] - S(3), S(6), S(3), c.boots);
  };
  const arm = (h, col) => {
    const e = [(sh[0] + h[0]) / 2 - S(1), (sh[1] + h[1]) / 2 + S(2)];
    p.L(sh[0], sh[1] + S(1), e[0], e[1], at, col); p.L(e[0], e[1], h[0], h[1], at, col);
    p.C(h[0], h[1], S(2), col);
  };
  if (sp.tail) drawTail(p, sp.tail, hip, S, c);
  arm(hb, c.fur0);
  leg(fb, c.pants2);
  p.L(hip[0], hip[1] - S(2), sh[0], sh[1] + S(2), S(9), c.body);
  p.L(hip[0] + S(2), hip[1] - S(3), sh[0] + S(2), sh[1] + S(3), S(3), c.body2);
  p.R(hip[0] - S(4), hip[1] - S(2), S(9), S(2), c.boots);
  leg(ff, c.pants);
  drawHead(p, sp.head, [sh[0] + S(1), sh[1] - S(6)], S, c);
  if (sp.wpn === 'gun') { p.R(hf[0] - S(1), hf[1] - S(2), S(10), S(3), C.g0); p.R(hf[0] + S(2), hf[1] + S(1), S(2), S(3), C.g0); p.R(hf[0] + S(8), hf[1] - S(3), S(2), S(1), C.c); }
  arm(hf, c.fur);
  if (sp.wpn === 'blade') { p.L(hf[0], hf[1], hf[0] + S(10), hf[1] - S(8), S(1.5), C.w); }
  if (sp.wpn === 'shield') { p.R(hf[0] + S(1), hf[1] - S(11), S(4), S(20), c.acc); p.R(hf[0] + S(2), hf[1] - S(9), S(2), S(16), C.b3); }
}
function human(name, poseName) {
  const sp = SPEC[name], s = sp.s || 1, Wd = Math.ceil(56 * s), Hd = Math.ceil(50 * s);
  const pose = POSES[poseName];
  const key = 'h|' + name + '|' + poseName;
  if (pose.rot) {
    let c = CACHE.get(key); if (c) return c;
    const base = human(name, pose.rot);
    c = newCanvas(Hd, Wd); const g = c.getContext('2d');
    g.translate(0, Wd); g.rotate(-Math.PI / 2); g.drawImage(base, 0, 0);
    c.__k = key; c.__ay = Math.round(Wd / 2 + 9 * s); CACHE.set(key, c); return c;
  }
  return spr(key, Wd, Hd, p => drawHuman(p, sp, pose, Wd, Hd));
}
function face(name) {
  const sp = SPEC[name];
  return spr('face|' + name, 20, 20, p => drawHead(p, sp.head, [9, 12], v => v, sp.col));
}

// ===== Прочие спрайты =====
function droneSpr(f) {
  return spr('drone|' + f, 30, 22, p => {
    p.R(f ? 6 : 3, 3, f ? 8 : 12, 1, C.g2); p.R(f ? 17 : 15, 3, f ? 8 : 12, 1, C.g2);
    p.R(14, 3, 2, 4, C.g0);
    p.E(15, 12, 9, 5, C.g1); p.E(15, 11, 7, 3, C.g2);
    p.E(15, 10, 3, 2, C.r); p.X(16, 9, C.y);
    p.R(8, 16, 2, 3, C.g0); p.R(20, 16, 2, 3, C.g0);
  });
}
function crateSpr(t) {
  if (t === 'barrel') return spr('barrel', 20, 24, p => {
    p.R(3, 3, 14, 20, C.r0); p.R(5, 3, 3, 20, C.r); p.R(3, 7, 14, 2, C.g1); p.R(3, 16, 14, 2, C.g1);
    p.E(10, 3, 7, 2, C.g0); p.T(8, 10, 12, 10, 10, 14, C.y);
  });
  return spr('crate', 22, 22, p => {
    p.R(2, 2, 18, 18, C.br); p.R(2, 2, 18, 2, C.y2); p.R(4, 6, 14, 1, C.br0); p.R(4, 11, 14, 1, C.br0); p.R(4, 16, 14, 1, C.br0);
    p.L(3, 19, 18, 3, 2, C.br0);
  });
}
function pickSpr(t, f) {
  switch (t) {
    case 'food': return spr('pk|food', 18, 14, p => { p.E(10, 7, 6, 4, C.or); p.E(9, 6, 4, 2, C.sk); p.R(2, 6, 4, 2, C.w); p.C(2, 5, 1, C.w); p.C(2, 8, 1, C.w); });
    case 'cake': return spr('pk|cake', 20, 18, p => { p.R(3, 8, 14, 8, C.pk); p.R(3, 7, 14, 3, C.w); p.R(9, 2, 2, 5, C.y2); p.X(9, 1, C.y); p.X(10, 0, C.or); p.R(5, 12, 10, 1, C.r); });
    case 'gem': return spr('pk|gem' + f, 14, 16, p => { p.T(7, 1, 1, 7, 13, 7, f ? C.w : C.b3); p.T(1, 7, 13, 7, 7, 15, C.c); p.T(4, 7, 10, 7, 7, 13, C.t); });
    case 'coin': return spr('pk|coin' + f, 12, 12, p => { const w = [5, 3, 1, 3][f]; p.E(6, 6, w, 5, C.y); p.R(6 - (w > 2 ? 1 : 0), 3, w > 2 ? 2 : 1, 6, C.y2); });
    case 'heart': return spr('pk|heart', 14, 13, p => { p.C(4, 4, 3, C.r); p.C(9, 4, 3, C.r); p.T(1, 5, 12, 5, 6.5, 12, C.r); p.X(3, 3, C.w); });
    case '1up': return spr('pk|1up', 20, 16, p => { p.R(2, 2, 16, 12, C.gn); p.R(3, 3, 14, 2, C.gn2); });
  }
}
function boardSpr(f, col) {
  return spr('board|' + f + col, 40, 12, p => {
    p.E(20, 5, 16, 3, col); p.R(8, 4, 24, 1, C.w);
    p.R(2, 3, 4, 4, C.g1);
    p.R(f ? -3 : -1, 4, f ? 5 : 3, 2, f ? C.y : C.or);
    p.E(12, 9, 2, 1, C.c); p.E(28, 9, 2, 1, C.c);
  });
}
function bikeSpr(f) {
  return spr('bike|' + f, 56, 26, p => {
    for (const wx of [11, 44]) { p.C(wx, 18, 7, C.d); p.C(wx, 18, 3, C.g1); p.X(wx + (f ? 2 : -2), 18, C.w); }
    p.L(11, 18, 26, 10, 3, C.r); p.L(26, 10, 44, 18, 3, C.r); p.L(40, 6, 44, 18, 2, C.g2);
    p.R(20, 7, 16, 5, C.r0); p.R(22, 7, 10, 2, C.o); p.R(38, 4, 6, 2, C.g2);
    p.R(14, 13, 10, 3, C.g1); p.R(2, 12, 8, 2, C.g0);
  });
}
function shotSpr(t, f) {
  switch (t) {
    case 'bolt': return spr('s|bolt' + f, 14, 6, p => { p.R(1, 1, 12, 4, f ? C.c : C.w); p.R(3, 2, 8, 2, C.w); }, false);
    case 'wrench': return spr('s|wr' + f, 16, 16, p => { const a = f * Math.PI / 2, ca = Math.cos(a) * 6, sa = Math.sin(a) * 6; p.L(8 - ca, 8 - sa, 8 + ca, 8 + sa, 2, C.g2); p.C(8 + ca, 8 + sa, 2, C.g2); p.C(8 - ca, 8 - sa, 2, C.g2); });
    case 'shard': return spr('s|sh', 14, 8, p => { p.T(1, 4, 13, 1, 13, 7, C.b3); p.R(6, 3, 6, 1, C.w); });
    case 'bomb': return spr('s|bomb' + f, 14, 16, p => { p.C(7, 9, 5, C.d); p.X(5, 7, C.g1); p.L(9, 4, 11, 1, 1, C.br); p.X(11, 0, f ? C.y : C.r); });
    case 'missile': return spr('s|mis' + f, 10, 22, p => { p.R(3, 2, 5, 14, C.g2); p.T(3, 16, 8, 16, 5.5, 20, C.r); p.R(1, 2, 2, 4, C.r); p.R(8, 2, 2, 4, C.r); p.R(4, 0, 3, 2, f ? C.y : C.or); });
    case 'orb': return spr('s|orb' + f, 14, 14, p => { p.C(7, 7, 5, f ? C.pk : C.m); p.C(7, 7, 2, C.w); }, false);
  }
}

// ===== Боссы =====
function dozerSpr(fr) {
  return spr('doz|' + fr, 92, 72, p => {
    const tr = fr === 'w1' ? 3 : 0, lift = fr === 'wind' ? -16 : fr === 'smash' ? 6 : 0;
    p.R(8, 54, 62, 15, C.d);
    for (let i = 0; i < 6; i++) p.C(14 + i * 10 + (tr ? 3 : 0) % 10, 61, 4, C.g1);
    p.R(8, 54, 62, 2, C.g0);
    p.R(12, 24, 54, 31, C.y);
    for (let i = 0; i < 6; i++) p.L(16 + i * 9, 52, 22 + i * 9, 30, 3, C.d);
    p.R(12, 24, 54, 3, C.y2);
    p.R(16, 6, 30, 20, C.y); p.R(22, 10, 18, 10, C.b2); p.R(30, 13, 8, 4, fr === 'stun' ? C.w : C.r);
    p.R(20, 0, 5, 8, C.g0); p.R(19, 0, 7, 2, C.g1);
    p.L(64, 40, 74, 34 + lift, 5, C.g1);
    p.R(72, 26 + lift, 8, 30, C.g1); p.R(80, 26 + lift, 8, 30, C.g2); p.R(84, 54 + lift, 6, 3, C.g2);
    if (fr === 'charge') { p.R(0, 30, 8, 3, C.w); p.R(2, 40, 6, 3, C.g2); }
  });
}
function craneSpr(fr) {
  return spr('crane|' + fr, 100, 70, p => {
    const a = fr === 'w1' ? 3 : 0;
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
      const bx = 50 + sd * (12 + i * 5), ky = 10 + i * 4, fx = 50 + sd * (34 + i * 7), fy = 40 + i * 6 + (i % 2 ? a : -a);
      p.L(bx, 26, bx + sd * 10, ky, 3, C.or); p.L(bx + sd * 10, ky, fx, fy, 3, C.or); p.R(fx - 1, fy, 3, 3, C.g0);
    }
    p.E(50, 26, 22, 12, C.or); p.E(50, 22, 18, 6, C.y);
    for (let i = 0; i < 4; i++) p.R(36 + i * 8, 30, 4, 6, C.d);
    p.E(50, 20, 8, 6, C.b2); p.R(47, 19, 7, 3, fr === 'slam' ? C.w : C.r);
    p.L(50, 38, 50, 52, 2, C.g1);
    p.L(50, 52, 42, 60 + (fr === 'slam' ? 4 : 0), 3, C.g2); p.L(50, 52, 58, 60 + (fr === 'slam' ? 4 : 0), 3, C.g2);
  });
}
function crabSpr(fr) {
  return spr('crab|' + fr, 112, 64, p => {
    if (fr === 'shell' || fr === 'shell2') {
      p.E(56, 40, 28, 18, C.b2); p.E(56, 36, 20, 10, C.b3);
      p.L(fr === 'shell' ? 36 : 56, 28, fr === 'shell' ? 76 : 56, 52, 2, C.w);
      return;
    }
    const a = fr === 'w1' ? 2 : 0, op = fr === 'snap' ? 1 : 0;
    for (let i = 0; i < 3; i++) { p.L(40 - i * 6, 44, 26 - i * 8, 58 + (i % 2 ? a : -a), 3, C.b); p.L(60 + i * 6, 46, 70 + i * 7, 58 - (i % 2 ? a : -a), 3, C.b); }
    p.E(50, 38, 30, 16, C.b2); p.E(50, 33, 22, 8, C.b3);
    for (let i = 0; i < 5; i++) p.T(30 + i * 10, 26, 36 + i * 10, 26, 33 + i * 10, 18, C.w);
    p.L(60, 26, 62, 14, 2, C.b); p.L(68, 26, 72, 14, 2, C.b); p.C(62, 12, 3, C.w); p.C(72, 12, 3, C.w);
    p.X(63, 12, C.k); p.X(73, 12, fr === 'dizzy' ? C.r : C.k);
    const cx = op ? 96 : 84;
    p.L(74, 40, cx - 6, 38, 5, C.b);
    p.E(cx, 36, 10, 8, C.b2); p.T(cx + 2, 30 - op * 4, cx + 16, 26 - op * 6, cx + 6, 34, C.b3); p.T(cx + 2, 40 + op * 4, cx + 16, 44 + op * 6, cx + 6, 38, C.b3);
    p.E(20, 40, 7, 5, C.b2);
  });
}
function mechSpr(fr, ph) {
  return spr('mech|' + fr + ph, 108, 100, p => {
    const st = fr === 'stomp' ? -10 : 0, w = fr === 'w1' ? 3 : 0;
    p.L(40, 62, 34 - w, 80, 7, C.g0); p.L(34 - w, 80, 38 - w, 94, 7, C.g0); p.R(28 - w, 92, 18, 6, C.g1);
    p.L(66, 62, 72 + w, 80 + st, 7, C.g1); p.L(72 + w, 80 + st, 70 + w, 94 + st, 7, C.g1); p.R(62 + w, 92 + st, 20, 6, C.g2);
    p.R(26, 30, 56, 36, ph ? C.r0 : C.g1); p.R(28, 32, 52, 6, ph ? C.r : C.g2);
    for (let i = 0; i < 5; i++) { p.X(30 + i * 12, 60, C.d); p.X(30 + i * 12, 42, C.d); }
    p.R(34, 46, 40, 8, C.d); for (let i = 0; i < 4; i++) p.R(36 + i * 10, 48, 6, 4, ph ? C.y : C.c);
    p.E(54, 22, 16, 14, C.b3);
    p.C(54, 22, 6, C.y2); p.C(48, 17, 3, C.w); p.C(60, 17, 3, C.w); p.R(50, 20, 9, 3, C.g0); p.X(51, 21, C.c); p.X(56, 21, C.c);
    p.R(51, 25, 6, 1, C.r0);
    if (ph) { p.L(44, 12, 50, 20, 1, C.w); p.L(62, 10, 58, 18, 1, C.w); }
    p.R(18, 36, 10, 22, C.g0); p.C(22, 60, 5, C.g1);
    p.R(78, 38, 28, 12, C.g0); p.R(78, 40, 28, 3, C.g1); p.R(102, 36, 6, 16, C.d);
    if (fr === 'charge') { p.C(106, 44, 5, C.r); p.C(106, 44, 2, C.w); }
  });
}
function bigHuman(name, pose) { return human(name, pose); }

// ===== Фоны =====
function hsh(n) { n = (n << 13) ^ n; return ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 0x7fffffff; }
function bands(g, list) { let y = 0; for (const [h, c] of list) { g.fillStyle = c; g.fillRect(0, y, W, h); y += h; } }
function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function gear(g, cx, cy, r, ang, c) {
  g.fillStyle = c;
  for (let i = 0; i < 10; i++) { const a = ang + i * Math.PI / 5; g.fillRect(Math.round(cx + Math.cos(a) * r - 3), Math.round(cy + Math.sin(a) * r - 3), 6, 6); }
  g.beginPath(); g.arc(cx, cy, r - 2, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, r * 0.35, 0, Math.PI * 2); g.fill();
}
const FLOOR_Y = 106;
const BG = {
  canyon(g, cx, t) {
    bands(g, [[18, C.r0], [16, C.r], [16, C.or], [14, C.o], [12, C.y], [30, C.y2]]);
    g.fillStyle = C.y2; g.beginPath(); g.arc(250, 70, 16, 0, 7); g.fill();
    const o1 = cx * 0.2;
    for (let i = Math.floor(o1 / 70) - 1; i < Math.floor(o1 / 70) + 7; i++) {
      const x = i * 70 - o1, h = 24 + hsh(i) * 30, w = 40 + hsh(i + 9) * 30;
      rect(g, x, 86 - h, w, h + 20, C.r0); rect(g, x - 4, 86 - h, w + 8, 4, '#a83800');
    }
    const o2 = cx * 0.5;
    for (let i = Math.floor(o2 / 48) - 1; i < Math.floor(o2 / 48) + 9; i++) {
      const x = i * 48 - o2, h = 8 + hsh(i * 3 + 1) * 18;
      rect(g, x, FLOOR_Y - h, 50, h, C.br0);
      if (hsh(i * 7) > 0.6) { rect(g, x + 10, FLOOR_Y - h - 10, 18, 10, C.g0); rect(g, x + 13, FLOOR_Y - h - 14, 6, 4, C.g1); rect(g, x + 22, FLOOR_Y - h - 6, 3, 3, C.r); }
    }
    rect(g, 0, FLOOR_Y, W, 74, C.cl); rect(g, 0, FLOOR_Y, W, 4, C.br);
    for (let i = Math.floor(cx / 24) - 1; i < Math.floor(cx / 24) + 15; i++) {
      for (let j = 0; j < 4; j++) { const v = hsh(i * 31 + j * 7); rect(g, i * 24 - cx + v * 20, FLOOR_Y + 10 + j * 16 + v * 6, 3 + v * 4, 2, v > 0.5 ? C.r0 : C.or); }
    }
  },
  tunnel(g, cx, t) {
    bands(g, [[30, C.d], [76, C.p0]]);
    const o = cx * 0.6;
    for (let i = Math.floor(o / 64) - 1; i < Math.floor(o / 64) + 7; i++) { const x = i * 64 - o; rect(g, x, 30, 4, 76, C.d); rect(g, x + 20, 50, 24, 6, C.y); rect(g, x + 22, 51, 20, 2, C.w); }
    rect(g, 0, 20, W, 10, C.g0); for (let i = Math.floor(cx * 0.8 / 40) - 1; i < cx * 0.8 / 40 + 9; i++) rect(g, i * 40 - cx * 0.8, 22, 20, 4, C.g1);
    rect(g, 0, FLOOR_Y, W, 74, C.g0); rect(g, 0, FLOOR_Y, W, 6, C.g1); rect(g, 0, FLOOR_Y + 2, W, 1, C.y);
    for (const ly of [136, 157]) for (let i = Math.floor(cx / 40) - 1; i < cx / 40 + 9; i++) rect(g, i * 40 - cx, ly, 20, 2, C.y);
    rect(g, 0, 176, W, 4, C.d);
  },
  shaft(g, cx, t, ey) {
    bands(g, [[106, C.b0]]);
    const o = (ey || 0) % 64;
    for (let y = -64; y < 120; y += 64) {
      for (let x = 0; x < W; x += 40) { rect(g, x + 1, y - o + 64 + 1, 38, 62, C.p0); rect(g, x + 3, y - o + 64 + 3, 3, 3, C.p2); rect(g, x + 34, y - o + 64 + 3, 3, 3, C.p2); }
    }
    const o2 = (ey || 0) * 1.6 % 200;
    rect(g, 30, 0, 10, 106, C.g0); rect(g, 280, 0, 10, 106, C.g0);
    for (let y = -200; y < 120; y += 200) { rect(g, 0, y + o2 * -1 + 200, W, 8, C.g1); rect(g, 0, y - o2 + 202, W, 2, C.g2); }
    rect(g, 60, 0, 2, 106, C.g1); rect(g, 258, 0, 2, 106, C.g1);
    rect(g, 0, FLOOR_Y - 2, W, 76, C.g1);
    for (let x = 0; x < W; x += 16) for (let y = FLOOR_Y + 4; y < 176; y += 12) rect(g, x + 2, y, 12, 8, C.g0);
    rect(g, 0, FLOOR_Y - 2, W, 4, C.y); for (let x = 0; x < W; x += 16) rect(g, x, FLOOR_Y - 2, 8, 4, C.d);
    rect(g, 0, 174, W, 6, C.d);
  },
  river(g, cx, t) {
    bands(g, [[30, C.b2], [80, C.b3]]);
    const o1 = cx * 0.15;
    for (let i = Math.floor(o1 / 90) - 1; i < o1 / 90 + 6; i++) {
      const x = i * 90 - o1, h = 30 + hsh(i) * 22;
      g.fillStyle = C.g2; g.beginPath(); g.moveTo(x, 80); g.lineTo(x + 45, 80 - h); g.lineTo(x + 90, 80); g.fill();
      g.fillStyle = C.w; g.beginPath(); g.moveTo(x + 34, 80 - h * 0.75); g.lineTo(x + 45, 80 - h); g.lineTo(x + 56, 80 - h * 0.75); g.fill();
    }
    const o2 = cx * 0.4;
    for (let i = Math.floor(o2 / 30) - 1; i < o2 / 30 + 12; i++) { const x = i * 30 - o2; rect(g, x, 86 + hsh(i) * 6, 30, 30, C.w); g.fillStyle = C.gn0; g.beginPath(); g.moveTo(x + 15, 72 + hsh(i + 4) * 8); g.lineTo(x + 8, 94); g.lineTo(x + 22, 94); g.fill(); }
    rect(g, 0, FLOOR_Y - 4, W, 78, C.b); rect(g, 0, FLOOR_Y - 4, W, 4, C.w);
    for (let i = Math.floor(cx / 50) - 1; i < cx / 50 + 8; i++) for (let j = 0; j < 4; j++) { const v = hsh(i * 13 + j); rect(g, i * 50 - cx + v * 30, 112 + j * 17, 12 + v * 16, 2, C.b2); }
  },
  city(g, cx, t) {
    bands(g, [[30, C.d], [30, C.b0], [46, C.p0]]);
    for (let i = 0; i < 24; i++) rect(g, (hsh(i) * W - cx * 0.05 + W * 4) % W, hsh(i + 50) * 50, 1, 1, C.w);
    const o1 = cx * 0.25;
    for (let i = Math.floor(o1 / 44) - 1; i < o1 / 44 + 9; i++) {
      const x = i * 44 - o1, h = 30 + hsh(i) * 40; rect(g, x, FLOOR_Y - h, 40, h, C.p0);
      for (let wy = FLOOR_Y - h + 5; wy < FLOOR_Y - 6; wy += 8) for (let wx = 4; wx < 36; wx += 8) if (hsh(i * 97 + wy * 3 + wx) > 0.45) rect(g, x + wx, wy, 4, 4, C.y);
    }
    const o2 = cx * 0.6;
    for (let i = Math.floor(o2 / 120) - 1; i < o2 / 120 + 4; i++) {
      const x = i * 120 - o2; const fl = (t >> 3) % 9 !== 0;
      rect(g, x + 20, 40, 46, 16, C.d); rect(g, x + 22, 42, 42, 12, fl ? C.m : C.p0);
      rect(g, x + 26, 46, 34, 4, fl ? C.pk : C.p);
      rect(g, x + 80, 30, 6, 76, C.g0); rect(g, x + 74, 28, 18, 4, C.g1); rect(g, x + 76, 32, 14, 2, C.y2);
    }
    rect(g, 0, FLOOR_Y, W, 12, C.g1); rect(g, 0, FLOOR_Y, W, 2, C.g2);
    for (let i = Math.floor(cx / 32) - 1; i < cx / 32 + 12; i++) rect(g, i * 32 - cx, FLOOR_Y + 2, 1, 10, C.g0);
    rect(g, 0, FLOOR_Y + 12, W, 62, C.g0);
    for (let i = Math.floor(cx / 60) - 1; i < cx / 60 + 7; i++) { rect(g, i * 60 - cx, 144, 30, 3, C.y); rect(g, i * 60 - cx + 10, 160, 8, 2, C.m); }
  },
  fortress(g, cx, t) {
    bands(g, [[106, '#200008']]);
    for (let i = Math.floor(cx * 0.3 / 110) - 1; i < cx * 0.3 / 110 + 5; i++) { gear(g, i * 110 - cx * 0.3 + 40, 40 + hsh(i) * 30, 26 + hsh(i + 3) * 10, t * 0.01 * (i % 2 ? 1 : -1), C.r0); }
    const o = cx * 0.6;
    for (let i = Math.floor(o / 80) - 1; i < o / 80 + 6; i++) { const x = i * 80 - o; rect(g, x, 0, 14, 106, C.d); rect(g, x + 2, 0, 3, 106, C.g0); for (let y = 6; y < 100; y += 10) rect(g, x + 30, y, 4, 6, C.g0); }
    rect(g, 0, FLOOR_Y, W, 74, C.g0);
    for (let i = Math.floor(cx / 32) - 1; i < cx / 32 + 12; i++) { rect(g, i * 32 - cx, FLOOR_Y, 1, 68, C.d); rect(g, i * 32 - cx + 4, FLOOR_Y + 30, 3, 3, C.g1); }
    for (let i = Math.floor(cx / 16) - 1; i < cx / 16 + 22; i++) rect(g, i * 16 - cx, FLOOR_Y, 8, 4, i % 2 ? C.y : C.d);
    const fl = (t >> 2) % 3;
    rect(g, 0, 172, W, 8, fl ? C.r : C.or); for (let x = 0; x < W; x += 12) rect(g, x + fl * 3, 170, 4, 2, C.y);
  },
  tunnelB(g, cx, t) { BG.tunnel(g, t * 0.3, t); },
  iceB(g, cx, t) {
    BG.river(g, t * 0.2, t);
    g.fillStyle = C.b3; g.fillRect(0, 108, W, 66); g.fillStyle = C.w; g.fillRect(0, 108, W, 3);
    for (let i = 0; i < 10; i++) rect(g, hsh(i) * W, 116 + hsh(i + 20) * 54, 20 + hsh(i + 7) * 30, 1, C.b2);
  }
};
