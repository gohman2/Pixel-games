// Музыка и звуки: туба, аккордеон, кларнет и колокольчики на FM-синтезе
const Snd = (() => {
  let ac, mus, sfx, noise, song = null, pos = 0, next = 0, tempo = 1; const vol = { music: true, sfx: true };
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = m => 440 * 2 ** ((m - 69) / 12);
  const midi = s => N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12 * (+s[s.length - 1] + 1);
  const Q = { M: [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], d: [0, 3, 6, 9] };
  // такт: n шагов; мелодия в шагах
  const SONGS = {
    title: { bpm: 108, n: 16, st: 'polka', ld: 'cl', ch: 'C3M C3M F3M G3:7 C3M A2m D3:7 G3:7 C3M C3M F3M F3m C3M G3:7 C3M C3M', mel: 'E5.2 G5.2 E5.2 C5.2 E5.4 -.4|D5.2 E5.2 D5.2 C5.2 G4.4 -.4|A4.2 C5.2 F5.2 E5.2 D5.4 C5.4|B4.2 D5.2 G5.2 F5.2 E5.4 D5.4|E5.2 G5.2 E5.2 C5.2 E5.4 -.4|C5.2 E5.2 A5.2 G5.2 E5.4 C5.4|F#5.2 E5.2 D5.2 E5.2 F#5.4 A5.4|G5.6 -.2 G4.2 A4.2 B4.2 D5.2|E5.2 G5.2 C6.4 B5.2 A5.2 G5.4|E5.2 G5.2 C6.4 B5.2 G5.2 E5.4|F5.2 A5.2 C6.4 A5.2 G5.2 F5.4|Ab5.4 G5.4 F5.4 D5.4|E5.2 C5.2 E5.2 G5.2 C6.4 G5.4|F5.2 D5.2 B4.2 D5.2 G4.4 B4.4|C5.4 E5.2 D5.2 C5.4 -.4|C5.2 -.2 G4.2 -.2 C5.2 -.6' },
    garden: { bpm: 126, n: 16, st: 'polka', ld: 'cl', ch: 'G2M G2M D3:7 D3:7 D3:7 D3:7 G2M G2M C3M C3M G2M E3m A2:7 D3:7 G2M G2M', mel: 'D5.2 B4.2 D5.2 G5.2 B5.4 A5.2 G5.2|D5.2 B4.2 D5.2 G5.2 B5.4 -.4|A5.2 F#5.2 D5.2 F#5.2 A5.4 C6.4|B5.2 A5.2 G5.2 F#5.2 E5.2 D5.6|C5.2 E5.2 F#5.2 A5.2 C6.4 B5.2 A5.2|F#5.2 A5.2 D5.2 F#5.2 A4.4 C5.4|B4.2 D5.2 G5.2 B5.2 A5.2 G5.2 E5.2 D5.2|G5.4 B5.4 G5.4 -.4|E5.4 G5.4 C6.4 B5.2 A5.2|G5.2 E5.2 C5.2 E5.2 G5.4 -.4|D5.4 G5.4 B5.4 A5.2 G5.2|E5.2 G5.2 B4.2 E5.2 G5.4 -.4|C#5.2 E5.2 A5.2 G5.2 E5.4 C#5.4|D5.2 E5.2 F#5.2 G5.2 A5.4 C6.4|B5.2 G5.2 D5.2 B4.2 A4.2 B4.2 A4.4|G4.4 G5.4 G4.4 -.4' },
    chase: { bpm: 158, n: 16, st: 'polka', ld: 'cl', ch: 'A2m A2m E3:7 E3:7 A2m D3m E3:7 A2m', mel: 'A4.1 B4.1 C5.1 D5.1 E5.2 E5.2 F5.2 E5.2 D#5.2 E5.2|A5.2 E5.2 C5.2 E5.2 A4.4 -.4|G#4.1 A4.1 B4.1 C5.1 D5.2 D5.2 E5.2 D5.2 C#5.2 D5.2|G#5.2 E5.2 D5.2 B4.2 E4.4 -.4|A4.1 B4.1 C5.1 D5.1 E5.2 A5.2 G5.2 F5.2 E5.2 D5.2|F5.2 A5.2 D6.2 A5.2 F5.2 D5.2 F5.4|E5.2 G#5.2 B5.2 G#5.2 E5.2 D5.2 C5.2 B4.2|A4.4 A5.4 A4.4 -.4' },
    kitchen: { bpm: 104, n: 16, st: 'sneak', ld: 'pz', ch: 'D3m D3m A2:7 D3m G2m D3m E3:7 A2:7', mel: 'D5.2 -.2 A4.2 -.2 D5.1 E5.1 F5.2 -.4|E5.2 D5.2 C#5.2 D5.2 A4.4 -.4|C#5.2 -.2 E5.2 -.2 G5.1 F5.1 E5.2 -.4|F5.2 E5.2 D5.2 C#5.2 D5.4 -.4|Bb4.2 -.2 D5.2 -.2 G5.2 F5.2 D5.4|F5.2 -.2 D5.2 -.2 A4.4 -.4|G#4.2 B4.2 D5.2 E5.2 G#5.4 E5.4|A5.2 G5.2 E5.2 C#5.2 A4.4 -.4' },
    fair: { bpm: 144, n: 16, st: 'polka', ld: 'org', ch: 'F2M F2M C3:7 C3:7 G2m C3:7 F2M C3:7 Bb2M Bb2M F2M D3:7 G2m C3:7 F2M F2M', mel: 'C5.1 -.1 F5.1 -.1 A5.2 G5.2 F5.2 E5.2 F5.4|A5.2 G#5.2 A5.2 C6.2 A5.4 -.4|G5.1 -.1 E5.1 -.1 Bb5.2 A5.2 G5.2 F#5.2 G5.4|Bb5.2 A5.2 G5.2 E5.2 C5.4 -.4|D5.1 -.1 G5.1 -.1 Bb5.2 A5.2 G5.2 F#5.2 G5.4|E5.2 G5.2 C6.2 Bb5.2 G5.4 E5.4|F5.2 A5.2 C6.2 A5.2 F5.2 C5.2 A4.4|G4.2 C5.2 E5.2 G5.2 Bb5.4 -.4|D6.4 Bb5.4 F5.4 D5.4|D5.2 F5.2 Bb5.2 D6.2 C6.4 Bb5.4|C6.4 A5.4 F5.4 C5.4|F#5.2 A5.2 C6.2 A5.2 D6.4 C6.4|Bb5.2 A5.2 G5.2 D5.2 G5.4 Bb5.4|C6.2 Bb5.2 A5.2 G5.2 E5.4 G5.4|F5.2 A5.2 C6.2 F6.2 C6.2 A5.2 G5.4|F5.4 F6.4 F5.4 -.4' },
    winter: { bpm: 116, n: 12, st: 'waltz', ld: 'gl', ch: 'D3M D3M A2:7 D3M G2M D3M E3:7 A2:7 D3M B2m G2M A2:7 D3M A2:7 D3M D3M', mel: 'F#5.4 A5.4 D6.4|C#6.4 B5.4 A5.4|G5.4 B5.4 A5.4|F#5.8 -.4|B5.4 D6.4 G6.4|F#6.4 D6.4 A5.4|G#5.4 B5.4 E6.4|C#6.8 -.4|D6.6 C#6.2 D6.4|B5.4 F#5.4 D5.4|G5.4 B5.4 D6.4|C#6.4 A5.4 G5.4|F#5.4 A5.4 D6.4|E6.4 C#6.4 A5.4|D6.8 A5.4|D5.8 -.4' },
    boss: { bpm: 150, n: 16, st: 'march', ld: 'org', ch: 'E2m E2m F2M E2m A2m E2m F2M B2:7', mel: 'E5.3 E5.1 G5.2 F#5.2 E5.4 B4.4|E5.2 F#5.2 G5.2 A5.2 B5.4 -.4|C6.3 C6.1 A5.2 F5.2 C5.4 F5.4|B5.2 G5.2 E5.2 G5.2 B4.4 -.4|A5.3 A5.1 C6.2 B5.2 A5.4 E5.4|G5.2 F#5.2 E5.2 B4.2 E5.4 -.4|F5.2 A5.2 C6.2 A5.2 F5.4 C5.4|D#5.2 F#5.2 A5.2 B5.2 D#6.4 B5.4' },
    sea: { bpm: 132, n: 12, st: 'shanty', ld: 'acc', ch: 'D3m D3m C3M C3M D3m D3m A2m D3m F3M F3M C3M C3M D3m A2m D3m D3m', mel: 'A4.2 D5.4 E5.2 F5.4|E5.2 D5.4 A4.2 D5.4|G4.2 C5.4 D5.2 E5.4|D5.2 C5.4 G4.2 C5.4|A4.2 D5.4 E5.2 F5.4|G5.2 A5.4 F5.2 D5.4|E5.4 C5.2 E5.4 C#5.2|D5.6 -.6|A5.4 C6.2 A5.4 F5.2|A5.4 G5.2 F5.6|G5.4 E5.2 C5.4 E5.2|G5.6 E5.6|F5.4 E5.2 D5.4 F5.2|E5.4 C5.2 A4.4 C5.2|D5.4 A4.2 D5.4 E5.2|D5.6 -.6' },
    dusk: { bpm: 84, n: 16, st: 'night', ld: 'cl', ch: 'F3M A2m Bb2M C3:7 D3m A2m G2m C3:7', mel: 'A4.4 C5.4 F5.6 E5.2|E5.8 C5.8|D5.4 F5.4 Bb5.6 A5.2|G5.12 -.4|F5.4 A5.4 D6.6 C6.2|C6.6 A5.2 E5.8|D5.4 G5.4 Bb5.4 A5.4|G5.8 E5.4 C5.4' },
  };
  SONGS.party = { ...SONGS.title, bpm: 142 };
  for (const s of Object.values(SONGS)) {
    s.c = s.ch.split(' ').map(x => { const m = x.match(/^([A-G][#b]?\d):?(.)$/); return { r: midi(m[1]), q: Q[m[2]] }; });
    s.m = s.mel.split('|').map((b, i) => { let t = 0; const o = b.split(' ').map(k => { const [n, l] = k.split('.'), e = { t, l: +l, n: n === '-' ? 0 : midi(n) }; t += +l; return e; }); if (t !== s.n) console.warn('такт', s.ch.slice(0, 8), i, t); return o; });
  }
  function fm(dest, m, t, len, v, ratio, depth, dec, sus = .5, pan = 0, vib = 0) {
    const f = hz(m), c = ac.createOscillator(), o = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.value = f; o.frequency.value = f * ratio; mg.gain.setValueAtTime(f * depth, t); mg.gain.exponentialRampToValueAtTime(f * depth * .15 + .01, t + dec);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.setTargetAtTime(v * sus, t + .012, dec * .5); g.gain.setTargetAtTime(0, t + len, .035);
    o.connect(mg).connect(c.frequency); c.connect(g); let n = g; if (pan && ac.createStereoPanner) { n = ac.createStereoPanner(); n.pan.value = pan; g.connect(n); } n.connect(dest);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.5; lg.gain.value = f * .008; l.connect(lg).connect(c.frequency); l.start(t); l.stop(t + len + .2); }
    c.start(t); o.start(t); c.stop(t + len + .25); o.stop(t + len + .25);
  }
  const nz = (dest, t, len, v, type, fr, q = 1) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = fr; f.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * .5, len + .02); };
  function tone(type, f0, f1, len, v, dl = 0) { const t = ac.currentTime + dl, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(sfx); o.start(t); o.stop(t + len + .02); }
  const LD = { cl: (m, t, l) => fm(mus, m, t, l, .17, 2, .9, .3, .75, .15, l > .3), pz: (m, t, l) => fm(mus, m, t, Math.min(l, .12), .24, 3, 1.4, .09, .15, .15), org: (m, t, l) => { fm(mus, m, t, l, .1, 1, 1.3, .5, .9, .2, 1); fm(mus, m + 12, t, l, .055, 3, .7, .5, .9, -.2); }, gl: (m, t, l) => { fm(mus, m + 12, t, l, .13, 3.5, .9, .5, .2, .25); fm(mus, m, t, l, .07, 2, .4, .6, .3, -.2); }, acc: (m, t, l) => { fm(mus, m, t, l, .1, 1, 1.8, .6, .9, .15, 1); fm(mus, m + .09, t, l, .08, 2, 1, .6, .9, -.15); } };
  const tuba = (m, t, l, v = .42) => fm(mus, m, t, l, v, 1, 1.5, .16, .5), hat = (t, v, l = .035) => nz(mus, t, l, v, 'highpass', 7500), snare = (t, v) => nz(mus, t, .1, v, 'bandpass', 2100, .6);
  const kick = (t, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .1); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(g).connect(mus); o.start(t); o.stop(t + .2); };
  const chord = (c, t, l, v, r = 2, d = .9) => c.q.forEach((q, i) => { let m = c.r + q; while (m < 58) m += 12; while (m > 70) m -= 12; fm(mus, m, t, l, v, r, d, .15, .5, (i - 1) * .3); });
  function tick(s, n, t, d) {
    const bar = Math.floor(n / s.n) % s.c.length, k = n % s.n, c = s.c[bar]; let b = c.r; while (b > 45) b -= 12; while (b < 31) b += 12; const fi = b + 7 > 47 ? b - 5 : b + 7, L = x => x * d;
    if (s.st === 'polka') { if (k % 8 === 0) { tuba(k ? fi : b, t, L(2.6)); kick(t, .3); } if (k % 8 === 4) { chord(c, t, L(1.3), .075, 1, 1.3); snare(t, .12); } if (k % 4 === 2) hat(t, .05); if (bar % 4 === 3 && k > 11) snare(t, .05); }
    else if (s.st === 'sneak') { if ([0, 6, 8, 14].includes(k)) tuba([b, fi, b, b + 1][[0, 6, 8, 14].indexOf(k)], t, L(1.2), .4); if (k % 4 === 2) nz(mus, t, .03, .12, 'bandpass', 2600, 5); if (k === 4 || k === 12) chord(c, t, L(.7), .06, 3, .8); if (k === 12) snare(t, .05); }
    else if (s.st === 'waltz') { if (k === 0) { tuba(b, t, L(5), .32); kick(t, .16); } if (k === 4 || k === 8) chord(c, t, L(2), .05, 3, .5); if (k % 4 === 0) hat(t, .06, .07); if (k % 2 === 0) fm(mus, c.r + 24 + c.q[[0, 1, 2, 1, 2, 1][k / 2]], t, L(1.6), .05, 4, .6, .25, .2, k % 4 ? .5 : -.5); }
    else if (s.st === 'shanty') { if (k % 6 === 0) { tuba(k ? fi : b, t, L(3)); kick(t, .34); } if (k % 6 === 4) chord(c, t, L(1.4), .07, 1, 1.5); if (k === 6) snare(t, .16); if (k % 2 === 0) hat(t, .04); }
    else if (s.st === 'march') { if (k % 4 === 0) { tuba(k % 8 ? fi : b, t, L(1.8), .46); kick(t, .42); } if (k % 8 === 4) { snare(t, .22); chord(c, t, L(1), .08, 1, 1.8); } if (k % 2 === 0) hat(t, .07); if (k > 12) snare(t, .08); }
    else { if (k === 0) tuba(b, t, L(9), .26); if (k === 0) chord(c, t, L(14), .035, 2, .5); if (k % 2 === 0) fm(mus, c.r + 12 + c.q[[0, 1, 2, 1, 0, 2, 1, 2][k / 2] % c.q.length], t, L(1.8), .06, 4, .6, .3, .2, k % 4 ? .4 : -.4); if (k === 8) hat(t, .03, .1); }
    for (const e of s.m[bar % s.m.length]) if (e.t === k && e.n) LD[s.ld](e.n, t, L(e.l * .88));
  }
  function pump() { if (!song || !ac) return; if (next < ac.currentTime - .3) next = ac.currentTime + .05; while (next < ac.currentTime + .2) { const d = 15 / (song.bpm * tempo); tick(song, pos++, next, d); next += d; } }
  const last = {}, lim = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return true; last[k] = n; }, now = () => ac.currentTime;
  const seq = (a, d, v, r = 2, dep = 1.4, l = d * .9) => a.forEach((m, i) => m && fm(sfx, m, now() + i * d, l, v, r, dep, .12));
  let run = 0, runT = 0;
  const fx = {
    jump: () => tone('triangle', 240, 560, .13, .35), land: () => { if (!lim('land', 90)) nz(sfx, now(), .05, .18, 'lowpass', 500); },
    pea: () => { const t = performance.now(); run = t - runT < 500 ? Math.min(run + 1, 12) : 0; runT = t; const m = 76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][run]; fm(sfx, m, now(), .06, .16, 3, .8, .06); },
    gold: () => seq([76, 79, 83, 88, 91], .06, .22, 3, 1), stomp: () => { tone('square', 300, 90, .1, .16); nz(sfx, now(), .05, .25, 'lowpass', 900); }, boing: () => { tone('sine', 180, 720, .2, .45); tone('sine', 360, 1200, .16, .14, .03); },
    hurt: () => { seq([57, 53, 48], .1, .3, 1, 3); tone('sawtooth', 420, 130, .22, .12); }, splash: () => { nz(sfx, now(), .4, .5, 'bandpass', 900, .5); nz(sfx, now() + .06, .3, .25, 'highpass', 3000); for (let i = 0; i < 4; i++) tone('sine', 300 + i * 160, 700 + i * 200, .07, .16, .1 + i * .06); },
    hat: () => seq([67, 72, 76], .07, .22), roll: () => { if (!lim('roll', 130)) nz(sfx, now(), .06, .08, 'lowpass', 300); }, throw: () => tone('sine', 700, 300, .1, .2), poof: () => nz(sfx, now(), .12, .3, 'highpass', 2200), rake: () => { tone('square', 160, 60, .12, .3); tone('sine', 900, 500, .3, .2, .02); },
    alert: () => seq([70, 76], .11, .24, 1, 2.6), knife: () => { nz(sfx, now(), .06, .4, 'highpass', 4000); tone('triangle', 200, 90, .08, .5); }, crack: () => { nz(sfx, now(), .14, .4, 'bandpass', 1500, .8); tone('square', 190, 70, .08, .16); }, pop: () => tone('sine', 520, 260, .06, .22),
    caw: () => { for (const d of [0, .17]) { const t = now() + d; fm(sfx, 62, t, .1, .3, 1.41, 5, .2); } }, meow: () => { tone('sawtooth', 500, 1100, .2, .1); tone('sawtooth', 1100, 380, .4, .12, .2); }, cluck: () => seq([79, 74, 84], .06, .16, 1, 2), bark: () => { tone('sawtooth', 260, 110, .1, .3); tone('sawtooth', 280, 110, .12, .3, .18); },
    sock: () => { tone('sawtooth', 160, 70, .7, .22); nz(sfx, now(), .7, .35, 'bandpass', 420, 1.2); }, flash: () => { nz(sfx, now(), .3, .4, 'highpass', 5000); tone('square', 2400, 2400, .02, .2); }, miss: () => tone('square', 170, 110, .12, .12), ui: () => tone('triangle', 620, 840, .05, .2),
    blah: p => { if (!lim('bl', 55)) fm(sfx, p + Math.random() * 5, now(), .04, .13, 1, 1.8, .05); }, cp: () => seq([72, 76, 79, 84], .05, .16, 2, .8), win: () => { seq([67, 72, 76, 79, 0, 76, 79, 84], .11, .24, 1, 1.8); seq([48, 0, 52, 55, 0, 55, 0, 60], .11, .22, 1, 1.6); }, nb: () => { seq([64, 57, 0, 60], .1, .26, 1, 2.6); },
  };
  const levels = () => { if (ac) { mus.gain.setTargetAtTime(vol.music ? .34 : 0, now(), .05); sfx.gain.setTargetAtTime(vol.sfx ? .7 : 0, now(), .02); } };
  return { vol, levels, get tempo() { return tempo; }, set tempo(v) { tempo = v; },
    init() {
      if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); const out = ac.createDynamicsCompressor(); out.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.gain.value = sfx.gain.value = 0; mus.connect(out); sfx.connect(out);
      const e = ac.createDelay(1), f = ac.createGain(), w = ac.createGain(); e.delayTime.value = .19; f.gain.value = .2; w.gain.value = .16; mus.connect(e); e.connect(f).connect(e); e.connect(w).connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      levels(); setInterval(pump, 50); document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
    },
    music(n) { if (song !== SONGS[n]) { song = SONGS[n] || null; pos = 0; next = 0; tempo = 1; } }, play(k, ...a) { if (ac && ac.state === 'running' && vol.sfx) fx[k](...a); } };
})();
