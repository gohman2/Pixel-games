'use strict';
// ===== «Огненный рейд»: графика. Всё рисуется кодом, пиксель за пикселем =====
const W = 320, H = 180, TS = 16;
const C = {
  k: '#000000', w: '#f8f8f8', g0: '#3c3c3c', g1: '#7c7c7c', g2: '#bcbcbc', d: '#202020',
  r0: '#881400', r: '#d82800', o: '#f87858', or: '#f87818', y: '#f8b800', y2: '#fce0a8',
  br0: '#503000', br: '#ac7c00', gn0: '#005800', gn: '#00a800', gn2: '#b8f818',
  b0: '#0000bc', b: '#0058f8', b2: '#3cbcfc', b3: '#a4e4fc', p0: '#4428bc', p: '#6844fc', p2: '#9878f8',
  m: '#d800cc', pk: '#f878f8', t: '#008888', c: '#00e8d8', mint: '#58d8a8',
  sk: '#fcd0a8', sk0: '#e8a078', cheek: '#f89890'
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
  const rot = mode.includes('q') ? 1 : 0;
  c = newCanvas(rot ? base.height : base.width, rot ? base.width : base.height); const g = c.getContext('2d');
  if (mode.includes('f')) { g.translate(c.width, 0); g.scale(-1, 1); }
  if (mode.includes('v')) { g.translate(0, c.height); g.scale(1, -1); }
  if (rot) { g.translate(c.width, 0); g.rotate(Math.PI / 2); }
  g.drawImage(base, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  if (mode.includes('W')) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
  if (mode.includes('R')) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(216,40,0,0.55)'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
  c.__k = key; c.__ay = base.__ay; CACHE.set(key, c); return c;
}
// x,y — опорная точка (низ по центру), m — режимы: f отражение, v вверх ногами, q поворот, W белая вспышка
function blit(gx, c, x, y, flip, white, extra) {
  let s = c;
  const m = (extra || '') + (flip ? 'f' : '') + (white ? 'W' : '');
  if (m) s = variant(c, m);
  const ay = s.__ay != null ? s.__ay : s.height;
  gx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - ay));
}
function blitC(gx, c, x, y, m) { // по центру
  const s = m ? variant(c, m) : c;
  gx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2));
}

// ===== Герои: Никита и Вера =====
const KIDS = {
  nik: {
    hair: '#4c2c18', hair2: '#6c4428', hairHi: '#8c6038',
    top: '#f4ead4', top2: '#d4c4a4', pr1: '#d82800', pr2: '#1c6c30',
    pants: '#34405c', pants2: '#202838', shoe: '#5c3418', gun: '#58d8a8', eye: '#5a4428'
  },
  vera: {
    hair: '#a07448', hair2: '#7c5434', hairHi: '#d0a878',
    top: '#f8a8c8', top2: '#d87098', pr1: '#58d8a8', pr2: '#f8d850', pr3: '#e02878', pr4: '#9c88f0',
    pants: '#6c3c8c', pants2: '#482868', shoe: '#e02878', gun: '#f878f8', eye: '#3c2818'
  }
};

function kidHead(P, k, key, ox, oy, closed) {
  const s = KIDS[key];
  P.E(ox + 10, oy + 9, 6, 6, C.sk);
  P.R(ox + 15, oy + 10, 2, 2, C.sk); // нос
  P.X(ox + 14, oy + 11, C.cheek);
  if (key === 'nik') {
    P.E(ox + 9, oy + 5, 6, 4, s.hair);
    P.R(ox + 4, oy + 4, 4, 8, s.hair);
    P.R(ox + 8, oy + 4, 8, 3, s.hair);       // ровная чёлка
    P.R(ox + 9, oy + 3, 3, 1, s.hairHi);
    P.X(ox + 6, oy + 2, s.hair); P.X(ox + 11, oy + 1, s.hair); P.X(ox + 14, oy + 2, s.hair);
    P.R(ox + 7, oy + 8, 2, 3, C.sk0);        // ухо
    P.X(ox + 7, oy + 9, C.sk);
    P.R(ox + 12, oy + 7, 3, 1, s.hair2);     // бровь
  } else {
    P.R(ox + 3, oy + 5, 5, 16, s.hair);      // длинные волосы
    P.R(ox + 4, oy + 8, 1, 12, s.hairHi);
    P.R(ox + 6, oy + 7, 1, 11, s.hair2);
    P.X(ox + 3, oy + 21, s.hair2); P.X(ox + 7, oy + 21, s.hair);
    P.E(ox + 9, oy + 5, 6, 4, s.hair);
    P.R(ox + 10, oy + 3, 4, 1, s.hairHi);
    P.R(ox + 13, oy + 4, 3, 2, s.hair);
    P.R(ox + 15, oy + 6, 1, 6, s.hair);      // прядь у щеки
    // заколка-цветок: оранжевый фетр, красные ягодки, веточка
    P.L(ox + 2, oy + 1, ox + 5, oy + 3, 1, '#2c8c3c');
    P.C(ox + 6, oy + 4, 2, '#f87818');
    P.X(ox + 6, oy + 4, '#c84008'); P.X(ox + 7, oy + 3, '#fca048');
    P.X(ox + 8, oy + 2, '#e00000'); P.X(ox + 4, oy + 6, '#e00000');
  }
  if (closed) { P.R(ox + 12, oy + 10, 3, 1, s.eye); }
  else {
    P.R(ox + 12, oy + 9, 2, 3, '#ffffff');
    P.R(ox + 13, oy + 9, 1, 3, s.eye);
  }
  if (key === 'vera') { P.R(ox + 13, oy + 13, 3, 1, '#c84848'); P.X(ox + 14, oy + 13, '#ffffff'); }
  else P.R(ox + 14, oy + 13, 2, 1, '#c86060');
}
function kidBody(P, key, ox, oy) { // свитер с узором
  const s = KIDS[key];
  P.R(ox + 6, oy + 15, 9, 8, s.top);
  P.R(ox + 6, oy + 15, 2, 8, s.top2);
  P.R(ox + 8, oy + 14, 5, 1, s.top2);
  if (key === 'nik') {
    // красная машинка с ёлочкой
    P.R(ox + 10, oy + 18, 3, 2, s.pr1); P.X(ox + 11, oy + 17, s.pr2); P.X(ox + 10, oy + 20, C.d); P.X(ox + 12, oy + 20, C.d);
    P.X(ox + 8, oy + 16, s.pr1); P.X(ox + 7, oy + 21, s.pr1); P.X(ox + 7, oy + 20, s.pr2);
  } else {
    // динозаврики
    P.R(ox + 10, oy + 17, 3, 2, s.pr1); P.X(ox + 13, oy + 16, s.pr1);
    P.R(ox + 8, oy + 20, 2, 1, s.pr2); P.X(ox + 10, oy + 19, s.pr2);
    P.X(ox + 13, oy + 21, s.pr3); P.X(ox + 12, oy + 21, s.pr3);
    P.X(ox + 7, oy + 17, s.pr4);
  }
}
function kidLegs(P, key, ox, oy, ph) {
  const s = KIDS[key];
  const F = [[[8, 29], [12, 29]], [[13, 28], [6, 28]], [[11, 29], [9, 26]], [[6, 28], [13, 28]], [[9, 26], [11, 29]]][ph];
  const back = F[1], front = F[0];
  P.L(ox + 9, oy + 23, ox + back[0], oy + back[1] - 1, 3, s.pants2);
  P.R(ox + back[0] - 1, oy + back[1] - 1, 4, 2, s.shoe);
  P.L(ox + 11, oy + 23, ox + front[0], oy + front[1] - 1, 3, s.pants);
  P.R(ox + front[0] - 1, oy + front[1] - 1, 4, 2, s.shoe);
}
// pose: 0 стоит, 1-4 бег, 'air' прыжок вверх
function kidSpr(key, pose) {
  return spr('kid' + key + pose, 22, 30, (P) => {
    if (pose === 'air') {
      kidLegs(P, key, 0, -2, 2);
      kidBody(P, key, 0, -1);
      kidHead(P, KIDS[key], key, 0, -1);
    } else {
      const ph = pose | 0, bob = (ph === 1 || ph === 3) ? 1 : 0;
      kidLegs(P, key, 0, 0, ph);
      kidBody(P, key, 0, bob);
      kidHead(P, KIDS[key], key, 0, bob);
    }
  });
}
function kidTuck(key, r) {
  const base = spr('tuck' + key, 18, 18, (P) => {
    const s = KIDS[key];
    P.C(9, 9, 7, s.top);
    P.C(9, 9, 4, s.top2);
    P.E(9, 4, 5, 3, key === 'nik' ? s.hair : s.hair);
    P.R(5, 3, 8, 3, s.hair);
    P.C(13, 7, 2, C.sk);
    P.R(3, 11, 5, 3, s.pants);
    P.R(11, 13, 4, 3, s.shoe);
    if (key === 'vera') { P.C(5, 3, 2, '#f87818'); P.X(6, 2, '#e00000'); }
  });
  base.__ay = 9;
  if (!r) return base;
  const m = r === 1 ? 'q' : r === 2 ? 'fv' : 'qfv';
  const v = variant(base, m); v.__ay = 9; return v;
}
function kidProne(key, dead) {
  return spr('prone' + key + (dead ? 'd' : ''), 34, 14, (P) => {
    const s = KIDS[key];
    P.R(2, 9, 10, 3, s.pants); P.R(0, 9, 3, 3, s.shoe);
    P.R(11, 6, 10, 7, s.top); P.R(11, 11, 10, 2, s.top2);
    if (key === 'nik') { P.R(14, 7, 3, 2, s.pr1); P.X(15, 6, s.pr2); } else { P.R(14, 8, 3, 2, s.pr1); P.X(18, 7, s.pr2); }
    P.C(26, 7, 5, C.sk);
    if (key === 'nik') { P.E(25, 4, 5, 3, s.hair); P.R(21, 3, 4, 7, s.hair); P.R(25, 3, 6, 2, s.hair); P.R(22, 6, 2, 2, C.sk0); }
    else { P.E(25, 4, 5, 3, s.hair); P.R(14, 3, 10, 4, s.hair); P.R(15, 4, 8, 1, s.hairHi); P.C(22, 2, 2, '#f87818'); P.X(23, 1, '#e00000'); }
    if (dead) { P.X(28, 6, s.eye); P.X(29, 7, s.eye); P.X(29, 5, s.eye); }
    else { P.R(28, 6, 2, 2, '#ffffff'); P.X(29, 6, s.eye); }
    P.X(30, 9, '#c86060');
  });
}
// большой портрет для меню
function portrait(key) {
  return spr('por' + key, 60, 66, (P) => {
    const s = KIDS[key];
    if (key === 'vera') {
      P.E(30, 34, 22, 26, s.hair2);
      P.R(8, 34, 44, 28, s.hair2);
      P.R(10, 40, 3, 20, s.hair); P.R(47, 40, 3, 22, s.hair); P.R(14, 44, 2, 14, s.hairHi); P.R(44, 46, 2, 14, s.hairHi);
    }
    // свитер
    P.E(30, 64, 25, 12, s.top);
    P.R(5, 58, 50, 8, s.top);
    P.E(30, 54, 10, 3, s.top2);
    P.R(22, 50, 16, 5, C.sk); P.R(22, 54, 16, 1, C.sk0);
    P.L(23, 51, 30, 57, 1, '#202020'); P.L(37, 51, 30, 57, 1, '#202020');
    if (key === 'nik') {
      const car = (x, y) => { P.T(x + 3, y - 4, x + 1, y, x + 6, y, s.pr2); P.R(x, y, 8, 3, s.pr1); P.R(x + 2, y - 1, 4, 1, s.pr1); P.R(x + 3, y, 2, 1, '#f8f8f8'); P.X(x + 1, y + 3, C.d); P.X(x + 6, y + 3, C.d); };
      car(8, 60); car(43, 60); car(26, 62);
    } else {
      const dino = (x, y, c) => { P.R(x, y, 6, 3, c); P.R(x + 5, y - 2, 3, 2, c); P.X(x + 7, y - 2, C.d); P.X(x - 1, y + 1, c); P.X(x + 1, y + 3, c); P.X(x + 4, y + 3, c); };
      dino(8, 60, s.pr1); dino(42, 61, s.pr2); dino(25, 63, s.pr3);
      P.X(18, 59, s.pr4); P.X(19, 59, s.pr4); P.X(18, 60, s.pr4);
    }
    // лицо
    if (key === 'nik') { P.E(11, 34, 4, 6, C.sk); P.E(49, 34, 4, 6, C.sk); P.E(11, 34, 2, 4, C.sk0); P.E(49, 34, 2, 4, C.sk0); }
    P.E(30, 33, 17, 18, C.sk);
    P.E(19, 40, 3, 2, C.cheek); P.E(41, 40, 3, 2, C.cheek);
    if (key === 'nik') {
      P.E(30, 17, 19, 10, s.hair);
      P.R(11, 16, 38, 8, s.hair);
      P.R(13, 24, 34, 3, s.hair); // прямая короткая чёлка
      P.R(11, 24, 3, 10, s.hair); P.R(46, 24, 3, 10, s.hair);
      for (let i = 0; i < 9; i++) P.X(14 + i * 4, 27, s.hair);
      P.R(18, 12, 10, 2, s.hairHi); P.R(32, 14, 8, 1, s.hairHi); P.R(22, 20, 6, 1, s.hair2);
      for (let i = 0; i < 7; i++) P.X(14 + i * 5, 8 + (i % 2), s.hair);
    } else {
      P.E(30, 18, 19, 10, s.hair);
      P.R(11, 18, 6, 22, s.hair); P.R(43, 18, 6, 22, s.hair);
      P.T(14, 16, 30, 16, 14, 30, s.hair); P.T(30, 16, 46, 16, 46, 28, s.hair);
      P.R(20, 11, 8, 2, s.hairHi); P.R(34, 12, 6, 1, s.hairHi); P.L(15, 20, 13, 36, 1, s.hairHi); P.L(45, 20, 47, 38, 1, s.hairHi);
      // заколка-цветок
      P.L(40, 10, 52, 14, 2, '#2c8c3c'); P.L(44, 8, 50, 17, 1, '#3cac4c');
      P.C(47, 20, 5, '#f87818'); P.C(44, 18, 3, '#fc9838'); P.C(50, 23, 3, '#f87818'); P.C(46, 24, 3, '#e86808');
      P.C(47, 20, 1, '#c84008');
      P.C(52, 15, 1, '#e00000'); P.C(43, 13, 1, '#e00000'); P.X(53, 18, '#f80000');
    }
    // глаза
    const eye = (x) => { P.E(x, 34, 4, 3, '#ffffff'); P.E(x, 34, 2, 3, s.eye); P.X(x - 1, 33, '#ffffff'); P.R(x - 4, 31, 9, 1, key === 'nik' ? s.hair2 : s.hair2); };
    eye(22); eye(38);
    P.R(17, 29, 9, 1, key === 'nik' ? s.hair : s.hair2); P.R(34, 29, 9, 1, key === 'nik' ? s.hair : s.hair2);
    P.R(29, 36, 2, 5, C.sk0); P.R(28, 40, 4, 1, C.sk0);
    if (key === 'nik') { P.R(25, 44, 10, 2, '#e07878'); P.R(26, 44, 8, 1, '#c85858'); }
    else { P.E(30, 45, 7, 3, '#b83838'); P.R(24, 43, 12, 2, '#ffffff'); P.R(29, 43, 1, 2, '#d8d8d8'); }
  });
}
function faceIcon(key) {
  return spr('face' + key, 14, 14, (P) => {
    const s = KIDS[key];
    if (key === 'vera') P.R(1, 5, 12, 8, s.hair);
    P.C(7, 7, 5, C.sk);
    P.E(7, 3, 6, 3, s.hair);
    if (key === 'nik') P.R(2, 3, 10, 2, s.hair);
    else { P.C(11, 3, 2, '#f87818'); P.X(12, 2, '#e00000'); }
    P.X(5, 7, s.eye); P.X(9, 7, s.eye); P.R(6, 10, 3, 1, '#c86060');
  });
}

// ===== Враги =====
function robot(key, f, body, body2, eyeC, legs) {
  return spr(key + f, 18, 24, (P) => {
    const ph = f % 4, ls = [[6, 12], [9, 9], [12, 6], [9, 9]][ph];
    if (legs) {
      P.L(7, 17, ls[0], 23, 2, C.g0); P.L(11, 17, ls[1], 23, 2, C.g1);
      P.R(ls[0] - 1, 22, 4, 2, C.d); P.R(ls[1] - 1, 22, 4, 2, C.g0);
    }
    P.R(4, 10, 11, 8, body); P.R(4, 15, 11, 3, body2); P.R(6, 12, 2, 2, C.y);
    P.C(9, 6, 5, body); P.R(5, 6, 9, 5, body);
    P.R(8, 4, 6, 4, C.d); P.R(10, 5, 3, 2, eyeC); P.X(12, 5, C.w);
    P.L(9, 1, 9, 0, 1, C.g1); P.X(9, 0, C.r);
  });
}
const EN_SPR = {
  run: f => robot('erun', f, C.g2, C.g1, C.r, true),
  gun: f => spr('egun' + f, 20, 26, (P) => {
    P.L(7, 18, 6, 25, 3, C.g0); P.L(12, 18, 13, 25, 3, C.g0); P.R(4, 24, 5, 2, C.d); P.R(11, 24, 5, 2, C.d);
    P.R(3, 9, 14, 10, '#2c7c3c'); P.R(3, 15, 14, 4, '#1c5c2c'); P.R(6, 11, 3, 3, C.y);
    P.R(4, 1, 12, 9, '#2c7c3c'); P.R(5, 1, 10, 2, '#4c9c5c');
    P.R(9, 4, 6, 3, C.d); P.R(11, 4, 3, 2, C.c);
  }),
  drone: f => spr('edr' + f, 20, 12, (P) => {
    P.R(f % 2 ? 1 : 4, 0, f % 2 ? 18 : 12, 1, C.g2); P.R(9, 1, 2, 3, C.g1);
    P.E(10, 7, 9, 4, C.p); P.E(10, 6, 5, 2, C.b3); P.R(2, 8, 16, 2, C.p0); P.X(10, 6, C.r);
    P.X(4, 10, C.y); P.X(16, 10, C.y);
  }),
  hop: f => spr('ehop' + f, 20, 16, (P) => {
    const up = f === 1;
    P.E(10, up ? 9 : 11, 8, up ? 6 : 4, '#7c38c8'); P.E(10, up ? 11 : 13, 6, 2, '#a878f0');
    P.L(6, 8, 5, 2, 1, '#7c38c8'); P.L(14, 8, 15, 2, 1, '#7c38c8');
    P.C(5, 2, 2, C.w); P.C(15, 2, 2, C.w); P.X(5, 2, C.d); P.X(15, 2, C.d);
    if (up) { P.L(4, 13, 2, 15, 2, '#5c2898'); P.L(16, 13, 18, 15, 2, '#5c2898'); }
    else { P.R(1, 14, 5, 2, '#5c2898'); P.R(14, 14, 5, 2, '#5c2898'); }
    P.R(8, up ? 11 : 12, 4, 1, C.d);
  }),
  snowman: f => spr('esnow' + f, 20, 26, (P) => {
    P.C(10, 19, 7, C.w); P.C(10, 9, 5, C.w); P.R(4, 20, 12, 1, C.b3);
    P.R(5, 2, 10, 2, C.r); P.R(7, 0, 6, 3, C.r);
    P.R(7, 7, 6, 2, C.d); P.R(8, 7, 2, 1, C.r); P.R(11, 7, 2, 1, C.r);
    P.T(10, 10, 10, 12, 16, 11, C.or);
    P.X(10, 16, C.d); P.X(10, 19, C.d); P.X(10, 22, C.d);
    P.L(3, 15, 0, f ? 8 : 12, 1, C.br); P.L(17, 15, 20, f ? 12 : 8, 1, C.br);
  }),
  mortar: f => spr('emor' + f, 20, 20, (P) => {
    P.R(3, 10, 14, 8, C.br); P.R(3, 15, 14, 3, C.br0); P.R(2, 17, 16, 3, C.d);
    P.C(6, 18, 2, C.g1); P.C(14, 18, 2, C.g1);
    P.L(8, 10, 13, f ? 1 : 3, 4, C.g0); P.R(11, 0, 4, 2, C.d);
    P.R(5, 6, 6, 5, C.br); P.R(6, 7, 3, 2, C.c);
  }),
  turretB: () => spr('etur', 20, 14, (P) => { P.E(10, 9, 9, 6, C.g1); P.E(10, 8, 7, 4, C.g2); P.C(10, 8, 3, C.r); P.X(9, 7, C.o); P.R(1, 12, 18, 2, C.g0); }),
  hatch: f => spr('ehat' + f, 26, 32, (P) => {
    P.R(0, 0, 26, 32, C.g0); P.R(2, 2, 22, 30, C.g1);
    P.R(4, 4 + f * 8, 18, 28 - f * 8, C.d);
    if (f < 3) { P.R(4, 4, 18, f * 8 + 2, '#5c5c5c'); }
    for (let i = 0; i < 4; i++) { P.R(4, 4 + i * 7, 18, 2, f === 0 ? C.y : C.g0); }
    P.R(10, 0, 6, 2, C.r);
  }),
  crate: f => spr('ecr' + f, 18, 18, (P) => {
    P.R(0, 0, 18, 18, f ? C.br : C.or); P.R(2, 2, 14, 14, f ? C.br0 : C.br);
    P.L(2, 2, 15, 15, 2, f ? C.br : C.or); P.L(15, 2, 2, 15, 2, f ? C.br : C.or);
    P.C(9, 9, 4, C.y); P.R(8, 7, 2, 5, C.r);
  }),
  rock: f => spr('erock' + f, 16, 16, (P) => {
    if (f) { P.T(2, 0, 14, 0, 8, 15, C.b3); P.T(5, 0, 11, 0, 8, 10, C.w); }
    else { P.C(8, 8, 7, '#6c3c2c'); P.C(7, 7, 4, '#8c5c3c'); P.X(5, 5, '#ac7c5c'); }
  }),
  pod: f => spr('epod' + f, 22, 22, (P) => {
    P.C(11, 13, 10, '#8c2c8c'); P.C(11, 13, 8, '#b84cb8');
    P.C(11, 12, 6, f ? '#f8f8f8' : '#ffd8f8'); P.C(11, 12, 3, f ? C.r : C.gn); P.X(10, 11, C.w);
    if (f) { P.R(5, 6, 12, 2, '#8c2c8c'); }
  }),
  larva: f => spr('elar' + f, 16, 10, (P) => {
    for (let i = 0; i < 4; i++) P.C(3 + i * 3, 6 + ((i + f) % 2), 3, i % 2 ? '#78d838' : '#58b818');
    P.C(13, 5, 3, '#98f858'); P.X(14, 4, C.d); P.X(15, 6, C.r);
  }),
  mouth: f => spr('emou' + f, 28, 26, (P) => {
    P.E(14, 16, 13, 10, '#6c1c6c'); P.E(14, 16, 11, 8, '#9c3c9c');
    P.E(14, 18, 8, f ? 6 : 2, '#300830');
    for (let i = 0; i < 4; i++) P.T(8 + i * 4, 13, 10 + i * 4, 13, 9 + i * 4, 16, C.w);
    P.C(7, 7, 3, C.y); P.C(21, 7, 3, C.y); P.X(7, 7, C.d); P.X(21, 7, C.d);
  }),
  gift: f => spr('egift' + f, 26, 16, (P) => {
    const wy = f ? 2 : 6;
    P.T(0, wy, 7, 8, 6, 12, C.w); P.T(26, wy, 19, 8, 20, 12, C.w);
    P.R(6, 4, 14, 12, C.r); P.R(6, 4, 14, 3, '#f83800');
    P.R(12, 4, 3, 12, C.y); P.R(6, 8, 14, 2, C.y);
    P.C(10, 2, 2, C.y); P.C(16, 2, 2, C.y);
  }),
};
function pickupSpr(kind) {
  return spr('pk' + kind, 20, 16, (P) => {
    const col = { P: C.b, V: C.r, L: C.c, F: C.or, S: C.y, B: '#1c8c3c', H: C.pk }[kind] || C.g2;
    P.E(10, 8, 9, 7, col); P.E(10, 6, 7, 4, C.w); P.E(10, 8, 7, 5, col);
    P.T(0, 4, 4, 8, 0, 12, C.g2); P.T(20, 4, 16, 8, 20, 12, C.g2);
    if (kind === 'H') { P.C(8, 7, 2, C.r); P.C(12, 7, 2, C.r); P.T(6, 8, 14, 8, 10, 13, C.r); }
    if (kind === 'B') { P.T(10, 2, 6, 9, 14, 9, '#28c848'); P.T(10, 5, 5, 13, 15, 13, '#28c848'); P.X(10, 2, C.y); P.X(8, 8, C.r); P.X(12, 11, C.y); }
  });
}
const PICK_LETTER = { P: __t('П'), V: __t('В'), L: __t('Л'), F: __t('Ф'), S: __t('Щ') };
const PICK_NAME = { N: __t('ОБЫЧНЫЙ'), P: __t('ПУЛЕМЁТ'), V: __t('ВЕЕР'), L: __t('ЛАЗЕР'), F: __t('ФЕЙЕРВЕРК'), S: __t('ЩИТ'), B: __t('ЁЛКА-БОМБА'), H: __t('СЕРДЕЧКО') };

// ===== Боссы (части) =====
const BOSS_SPR = {
  walker: () => spr('bwalk', 64, 40, (P) => {
    P.E(32, 22, 30, 16, '#5c6c8c'); P.R(4, 22, 56, 10, '#3c4c6c');
    P.E(32, 16, 24, 10, '#7c8cac'); P.R(10, 6, 44, 4, C.w); P.E(32, 6, 22, 4, C.w);
    P.E(38, 18, 10, 6, C.d); P.E(40, 17, 7, 4, '#40c0f8'); P.X(42, 15, C.w); P.X(43, 16, C.w);
    P.R(56, 20, 8, 6, C.g0); P.R(60, 21, 4, 4, C.d);
    P.R(6, 28, 52, 2, C.y); for (let i = 0; i < 6; i++) P.R(8 + i * 9, 28, 4, 2, C.d);
    P.C(14, 16, 3, C.r); P.X(13, 15, C.o);
  }),
  leg: () => spr('bleg', 12, 26, (P) => { P.R(3, 0, 6, 18, '#3c4c6c'); P.R(4, 0, 2, 18, '#5c6c8c'); P.C(6, 9, 3, C.g1); P.R(0, 20, 12, 6, '#2c3c5c'); P.R(1, 20, 10, 2, '#5c6c8c'); }),
  crab: () => spr('bcrab', 96, 48, (P) => {
    P.E(48, 30, 44, 18, '#3c8cc8'); P.E(48, 26, 38, 14, '#68b8f0'); P.E(48, 22, 30, 8, '#a4dcfc');
    for (let i = 0; i < 7; i++) P.T(10 + i * 12, 38, 16 + i * 12, 38, 13 + i * 12, 47, C.w);
    P.L(30, 14, 26, 2, 3, '#3c8cc8'); P.L(66, 14, 70, 2, 3, '#3c8cc8');
    P.C(26, 4, 5, C.w); P.C(70, 4, 5, C.w); P.C(27, 4, 3, C.d); P.C(71, 4, 3, C.d); P.X(26, 3, C.w); P.X(70, 3, C.w);
    P.E(48, 34, 14, 7, '#1c3c6c'); P.E(48, 34, 10, 4, '#e83060');
    for (let i = 0; i < 4; i++) P.T(40 + i * 5, 28, 44 + i * 5, 28, 42 + i * 5, 32, C.w);
  }),
  claw: () => spr('bclaw', 34, 30, (P) => {
    P.E(17, 18, 15, 11, '#3c8cc8'); P.E(17, 16, 12, 8, '#68b8f0');
    P.T(4, 24, 14, 26, 6, 29, C.w); P.T(30, 24, 20, 26, 28, 29, C.w);
    P.R(15, 0, 4, 10, '#3c8cc8');
  }),
  tank: () => spr('btank', 92, 44, (P) => {
    P.R(2, 26, 88, 16, '#3c4c2c'); P.E(46, 34, 45, 10, '#3c4c2c');
    for (let i = 0; i < 8; i++) { P.C(10 + i * 10.5, 35, 4, C.g0); P.C(10 + i * 10.5, 35, 2, C.g1); }
    P.R(4, 20, 84, 9, '#6c7c3c'); P.R(4, 20, 84, 3, '#8c9c4c');
    for (let i = 0; i < 12; i++) P.T(6 + i * 7, 20, 10 + i * 7, 20, 8 + i * 7, 13, C.g2);
    P.R(8, 24, 76, 2, C.y);
  }),
  tankTop: () => spr('btop', 40, 24, (P) => {
    P.E(20, 16, 18, 8, '#6c7c3c'); P.E(20, 14, 14, 6, '#8c9c4c');
    P.R(12, 10, 16, 6, C.d); P.R(14, 11, 12, 3, C.r); P.X(16, 11, C.o); P.X(23, 12, C.o);
  }),
  ship: () => spr('bship', 120, 56, (P) => {
    P.E(60, 22, 58, 20, '#8c6cc8'); P.E(60, 18, 52, 14, '#a88ce0'); P.E(60, 12, 40, 5, '#c8b0f8');
    for (let i = 0; i < 5; i++) P.R(16 + i * 22, 8, 2, 28, '#6c4ca8');
    P.T(0, 22, 12, 6, 12, 36, '#6c4ca8'); P.T(120, 22, 108, 6, 108, 36, '#6c4ca8');
    P.R(40, 38, 40, 12, C.g0); P.R(42, 40, 36, 8, C.g1); P.E(60, 50, 12, 6, C.d); P.E(60, 50, 8, 4, C.r); P.C(60, 50, 3, C.y);
    for (let i = 0; i < 4; i++) P.R(46 + i * 8, 41, 4, 3, C.y);
  }),
  shipGun: () => spr('bsgun', 16, 14, (P) => { P.C(8, 6, 6, C.g1); P.C(8, 6, 4, C.g2); P.R(6, 8, 4, 6, C.d); P.X(7, 5, C.r); }),
  wormHead: () => spr('bwhead', 34, 30, (P) => {
    P.E(17, 15, 16, 14, '#c83808'); P.E(17, 13, 13, 11, '#f87818'); P.E(17, 10, 9, 6, '#fcb848');
    P.E(17, 22, 10, 5, C.d); for (let i = 0; i < 5; i++) P.T(9 + i * 4, 18, 12 + i * 4, 18, 10 + i * 4, 22, C.w);
    P.C(9, 9, 3, C.y); P.C(25, 9, 3, C.y); P.X(9, 9, C.d); P.X(25, 9, C.d);
    P.T(4, 4, 8, 0, 10, 6, C.r0); P.T(30, 4, 26, 0, 24, 6, C.r0);
  }),
  wormSeg: () => spr('bwseg', 24, 24, (P) => { P.C(12, 12, 11, '#a82808'); P.C(12, 11, 8, '#e05810'); P.C(10, 9, 3, '#fc9838'); }),
  king: () => spr('bking', 100, 104, (P) => {
    P.R(10, 16, 80, 80, '#7c7c9c'); P.R(14, 20, 72, 72, '#9c9cbc'); P.R(14, 20, 72, 6, '#c0c0dc');
    P.T(14, 16, 26, 0, 38, 16, C.y); P.T(38, 16, 50, -2, 62, 16, C.y); P.T(62, 16, 74, 0, 86, 16, C.y);
    P.C(26, 2, 3, C.r); P.C(50, 0, 3, C.b2); P.C(74, 2, 3, C.gn);
    P.R(20, 34, 24, 16, C.d); P.R(56, 34, 24, 16, C.d);
    P.R(16, 30, 30, 3, C.g0); P.R(54, 30, 30, 3, C.g0);
    P.R(26, 66, 48, 16, C.d); for (let i = 0; i < 6; i++) P.R(28 + i * 8, 66, 6, 6, C.w);
    P.R(0, 44, 12, 22, '#5c5c7c'); P.R(88, 44, 12, 22, '#5c5c7c');
    for (let i = 0; i < 5; i++) { P.X(18, 24 + i * 16, C.g0); P.X(81, 24 + i * 16, C.g0); }
  }),
  kingOpen: () => spr('bkingo', 100, 104, (P) => {
    P.R(10, 16, 80, 80, '#5c5c7c'); P.R(14, 20, 72, 72, '#3c3c5c');
    P.T(14, 16, 26, 4, 38, 16, '#ac7c00'); P.T(38, 16, 50, 2, 62, 16, '#ac7c00'); P.T(62, 16, 74, 4, 86, 16, '#ac7c00');
    P.C(50, 56, 26, '#300830'); P.C(50, 56, 20, '#8c2c8c');
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.L(50 + Math.cos(a) * 20, 56 + Math.sin(a) * 20, 50 + Math.cos(a) * 32, 56 + Math.sin(a) * 32, 3, '#5c1c5c'); }
    P.R(0, 44, 12, 22, '#5c5c7c'); P.R(88, 44, 12, 22, '#5c5c7c');
  }),
  hand: f => spr('bhand' + f, 34, 30, (P) => {
    P.R(4, 6, 26, 20, '#7c7c9c'); P.R(6, 8, 22, 6, '#9c9cbc');
    if (f) { for (let i = 0; i < 4; i++) P.R(5 + i * 7, 24, 5, 6, '#9c9cbc'); }
    else { for (let i = 0; i < 4; i++) P.R(5 + i * 7, 0, 5, 7, '#9c9cbc'); P.R(28, 14, 6, 10, '#9c9cbc'); }
    P.C(17, 17, 4, C.r); P.X(16, 16, C.o);
  }),
};

// ===== Темы уровней: плитки и фоны =====
const THEMES = {
  forest: { sky: ['#00004c', '#081868', '#1c3c8c', '#3c64b0'], top: C.w, top2: C.b3, fill: '#5c4030', fill2: '#3c2818', plat: '#8c5c2c', plat2: '#5c3818', block: '#6c7c8c', block2: '#4c5c6c', haz: 'ice', snow: 1 },
  falls: { sky: ['#003c5c', '#005c7c', '#1c8cac', '#5cc8e0'], top: C.w, top2: '#a4e4fc', fill: '#5c8cb0', fill2: '#3c6c90', plat: '#a4e4fc', plat2: '#5cacdc', block: '#7cb8dc', block2: '#4c88b0', haz: 'ice', snow: 1 },
  factory: { sky: ['#3c1c3c', '#7c2c3c', '#c85c3c', '#f89c58'], top: '#bcbcbc', top2: C.y, fill: '#5c5c6c', fill2: '#3c3c4c', plat: '#8c8c9c', plat2: '#4c4c5c', block: '#8c6c3c', block2: '#5c4428', haz: 'spike' },
  train: { sky: ['#2c1c5c', '#6c2c7c', '#c84c6c', '#f8985c'], top: '#c83c2c', top2: '#f86c4c', fill: '#9c2c1c', fill2: '#6c1c10', plat: '#8c8c9c', plat2: '#4c4c5c', block: '#2c6c4c', block2: '#1c4c34', haz: 'spike' },
  lava: { sky: ['#1c0000', '#3c0800', '#5c1400', '#7c2400'], top: '#8c5c4c', top2: '#c8885c', fill: '#4c2c24', fill2: '#2c1810', plat: '#6c4c3c', plat2: '#3c2418', block: '#5c3c3c', block2: '#3c2424', haz: 'lava' },
  alien: { sky: ['#000000', '#0c001c', '#1c0838', '#2c1050'], top: '#c85cc8', top2: '#f89cf8', fill: '#5c1c6c', fill2: '#3c0c4c', plat: '#58b858', plat2: '#2c7c2c', block: '#7c3c8c', block2: '#4c1c5c', haz: 'acid' }
};
function tileSpr(th, kind) {
  const T = THEMES[th];
  return spr('t' + th + kind, TS, TS, (P) => {
    if (kind === 'top' || kind === 'fill') {
      P.R(0, 0, 16, 16, T.fill);
      const r = mkRngG(th.length * 7 + (kind === 'top' ? 3 : 5));
      for (let i = 0; i < 6; i++) P.R((r() * 14) | 0, (r() * 14) | 0, 2 + ((r() * 2) | 0), 2, T.fill2);
      if (th === 'factory') { P.R(0, 0, 16, 1, T.fill2); P.R(0, 0, 1, 16, T.fill2); P.X(3, 3, C.g2); P.X(12, 12, C.g2); }
      if (kind === 'top') {
        if (th === 'factory') { P.R(0, 0, 16, 4, T.top); for (let i = 0; i < 4; i++) P.T(i * 4, 4, i * 4 + 2, 4, i * 4, 6, T.top2); P.R(0, 4, 16, 2, C.d); for (let i = 0; i < 4; i++) P.R(i * 4, 4, 2, 2, C.y); }
        else if (th === 'train') { P.R(0, 0, 16, 16, T.fill); P.R(0, 0, 16, 3, C.g0); P.R(0, 0, 16, 1, C.g2); P.R(2, 6, 12, 6, '#f8d858'); P.R(3, 7, 10, 4, '#58a8d8'); P.R(0, 14, 16, 2, T.fill2); }
        else if (th === 'alien') { P.R(0, 0, 16, 4, T.top); P.R(0, 4, 16, 1, T.top2); P.C(4, 3, 2, T.top2); P.C(12, 2, 2, T.top); }
        else if (th === 'lava') { P.R(0, 0, 16, 3, T.top); P.R(0, 0, 16, 1, T.top2); P.X(5, 3, T.top); P.X(11, 4, T.top); }
        else { P.R(0, 0, 16, 4, T.top); P.R(0, 4, 16, 1, T.top2); P.R(3, 5, 3, 1, T.top); P.R(10, 5, 4, 2, T.top); P.X(7, 6, T.top2); }
      }
    } else if (kind === 'plat') {
      if (th === 'factory' || th === 'train') { P.R(0, 0, 16, 5, T.plat); for (let i = 0; i < 4; i++) P.R(i * 4 + 1, 1, 2, 3, T.plat2); }
      else if (th === 'alien') { P.E(8, 3, 8, 3, T.plat); P.E(8, 2, 5, 1, '#98f898'); }
      else { P.R(0, 0, 16, 6, T.plat); P.R(0, 4, 16, 2, T.plat2); P.X(4, 2, T.plat2); P.X(11, 1, T.plat2); if (T.snow) P.R(0, 0, 16, 2, C.w); }
    } else if (kind === 'block') {
      P.R(0, 0, 16, 16, T.block); P.R(1, 1, 14, 14, T.block2); P.R(1, 1, 14, 2, T.block);
      if (th === 'train') { P.R(0, 0, 16, 16, T.block); P.R(0, 0, 16, 2, '#4c9c6c'); P.R(3, 4, 10, 8, T.block2); P.R(2, 14, 12, 2, T.block2); }
      else { P.R(2, 2, 3, 3, T.block); P.X(12, 12, T.block); }
    } else if (kind === 'spike') {
      const c1 = T.haz === 'ice' ? C.b3 : C.g2, c2 = T.haz === 'ice' ? C.w : C.w;
      for (let i = 0; i < 4; i++) { P.T(i * 4, 16, i * 4 + 4, 16, i * 4 + 2, 6, c1); P.L(i * 4 + 2, 7, i * 4 + 2, 12, 1, c2); }
    }
  }, kind === 'spike');
}
function mkRngG(seed) { let s = (seed * 2654435761) >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// фоны: дальний (горы, город) и ближний слой, ширина 320, повторяются
function bgLayer(th, layer) {
  return spr('bg' + th + layer, W, H, (P, g) => {
    const T = THEMES[th], r = mkRngG(th.length * 13 + layer);
    if (layer === 0) {
      const n = T.sky.length; for (let i = 0; i < n; i++) P.R(0, (i * H / n) | 0, W, Math.ceil(H / n), T.sky[i]);
      if (th === 'forest' || th === 'alien' || th === 'train') for (let i = 0; i < 50; i++) P.X(r() * W, r() * H * 0.6, r() < 0.3 ? C.y2 : C.w);
      if (th === 'forest') { P.C(260, 30, 10, C.y2); P.C(264, 27, 9, T.sky[0]); }
      if (th === 'alien') { P.C(70, 50, 22, '#3c7cc8'); P.E(70, 50, 22, 6, '#5c9ce0'); P.C(62, 44, 6, '#7cbcf8'); P.C(250, 30, 5, '#c85c38'); }
      if (th === 'train') { P.C(80, 120, 26, '#f8c858'); P.C(80, 120, 20, '#fce898'); }
      if (th === 'factory') { P.C(240, 80, 22, '#f8c868'); }
      if (th === 'lava') { for (let i = 0; i < 30; i++) P.X(r() * W, r() * H, '#c83800'); }
      if (th === 'falls') { for (let i = 0; i < 12; i++) { const x = r() * W; P.R(x, 0, 6 + r() * 10, H, i % 2 ? '#3ca8d0' : '#2c90c0'); } }
    } else {
      // дальний силуэт
      const base = layer === 1 ? 110 : 140;
      if (th === 'forest' || th === 'train') {
        for (let x = 0; x < W; x += 2) { const h = 30 + Math.sin(x / 37) * 14 + Math.sin(x / 13 + 1) * 6; P.R(x, base - h + (layer === 2 ? 30 : 0), 2, H, layer === 1 ? '#283c78' : (th === 'train' ? '#5c2c5c' : '#142450')); }
        if (layer === 1) for (let x = 0; x < W; x += 2) { const h = 30 + Math.sin(x / 37) * 14 + Math.sin(x / 13 + 1) * 6; P.R(x, base - h, 2, 3, C.w); }
        if (layer === 2 && th === 'forest') for (let i = 0; i < 14; i++) { const x = r() * W, s = 14 + r() * 16; P.T(x, base - s * 2.2, x - s / 2, base + 6, x + s / 2, base + 6, '#0c2c3c'); P.T(x, base - s * 2.2, x - s / 4, base - s, x + s / 4, base - s, C.w); }
        if (layer === 2 && th === 'train') for (let i = 0; i < 10; i++) { const x = r() * W; P.R(x, base - 20, 2, 26, '#3c1c3c'); P.C(x + 1, base - 22, 6, '#3c1c3c'); }
      } else if (th === 'factory') {
        for (let i = 0; i < 16; i++) { const x = (i * 23 + r() * 10) | 0, h = 30 + r() * (layer === 1 ? 70 : 40); P.R(x, base - h + (layer === 2 ? 20 : 0), 20, H, layer === 1 ? '#4c2c4c' : '#2c1c2c'); for (let j = 0; j < 6; j++) if (r() < 0.6) P.R(x + 3 + (j % 3) * 6, base - h + 6 + ((j / 3) | 0) * 10 + (layer === 2 ? 20 : 0), 3, 4, layer === 1 ? '#f8b858' : '#c87838'); }
        if (layer === 1) for (let i = 0; i < 4; i++) { const x = r() * W; P.R(x, base - 100, 8, 100, '#3c2438'); }
      } else if (th === 'lava') {
        for (let x = 0; x < W; x += 2) { const h = 18 + Math.abs(Math.sin(x / 19)) * 26; P.R(x, 0, 2, h * (layer === 1 ? 1 : 0.6), layer === 1 ? '#3c1810' : '#2c100c'); P.R(x, H - h * 1.2 - (layer === 1 ? 30 : 0), 2, H, layer === 1 ? '#3c1810' : '#2c100c'); }
        if (layer === 1) for (let i = 0; i < 20; i++) P.X(r() * W, 50 + r() * 60, '#f87818');
      } else if (th === 'alien') {
        for (let i = 0; i < 9; i++) { const x = r() * W; P.R(x, 0, 6 + r() * 6, H, layer === 1 ? '#2c1040' : '#3c1450'); }
        for (let i = 0; i < 12; i++) P.C(r() * W, 30 + r() * 120, 3 + r() * 5, layer === 1 ? '#4c1c5c' : '#5c2c6c');
      } else if (th === 'falls') {
        for (let i = 0; i < 6; i++) { const x = r() * W; P.T(x, H, x + 30 + r() * 30, 20 + r() * 60, x + 70, H, layer === 1 ? '#5c9cc8' : '#4c8cb8'); }
      }
    }
  }, false);
}
