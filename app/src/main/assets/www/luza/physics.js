// Физика бильярда: качение, скольжение, винт, борта любой формы, лузы, порталы.
const W = 480, H = 270, R = 7, CAP = 11, DT = 1 / 300;
const ROLL = 115, SLIDE = 720, VMAX = 1100, CALM = 14;

function segDist(x, y, s) {
  const dx = s[2] - s[0], dy = s[3] - s[1];
  let t = ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = x - s[0] - dx * t, py = y - s[1] - dy * t;
  return [Math.sqrt(px * px + py * py), px, py];
}
// Расстояние до борта: внутри стола положительное, снаружи отрицательное
function signedDist(segs, x, y) {
  let m = 1e9, inside = false;
  for (const s of segs) {
    const d = segDist(x, y, s)[0];
    if (d < m) m = d;
    if ((s[1] > y) !== (s[3] > y) && x < (s[2] - s[0]) * (y - s[1]) / (s[3] - s[1]) + s[0]) inside = !inside;
  }
  return inside ? m : -m;
}
function buildTable(lv) {
  const segs = [];
  for (const p of lv.p) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; segs.push([a[0], a[1], b[0], b[1]]); });
  const pockets = lv.k.map(([x, y, g]) => {
    // сдвигаем лузу от борта внутрь, чтобы шар до неё доставал
    for (let n = 0; n < 60 && signedDist(segs, x, y) < 4.5; n++) {
      let best = -1e9, bx = x, by = y;
      for (let a = 0; a < 32; a++) {
        const nx = x + Math.cos(a * Math.PI / 16), ny = y + Math.sin(a * Math.PI / 16);
        const d = signedDist(segs, nx, ny);
        if (d > best) { best = d; bx = nx; by = ny; }
      }
      x = bx; y = by;
    }
    return { x, y, g: g || 0 };
  });
  return { lv, segs, pockets, fr: lv.fr || 1, zones: lv.z || [], bumpers: lv.bm || [], portals: lv.pt || [], movers: lv.mv || [], boosts: lv.bo || [] };
}
function newBall(x, y, id) {
  return { x, y, x0: x, y0: y, vx: 0, vy: 0, wx: 0, wy: 0, s: 0, id, on: true, port: null, rails: 0 };
}
function newState(T) {
  return { t: 0, run: 0, balls: [newBall(...T.lv.cue, 0), ...T.lv.b.map((b, i) => newBall(b[0], b[1], b[2] || (i < 7 ? i + 1 : i + 2)))] };
}
function moverPos(m, t) {
  const a = t * 6.2832 / m.per + (m.ph || 0);
  return { x: m.x + m.ax * Math.cos(a), y: m.y + m.ay * Math.sin(a), vx: -m.ax * Math.sin(a) * 6.2832 / m.per, vy: m.ay * Math.cos(a) * 6.2832 / m.per, r: m.r };
}
function inZone(z, x, y) {
  return z.c ? (x - z.c[0]) ** 2 + (y - z.c[1]) ** 2 < z.c[2] ** 2 : x > z.r[0] && y > z.r[1] && x < z.r[0] + z.r[2] && y < z.r[1] + z.r[3];
}
function strike(S, ang, pow, sx, sy) {
  const b = S.balls[0], v = 50 + 900 * Math.pow(pow, 1.4);
  b.vx = Math.cos(ang) * v; b.vy = Math.sin(ang) * v;
  b.wx = b.vx * sy * 1.05; b.wy = b.vy * sy * 1.05;
  b.s = sx * v * 0.45;
  S.run = 0;
  for (const q of S.balls) q.rails = 0;
}
// Один шаг. ev(тип, шар, сила, доп) — события для звука и правил. Возвращает true, пока что-то движется.
function step(T, S, ev) {
  const B = S.balls, dt = DT, calm = S.run > CALM;
  let moving = false;
  S.t += dt; S.run += dt;
  const mv = T.movers.map(m => moverPos(m, S.t));
  for (const b of B) {
    if (!b.on) continue;
    let f = T.fr;
    for (const z of T.zones) if (inZone(z, b.x, b.y)) f = 5;
    if (S.run > 20) f *= 4;
    const ux = b.vx - b.wx, uy = b.vy - b.wy, u = Math.sqrt(ux * ux + uy * uy);
    if (u > 1) {
      const dv = Math.min(SLIDE * f * dt, u * 2 / 7), kx = ux / u * dv, ky = uy / u * dv;
      b.vx -= kx; b.vy -= ky; b.wx += kx * 2.5; b.wy += ky * 2.5;
    }
    const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (v > 0) {
      const k = Math.max(0, v - ROLL * f * dt) / v * (v > VMAX ? VMAX / v : 1);
      b.vx *= k; b.vy *= k;
      if (u <= 1) { b.wx = b.vx; b.wy = b.vy; }
    }
    let pushed = false;
    if (!calm) {
      for (const z of T.boosts) if (inZone(z, b.x, b.y)) { b.vx += z.d[0] * 520 * dt; b.vy += z.d[1] * 520 * dt; pushed = true; }
      for (const p of T.pockets) if (p.g) {
        const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
        if (d < p.g) { const a = (190 + 420 * (1 - d / p.g)) * dt / d; b.vx += dx * a; b.vy += dy * a; pushed = true; }
      }
    }
    b.s *= 1 - 0.7 * dt;
    if (v < 4 && u < 4 && !pushed) { b.vx = b.vy = b.wx = b.wy = b.s = 0; } else moving = true;
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const p of T.pockets) {
      if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < CAP * CAP) { b.on = false; b.pk = p; ev && ev('pot', b, v); break; }
    }
    if (!b.on) continue;
    if (b.port && (b.x - b.port[0]) ** 2 + (b.y - b.port[1]) ** 2 > 300) b.port = null;
    if (!b.port) for (const p of T.portals) for (let e = 0; e < 2; e++) {
      const A = p[e], Z = p[1 - e];
      if (!b.port && (b.x - A[0]) ** 2 + (b.y - A[1]) ** 2 < 90) {
        b.x = Z[0]; b.y = Z[1]; b.port = Z;
        const q = Math.hypot(b.vx, b.vy) || 1; if (q < 90) { b.vx *= 90 / q; b.vy *= 90 / q; }
        ev && ev('port', b, v, A);
      }
    }
    for (const s of T.segs) {
      if (b.x + R < s[0] && b.x + R < s[2] || b.x - R > s[0] && b.x - R > s[2] || b.y + R < s[1] && b.y + R < s[3] || b.y - R > s[1] && b.y - R > s[3]) continue;
      const [d, px, py] = segDist(b.x, b.y, s);
      if (d >= R || d === 0) continue;
      const nx = px / d, ny = py / d, vn = b.vx * nx + b.vy * ny;
      b.x += nx * (R - d); b.y += ny * (R - d);
      if (vn >= 0) continue;
      const tx = -ny, ty = nx;
      b.vx -= 1.82 * vn * nx; b.vy -= 1.82 * vn * ny;
      b.vx += tx * b.s * 0.5; b.vy += ty * b.s * 0.5; b.s *= 0.5;
      const wn = b.wx * nx + b.wy * ny; b.wx -= 1.6 * wn * nx; b.wy -= 1.6 * wn * ny;
      b.rails++;
      ev && vn < -12 && ev('rail', b, -vn);
    }
    const round = (o, bounce, e, type) => {
      const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, m = R + o.r;
      if (d >= m) return;
      const nx = dx / d, ny = dy / d, vn = (b.vx - (o.vx || 0)) * nx + (b.vy - (o.vy || 0)) * ny;
      b.x += nx * (m - d); b.y += ny * (m - d);
      if (vn >= 0) return;
      b.vx -= (1 + e) * vn * nx - bounce * nx; b.vy -= (1 + e) * vn * ny - bounce * ny;
      moving = true;
      ev && ev(type, b, -vn, o);
    };
    for (const o of T.bumpers) round(o, 170, 0.85, 'bump');
    for (const o of mv) round(o, 0, 0.9, 'rock');
  }
  for (let i = 0; i < B.length; i++) {
    const a = B[i]; if (!a.on) continue;
    for (let j = i + 1; j < B.length; j++) {
      const b = B[j]; if (!b.on) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 >= 4 * R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (2 * R - d) / 2;
      a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
      const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (vn <= 0) continue;
      const k = vn * 0.975;
      a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny;
      moving = true;
      ev && ev('hit', a, vn, b);
    }
  }
  if (!moving) for (const b of B) b.vx = b.vy = b.wx = b.wy = b.s = 0;
  return moving;
}
// Луч прицела: куда долетит биток и что заденет первым
function trace(T, S, ang) {
  const c = S.balls[0], dx = Math.cos(ang), dy = Math.sin(ang);
  let x = c.x, y = c.y, len = 0;
  const mv = T.movers.map(m => moverPos(m, S.t));
  for (let n = 0; n < 300 && len < 700; n++) {
    let m = 1e9, hit = null;
    for (const s of T.segs) {
      const [d, px, py] = segDist(x, y, s);
      if (dx * px + dy * py < 0 && d - R < m) { m = d - R; hit = { k: 'wall', nx: px / d, ny: py / d }; }
    }
    for (const b of S.balls) if (b.id && b.on) {
      const ex = b.x - x, ey = b.y - y, d = Math.hypot(ex, ey);
      if (ex * dx + ey * dy > 0 && d - 2 * R < m) { m = d - 2 * R; hit = { k: 'ball', b, nx: ex / d, ny: ey / d }; }
    }
    for (const o of T.bumpers.concat(mv)) {
      const ex = o.x - x, ey = o.y - y, d = Math.hypot(ex, ey);
      if (ex * dx + ey * dy > 0 && d - R - o.r < m) { m = d - R - o.r; hit = { k: 'round', nx: -ex / d, ny: -ey / d }; }
    }
    for (const p of T.pockets) { const d = Math.hypot(p.x - x, p.y - y) - CAP; if (d < m && (p.x - x) * dx + (p.y - y) * dy > 0) { m = d; hit = { k: 'pocket', p }; } }
    for (const q of T.portals.flat()) { const d = Math.hypot(q[0] - x, q[1] - y) - 9.4; if (d < m && c.port !== q && (q[0] - x) * dx + (q[1] - y) * dy > 0) { m = d; hit = { k: 'port' }; } }
    if (m < 0.3) return { x, y, len, ...hit };
    const s = Math.max(0.25, m); x += dx * s; y += dy * s; len += s;
  }
  return { x, y, len, k: 'none' };
}
