'use strict';
// ===== «Огненный рейд»: чиптюн на WebAudio, мелодии сочиняет генератор =====
const AU = (() => {
  let ctx = null, master, mg, sg, noiseBuf, pulses = {}, on = true;
  let song = null, songName = '', step = 0, nextT = 0, timer = null;
  const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
  const SONGS = {
    title: { seed: 301, root: 55, scale: 'minor', bpm: 136, prog: [0, 5, 6, 4, 0, 5, 3, 4], drums: 'rock', arp: 1 },
    l1: { seed: 312, root: 52, scale: 'dorian', bpm: 158, prog: [0, 0, 6, 5, 0, 0, 3, 4], drums: 'fast', arp: 1 },
    l2: { seed: 327, root: 57, scale: 'minor', bpm: 146, prog: [0, 3, 4, 6, 0, 3, 5, 4], drums: 'rock' },
    l3: { seed: 338, root: 50, scale: 'phryg', bpm: 168, prog: [0, 1, 0, 6, 0, 1, 3, 4], drums: 'fast' },
    l4: { seed: 349, root: 54, scale: 'dorian', bpm: 176, prog: [0, 6, 5, 6, 0, 6, 3, 4], drums: 'fast', arp: 1 },
    l5: { seed: 356, root: 51, scale: 'harm', bpm: 150, prog: [0, 5, 3, 4, 0, 5, 1, 4], drums: 'half', arp: 1 },
    l6: { seed: 367, root: 53, scale: 'phryg', bpm: 172, prog: [0, 1, 5, 4, 0, 1, 6, 4], drums: 'fast', arp: 1 },
    boss: { seed: 389, root: 52, scale: 'harm', bpm: 182, prog: [0, 1, 0, 4, 0, 1, 5, 4], drums: 'fast', arp: 1 },
    win: { seed: 405, root: 60, scale: 'major', bpm: 128, prog: [0, 3, 4, 0, 5, 3, 4, 4], drums: 'rock', arp: 1 }
  };
  const CACHE = {};
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const RHY = [
    [1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0], [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0],
    [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0], [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 0],
    [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0]
  ];
  function makeSong(o) {
    const r = rng(o.seed), sc = SCALES[o.scale], bars = o.prog.length, N = bars * 16;
    const lead = new Array(N).fill(null), bass = new Array(N).fill(null), arp = new Array(N).fill(null), drum = new Array(N).fill(0);
    const dm = (deg, oct) => o.root + 12 * oct + sc[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7);
    const mot = [RHY[(r() * RHY.length) | 0], RHY[(r() * RHY.length) | 0]];
    let pat = null, cur = 4;
    for (let b = 0; b < bars; b++) {
      const ch = o.prog[b];
      const rh = (b % 4 === 3) ? [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0] : mot[(b >> 1) % 2];
      let degs;
      if (b % 2 === 1 && pat && b % 4 !== 3) degs = pat.map(d => d == null ? null : d - o.prog[b - 1] + ch);
      else {
        degs = [];
        for (let i = 0; i < 16; i++) {
          if (!rh[i]) { degs.push(null); continue; }
          const tones = [ch, ch + 2, ch + 4, ch + 7, ch + 1, ch + 3, ch + 5];
          let best = tones[0], bd = 99;
          for (let k = 0; k < 3; k++) { const c = tones[(r() * (r() < 0.75 ? 4 : 7)) | 0]; const dd = Math.abs(c - cur) + r() * 2; if (dd < bd) { bd = dd; best = c; } }
          if (b % 4 === 3 && i === 8) best = ch + 7 * (cur > 5 ? 1 : 0);
          cur = best; degs.push(best);
        }
        pat = degs;
      }
      const sect = b >= bars / 2 ? 1 : 0;
      for (let i = 0; i < 16; i++) {
        if (degs[i] == null) continue;
        let len = 1; while (i + len < 16 && degs[i + len] == null && len < 4) len++;
        lead[b * 16 + i] = { m: dm(degs[i], 1 + (sect && r() < 0.3 ? 1 : 0)), len };
      }
      const bp = o.drums === 'half' ? [0, 0, 7, 0] : [0, 12, 0, 12, 0, 12, 7, 12];
      for (let i = 0; i < 16; i += (o.drums === 'half' ? 4 : 2)) bass[b * 16 + i] = { m: dm(ch, -1) + bp[(i / (o.drums === 'half' ? 4 : 2)) % bp.length], len: o.drums === 'half' ? 3 : 2 };
      if (o.arp && sect) { const t3 = [0, 2, 4, 7]; for (let i = 0; i < 16; i++) arp[b * 16 + i] = { m: dm(ch + t3[i % 4], 1), len: 1 }; }
      for (let i = 0; i < 16; i++) {
        let d = 0;
        if (o.drums === 'rock') { if (i === 0 || i === 8 || i === 10) d = 1; else if (i === 4 || i === 12) d = 2; else if (i % 2 === 0) d = 3; }
        else if (o.drums === 'fast') { if (i % 4 === 0) d = 1; else if (i % 8 === 4) d = 2; else if (i % 2 === 0) d = 3; if (i === 6 || i === 14) d = 2; }
        else { if (i === 0) d = 1; else if (i === 8) d = 2; else if (i % 4 === 2) d = 3; }
        drum[b * 16 + i] = d;
      }
    }
    return { bpm: o.bpm, N, lead, bass, arp, drum };
  }
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  function osc(t, f0, f1, dur, type, vol, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (type === 'tri') o.type = 'triangle'; else if (type === 'saw') o.type = 'sawtooth';
    else o.setPeriodicWave(pulses[type] || pulses.p25);
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.setValueAtTime(vol, t + Math.max(0.005, dur * 0.7)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(t, dur, vol, dest, hp, lp) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    let n = s;
    if (hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; n.connect(f); n = f; }
    if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; n.connect(f); n = f; }
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  }
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = on ? 0.32 : 0; master.connect(ctx.destination);
    mg = ctx.createGain(); mg.gain.value = 0.55; mg.connect(master);
    sg = ctx.createGain(); sg.gain.value = 0.8; sg.connect(master);
    for (const [k, d] of [['p12', 0.125], ['p25', 0.25], ['p50', 0.5]]) {
      const n = 32, re = new Float32Array(n), im = new Float32Array(n);
      for (let i = 1; i < n; i++) re[i] = (2 / (i * Math.PI)) * Math.sin(Math.PI * i * d);
      pulses[k] = ctx.createPeriodicWave(re, im);
    }
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(sched, 25);
  }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  function sched() {
    if (!ctx || !song) return;
    const sd = 60 / song.bpm / 4;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.12) {
      const i = step % song.N, t = nextT;
      const l = song.lead[i], b = song.bass[i], a = song.arp[i], d = song.drum[i];
      if (l) osc(t, mf(l.m), 0, l.len * sd * 0.92, 'p25', 0.11, mg);
      if (a) osc(t, mf(a.m + 12), 0, sd * 0.8, 'p12', 0.035, mg);
      if (b) osc(t, mf(b.m), 0, b.len * sd * 0.9, 'tri', 0.3, mg);
      if (d === 1) osc(t, 150, 40, 0.09, 'tri', 0.45, mg);
      else if (d === 2) noise(t, 0.12, 0.22, mg, 900, 0);
      else if (d === 3) noise(t, 0.03, 0.06, mg, 6000, 0);
      nextT += sd; step++;
      if (song.once && step >= song.N) { song = null; break; }
    }
  }
  function music(name) {
    if (!ctx) { songName = name; return; }
    if (name === songName && song) return;
    songName = name;
    if (!SONGS[name]) { song = null; return; }
    song = CACHE[name] || (CACHE[name] = makeSong(SONGS[name]));
    step = 0; nextT = ctx.currentTime + 0.06;
  }
  function stop() { song = null; songName = ''; }
  function jingle(notes, bpm) {
    if (!ctx) return; stop();
    const sd = 60 / bpm / 4; let t = ctx.currentTime + 0.05;
    for (const [m, len] of notes) { if (m) { osc(t, mf(m), 0, len * sd * 0.95, 'p25', 0.13, mg); osc(t, mf(m - 12), 0, len * sd * 0.95, 'tri', 0.25, mg); } t += len * sd; }
  }
  function sfx(n) {
    if (!ctx || !on) return;
    const t = ctx.currentTime + 0.005, s = sg;
    switch (n) {
      case 'swing': noise(t, 0.05, 0.08, s, 3000, 0); break;
      case 'punch': noise(t, 0.06, 0.3, s, 1500, 0); osc(t, 220, 90, 0.06, 'p50', 0.18, s); break;
      case 'hit': noise(t, 0.1, 0.35, s, 400, 0); osc(t, 160, 50, 0.1, 'p50', 0.2, s); break;
      case 'block': osc(t, 1300, 1700, 0.05, 'p25', 0.12, s); osc(t + 0.04, 1700, 1700, 0.05, 'p25', 0.08, s); break;
      case 'jump': osc(t, 260, 700, 0.13, 'p25', 0.12, s); break;
      case 'land': noise(t, 0.05, 0.12, s, 0, 600); break;
      case 'pick': [660, 880, 1320].forEach((f, i) => osc(t + i * 0.05, f, 0, 0.05, 'p25', 0.12, s)); break;
      case 'coin': osc(t, 990, 0, 0.05, 'p50', 0.1, s); osc(t + 0.05, 1320, 0, 0.09, 'p50', 0.1, s); break;
      case '1up': [523, 659, 784, 1046, 1318].forEach((f, i) => osc(t + i * 0.07, f, 0, 0.07, 'p25', 0.12, s)); break;
      case 'hurt': osc(t, 500, 90, 0.22, 'p25', 0.16, s); noise(t, 0.1, 0.2, s, 500, 0); break;
      case 'boom': noise(t, 0.5, 0.45, s, 0, 900); osc(t, 90, 30, 0.4, 'tri', 0.4, s); break;
      case 'shot': osc(t, 900, 250, 0.1, 'p12', 0.1, s); break;
      case 'special': osc(t, 200, 1200, 0.35, 'p25', 0.14, s); noise(t, 0.35, 0.15, s, 2000, 0); break;
      case 'select': osc(t, 880, 0, 0.05, 'p25', 0.1, s); break;
      case 'start': [523, 784, 1046].forEach((f, i) => osc(t + i * 0.08, f, 0, 0.09, 'p25', 0.13, s)); break;
      case 'zap': noise(t, 0.3, 0.3, s, 2500, 0); osc(t, 1800, 300, 0.25, 'saw', 0.06, s); break;
      case 'roar': osc(t, 110, 70, 0.5, 'saw', 0.12, s); noise(t, 0.4, 0.15, s, 0, 500); break;
      case 'warn': osc(t, 1200, 0, 0.07, 'p50', 0.09, s); osc(t + 0.1, 1200, 0, 0.07, 'p50', 0.09, s); break;
      case 'gun': osc(t, 1100, 420, 0.06, 'p12', 0.07, s); break;
      case 'mgun': osc(t, 900, 500, 0.04, 'p12', 0.06, s); break;
      case 'spread': osc(t, 700, 200, 0.09, 'p25', 0.08, s); noise(t, 0.04, 0.06, s, 3000, 0); break;
      case 'laser': osc(t, 1800, 600, 0.16, 'p25', 0.08, s); osc(t, 2400, 900, 0.12, 'p12', 0.04, s); break;
      case 'fire': osc(t, 300, 600, 0.12, 'p50', 0.07, s); noise(t, 0.08, 0.06, s, 1500, 0); break;
      case 'tink': osc(t, 2200, 2000, 0.03, 'p25', 0.05, s); break;
      case 'ehit': noise(t, 0.05, 0.12, s, 2000, 0); break;
      case 'eshot': osc(t, 500, 300, 0.07, 'p50', 0.05, s); break;
      case 'die': [784, 659, 523, 392, 262].forEach((f, i) => osc(t + i * 0.07, f, f * 0.9, 0.08, 'p25', 0.12, s)); break;
      case 'gift': [1046, 1318, 1568, 2093].forEach((f, i) => osc(t + i * 0.04, f, 0, 0.05, 'p12', 0.1, s)); break;
      case 'bomb': noise(t, 0.9, 0.5, s, 0, 1200); osc(t, 120, 30, 0.8, 'tri', 0.45, s); [1568, 1318, 1046].forEach((f, i) => osc(t + 0.1 + i * 0.08, f, 0, 0.08, 'p25', 0.08, s)); break;
      case 'shield': osc(t, 400, 1600, 0.3, 'p25', 0.1, s); osc(t + 0.1, 600, 2000, 0.3, 'p12', 0.06, s); break;
      case 'fall': osc(t, 700, 200, 0.35, 'p25', 0.12, s); break;
    }
  }
  return {
    init, resume, music, stop, sfx,
    clear() { jingle([[72, 2], [76, 2], [79, 2], [84, 6], [0, 2], [81, 2], [84, 8]], 140); },
    over() { jingle([[67, 4], [63, 4], [60, 4], [55, 12]], 110); },
    get on() { return on; },
    set on(v) { on = !!v; if (master) master.gain.value = on ? 0.32 : 0; },
    get ready() { return !!ctx; }
  };
})();
