// Звук: FM-синтез в духе 16-битной приставки, без единого файла.
const Snd = (() => {
  let ac, out, mus, sfx, noise, timer, song = null, pos = 0, next = 0;
  const vol = { music: true, sfx: true };
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const midi = s => N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12 * (+s[s.length - 1] + 1);
  const Q = { m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], M7: [0, 4, 7, 11], m: [0, 3, 7, 12], M: [0, 4, 7, 12] };
  const SONGS = {
    bar: { bpm: 112, sw: .33, st: 'walk', ch: 'C3m7 F3m7 C3m7 G2:7 C3m7 F3m7 G2:7 C3m7', mel: 'G4.3 Bb4.1 C5.4 Eb5.4 D5.2 C5.2|Ab4.6 C5.2 F5.4 Eb5.4|G5.3 F5.1 Eb5.4 C5.6 -.2|B4.4 D5.4 F5.6 D5.2|Eb5.3 D5.1 C5.4 G4.4 Bb4.4|C5.3 Ab4.1 F4.4 Ab4.4 C5.4|B4.2 D5.2 F5.2 Ab5.2 G5.4 F5.4|Eb5.2 C5.2 -.4 C5.2 -.6' },
    pier: { bpm: 122, sw: 0, st: 'bossa', ch: 'F2M7 D3m7 G2m7 C3:7 A2m7 D3:7 G2m7 C3:7', mel: 'A4.3 C5.3 E5.6 D5.4|C5.3 A4.3 F4.6 -.4|Bb4.3 D5.3 F5.6 E5.4|D5.3 C5.3 Bb4.6 -.4|C5.3 E5.3 G5.6 E5.4|F#5.3 D5.3 A4.6 C5.4|Bb4.3 A4.3 G4.6 Bb4.4|C5.6 E5.4 G4.6' },
    casino: { bpm: 106, sw: .12, st: 'funk', ch: 'E2m7 A2:7 E2m7 A2:7 C3M7 B2:7 E2m7 B2:7', mel: 'E5.2 -.1 E5.1 G5.2 E5.2 D5.2 B4.2 -.4|C#5.3 E5.3 A5.2 G5.4 E5.4|B4.1 D5.1 E5.2 -.2 G5.2 A5.1 Bb5.1 B5.2 -.4|A5.3 G5.3 E5.2 C#5.4 -.4|G5.3 E5.3 C5.2 B4.4 G4.4|D#5.3 F#5.3 A5.2 F#5.4 D#5.4|E5.2 G5.2 B5.4 A5.2 G5.2 E5.4|D#5.4 B4.4 -.8' },
    snow: { bpm: 92, sw: 0, st: 'arp', ch: 'A2M7 F#2m7 D3M7 E2:7 C#3m7 F#2m7 B2m7 E2:7', mel: 'C#5.6 E5.2 G#5.8|A5.4 G#5.4 E5.8|F#5.6 A5.2 C#6.8|B5.4 G#5.4 E5.8|G#5.6 E5.2 B4.8|C#5.4 E5.4 A5.8|F#5.4 D5.4 B4.4 D5.4|E5.8 -.8' },
    space: { bpm: 126, sw: 0, st: 'pulse', ch: 'D2m Bb2M C3M A2m D2m Bb2M G2m A2M', mel: 'D5.6 F5.2 A5.8|G5.4 F5.4 D5.8|E5.6 G5.2 C6.8|A5.4 G5.4 E5.8|F5.3 E5.3 D5.2 A5.8|Bb5.4 A5.4 F5.8|G5.3 A5.3 Bb5.2 D6.8|C#6.4 A5.4 E5.8' },
  };
  for (const s of Object.values(SONGS)) {
    s.c = s.ch.split(' ').map(x => { const m = x.match(/^([A-G][#b]?\d):?(.*)$/); return { r: midi(m[1]), q: Q[m[2]] }; });
    s.m = s.mel.split('|').map(b => { let t = 0; return b.split(' ').map(k => { const [n, l] = k.split('.'), e = { t, l: +l, n: n === '-' ? 0 : midi(n) }; t += +l; return e; }); });
  }
  function fm(dest, m, t, len, v, ratio, depth, dec, pan) {
    const f = hz(m), c = ac.createOscillator(), o = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.value = f; o.frequency.value = f * ratio;
    mg.gain.setValueAtTime(f * depth, t); mg.gain.exponentialRampToValueAtTime(f * depth * .12 + .01, t + dec);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006);
    g.gain.setTargetAtTime(v * .55, t + .01, dec * .5); g.gain.setTargetAtTime(0, t + len, .04);
    o.connect(mg).connect(c.frequency); c.connect(g);
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(dest); } else g.connect(dest);
    c.start(t); o.start(t); c.stop(t + len + .3); o.stop(t + len + .3);
  }
  function nz(dest, t, len, v, type, fr, q = 1) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = fr; f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * .5, len + .02);
  }
  function tone(type, f0, f1, len, v, delay = 0, pan = 0) {
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g); let n = g;
    if (pan && ac.createStereoPanner) { n = ac.createStereoPanner(); n.pan.value = pan; g.connect(n); }
    n.connect(sfx); o.start(t); o.stop(t + len + .02);
  }
  const kick = (t, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(mus); o.start(t); o.stop(t + .22); };
  const hat = (t, v, l = .04) => nz(mus, t, l, v, 'highpass', 7500);
  const snare = (t, v) => nz(mus, t, .13, v, 'bandpass', 1900, .6);
  const bass = (m, t, l, v = .5) => fm(mus, m, t, l, v, 1, 1.6, .18);
  const keys = (c, t, l, v = .07) => c.q.forEach((q, i) => { let m = c.r + q + 12; while (m < 55) m += 12; while (m > 68) m -= 12; fm(mus, m, t, l, v, 2, 1.1, .35, (i - 1.5) * .3); });
  function tick(s, n, t, d) {
    const bar = Math.floor(n / 16) % 8, k = n % 16, c = s.c[bar], nx = s.c[(bar + 1) % 8], solo = Math.floor(n / 128) % 3 === 2;
    let br = c.r; while (br > 43) br -= 12; while (br < 29) br += 12;
    const L = x => d * x;
    if (s.st === 'walk') {
      if (k % 4 === 0) { let r2 = nx.r; while (r2 > 43) r2 -= 12; while (r2 < 29) r2 += 12; bass([br, br + c.q[1], br + 7, r2 + (r2 > br ? -1 : 1)][k / 4], t, L(3.4)); hat(t, .09); }
      if (k % 8 === 6) hat(t, .06); if (k % 8 === 4) snare(t, .07); if (k === 0) kick(t, .25);
      if (k === 6 || (k === 12 && bar % 2)) keys(c, t, L(1.6));
    } else if (s.st === 'bossa') {
      if (k === 0 || k === 8) bass(k ? br + 7 : br, t, L(5)); if (k === 6 || k === 14) bass(k > 8 ? br : br + 7, t, L(1.6), .35);
      if ([0, 3, 6, 10, 12].includes(k)) nz(mus, t, .03, .14, 'bandpass', 2600, 4);
      if (k % 2 === 0) hat(t, k % 4 ? .05 : .03); if (k % 8 === 0) kick(t, .3);
      if ([0, 6, 11].includes(k)) keys(c, t, L(k ? 2 : 4));
    } else if (s.st === 'funk') {
      const p = { 0: 0, 3: 0, 6: 12, 7: 10, 10: 0, 13: 7, 14: 10 }[k];
      if (p !== undefined) bass(br + p, t, L(k === 0 ? 2.4 : .9), .55);
      if ([0, 7, 10].includes(k)) kick(t, .5); if (k % 8 === 4) snare(t, .28); if (k === 15 && bar % 2) snare(t, .1);
      hat(t, k % 4 === 2 ? .1 : .04, k % 8 === 6 ? .1 : .03);
      if ([2, 5, 11].includes(k)) keys(c, t, L(.8), .08);
    } else if (s.st === 'arp') {
      if (k === 0) bass(br, t, L(12), .35); if (k === 0) keys(c, t, L(13), .035);
      if (k % 2 === 0) fm(mus, c.r + 24 + c.q[[0, 1, 2, 3, 2, 3, 1, 2][k / 2]] + (k > 8 ? 12 : 0), t, L(1.5), .09, 4, .8, .3, k % 4 ? .5 : -.5);
      if (k % 4 === 2) hat(t, .05, .08); if (k === 0 || k === 10) kick(t, .22); if (k === 8) nz(mus, t, .25, .05, 'bandpass', 3000, .5);
    } else {
      if (k % 2 === 0) bass(br + (k % 4 === 2 ? 12 : 0), t, L(1.2), .42);
      if (k % 4 === 0) kick(t, .5); if (k % 8 === 4) snare(t, .2); if (k % 4 === 2) hat(t, .1, .06);
      fm(mus, c.r + 24 + c.q[(k * 3) % 4], t, L(.7), .05, 3, 1.4, .12, Math.sin(n / 5) * .7);
    }
    if (!solo) for (const e of s.m[bar]) if (e.t === k && e.n) fm(mus, e.n, t, L(e.l * .9), .16, s.st === 'arp' ? 3 : 1, s.st === 'funk' ? 2.6 : 1.5, .3);
    if (solo && k % 4 === 0 && s.st !== 'arp') fm(mus, c.r + 24 + c.q[(k / 4 + bar) % 4], t, L(2), .1, 1, 2, .25);
  }
  function pump() {
    if (!song || !ac) return;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const d = 15 / song.bpm, sw = pos % 4 === 2 ? song.sw * d * 2 * .5 : 0;
      tick(song, pos, next + sw, d); pos++; next += d;
    }
  }
  const pan = x => Math.max(-.8, Math.min(.8, (x - 240) / 260));
  const last = {};
  const limit = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return true; last[k] = n; };
  const fx = {
    cue: p => { nz(sfx, ac.currentTime, .05, .3 + p * .5, 'bandpass', 1300, 1); tone('triangle', 420, 160, .08, .3 + p * .4); },
    hit: (v, x) => { if (limit('hit', 14)) return; const a = Math.min(1, v / 500) ** .7; if (a < .03) return; tone('sine', 2500 + Math.random() * 300, 1700, .05, .5 * a, 0, pan(x)); tone('triangle', 900, 600, .03, .35 * a, 0, pan(x)); nz(sfx, ac.currentTime, .015, .35 * a, 'highpass', 3000); },
    rail: (v, x) => { if (limit('rail', 25)) return; const a = Math.min(1, v / 500); if (a < .04) return; tone('sine', 190, 85, .11, .55 * a, 0, pan(x)); nz(sfx, ac.currentTime, .05, .2 * a, 'lowpass', 700); },
    pot: (n, x) => { tone('sine', 300, 70, .22, .6, 0, pan(x)); nz(sfx, ac.currentTime + .05, .25, .2, 'lowpass', 500); const s = [0, 4, 7, 12]; s.forEach((q, i) => fm(sfx, 67 + n * 2 + q, ac.currentTime + .1 + i * .06, .09, .22, 2, 1.5, .1)); },
    scratch: () => { [0, 1, 2, 3].forEach(i => fm(sfx, 60 - i * 2, ac.currentTime + i * .12, .11, .25, 1, 3, .1)); },
    miss: () => { fm(sfx, 50, ac.currentTime, .1, .22, 1, 2, .1); fm(sfx, 46, ac.currentTime + .12, .16, .22, 1, 2, .1); },
    bump: (v, x) => { tone('square', 330, 990, .09, .14, 0, pan(x)); tone('sine', 1300, 500, .14, .3, .02, pan(x)); },
    rock: (v, x) => { tone('triangle', 140, 60, .12, .6, 0, pan(x)); nz(sfx, ac.currentTime, .07, .3, 'lowpass', 1200); },
    port: (v, x) => { tone('sine', 300, 1500, .13, .25, 0, pan(x)); tone('sine', 1500, 400, .18, .2, .1, -pan(x)); },
    ui: () => tone('square', 660, 880, .05, .09),
    life: () => [72, 76, 79, 84].forEach((m, i) => fm(sfx, m, ac.currentTime + i * .07, .07, .2, 3, 1, .1)),
    star: i => { fm(sfx, 76 + i * 4, ac.currentTime, .3, .28, 3, 1.4, .3); fm(sfx, 83 + i * 4, ac.currentTime + .07, .3, .2, 3, 1.4, .3); },
    win: () => [[60, 0], [64, 0], [67, 0], [65, .18], [69, .18], [72, .18], [67, .36], [71, .36], [74, .36], [72, .56], [76, .56], [79, .56], [84, .56]].forEach(([m, t]) => fm(sfx, m, ac.currentTime + t, t > .5 ? .7 : .14, .16, 1, 2.2, .25)),
    lose: () => [[63, 0], [62, .2], [61, .4], [60, .6]].forEach(([m, t]) => { fm(sfx, m, ac.currentTime + t, t > .5 ? .7 : .16, .2, 1, 2.4, .3); fm(sfx, m - 9, ac.currentTime + t, .16, .15, 1, 2, .3); }),
  };
  const levels = () => { if (ac) { mus.gain.setTargetAtTime(vol.music ? .3 : 0, ac.currentTime, .05); sfx.gain.setTargetAtTime(vol.sfx ? .7 : 0, ac.currentTime, .02); } };
  return {
    vol, levels,
    init() {
      if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
      mus = ac.createGain(); sfx = ac.createGain(); mus.gain.value = 0; sfx.gain.value = 0; mus.connect(out); sfx.connect(out);
      const e = ac.createDelay(1), f = ac.createGain(), w = ac.createGain(); e.delayTime.value = .27; f.gain.value = .28; w.gain.value = .22;
      mus.connect(e); e.connect(f).connect(e); e.connect(w).connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      levels(); timer = setInterval(pump, 50);
      document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
    },
    music(name) { if (song !== SONGS[name]) { song = SONGS[name]; pos = 0; next = 0; } },
    play(k, ...a) { if (ac && ac.state === 'running' && vol.sfx) fx[k](...a); },
  };
})();
