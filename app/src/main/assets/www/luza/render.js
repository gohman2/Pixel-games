// Программный рендер в буфер 480×270: всё рисуется попиксельно, как на старой приставке.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
const col = h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const mul = (c, k) => (255 << 24 | Math.min(255, (c >> 16 & 255) * k) << 16 | Math.min(255, (c >> 8 & 255) * k) << 8 | Math.min(255, (c & 255) * k)) >>> 0;
const ramp = (a, t, x, y) => { const i = Math.round(t * (a.length - 1) + BAYER[(y & 3) * 4 + (x & 3)] * .9); return a[i < 0 ? 0 : i >= a.length ? a.length - 1 : i]; };
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const CREAM = col('#ffe9c4'), INK = col('#120a0e'), WHITE = col('#fffaf0'), SPOT = col('#f2542d'), GOLD = col('#f0b63c');
const BALLC = ['#f3ead6', '#f0b323', '#2464c8', '#d9322e', '#7a3fa8', '#f07820', '#1f8f4e', '#8f2430', '#2b2730'].map(col);
const DIG = ['757', '262', '717', '717', '557', '747', '747', '711', '757', '757'];
const FONT = [[7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 2, 2], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7]];

const mkM = () => [0, 0, 1, 1, 0, 0, 0, 1, 0]; // полюс с номером и две оси
function spinM(M, dx, dy, r) {
  const a = Math.hypot(dx, dy) / r; if (a < 1e-5) return;
  const l = Math.hypot(dx, dy), kx = -dy / l, ky = dx / l, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < 9; i += 3) {
    const x = M[i], y = M[i + 1], z = M[i + 2], d = (kx * x + ky * y) * (1 - c);
    const nx = x * c + ky * z * s + kx * d, ny = y * c - kx * z * s + ky * d, nz = z * c + (kx * y - ky * x) * s, q = Math.hypot(nx, ny, nz);
    M[i] = nx / q; M[i + 1] = ny / q; M[i + 2] = nz / q;
  }
}
const G = {
  w: W, h: H, ox: 0, oy: 0, px: new Uint32Array(W * H),
  size(w, h, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.px = new Uint32Array(w * h); },
  set(x, y, c) { x = Math.floor(x) + this.ox; y = Math.floor(y) + this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; },
  dim(x, y, k) { x = Math.floor(x) + this.ox; y = Math.floor(y) + this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const i = y * this.w + x; this.px[i] = mul(this.px[i], k); } },
  disc(cx, cy, r, f) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.hypot(dx, dy); if (d <= r) { const c = f(dx, dy, d, x, y); if (c !== undefined) this.set(x, y, c); } } },
  shadow(cx, cy, r, k = .55) { this.disc(cx, cy, r, (a, b, d, x, y) => { this.dim(x, y, k); }); },
  ball(cx, cy, r, id, M) {
    const base = BALLC[id > 8 ? id - 8 : id], stripe = id > 8, big = r > 15;
    this.disc(cx, cy, r, (dx, dy, d, px, py) => {
      const x = dx / r, y = dy / r, z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      const p = x * M[0] + y * M[1] + z * M[2], u = x * M[3] + y * M[4] + z * M[5], v = x * M[6] + y * M[7] + z * M[8];
      let c = base;
      if (stripe && Math.abs(v) > .58) c = BALLC[0];
      const rad = big ? .46 : .5;
      if (id === 0) { if (p > (big ? .97 : .9)) c = SPOT; if (p < -(big ? .97 : .9)) c = SPOT; }
      else if (u * u + v * v < rad * rad) {
        c = BALLC[0];
        if (big) {
          const q = p > 0 ? u : -u, n = String(id), w = n.length * 4 - 1, s = .105 * (n.length > 1 ? .8 : 1);
          const gx = Math.floor(q / s + w / 2), gy = Math.floor(v / s + 2.5), di = Math.floor(gx / 4);
          if (gx >= 0 && gx < w && gx % 4 < 3 && gy >= 0 && gy < 5 && FONT[+n[di]][gy] >> 2 - gx % 4 & 1) c = INK;
        } else if (u * u + v * v < .035) c = INK;
      }
      const l = -x * .45 - y * .6 + z * .66, t = l + BAYER[(py & 3) * 4 + (px & 3)] * .16;
      if (l > .955 && d < r * .75) return WHITE;
      return mul(c, t > .72 ? 1.12 : t > .4 ? 1 : t > .1 ? .78 : t > -.15 ? .56 : .38);
    });
  },
  line(x0, y0, x1, y1, f) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) f(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, i); },
};

const FLOORS = {
  bar(x, y) { const row = Math.floor(y / 18), sx = x + row * 71, pl = Math.floor(sx / 96), e = y - row * 18 === 0 || sx - pl * 96 === 0; const g = hash(pl, row) * .5 + Math.sin(sx * .05 + Math.sin(y * .7 + pl) * 2) * .12 + .2; return e ? 0 : g + hash(x >> 2, y) * .16; },
  pier(x, y) { const row = Math.floor(x / 22), e = x - row * 22 < 2; return e ? 0 : .35 + hash(row, 3) * .35 + (hash(x, y >> 4) - .5) * .25; },
  casino(x, y) { const u = ((x + y) % 40 + 40) % 40 - 20, v = ((x - y) % 40 + 40) % 40 - 20, d = Math.abs(u) + Math.abs(v); return Math.abs(u) === 20 || Math.abs(v) === 20 || Math.abs(u) < 1 && Math.abs(v) < 6 || Math.abs(v) < 1 && Math.abs(u) < 6 ? 1 : d < 8 ? .75 : d < 12 ? .1 : .4; },
  snow(x, y) { return .72 + Math.sin(x * .03 + Math.sin(y * .05) * 2) * .14 + Math.sin(y * .06 + x * .01) * .1 + (hash(x, y) > .985 ? .4 : 0); },
  space(x, y) { const h = hash(x, y), n = Math.sin(x * .017 + 1) * Math.cos(y * .023) + Math.sin((x + y) * .011); return h > .9965 ? 1 : h > .991 ? .75 : Math.max(0, n * .22 + .1); },
};
const FPAL = { bar: ['#170a0a', '#2a1310', '#3c1c15', '#4f281b'], pier: ['#0a3040', '#6b5140', '#8a6c52', '#a98a67'], casino: ['#1d0b22', '#321038', '#48174a', '#6a2350', '#c78a35'], snow: ['#8fb3cf', '#b4d0e2', '#d6e8f1', '#f4fafb'], space: ['#08060f', '#130d24', '#251a42', '#6d5a9a', '#fff3d8'] };
for (const k in FPAL) FPAL[k] = FPAL[k].map(col);

const PROPS = {
  bar: (x, y, r) => { G.shadow(x + 4, y + 5, r); G.disc(x, y, r, (a, b, d, px, py) => d > r - 2 ? (a + b < 0 ? GOLD : col('#7a4a1c')) : ramp(['#5c1420', '#8f2430', '#c03a3a'].map(col), .5 - (a + b) / r / 3, px, py)); },
  pier: (x, y, r) => { G.shadow(x + 4, y + 5, r); G.disc(x, y, r, (a, b, d) => { if (d < r * .5) return; const s = Math.floor((Math.atan2(b, a) + 3.6) / 1.5708) & 1; return mul(s ? CREAM : SPOT, a + b < 0 ? 1 : .8); }); },
  casino: (x, y, r, i) => { for (let n = 0; n < 3; n++) { const cx = x + n * 3, cy = y - n * 4; G.shadow(cx + 3, cy + 4, r * .75); G.disc(cx, cy, r * .75, (a, b, d) => { const s = Math.floor((Math.atan2(b, a) + 3.14) / .7854) & 1; return d > r * .5 ? (s ? CREAM : BALLC[1 + (i + n) % 3 + 1]) : d > r * .42 ? CREAM : BALLC[1 + (i + n) % 3 + 1]; }); } },
  snow: (x, y, r) => { G.shadow(x + 5, y + 6, r); for (let n = 0; n < 3; n++) G.disc(x - n, y - n * 2, r * (1 - n * .3), (a, b, d, px, py) => d > r * (1 - n * .3) - 1.5 && a + b < 0 ? col('#f4fafb') : (Math.floor(Math.atan2(b, a) * 3 + n) & 1) ? col('#1f6b5c') : col('#14504a')); },
  space: (x, y, r, i) => { const p = [['#3a1a4a', '#a03a5a', '#f08a5a'], ['#123a5a', '#2a8a9a', '#a8e0c8'], ['#5a3a1a', '#c08a3a', '#ffe0a0']][i % 3].map(col); G.disc(x, y, r, (a, b, d, px, py) => ramp(p, .5 - (a + b) / r * .4 + Math.sin(py * .9) * .12, px, py)); if (i % 3 === 2) for (let a = 0; a < 6.28; a += .02) { const u = Math.cos(a) * r * 1.7, v = Math.sin(a) * r * .45; if (v > 0 || Math.abs(u) > r) G.set(x + u, y + v - u * .2, CREAM); } },
};

function drawTable(T, world) {
  const vw = G.w, vh = G.h, ox = G.ox, oy = G.oy, sd = new Float32Array(vw * vh), felt = world.felt.map(col), wood = world.wood.map(col), fp = FPAL[world.floor], floor = FLOORS[world.floor];
  for (let y = -oy; y < vh - oy; y++) for (let x = -ox; x < vw - ox; x++) sd[(y + oy) * vw + x + ox] = signedDist(T.segs, x + .5, y + .5);
  const at = (x, y) => x < -ox || y < -oy || x >= vw - ox || y >= vh - oy ? -99 : sd[(y + oy) * vw + x + ox];
  for (let y = -oy; y < vh - oy; y++) for (let x = -ox; x < vw - ox; x++) G.px[(y + oy) * vw + x + ox] = ramp(fp, floor(x, y), x, y);
  // реквизит в свободных углах
  let placed = [], k = 0;
  for (let i = 0; i < 400 && placed.length < 14; i++) {
    const x = Math.floor(hash(i, T.lv.b.length * 7 + 3) * vw) - ox, y = Math.floor(hash(T.lv.cue[0] + 5, i) * vh) - oy, r = 9 + Math.floor(hash(i, i) * 7);
    if (at(x, y) > -22 - r && at(x, y) !== -99 || placed.some(p => Math.hypot(p[0] - x, p[1] - y) < 40) || at(x, y) === -99) continue;
    placed.push([x, y]); PROPS[world.floor](x, y, r, k++);
  }
  for (let y = -oy; y < vh - oy; y++) for (let x = -ox; x < vw - ox; x++) {
    const d = at(x, y), i = (y + oy) * vw + x + ox;
    if (d < -14) { if (at(x - 6, y - 8) > -14) G.px[i] = mul(G.px[i], .45); continue; }
    const g = at(Math.min(vw - ox - 1, x + 1), Math.min(vh - oy - 1, y + 1)) - at(Math.max(-ox, x - 1), Math.max(-oy, y - 1)); // >0: борт сверху-слева
    if (d >= 0) {
      const lamp = 1 - Math.hypot((x - W / 2) / 300, (y - H / 2) / 170);
      let c = ramp(felt.slice(1, 4), .15 + lamp * .85, x, y);
      if (hash(x, y) > .93) c = mul(c, 1.05);
      if (at(x - 3, y - 4) < 0) c = mul(c, .62);
      G.px[i] = c;
    } else if (d > -4) G.px[i] = d > -1.1 ? felt[0] : g > 0 ? felt[3] : felt[4];
    else if (d > -5) G.px[i] = INK;
    else if (d < -13) G.px[i] = INK;
    else { const o = -d - 5, gr = Math.sin((x * .9 + y * .35) * .22 + Math.sin((x - y) * .06) * 2) * .13; let t = .5 + gr; if (o < 1.3) t = g > 0 ? .25 : .95; else if (o > 6.6) t = g > 0 ? .95 : .1; G.px[i] = ramp(wood, t, x, y); }
  }
  // точки-ориентиры на бортах
  for (const s of T.segs) {
    const l = Math.hypot(s[2] - s[0], s[3] - s[1]); if (l < 60) continue;
    const m = Math.round(l / 50), ux = (s[2] - s[0]) / l, uy = (s[3] - s[1]) / l;
    for (let j = 1; j < m; j++) for (const q of [1, -1]) { const x = s[0] + ux * l * j / m - uy * 9 * q, y = s[1] + uy * l * j / m + ux * 9 * q, v = signedDist(T.segs, x, y); if (v < -8.5 && v > -9.5) G.disc(x, y, 1.6, () => CREAM); }
  }
  for (const z of T.zones) {
    const x0 = z.c ? z.c[0] - z.c[2] : z.r[0], y0 = z.c ? z.c[1] - z.c[2] : z.r[1], x1 = z.c ? z.c[0] + z.c[2] : z.r[0] + z.r[2], y1 = z.c ? z.c[1] + z.c[2] : z.r[1] + z.r[3];
    const sand = ['#a87a3c', '#cfa257', '#e8c57c', '#f7e2a8'].map(col);
    for (let y = y0 | 0; y < y1; y++) for (let x = x0 | 0; x < x1; x++) { const w = (hash(x >> 2, y >> 2) - .5) * 3; if (at(x, y) > .5 && inZone(z, x + .5 + w, y + .5 + w)) { const c = ramp(sand, .5 + Math.sin(y * .7 + Math.sin(x * .12) * 2) * .22 + (hash(x, y) - .5) * .3, x, y); G.set(x, y, at(x - 3, y - 4) < 0 ? mul(c, .65) : c); } }
  }
  for (const p of T.pockets) {
    if (p.g) continue;
    G.disc(p.x, p.y, 14, (a, b, d, x, y) => d > 13.2 ? INK : d > 11.4 ? ramp(wood, a + b < 0 ? .95 : .45, x, y) : a + b > 10 ? col('#2c1c22') : INK);
  }
  return G.px.slice();
}
function drawBumper(o, hot) {
  G.shadow(o.x + 3, o.y + 4, o.r + 1);
  G.disc(o.x, o.y, o.r + .5, (a, b, d) => d > o.r - .8 ? INK : d > o.r - 3.4 ? mul(CREAM, a + b < 0 ? 1 : .75) : d > o.r * .35 ? (hot ? WHITE : mul(SPOT, a + b < 0 ? 1.1 : .8)) : hot ? GOLD : CREAM);
}
function drawRock(o) {
  G.shadow(o.x + 3, o.y + 5, o.r);
  G.disc(o.x, o.y, o.r + .5, (a, b, d, x, y) => { const h = Math.hypot(a - 2, b + 2) < 2.4 || Math.hypot(a + 4, b - 2) < 2; return d > o.r - .5 ? INK : mul(col('#b6a58c'), (h ? .55 : 1) * (a + b < -3 ? 1.15 : a + b > 5 ? .5 : .82)); });
}
function drawPortal(q, t, c) {
  G.disc(q[0], q[1], 13, (a, b, d, x, y) => { const s = Math.sin(Math.atan2(b, a) * 3 + t * 6 - d * .7); return d > 11.5 ? INK : d > 9 ? mul(c, s > 0 ? 1.15 : .7) : s > .35 ? mul(c, .55) : INK; });
}
function drawHole(p, t) {
  const c = ['#1f1436', '#7a3a8a', '#f2744d', '#ffe0a0'].map(col);
  G.disc(p.x, p.y, p.g, (a, b, d, x, y) => { if (d < 11) return INK; const k = (d - 11) / (p.g - 11), s = Math.sin(Math.atan2(b, a) * 2 + t * 3 + 26 * Math.pow(k, .5)); const v = (1 - k) * 1.05 + s * .22; if (v + BAYER[(y & 3) * 4 + (x & 3)] * .5 < .5 && d > 14) return; return ramp(c, d < 14 ? 1 : v - .25, x, y); });
}
function drawBoost(z, t) {
  const [x0, y0, w, h] = z.r;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const u = (x - x0) * z.d[0] + (y - y0) * z.d[1], v = z.d[0] ? Math.abs((y - y0) % 20 - 10) : Math.abs((x - x0) % 20 - 10), m = ((u + v - t * 40) % 20 + 20) % 20;
    if (m < 5) G.set(x, y, mul(SPOT, m < 1.2 ? 1.2 : 1)); else if (x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1) G.set(x, y, mul(SPOT, .8));
  }
}
function drawCue(b, ang, pull, len = 165) {
  const c = Math.cos(ang), s = Math.sin(ang), P = [CREAM, col('#e8b468'), col('#c88a42'), col('#8a4f22')], D = col('#3a1420'), BL = col('#4aa3c8');
  for (const sh of [1, 0]) for (let i = 0; i < len * 1.4; i++) {
    const l = i / 1.4, w = 1.2 + l * .013;
    for (let j = -w; j <= w; j += .5) {
      const x = b.x - c * (pull + l) - s * j + (sh ? 5 : 0), y = b.y - s * (pull + l) + c * j + (sh ? 7 : 0);
      if (sh) { G.sh = G.sh || new Set(); const k = Math.floor(y + 500) * 2000 + Math.floor(x + 500); if (!G.sh.has(k)) { G.sh.add(k); G.dim(x, y, .6); } }
      else { const up = (c * j < 0) || (Math.abs(c) < .3 && -s * j < 0); G.set(x, y, mul(l < 2.5 ? BL : l < 8 ? CREAM : l < len * .6 ? (up ? P[1] : P[2]) : l < len * .63 || l > len * .95 ? CREAM : (l | 0) % 14 < 2 ? GOLD : D, up ? 1.08 : .85)); }
    }
  }
  G.sh && G.sh.clear();
}

// Заставка: большие шары катятся по сукну под лампой
function titleScene(t, w, h) {
  const felt = ['#4d0a1c', '#6e1024', '#94182c', '#b92a36', '#d94c48'].map(col), wall = ['#12090d', '#1c0d13', '#29131a', '#3a1c22'].map(col), wood = ['#2e130c', '#54230f', '#7d3a17', '#a85a26', '#d58a45'].map(col), hz0 = Math.floor(h * .43), lx = w / 2;
  if (!G.bgT || G.bgT.length !== w * h) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cone = Math.abs(x - lx) < 34 + (y - 20) * (w > h ? 1.15 : .72) && y > 20; let c;
      if (y < hz0) { const r = y >> 3, e = y % 8 === 0 || (x + (r & 1) * 9) % 18 === 0; c = ramp(wall, (e ? 0 : .3 + hash(Math.floor((x + (r & 1) * 9) / 18), r) * .3) + (cone ? .28 : 0), x, y); }
      else if (y < hz0 + 11) c = ramp(wood, y === hz0 ? 1 : y > hz0 + 9 ? 0 : .5 + Math.sin(x * .13) * .12 + (cone ? .2 : -.1), x, y);
      else if (y < hz0 + 16) c = cone ? felt[4] : felt[2];
      else { const d = Math.hypot((x - lx) / (w * .62), (y - h * .7) / (h * .42)); c = ramp(felt, .85 - d * .62, x, y); }
      G.px[y * w + x] = c;
    }
    for (let y = 0; y < 26; y++) for (let x = 0; x < w; x++) { const q = Math.abs(x - lx), e = 10 + (y - 8) * 2; if (y < 9 && q < 1.5) G.px[y * w + x] = GOLD; else if (y >= 8 && q < e) G.px[y * w + x] = y > 22 ? GOLD : ramp(['#0e3b34', '#1a6b58', '#3aa582'].map(col), .55 - (x - lx) / 70 - (y - 8) / 60, x, y); else if (y === 25 && q < 30) G.px[y * w + x] = WHITE; }
    G.bgT = G.px.slice();
  } else G.px.set(G.bgT);
  if (!G.tb) G.tb = [[8, 0, .62, 30, 13], [3, .3, .69, 33, -10], [11, .62, .73, 36, 16], [0, .82, .80, 40, -14], [9, .45, .86, 42, 11]].map(a => ({ id: a[0], u: a[1], v: a[2], r: a[3], s: a[4], M: [.35, .1, .93, .94, 0, -.35, 0, 1, 0], x: null }));
  const dt = Math.min(.05, t - (G.tt || t)); G.tt = t;
  for (const b of G.tb) {
    const r = b.r * (w > h ? 1 : .8), span = w + r * 4; if (b.x === null) b.x = b.u * w;
    b.x += b.s * dt; spinM(b.M, b.s * dt, 0, r);
    if (b.x > w + r * 1.8) b.x -= span; if (b.x < -r * 1.8) b.x += span;
    const y = b.v * h + (w > h ? 0 : -14), sx = b.x + (b.x - lx) * .06;
    for (let j = -r * .3; j < r * .3; j++) for (let i = -r * 1.05; i < r * 1.05; i++) if ((i / r / 1.05) ** 2 + (j / r / .3) ** 2 < 1) G.dim(sx + i, y + r * .88 + j, .5);
    G.ball(b.x, y, r, b.id, b.M);
  }
}
