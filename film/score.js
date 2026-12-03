// Render the trailer's soundtrack offline (same synth voices as src/music.js + src/ambience.js), cued to the shots.
// usage: node film/score.js [seconds]  ->  film/out/score.wav
const T = '/Users/liyuanyuan/Desktop/Work/Wanaka/linkedin-20s/tools/node_modules/';
const puppeteer = require(T + 'puppeteer-core');
const fs = require('fs'), path = require('path');
const LEN = +(process.argv[2] || 8);

function score(LEN) {
  // ---------- tiny seeded random so every render sounds the same ----------
  let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const SR = 48000, ctx = new OfflineAudioContext(2, Math.ceil(SR * LEN), SR);
  const BASE = 146.83, STEPS = [0, 2, 4, 7, 9];
  const note = (d) => BASE * Math.pow(2, (Math.floor(d / 5) * 12 + STEPS[((d % 5) + 5) % 5]) / 12);

  // master: glue compressor, then a fade at the very end
  const master = ctx.createGain(); master.gain.setValueAtTime(0.9, 0); master.gain.setValueAtTime(0.9, LEN - 0.25); master.gain.linearRampToValueAtTime(0.0001, LEN); // just enough not to click
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
  comp.connect(master); master.connect(ctx.destination);
  const len = SR * 3.2, rb = ctx.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) { const d = rb.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  const cv = ctx.createConvolver(); cv.buffer = rb; const wet = ctx.createGain(); wet.gain.value = 0.5; cv.connect(wet); wet.connect(comp);
  const dry = ctx.createGain(); dry.gain.value = 0.8; dry.connect(comp);
  const mus = ctx.createGain(); mus.gain.value = 1; mus.connect(dry); mus.connect(cv);
  const sfx = ctx.createGain(); sfx.gain.value = 0.75; sfx.connect(comp); const sfxVerb = ctx.createGain(); sfxVerb.gain.value = 0.25; sfx.connect(sfxVerb); sfxVerb.connect(cv);

  // sheng-like pad that breathes in at the start and swells at dusk
  const pad = ctx.createGain(); pad.gain.setValueAtTime(0.0001, 0); pad.gain.exponentialRampToValueAtTime(0.03, 1.6); pad.gain.setValueAtTime(0.03, 6.2); pad.gain.linearRampToValueAtTime(0.045, 7.4); pad.gain.linearRampToValueAtTime(0.02, 8.6);
  const plp = ctx.createBiquadFilter(); plp.type = 'lowpass'; plp.frequency.value = 900; pad.connect(plp); plp.connect(mus);
  for (const [f, det] of [[BASE, -4], [BASE * 1.5, 3], [BASE * 2, 5], [BASE * 2.25, -3]]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; o.connect(pad); o.start(0); }

  function pluck(t, freq, vel = 1, ln = 2.2, bend = false) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.7;
    f.frequency.setValueAtTime(Math.min(9000, freq * 9), t); f.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.6), t + 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + ln);
    for (const [type, m, amp] of [['triangle', 1, 1], ['sine', 2, 0.35], ['sine', 3, 0.12]]) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; a.gain.value = amp; o.frequency.setValueAtTime(freq * m, t);
      if (bend) { o.frequency.setValueAtTime(freq * m, t + 0.18); o.frequency.linearRampToValueAtTime(freq * m * 1.06, t + 0.38); o.frequency.linearRampToValueAtTime(freq * m, t + 0.75); }
      o.connect(a); a.connect(g); o.start(t); o.stop(t + ln + 0.1);
    }
    g.connect(f); f.connect(mus);
  }
  const gliss = (t, from, n, step = 0.045, vel = 0.3) => { for (let k = 0; k < n; k++) pluck(t + k * step, note(from + k), vel, 1.3); };

  // noise for the town sounds
  const nb = ctx.createBuffer(1, SR * 2, SR), nd = nb.getChannelData(0); let b = 0;
  for (let i = 0; i < nd.length; i++) { const w = rnd() * 2 - 1; b = 0.97 * b + 0.03 * w; nd[i] = w * 0.6 + b * 3; }
  function hit(t, { type = 'highpass', freq = 2000, q = 0.8, dur = 0.05, amp = 0.3, attack = 0.002, pan = 0 } = {}) {
    const s = ctx.createBufferSource(); s.buffer = nb; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = ctx.createStereoPanner(); p.pan.value = pan; s.connect(f); f.connect(g); g.connect(p); p.connect(sfx); s.start(t, rnd() * 1.5); s.stop(t + dur + 0.05);
  }
  function tone(t, freq, { dur = 0.3, amp = 0.2, type = 'sine', drop = 1 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (drop !== 1) o.frequency.exponentialRampToValueAtTime(freq * drop, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  const drum = (t, a) => { tone(t, 110, { dur: 0.45, amp: 0.55 * a, drop: 0.45 }); hit(t, { type: 'lowpass', freq: 600, dur: 0.08, amp: 0.25 * a }); };
  const cymbal = (t, a) => { hit(t, { type: 'bandpass', freq: 6500, q: 0.6, dur: 0.5, amp: 0.2 * a, pan: -0.2 }); hit(t, { type: 'highpass', freq: 9000, dur: 0.25, amp: 0.09 * a, pan: 0.2 }); };
  const gong = (t, a) => { for (const [f, k] of [[392, 1], [523, 0.5], [870, 0.3]]) tone(t, f, { dur: 1.4, amp: 0.08 * a * k, type: 'triangle', drop: 0.97 }); };
  function crowd(t0, t1, lvl) { // chatter: band-passed noise voices jumping like syllables
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t0); out.gain.linearRampToValueAtTime(lvl, t0 + 0.4); out.gain.setValueAtTime(lvl, t1 - 0.4); out.gain.linearRampToValueAtTime(0.0001, t1);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(out); out.connect(sfx);
    for (let i = 0; i < 5; i++) {
      const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4 + rnd() * 3; const g = ctx.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(lp); s.start(t0, rnd()); s.stop(t1);
      for (let t = t0; t < t1; t += 0.09 + rnd() * 0.22) { f.frequency.setTargetAtTime(260 + i * 70 + rnd() * (rnd() < 0.3 ? 1800 : 700), t, 0.03); g.gain.setTargetAtTime(rnd() < 0.25 ? 0 : 0.25 + rnd() * 0.5, t, 0.04); }
    }
  }
  function crackle(t0, t1, lvl, pan = 0) {
    for (let t = t0; t < t1; t += 0.018 + rnd() * 0.05) { const k = 1 - (t - t0) / (t1 - t0) * 0.6, big = rnd() < 0.08;
      hit(t, { type: 'highpass', freq: big ? 700 : 1600 + rnd() * 1500, dur: big ? 0.12 : 0.02 + rnd() * 0.025, amp: lvl * k * (big ? 0.5 : 0.12 + rnd() * 0.2), pan: pan + (rnd() - 0.5) * 0.6 }); }
  }
  const whistle = (t, a) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(2300 + rnd() * 600, t + 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * a, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + 0.7); };
  const boom = (t, a, pan = 0) => { hit(t, { type: 'lowpass', freq: 220, dur: 1.3, amp: 0.55 * a, attack: 0.01, pan }); tone(t, 70, { dur: 0.6, amp: 0.3 * a, drop: 0.6 }); for (let i = 0; i < 12; i++) hit(t + 0.15 + rnd() * 0.9, { type: 'highpass', freq: 4000, dur: 0.02, amp: 0.05 * a, pan: pan + (rnd() - 0.5) }); };

  // ---------- the cue sheet (shot starts: 0, 1.9, 3.3, 4.6, 6.2; ends 8.0) ----------
  const S1 = 1.9, S2 = 3.3, S3 = 4.6, S4 = 6.2;
  // dawn: one low string, a rising glissando, the melody waking
  pluck(0.0, note(0) / 2, 0.6, 3.4); gliss(0.15, 3, 8, 0.05, 0.26);
  pluck(0.75, note(9), 0.85, 2.2, true); pluck(1.25, note(10), 0.6, 1.5); pluck(1.6, note(12), 0.8, 2);
  for (let i = 0; i < 18; i++) hit(0.9 + i * (0.03 + rnd() * 0.04), { type: 'bandpass', freq: 1400, q: 0.7, dur: 0.03, amp: 0.025 * (0.5 + rnd()), pan: 0.6 }); // a far string of crackers
  // market: the tune picks up, the street chatters
  crowd(S1 - 0.2, S2 + 0.2, 0.5); pluck(S1, note(3) / 2, 0.5, 2.4);
  [[0, 12], [0.17, 11], [0.34, 9], [0.51, 10], [0.68, 12, 1], [1.02, 14], [1.19, 12]].forEach(([t, d, l]) => pluck(S1 + t, note(d), l ? 0.9 : 0.6, l ? 1.8 : 1.2));
  // lion dance: the band takes over (咚 咚 锵 · 咚 咚 锵 · 咚咚咚 锵)
  const BEAT = 'ddc-ddc-dddc-cg-'.split('');
  for (let k = 0, t = S2; t < S3 + 0.05; k++, t += 0.16) { const s = BEAT[k % 16], a = 0.95 * (t > S3 - 0.2 ? 0.5 : 1); if (s === 'd') drum(t, a); else if (s === 'c') cymbal(t, a); else if (s === 'g') gong(t, a); }
  crowd(S2 - 0.1, S3 + 0.2, 0.35); pluck(S2, note(0) / 2, 0.6, 1.8); pluck(S2 + 0.64, note(12), 0.5, 1.2);
  // dusk: slower, warmer; bowls and chopsticks far below
  gong(S3, 0.7); pluck(S3, note(0) / 2, 0.6, 3);
  [[0.15, 9, 1], [0.65, 7], [1.05, 5, 1]].forEach(([t, d, l]) => pluck(S3 + t, note(d), l ? 0.85 : 0.6, l ? 2.4 : 1.6, !!l));
  crowd(S3 - 0.1, S4 + 0.2, 0.18);
  for (let t = S3 + 0.1; t < S4; t += 0.25 + rnd() * 0.4) { const f = 1900 + rnd() * 1600; tone(t, f, { dur: 0.25, amp: 0.035, type: 'sine' }); }
  // midnight: rockets, the sky opens, the title chord
  [S4 - 0.15, S4 - 0.03, S4 + 0.1, S4 + 0.25].forEach((t, i) => whistle(t, 0.8 - i * 0.1));
  [[0.05, 0.6, 0.3], [0.35, 0.8, -0.4], [0.48, 0.7, 0.5], [0.6, 1, 0.1], [0.72, 0.75, -0.6], [0.9, 0.6, 0.6], [1.15, 0.5, -0.3]].forEach(([t, a, p]) => boom(S4 + t, a, p));
  crackle(S4 + 0.1, 8.0, 0.5, -0.3); crackle(S4 + 0.3, 8.0, 0.38, 0.4);
  gliss(S4 + 0.15, 5, 10, 0.04, 0.3);
  for (const [d, v] of [[0, 0.7], [5, 0.6], [7, 0.55], [9, 0.55], [12, 0.6], [14, 0.45]]) pluck(S4 + 0.6, d ? note(d) : note(0) / 2, v, 3);
  return ctx.startRendering().then((buf) => {
    const L = buf.getChannelData(0), R = buf.getChannelData(1); let peak = 0;
    for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    const g = 0.89 / (peak || 1), out = new Int16Array(L.length * 2);
    for (let i = 0; i < L.length; i++) { out[2 * i] = Math.max(-1, Math.min(1, L[i] * g)) * 32767; out[2 * i + 1] = Math.max(-1, Math.min(1, R[i] * g)) * 32767; }
    let s = ''; const u8 = new Uint8Array(out.buffer); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return { sr: SR, peak, pcm: btoa(s) };
  });
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  const page = await browser.newPage();
  const { sr, peak, pcm } = await page.evaluate(`(${score.toString()})(${LEN})`);
  await browser.close();
  const data = Buffer.from(pcm, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  const out = path.join(__dirname, 'out', 'score.wav'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.concat([h, data]));
  console.log('score.wav', (data.length / 4 / sr).toFixed(2) + 's', 'peak', peak.toFixed(3));
})();
