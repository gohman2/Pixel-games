// Каркас: экран, надписи, кнопки, ввод, сохранение, полный экран
const X = (() => {
  const cv = document.getElementById('cv'), out = cv.getContext('2d'), buf = document.createElement('canvas'), c = buf.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const A = { c, cv, W: 480, H: 270, S: 1, K: 1, T: 0, tall: false, sel: 0, taps: [], ptrs: {}, keys: {}, hits: {}, shake: 0, wipe: 0, calm, clamp, buf, Q: 1, maxQ: 3, touch: matchMedia('(pointer: coarse)').matches, ink: '#1a1024', paper: '#fdf8ea', hot: '#f5c334', ui: true };
  let slow = .016, texts = [], btns = [], opt, prev = 0, armed = -1;
  A.rnd = (a, b) => a + Math.random() * (b - a); A.pick = a => a[Math.random() * a.length | 0]; A.lerp = (a, b, t) => a + (b - a) * t;
  A.resize = () => {
    const w = innerWidth, h = innerHeight; if (!w || !h) return; A.tall = h > w * 1.05;
    if (A.tall) { A.W = opt.port || 300; A.H = Math.round(clamp(A.W * h / w, 330, opt.portMax || 640)); } else { A.H = 270; A.W = Math.round(clamp(270 * w / h, 400, opt.landMax || 600)); }
    A.S = Math.min(w / A.W, h / A.H); if (A.touch && A.maxQ > 2) A.maxQ = 2; A.K = clamp(Math.ceil(A.S * (devicePixelRatio || 1)), 1, 5); A.Q = Math.min(A.K, A.maxQ); buf.width = A.W * A.Q; buf.height = A.H * A.Q; cv.width = A.W * A.K; cv.height = A.H * A.K;
    cv.style.width = A.W * A.S + 'px'; cv.style.height = A.H * A.S + 'px'; cv.style.left = (w - A.W * A.S) / 2 + 'px'; cv.style.top = (h - A.H * A.S) / 2 + 'px'; c.imageSmoothingEnabled = false; opt.onResize && opt.onResize();
  };
  A.text = (s, x, y, col = A.ink, z = 8, al = 'left', ol) => { texts.push([String(s), x, y, col, z, al, ol]); };
  A.clearText = f => { texts = f ? texts.filter(f) : []; };
  A.wrap = (s, w, z = 8) => { const o = []; let l = ''; for (const k of String(s).split(' ')) { if ((l + ' ' + k).length * z > w && l) { o.push(l); l = k; } else l = l ? l + ' ' + k : k; } if (l) o.push(l); return o; };
  A.para = (s, x, y, w, col, z = 8, al = 'left', lh = z + 4) => { const L = A.wrap(s, w, z); L.forEach((l, i) => A.text(l, x, y + i * lh, col, z, al)); return y + L.length * lh; };
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  A.box = (x, y, w, h, col = A.paper, ln = A.ink) => { const r = Math.min(6, h / 3); rr(x, y, w, h, r); c.fillStyle = ln; c.fill(); rr(x + 1.5, y + 1.5, w - 3, h - 3, r - 1); c.fillStyle = col; c.fill(); };
  A.glass = (x, y, w, h, ln = '#ff5aa8') => { rr(x, y, w, h, 6); c.fillStyle = 'rgba(18,10,40,.72)'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = ln; c.globalAlpha *= .85; c.stroke(); c.globalAlpha = 1; };
  A.img = (s, x, y, fl) => c.drawImage(fl ? flipS(s) : s, x, y); A.foot = (s, x, y, fl) => A.img(s, x - s.width / 2, y - s.height + 1, fl);
  A.zone = (x, y, w, h, fn) => { btns.push({ x, y, w, h, fn }); return A.sel === btns.length - 1; };
  A.btn = (s, x, y, w, fn, o = {}) => { const h = o.h || 24, on = A.zone(x, y, w, h, fn), z = __t.z(o.z || 8, s, w - 6); A.box(x, y, w, h, on ? A.hot : o.col || A.paper); rr(x + 3, y + 2.6, w - 6, h * .36, 3); c.fillStyle = '#ffffff40'; c.fill(); A.text(s, x + w / 2, y + (h - z) / 2 + 1, on ? A.hotInk || A.ink : o.ink || A.ink, z, 'center'); return on; };
  A.hold = (x, y, w, h) => { for (const k in A.ptrs) { const p = A.ptrs[k]; if (p.x >= x && p.x < x + w && p.y >= y && p.y < y + h) return true; } return false; };
  A.dim = (a = .6, col = '#0c0616') => { c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, A.W, A.H); c.globalAlpha = 1; texts = []; btns = []; };
  A.resetBtns = () => { btns = []; };
  A.store = () => { try { localStorage.setItem(opt.key, JSON.stringify(A.save)); } catch (e) {} };
  A.go = () => { A.sel = 0; A.wipe = 1; A.hits = {}; armed = -1; };
  const root = document.documentElement, req = root.requestFullscreen || root.webkitRequestFullscreen; A.fsCan = !!req && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); A.fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement); let asked = false;
  A.full = on => { if (!A.fsCan) return; try { const r = on ? req.call(root, { navigationUI: 'hide' }) : (document.exitFullscreen || document.webkitExitFullscreen).call(document); r && r.catch && r.catch(() => {}); } catch (e) {} };
  A.fsBtn = () => { if (A.fsCan) A.btn(A.fsOn() ? __t('Свернуть') : __t('Весь экран'), A.W - 98, 6, 92, () => { asked = true; A.full(!A.fsOn()); }, { h: 20 }); };
  A.toggle = k => { A.save[k] = !A.save[k]; Snd.vol[k] = A.save[k]; Snd.levels(); A.store(); };
  const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / A.S, y: (e.clientY - r.top) / A.S }; }, find = p => { for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (p.x >= b.x - 2 && p.x < b.x + b.w + 2 && p.y >= b.y - 2 && p.y < b.y + b.h + 2) return i; } return -1; };
  cv.addEventListener('pointerdown', e => { Snd.init(); if (e.pointerType !== 'mouse') A.touch = true; const p = at(e); A.ptrs[e.pointerId] = p; armed = find(p); if (armed >= 0) A.sel = armed; else A.taps.push(p); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  addEventListener('pointermove', e => { const p = at(e); A.mouse = p; if (e.pointerId in A.ptrs) A.ptrs[e.pointerId] = p; if (e.pointerType === 'mouse') { const i = find(p); if (i >= 0) A.sel = i; cv.style.cursor = i >= 0 ? 'pointer' : ''; } });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { Snd.init(); delete A.ptrs[e.pointerId]; });
  cv.addEventListener('click', e => { Snd.init(); const i = find(at(e)); if (i >= 0 && i === armed) { if (!asked && matchMedia('(pointer: coarse)').matches) { asked = true; A.full(true); } armed = -1; Snd.play('ui'); btns[i].fn(); } });
  document.addEventListener('contextmenu', e => e.preventDefault());
  const NAV = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Enter: 'ok', Space: 'z', KeyZ: 'z', KeyX: 'x', ShiftLeft: 'x', ShiftRight: 'x', KeyC: 'c', KeyR: 'c', Escape: 'esc', KeyP: 'esc' };
  addEventListener('keydown', e => { Snd.init(); if (/^Arrow|^Space$/.test(e.code)) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'KeyM') return A.toggle('music'); if (e.code === 'KeyF') return A.full(!A.fsOn()); const k = NAV[e.code]; if (/^Digit[1-9]$/.test(e.code)) A.hits['n' + e.code[5]] = 1; if (k) { A.keys[k] = 1; A.hits[k] = 1; } });
  addEventListener('keyup', e => { const k = NAV[e.code]; if (k) A.keys[k] = 0; });
  addEventListener('blur', () => { A.keys = {}; A.ptrs = {}; opt.onBlur && opt.onBlur(); });
  A.nav = () => { // перемещение по кнопкам стрелками: ближайшая в нужную сторону
    const h = A.hits, b = btns[A.sel]; if (!b) { A.sel = 0; return; } for (const [k, dx, dy] of [['u', 0, -1], ['d', 0, 1], ['l', -1, 0], ['r', 1, 0]]) if (h[k]) { let bi = -1, bd = 1e9; btns.forEach((q, i) => { const ex = q.x + q.w / 2 - b.x - b.w / 2, ey = q.y + q.h / 2 - b.y - b.h / 2, f = ex * dx + ey * dy, s = Math.abs(ex * dy) + Math.abs(ey * dx); if (f > 3 && f + s * 1.6 < bd) { bd = f + s * 1.6; bi = i; } }); if (bi >= 0) A.sel = bi; }
    if ((h.ok || h.z) && btns[A.sel]) { h.ok = h.z = 0; Snd.play('ui'); btns[A.sel].fn(); }
  };
  const flush = () => {
    out.imageSmoothingEnabled = A.K !== A.Q; out.imageSmoothingQuality = 'low'; const q = calm ? 0 : A.shake, K = A.K; out.drawImage(buf, 0, 0, buf.width, buf.height, Math.round(A.rnd(-q, q)) * K, Math.round(A.rnd(-q, q)) * K, A.W * K, A.H * K); out.textBaseline = 'top';
    for (const [s, x, y, col, z, al, ol] of texts) { out.font = Math.round(z * K) + 'px "Press Start 2P",monospace'; out.textAlign = al; const X0 = __t.x(out, String(s).length * Math.round(z * K), Math.round(x) * K, al, A.W * K, Math.round(z * K)), Y = Math.round(y) * K; if (ol) { out.fillStyle = ol; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2]]) out.fillText(s, X0 + a * K, Y + b * K); } out.fillStyle = col; out.fillText(s, X0, Y); } texts = [];
  };
  A.step = dt => { A.T += dt; btns = []; if (!A.lockQ && dt < .1) { slow = slow * .97 + dt * .03; if (slow > .025 && A.T > 3) { if (A.Q > 1) { A.maxQ = A.Q - 1; A.resize(); } else A.lite = true; slow = .012; } } c.setTransform(A.Q, 0, 0, A.Q, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'low'; opt.frame(dt); A.shake = Math.max(0, A.shake - dt * 14); if (A.wipe > 0) { A.wipe = Math.max(0, A.wipe - dt * 2.8); if (!calm) { const h = Math.ceil(A.H / 2 * A.wipe * A.wipe); c.fillStyle = A.ink; c.fillRect(0, 0, A.W, h); c.fillRect(0, A.H - h, A.W, h); } } A.sel = clamp(A.sel, 0, Math.max(0, btns.length - 1)); flush(); A.taps = []; A.hits = {}; };
  const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; if (!document.hidden) A.step(dt); };
  A.start = o => { opt = o; A.save = Object.assign({ music: true, sfx: true }, o.save); try { Object.assign(A.save, JSON.parse(localStorage.getItem(o.key) || '{}')); } catch (e) {} Snd.vol.music = A.save.music; Snd.vol.sfx = A.save.sfx; addEventListener('resize', A.resize); A.resize(); requestAnimationFrame(loop); };
  A.btns = () => btns;
  // Разговоры: [кто, фраза]; портрет и имя даёт игра
  A.dlg = null; A.talk = (lines, cb) => { A.dlg = { lines, i: 0, n: 0, cb }; A.hits = {}; A.taps = []; };
  const nextLine = () => { const d = A.dlg, l = d.lines[d.i][1]; if (d.n < l.length) { d.n = l.length; return; } Snd.play('ui'); if (++d.i >= d.lines.length) { A.dlg = null; d.cb && d.cb(); } else d.n = 0; };
  A.dialog = dt => { const d = A.dlg; if (!d) return false; btns = []; if (A.taps.length || A.hits.z || A.hits.ok || A.hits.x) { A.taps = []; A.hits = {}; nextLine(); if (!A.dlg) return false; } if (A.hits.esc) { A.hits = {}; const cb = A.dlg.cb; A.dlg = null; cb && cb(); return false; } const e = A.dlg, [n, s] = e.lines[e.i], f = opt.face(n), was = e.n | 0; e.n = Math.min(s.length, e.n + dt * 48); if ((e.n | 0) > was && s[e.n | 0] !== ' ') Snd.play('blah', f.p || 60); const L = A.wrap(s, A.W - 118), h = Math.max(74, 34 + L.length * 12), y = A.H - h - (A.tall ? 60 : 6); texts = texts.filter(t => t[2] < y - 6); A.box(8, y, A.W - 16, h); if (f.s) { c.save(); c.beginPath(); c.rect(11, y - 30, 80, h + 27); c.clip(); const k = Math.min(f.s.height, h + 18); A.foot(f.s, 50, y + h - 4 + (f.s.height - k) + (e.n < s.length ? Math.round(Math.sin(A.T * 24)) : 0)); c.restore(); } A.text(f.n || '', 96, y + 9, opt.nameCol || '#e8671c'); let left = e.n | 0; L.forEach((l, i) => { if (left > 0) A.text(l.slice(0, left), 96, y + 24 + i * 12); left -= l.length + 1; }); if (e.n >= s.length && (A.T * 3 | 0) & 1) { c.fillStyle = '#e8671c'; c.fillRect(A.W - 24, y + h - 14, 8, 3); c.fillRect(A.W - 22, y + h - 11, 4, 3); } return true; };
  // Общее меню паузы
  A.pauseMenu = (items) => { A.dim(.62); const w = 190, h = 46 + items.length * 30, x = A.W / 2 - w / 2, y = Math.max(6, A.H / 2 - h / 2); A.box(x, y, w, h); A.text(__t('Пауза'), A.W / 2, y + 13, A.ink, 14, 'center'); items.forEach(([s, f], i) => A.btn(s, x + 14, y + 38 + i * 30, w - 28, f)); };
  A.sets = () => [[__t('Музыка: ') + (A.save.music ? __t('да') : __t('нет')), () => A.toggle('music')], [__t('Звуки: ') + (A.save.sfx ? __t('да') : __t('нет')), () => A.toggle('sfx')], ...(A.fsCan ? [[A.fsOn() ? __t('Свернуть экран') : __t('Весь экран'), () => A.full(!A.fsOn())]] : [])];
  // Страница управления: [[заголовок, текст]...]
  A.help = (rows, back, titleCol, headCol, col) => { A.text(__t('Управление'), A.W / 2, 14, titleCol, 14, 'center'); let y = 40; for (const [a, b] of rows) { A.text(a, 20, y, headCol); y = A.para(b, 20, y + 12, A.W - 40, col, 8, 'left', 11) + 6; } const S2 = A.sets(), n = S2.length + 1, two = A.W < 400, w = two ? (A.W - 36) / 2 : (A.W - 28 - (n - 1) * 6) / n; [[__t('Назад'), back], ...S2].forEach(([s, f], i) => two ? A.btn(s, 14 + (i % 2) * (w + 8), A.H - 66 + (i >> 1) * 30, w, f) : A.btn(s.replace(__t('Свернуть экран'), __t('Свернуть')), 14 + i * (w + 6), A.H - 32, w, f)); };
  return A;
})();
// Мягкое свечение
const glow = (r, col, k = 1) => memo('gl' + r + col + k, () => { const o = document.createElement('canvas'), R = Math.min(64, r); o.width = o.height = R * 2; const x = o.getContext('2d'), g = x.createRadialGradient(R, R, 0, R, R, R), a = v => col + Math.round(Math.min(1, v * k) * 255).toString(16).padStart(2, '0'); g.addColorStop(0, a(1)); g.addColorStop(.18, a(.6)); g.addColorStop(.45, a(.2)); g.addColorStop(.75, a(.05)); g.addColorStop(1, a(0)); x.fillStyle = g; x.fillRect(0, 0, R * 2, R * 2); return cnvAs(o, r * 2); });
const cnvAs = (o, w) => { const k = o.width / w; Object.defineProperty(o, 'width', { value: w }); Object.defineProperty(o, 'height', { value: w }); o.ss = k; return o; };
const HEX = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
// Градиент с дизерингом
const dither = (w, h, cols, n = 0) => { const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'), im = x.createImageData(w, h), C = cols.map(HEX); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let t = j / h * (C.length - 1) + BAYER[(j & 3) * 4 + (i & 3)] * .9 + (n ? Math.sin(i * 6.2832 / w * 3 + Math.sin(j * .04) * 2) * n : 0); t = Math.max(0, Math.min(C.length - 1, Math.round(t))); const q = (j * w + i) * 4; im.data.set([...C[t], 255], q); } x.putImageData(im, 0, 0); return o; };
