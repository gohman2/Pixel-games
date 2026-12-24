// Фоны-задники в красках книги и земля, нарисованная попиксельно
const hsh = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
const VH = 270, TW = 512;
function paper(cols, grad = .5) { // акварельная бумага с дизерингом, повторяется по горизонтали
  const c = document.createElement('canvas'); c.width = TW; c.height = VH; const x = c.getContext('2d'), im = x.createImageData(TW, VH), C = cols.map(rgb), k = 2 * Math.PI / TW;
  for (let j = 0; j < VH; j++) for (let i = 0; i < TW; i++) {
    const n = Math.sin(i * k * 3 + Math.sin(j * .03) * 2) * .5 + Math.sin(i * k * 7 + j * .045) * .35 + Math.sin(i * k * 5 - j * .07 + 2) * .3;
    let t = j / VH * (C.length - 1) * (1 - grad) + grad * (C.length - 1) * .5 + n * .55 + BAY[(j & 3) * 4 + (i & 3)] * .8; t = Math.max(0, Math.min(C.length - 1, Math.round(t)));
    const q = (j * TW + i) * 4; im.data[q] = C[t][0]; im.data[q + 1] = C[t][1]; im.data[q + 2] = C[t][2]; im.data[q + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
const lay = f => spr(TW, VH, (P, c) => { for (const o of [-TW, 0, TW]) { c.save(); c.translate(o, 0); f(P, c); c.restore(); } });
const hill = (y, a, n, ph) => { let s = `M0 ${VH}`; for (let x = 0; x <= TW; x += 8) s += `L${x} ${y + a * Math.sin(x / TW * 6.2832 * n + ph) + a * .4 * Math.sin(x / TW * 6.2832 * (n * 2 + 1) + ph * 2)}`; return s + `L${TW} ${VH}Z`; };
const fence = (P, y, a = '#ecd3a0', b = '#c79a62') => { P.r(0, y + 12, TW, 4, b, 0); P.r(0, y + 27, TW, 4, b, 0); for (let x = 3; x < TW; x += 21.33) P.p(`M${x} ${y + 44} L${x} ${y + 6} L${x + 6.5} ${y} L${x + 13} ${y + 6} L${x + 13} ${y + 44}Z`, a, 1.3); };
const cloudP = (P, x, y, s, col = '#fbf8f0', ln = '#b9b4b8') => P.p(`M${x} ${y} c${-9 * s} 0 ${-9 * s} ${-10 * s} 0 ${-10 * s} c${2 * s} ${-10 * s} ${16 * s} ${-12 * s} ${19 * s} ${-3 * s} c${8 * s} ${-5 * s} ${16 * s} ${1 * s} ${13 * s} ${6 * s} c${7 * s} 0 ${7 * s} ${7 * s} 0 ${7 * s}Z`, col, 1.2, ln);
const bush = (P, x, y, s, col, ln) => { P.p(`M${x} ${y} c${-8 * s} ${-2 * s} ${-6 * s} ${-14 * s} ${4 * s} ${-13 * s} c${2 * s} ${-10 * s} ${18 * s} ${-10 * s} ${20 * s} ${-1 * s} c${11 * s} ${-3 * s} ${14 * s} ${12 * s} ${5 * s} ${14 * s}Z`, col, 1.3, ln); };
const tree = (P, x, y, s, bare, col = '#7a5038') => { P.l(`M${x} ${y} L${x} ${y - 40 * s} M${x} ${y - 20 * s} L${x - 14 * s} ${y - 38 * s} M${x} ${y - 28 * s} L${x + 13 * s} ${y - 46 * s} M${x} ${y - 38 * s} L${x - 5 * s} ${y - 54 * s}`, INK, 4 * s + 1.6); P.l(`M${x} ${y} L${x} ${y - 40 * s} M${x} ${y - 20 * s} L${x - 14 * s} ${y - 38 * s} M${x} ${y - 28 * s} L${x + 13 * s} ${y - 46 * s} M${x} ${y - 38 * s} L${x - 5 * s} ${y - 54 * s}`, col, 4 * s - .6); };
const house = (P, x, y, w, col, roof, snow) => { P.r(x, y - w * .7, w, w * .7, col, 1.4); P.p(`M${x - 9} ${y - w * .68} L${x + w / 2} ${y - w * 1.2} L${x + w + 9} ${y - w * .68}Z`, roof, 1.4); if (snow) P.p(`M${x - 9} ${y - w * .68} L${x + w / 2} ${y - w * 1.2} L${x + w + 9} ${y - w * .68} L${x + w - 2} ${y - w * .72} L${x + w / 2} ${y - w * 1.06} L${x + 2} ${y - w * .72}Z`, '#fbfcfa', 1.1); P.r(x + w * .32, y - w * .5, w * .34, w * .28, '#ffd978', 1.3); P.l(`M${x + w * .49} ${y - w * .5} v${w * .28} M${x + w * .32} ${y - w * .36} h${w * .34}`, INK, 1.2); };

const THEMES = {
  garden: () => ({ sky: paper(['#e6dac4', '#efe5d0', '#f7f0df', '#fdf8ea']), sun: [.78, 34], L: [
    [lay(P => { cloudP(P, 60, 58, 1); cloudP(P, 250, 40, 1.4); cloudP(P, 420, 76, .9); }), .08],
    [lay(P => { P.p(hill(172, 14, 2, 1), '#d3e2ae', 1.1, '#a8bd84'); house(P, 330, 176, 46, '#eec493', '#c8674a'); bush(P, 120, 178, 1, '#b4d08c', '#8aa868'); }), .22],
    [lay(P => { P.p(hill(196, 7, 2, 3), '#b9d68f', 1.1, '#8fae6a'); fence(P, 160); for (const [x, s] of [[40, 1.1], [205, .8], [300, 1.3], [455, 1]]) bush(P, x, 214, s, '#8dbb5e', '#5b8040'); P.p(hill(210, 4, 3, 0), '#a3c876', 1.1, '#7fa35c'); }), .5]] }),
  kitchen: () => ({ sky: paper(['#e2cda8', '#ecdab8', '#f3e6ca', '#f8efda'], .8), L: [
    [lay(P => { for (let y = 122; y < 270; y += 24) for (let x = 0; x < TW; x += 25.6) P.r(x, y, 25.6, 24, (x / 25.6 + y / 24 | 0) % 7 === 2 ? '#cfe0dc' : '#f7efdd', .9); P.r(0, 116, TW, 7, '#a8713f', 1.3); }), .25],
    [lay(P => { // окно, полки, сковородки
      P.r(40, 26, 92, 78, '#bfe0ee', 0); P.e(104, 46, 9, 9, '#f9ce55', 0); P.p('M40 104 L40 88 Q70 74 132 92 L132 104Z', '#a3c876', 0); P.r(40, 26, 92, 78, null, 3.4); P.l('M86 26 V104 M40 64 H132', INK, 2.2); P.p('M34 20 H62 Q60 66 34 100Z', '#dc4038'); P.p('M138 20 H110 Q112 66 138 100Z', '#dc4038'); P.l('M28 20 H144', '#8e6536', 3.4);
      P.r(180, 62, 150, 6, '#a8713f'); for (const [x, w, h, c] of [[190, 18, 26, '#dc6a5a'], [214, 14, 20, '#f0b93a'], [236, 20, 30, '#8cc0c8'], [264, 16, 24, '#a673b0'], [288, 26, 18, '#fffaf0']]) { P.r(x, 62 - h, w, h, c); P.r(x + 1, 58 - h, w - 2, 5, '#c79a62', 1.1); }
      P.l('M360 24 H480', '#6a4a34', 3); for (const [x, r] of [[380, 15], [420, 19], [462, 13]]) { P.l(`M${x} 24 V${44}`, INK, 3); P.e(x, 44 + r, r, r, '#5b5866'); P.e(x, 44 + r, r - 4.5, r - 4.5, '#787486', 0); }
    }), .4],
    [lay(P => { P.p('M30 270 V196 Q30 176 60 176 H92 Q120 176 120 196 V270Z', '#dfe8ea', 1.3, '#a8b6bc'); P.l('M118 204 Q142 204 140 222 Q138 238 118 238', '#a8b6bc', 5); P.e(75, 174, 9, 4, '#a8b6bc', 0); P.p('M260 270 V210 H330 V270Z', '#e8c9a0', 1.3, '#b98f60'); P.l('M268 216 h54 M268 226 h54', '#cfa56e', 2); P.p('M400 270 L406 190 H450 L456 270Z', '#cde2d2', 1.3, '#96b4a0'); }), .62]] }),
  fridge: () => ({ sky: paper(['#8fb4cc', '#a9cadc', '#c2dce8', '#d9ecf2'], .8), dark: .1, L: [
    [lay(P => { for (const y of [70, 150]) { P.r(0, y, TW, 5, '#e8f4f8', 1.1); for (let x = 8; x < TW; x += 18.3) P.p(`M${x} ${y + 5} l3 ${6 + (x * 7 % 9)} l3 ${-6 - (x * 7 % 9)}Z`, '#f3fafc', .9); }
      for (const [x, w, h, c, y] of [[30, 22, 36, '#fbfcfa', 70], [66, 30, 22, '#dc6a5a', 70], [150, 20, 42, '#74b854', 70], [230, 40, 20, '#f2d38a', 70], [330, 24, 34, '#5d9ad0', 70], [420, 34, 26, '#e88a7c', 70], [90, 26, 40, '#f0b93a', 150], [180, 44, 24, '#fbfcfa', 150], [290, 22, 44, '#a673b0', 150], [380, 36, 30, '#8cc0c8', 150]]) { P.r(x, y - h, w, h, c); P.r(x + 1, y - h - 4, w - 2, 5, '#c3d6e2', 1.1); P.r(x + 2, y - h * .65, w - 4, h * .3, '#fffaf0', 0); } }), .35]] }),
  fair: () => ({ sky: paper(['#ead8b6', '#f1e2c4', '#f8ecd2', '#fdf5e2']), sun: [.7, 28], L: [
    [lay(P => { cloudP(P, 90, 46, 1.1); cloudP(P, 350, 60, 1.3); P.e(210, 110, 62, 62, null, 3.4); P.e(210, 110, 56, 56, null, 1.2); for (let i = 0; i < 8; i++) { const a = i * .7854 + .2, x = 210 + 59 * Math.cos(a), y = 110 + 59 * Math.sin(a); P.l(`M210 110 L${x} ${y}`, '#c79a62', 1.6); P.p(`M${x - 8} ${y} h16 l-2 12 h-12Z`, ['#dc4038', '#f0b93a', '#5d9ad0', '#74b854'][i % 4], 1.2); } P.l('M210 110 L180 200 M210 110 L240 200', INK, 4); P.p(hill(190, 8, 2, 1), '#d9d29a', 1.1, '#b5ab70'); }), .18],
    [lay(P => { let s = 'M0 40'; for (let x = 0; x < TW; x += 128) s += ` q64 30 128 0`; P.l(s, INK, 1.4); for (let i = 0; i < 20; i++) { const x = i * 25.6 + 6, u = (x % 128) / 128, y = 40 + 60 * u * (1 - u); P.p(`M${x} ${y} l12 1 l-6 13Z`, ['#dc4038', '#f0b93a', '#5d9ad0', '#74b854', '#a673b0'][i % 5], 1.1); }
      [[16, '#dc4038', 0], [186, '#5d9ad0', 1], [356, '#74b854', 2]].forEach(([x, c, k]) => { P.r(x + 6, 136, 128, 90, '#e8c690'); P.r(x + 6, 172, 128, 60, '#c89a5c'); P.l(`M${x + 6} 186 h128 M${x + 6} 202 h128`, '#a87840', 1.3); for (let i = 0; i < 7; i++) P.p(`M${x + i * 20} 112 h20 v18 q-10 10 -20 0Z`, i & 1 ? '#fffaf0' : c, 1.2);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 2 - (i === 0 || i === 4 ? 1 : 0); j++) P.e(x + 26 + i * 22, 164 - j * 12, 8, 8, [['#dc4038', '#8cc84a'], ['#4f9a44', '#74b854'], ['#ee8a32', '#f0b93a']][k][(i + j) & 1], 1.3); }); }), .5]] }),
  winter: () => ({ sky: paper(['#aebccb', '#c2cedb', '#d5dfe8', '#e8eef2']), snow: 1, L: [
    [lay(P => { P.e(400, 50, 13, 13, '#f7e7b8', 0); P.p(hill(168, 16, 2, .5), '#e1eaf0', 1.1, '#b5c6d3'); for (const x of [40, 130, 470]) P.p(`M${x} 172 l-12 0 l8 -14 l-5 0 l9 -18 l9 18 l-5 0 l8 14Z`, '#9db4b8', 1.1, '#7c969c'); }), .2],
    [lay(P => { P.p(hill(194, 9, 2, 2.4), '#eef4f6', 1.1, '#bccdd8'); tree(P, 90, 206, 1.1, 1); tree(P, 300, 208, .9, 1); house(P, 380, 208, 74, '#cf7440', '#8a4a34', 1); fence(P, 176, '#dfc79c', '#b8925e'); P.p(hill(212, 5, 3, 1), '#f8fafa', 1.1, '#c9d8e0'); }), .5]] }),
  sea: () => ({ sky: paper(['#e6dac4', '#efe5d0', '#f4eedd', '#fbf6e8']), sun: [.8, 26], L: [
    [lay(P => { cloudP(P, 40, 60, 1.3); cloudP(P, 210, 38, 1); cloudP(P, 390, 66, 1.5); }), .1],
    [lay(P => { P.p(hill(150, 10, 2, 1), '#cfe0a8', 1.1, '#a8bd84'); fence(P, 138); for (let x = 10; x < TW; x += 27) P.p(`M${x} 196 q${-6 + x % 11} -26 2 -${36 + x % 17} q4 20 6 ${36 + x % 17}Z`, x % 2 ? '#8dbb5e' : '#74a84c', 1.1, '#5b8040'); P.p('M150 192 q-34 -30 -6 -52 q36 -8 44 24 q-14 26 -38 28Z', '#74b854', 1.3, '#4a7a34'); P.l('M152 190 q-6 -30 6 -44', '#4a7a34', 1.4); }), .35]] }),
  dusk: () => ({ sky: paper(['#4a3a68', '#6d4a7a', '#a8627c', '#dc8a72', '#f2b87c'], .1), flies: 1, L: [
    [lay(P => { P.e(420, 52, 15, 15, '#fbeec0', 0); P.e(426, 48, 12, 12, '#4a3a68', 0); for (let i = 0; i < 26; i++) P.r(i * 61 % TW, 8 + i * 37 % 80, 1, 1, '#fbeec0', 0); cloudP(P, 90, 92, 1.3, '#c4788a', '#8a5470'); cloudP(P, 290, 74, 1, '#b06a88', '#7c4a70'); }), .06],
    [lay(P => { P.p(hill(172, 14, 2, 1), '#6d5a78', 1.1, '#54406a'); house(P, 240, 176, 46, '#8a5a6a', '#5a3a5a'); }), .22],
    [lay(P => { P.p(hill(196, 7, 2, 3), '#4f6a58', 1.1, '#3a4a4c'); fence(P, 160, '#a8866e', '#7c5c58'); for (const [x, s] of [[40, 1.1], [205, .8], [300, 1.3], [455, 1]]) bush(P, x, 214, s, '#3f6a4c', '#2c4038'); let s = 'M0 150'; for (let x = 0; x < TW; x += 128) s += ` q64 26 128 0`; P.l(s, INK, 1.2); for (let i = 0; i < 20; i++) { const x = i * 25.6 + 10, u = (x % 128) / 128; P.e(x, 153 + 52 * u * (1 - u), 3, 3.6, ['#ffd65a', '#f29a5a', '#8cd8a4'][i % 3], .9); } P.p(hill(210, 4, 3, 0), '#46704e', 1.1, '#34503e'); }), .5]] }),
};
const STY = { // [верх..., почва..., тип]
  garden: { top: ['#c4e08c', '#8dc05a', '#649a40'], body: ['#a8714a', '#925d3c', '#7c4c32'], k: 'soil' },
  table: { top: ['#e8bc80', '#d0995a', '#a87240'], body: ['#b98048', '#a56e3c', '#8e5c32'], k: 'wood' },
  ice: { top: ['#ffffff', '#dff2f8', '#a9d2e4'], body: ['#9cc4d8', '#86b2ca', '#729eb8'], k: 'ice' },
  sand: { top: ['#f6e0a8', '#e2c382', '#c4a062'], body: ['#d0ad70', '#be9a5e', '#a9854e'], k: 'soil' },
  snow: { top: ['#ffffff', '#f2f8fa', '#cfe0ea'], body: ['#b0c6d6', '#94aec2', '#7c98ae'], k: 'soil' },
  dusk: { top: ['#a4c47c', '#5f9a5c', '#3f7450'], body: ['#74506a', '#624260', '#513654'], k: 'soil' },
};
for (const k in STY) { STY[k].T = STY[k].top.map(rgb); STY[k].B = STY[k].body.map(rgb); }
const CY0 = -20, CHH = 380, NONE = 9999;
function chunk(lv, n) { // кусок земли шириной 256
  const c = document.createElement('canvas'); c.width = 256; c.height = CHH; const g = c.getContext('2d'), im = g.createImageData(256, CHH), D = im.data, ik = rgb(INK), at = x => x < 0 ? lv.H[0] : x >= lv.W ? lv.H[lv.W - 1] : lv.H[x];
  for (let i = 0; i < 256; i++) {
    const x = n * 256 + i, y0 = at(x); if (y0 === NONE) { let e = x; while (e > 0 && at(e) === NONE) e--; const yt = at(e) + 10; for (let y = Math.max(yt, CY0); y < CY0 + CHH; y++) { const k = ((y - CY0) * 256 + i) * 4, a = Math.min(.8, (y - yt) / 90) + BAY[(y & 3) * 4 + (x & 3)] * .25; D[k] = 42; D[k + 1] = 22; D[k + 2] = 48; D[k + 3] = Math.max(0, Math.round(a * 5) / 5 * 235); } continue; } const S = STY[lv.styleAt(x)], l = Math.max(at(x - 1), at(x - 2)), r = Math.max(at(x + 1), at(x + 2)), l1 = at(x - 1), r1 = at(x + 1), blade = 5 + (hsh(x >> 1, 7) * 4 | 0);
    for (let y = Math.max(y0, CY0); y < CY0 + CHH; y++) {
      const d = y - y0; let q;
      if (d < 1.5 || l1 > y || r1 > y || (l > y && d < 2)) q = ik;
      else if (S.k === 'wood' ? d < 7 : d < blade + 3) q = S.T[d < 3 ? 0 : d < (S.k === 'wood' ? 5 : blade) ? 1 : 2];
      else if (S.k === 'wood') { if (d < 8.5) q = ik; else { const pl = Math.floor((d - 9) / 17), e = (d - 9) % 17; const t = Math.sin(x * .05 + Math.sin(pl * 9 + y * .5) * 1.6) * .5 + hsh(x >> 3, y) * .5; q = e < 1 ? S.B[2] : S.B[t > .35 ? 0 : t > -.2 ? 1 : 2]; } }
      else if (S.k === 'ice') { const t = ((x + y * 2) % 46 + 46) % 46; q = t < 4 ? S.T[1] : S.B[Math.min(2, d / 34 + BAY[(y & 3) * 4 + (x & 3)] + .3 | 0)]; }
      else { const t = Math.sin(x * .06 + y * .11) + Math.sin(x * .021 - y * .17) * .9 + BAY[(y & 3) * 4 + (x & 3)] * 1.2 + d / 60; q = S.B[t > .9 ? 2 : t > -.5 ? 1 : 0]; const px = x >> 4, py = y >> 4; if (hsh(px, py) > .8) { const e = Math.hypot(x - px * 16 - 7, (y - py * 16 - 8) * 1.4); if (e < 3) q = S.T[2]; else if (e < 4.2) q = S.B[2]; } }
      const k = ((y - CY0) * 256 + i) * 4; D[k] = q[0]; D[k + 1] = q[1]; D[k + 2] = q[2]; D[k + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0); return c;
}
const PLAT = { // площадки по стилю
  garden: (P, w) => { P.p(`M2 4 Q${w / 2} 0 ${w - 2} 4 Q${w} 9 ${w - 8} 11 Q${w / 2} 16 8 11 Q0 9 2 4Z`, '#74b854'); P.l(`M6 6 Q${w / 2} 3 ${w - 6} 6`, '#b4dc7c', 1.8); P.l(`M8 9 Q${w / 2} 13 ${w - 8} 9`, '#4f8a3c', 1.3); },
  table: (P, w) => { P.r(1, 2, w - 2, 8, '#d0995a'); P.l(`M4 5 H${w - 4}`, '#efc890', 1.6); P.l(`M6 12 v-2 M${w - 6} 12 v-2`, INK, 3); },
  ice: (P, w) => { P.r(1, 2, w - 2, 7, '#dff2f8'); P.l(`M4 4.6 H${w - 4}`, '#ffffff', 1.6); for (let x = 6; x < w - 6; x += 9) P.p(`M${x} 9 l2.4 5 l2.4 -5Z`, '#c2dce8', 1); },
  sand: (P, w) => { P.r(1, 2, w - 2, 9, '#c89a5c'); P.l(`M4 5 H${w - 4}`, '#ecc88c', 1.6); },
  snow: (P, w) => { P.r(3, 7, w - 6, 7, '#8e6a4e'); P.p(`M1 7 Q2 1 9 2 Q${w / 2} -1 ${w - 9} 2 Q${w - 2} 1 ${w - 1} 7 Q${w - 6} 11 ${w - 12} 8 Q${w / 2} 11 14 8 Q6 11 1 7Z`, '#fbfcfa', 1.3); },
  dusk: (P, w) => { P.p(`M2 4 Q${w / 2} 0 ${w - 2} 4 Q${w} 9 ${w - 8} 11 Q${w / 2} 16 8 11 Q0 9 2 4Z`, '#4f8a5c'); P.l(`M6 6 Q${w / 2} 3 ${w - 6} 6`, '#8cc48c', 1.8); },
};
const platS = (st, w) => memo('pl' + st + w, () => spr(w, 17, P => PLAT[st](P, w)));
const puddleS = (w, f) => memo('pd' + w + f, () => spr(w, 14, P => { P.p(`M3 7 Q4 2 ${w * .2} 3 Q${w * .35} 0 ${w * .5} 2 Q${w * .7} 0 ${w * .82} 3 Q${w - 2} 3 ${w - 3} 7 Q${w - 6} 12 ${w * .75} 11 Q${w / 2} 14 ${w * .25} 11 Q5 12 3 7Z`, '#6fbce6', 1.4); P.e(w * .48, 6, w * .32, 2.6, '#b4e2f6', 0); P.l(`M${w * (.3 + f * .08)} 5 h${w * .14}`, '#ffffff', 1.4); }));
