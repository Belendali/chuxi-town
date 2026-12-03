// Generative background music in a Chinese style: a guzheng-like plucked melody on the pentatonic scale
// (with the odd glissando and pitch bend), soft bass plucks, and a quiet sheng-like pad, all through a long reverb.
// Pure Web Audio, no files. Browsers only let audio start after a click or key press.

const BASE = 146.83; // D3
const STEPS = [0, 2, 4, 7, 9]; // gong shang jue zhi yu
const note = (deg) => BASE * Math.pow(2, (Math.floor(deg / 5) * 12 + STEPS[((deg % 5) + 5) % 5]) / 12);

export function createMusic() {
  let ctx = null, master = null, wet = null, dry = null, timer = null, padNodes = [];
  let next = 0, beat = 0, deg = 7, night = 0, on = true, started = false;

  function reverb() {
    const len = ctx.sampleRate * 3.2, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const cv = ctx.createConvolver(); cv.buffer = buf; return cv;
  }

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    master.connect(ctx.destination);
    dry = ctx.createGain(); dry.gain.value = 0.75; dry.connect(master);
    const cv = reverb(); wet = ctx.createGain(); wet.gain.value = 0.55;
    cv.connect(wet); wet.connect(master);
    dry.cv = cv;
    // sheng-like pad: a soft open fifth that breathes
    const padOut = ctx.createGain(); padOut.gain.value = 0.022;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    padOut.connect(lp); lp.connect(dry); lp.connect(cv);
    for (const [f, det] of [[BASE, -4], [BASE * 1.5, 3], [BASE * 2, 5], [BASE * 2.25, -3]]) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det;
      const g = ctx.createGain(); g.gain.value = 0.5;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.05 + Math.random() * 0.07; lg.gain.value = 0.35;
      lfo.connect(lg); lg.connect(g.gain); lfo.start(); o.connect(g); g.connect(padOut); o.start();
      padNodes.push(o, lfo);
    }
  }

  // one guzheng-ish pluck
  function pluck(t, freq, vel = 1, len = 2.2, bend = false) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 0.7;
    f.frequency.setValueAtTime(Math.min(9000, freq * 9), t); f.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.6), t + 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    for (const [type, mult, amp] of [['triangle', 1, 1], ['sine', 2, 0.35], ['sine', 3, 0.12]]) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; a.gain.value = amp;
      o.frequency.setValueAtTime(freq * mult, t);
      if (bend) { // press the string after plucking: the note slides up and back, very zheng
        o.frequency.setValueAtTime(freq * mult, t + 0.18);
        o.frequency.linearRampToValueAtTime(freq * mult * 1.06, t + 0.38);
        o.frequency.linearRampToValueAtTime(freq * mult, t + 0.75);
      }
      o.connect(a); a.connect(g); o.start(t); o.stop(t + len + 0.1);
    }
    g.connect(f); f.connect(dry); f.connect(dry.cv);
  }

  function schedule() {
    const spb = 60 / (night ? 58 : 70) / 2; // eighth notes
    while (next < ctx.currentTime + 0.4) {
      const bar = beat % 16;
      if (bar === 0) {
        pluck(next, note(0) / 2, 0.55, 3.4);
        if (Math.random() < 0.35) for (let k = 0; k < 6; k++) pluck(next + k * 0.045, note(5 + k), 0.28, 1.2); // glissando
      }
      if (bar === 8) pluck(next, note(Math.random() < 0.5 ? 3 : 4) / 2, 0.45, 3);
      const play = Math.random() < (night ? 0.38 : 0.55) && !(bar % 2 && Math.random() < 0.5);
      if (play) {
        deg = Math.max(4, Math.min(13, deg + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
        const long = bar % 4 === 0;
        pluck(next, note(deg), long ? 0.9 : 0.65, long ? 2.6 : 1.6, long && Math.random() < 0.3);
        if (Math.random() < 0.12) pluck(next, note(deg - 5), 0.4, 2); // octave double
      }
      next += spb * (Math.random() < 0.08 ? 1.5 : 1);
      beat++;
    }
  }

  let sfx = null;
  const api = {
    // a bus for the town's sounds, under the same on/off switch as the music
    get ctx() { return ctx; },
    bus() { if (!ctx) return null; if (!sfx) { sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(master); } return sfx; },
    get on() { return on; },
    get started() { return started; },
    start() {
      if (!on) return;
      if (!ctx) setup();
      if (ctx.state === 'suspended') ctx.resume();
      if (!started) { started = true; next = ctx.currentTime + 0.2; timer = setInterval(schedule, 100); }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.5, ctx.currentTime, 1.2);
    },
    setOn(v) {
      on = v;
      if (v) api.start();
      else if (ctx) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0, ctx.currentTime, 0.3); }
    },
    setNight(n) { night = n > 0.5 ? 1 : 0; },
    // a bright little run for a finished task
    chime() { if (!ctx || !on) return; const t = ctx.currentTime + 0.02; [7, 9, 10, 12, 14].forEach((d, i) => pluck(t + i * 0.08, note(d), 0.75, 1.8)); },
  };
  return api;
}
