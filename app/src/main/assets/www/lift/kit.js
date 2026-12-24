// Герои книги в пикселях. Рисуем фигурами в 4 раза крупнее и сжимаем по самому частому цвету: контуры остаются чёткими.
const INK = '#3a2430', SS = 4;
let SK = 1; // масштаб рисования
function spr(w, h, f) {
  const sk = SK; w = Math.ceil(w * sk); h = Math.ceil(h * sk);
  const a = document.createElement('canvas'); a.width = w * SS; a.height = h * SS;
  const c = a.getContext('2d', { willReadFrequently: true }); c.scale(SS * sk, SS * sk); c.lineCap = c.lineJoin = 'round'; f(pen(c), c);
  const d = c.getImageData(0, 0, a.width, a.height).data, o = document.createElement('canvas'); o.width = w; o.height = h;
  const x = o.getContext('2d'), im = x.createImageData(w, h), W4 = w * SS * 4;
  const inkN = 0x3a2430, k = new Int32Array(16), n = new Int32Array(16);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let m = 0, op = 0, ink = 0;
    for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) {
      const q = (j * SS + v) * W4 + (i * SS + u) * 4; if (d[q + 3] < 130) continue; op++;
      const col = d[q] << 16 | d[q + 1] << 8 | d[q + 2]; if (col === inkN) ink++;
      let t = 0; while (t < m && k[t] !== col) t++; if (t === m) { k[m] = col; n[m++] = 0; } n[t]++;
    }
    if (op < 7) continue;
    let b = 0; for (let t = 1; t < m; t++) if (n[t] > n[b]) b = t;
    const col = ink >= 6 ? inkN : k[b], q = (j * w + i) * 4; im.data[q] = col >> 16; im.data[q + 1] = col >> 8 & 255; im.data[q + 2] = col & 255; im.data[q + 3] = 255;
  }
  x.putImageData(im, 0, 0); return o;
}
function pen(c) {
  const fin = (p, fill, lw, ink) => { if (fill) { c.fillStyle = fill; c.fill(p); } if (lw) { c.lineWidth = lw; c.strokeStyle = ink || INK; c.stroke(p); } };
  const P = {
    c,
    e(x, y, rx, ry, fill, lw = 1.4, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); fin(p, fill, lw); },
    p(s, fill, lw = 1.4, ink) { fin(new Path2D(s), fill, lw, ink); },
    l(s, col = INK, lw = 1.5) { fin(new Path2D(s), null, lw, col); },
    in(s, f) { c.save(); c.clip(new Path2D(s)); f(); c.restore(); },
    r(x, y, w, h, fill, lw = 1.4) { const p = new Path2D(); p.rect(x, y, w, h); fin(p, fill, lw); },
    eyes(x, y, d, t, s = 1) {
      for (const q of [-1, 1]) {
        const u = x + q * d;
        if (t === '^') P.l(`M${u - 2.4 * s} ${y + 1} Q${u} ${y - 2.6 * s} ${u + 2.4 * s} ${y + 1}`, INK, 1.3);
        else if (t === '-') P.l(`M${u - 2.2 * s} ${y} Q${u} ${y + 1.6 * s} ${u + 2.2 * s} ${y}`, INK, 1.3);
        else { P.e(u, y, 2.7 * s, 2.9 * s, '#fffaf0', 1.2); P.e(u + .6, y + .2, 1.1 * s, 1.3 * s, INK, 0); if (t === '>') P.l(`M${u - q * 3.4 * s} ${y - 2.2 * s} L${u + q * 3 * s} ${y - 4 * s}`.replace(/^/, ''), INK, 1.6); if (t === 'l') P.l(`M${u - 3 * s} ${y - 1.4 * s} L${u + 3 * s} ${y - 1.4 * s} M${u + q * 3 * s} ${y - 1.4 * s} l${q * 1.6} -1.6`, INK, 1.3); }
      }
    },
    cheeks(x, y, d, col = '#f2a08a') { P.e(x - d, y, 1.9, 1.2, col, 0); P.e(x + d, y, 1.9, 1.2, col, 0); },
    legs(x, y, d, h, ph = 0, shoe = '#33222f') { // ph: фаза шага
      const a = Math.sin(ph) * 5, b = -a, ya = Math.max(0, Math.cos(ph)) * (ph ? 3 : 0), yb = Math.max(0, -Math.cos(ph)) * (ph ? 3 : 0);
      P.l(`M${x - d} ${y} L${x - d + b} ${y + h - 1.5 - yb}`); P.l(`M${x + d} ${y} L${x + d + a} ${y + h - 1.5 - ya}`);
      P.e(x - d + b + 1.2, y + h - 1.4 - yb, 3.2, 1.7, shoe, 1); P.e(x + d + a + 1.2, y + h - 1.4 - ya, 3.2, 1.7, shoe, 1);
    },
    arm(x, y, x2, y2, col = '#fffaf0') { P.l(`M${x} ${y} Q${(x + x2) / 2 + (x2 > x ? 1 : -1)} ${(y + y2) / 2 + 2} ${x2} ${y2}`); P.e(x2, y2, 2.4, 2.4, col, 1.2); },
  };
  return P;
}
const flipC = s => { if (s.fl) return s.fl; const o = document.createElement('canvas'); o.width = s.width; o.height = s.height; const c = o.getContext('2d'); c.scale(-1, 1); c.drawImage(s, -s.width, 0); return s.fl = o; };
const cache = {};
const memo = (k, f) => cache[k + '|' + SK] || (cache[k + '|' + SK] = f());
const at = (k, f) => { const o = SK; SK = k; const s = f(); SK = o; return s; };

