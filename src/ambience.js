// The town's own sounds, under the music: crowd chatter, the lion dance's drum and gong,
// firecrackers and fireworks, bowls and chopsticks at the reunion dinner. Pure Web Audio, no files.
// main.js sets the levels every frame from the hour and how close the camera is; everything is quiet and soft.

export function createAmbience(music) {
  let ctx = null, out = null, noise = null, timer = null;
  const lv = { crowd: 0, lion: 0, dinner: 0, crackle: 0 }; // wanted levels, 0..1
  let crowdG = null, nextLion = 0, lionStep = 0, nextClink = 0, nextCrack = 0, nextPop = 0;

  function setup() {
    ctx = music.ctx; if (!ctx) return false;
    out = ctx.createGain(); out.gain.value = 0.6; /* kept under the music */ out.connect(music.bus());
    // two seconds of noise, reused by everything
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.6 + b * 3; } // a little pinker than white
    noise = buf;
    // crowd: a few "voices" of band-passed noise whose formant and loudness jump about like syllables
    crowdG = ctx.createGain(); crowdG.gain.value = 0; crowdG.connect(out);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(crowdG);
    crowdG.voices = [];
    for (let i = 0; i < 5; i++) {
      const src = loopNoise(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = 4 + Math.random() * 3; f.frequency.value = 500; g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(lp);
      crowdG.voices.push({ f, g, t: 0, low: 260 + i * 70 });
    }
    timer = setInterval(tick, 60);
    return true;
  }
  function loopNoise() { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 1.8); return s; }
  // a short noise burst through a filter
  function hit(t, { type = 'highpass', freq = 2000, q = 0.8, dur = 0.05, amp = 0.3, attack = 0.002 } = {}) {
    const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  function tone(t, freq, { dur = 0.3, amp = 0.2, type = 'sine', drop = 1 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
    o.frequency.setValueAtTime(freq, t); if (drop !== 1) o.frequency.exponentialRampToValueAtTime(freq * drop, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  // 咚 the big drum, 锵 the cymbals, 锣 the gong
  const drum = (t, a) => { tone(t, 110, { dur: 0.45, amp: 0.55 * a, drop: 0.45 }); hit(t, { type: 'lowpass', freq: 600, dur: 0.08, amp: 0.25 * a }); };
  const cymbal = (t, a) => { hit(t, { type: 'bandpass', freq: 6500, q: 0.6, dur: 0.5, amp: 0.22 * a }); hit(t, { type: 'highpass', freq: 9000, dur: 0.25, amp: 0.1 * a }); };
  const gong = (t, a) => { for (const [f, k] of [[392, 1], [523, 0.5], [870, 0.3]]) tone(t, f, { dur: 1.1, amp: 0.07 * a * k, type: 'triangle', drop: 0.97 }); };
  // the lion's rhythm: 咚 咚 锵 · 咚 咚 锵 · 咚咚咚 锵 锵 锣
  const BEAT = [['d', 'd', 'c', '-'], ['d', 'd', 'c', '-'], ['d', 'd', 'd', 'c'], ['-', 'c', 'g', '-']].flat();

  function tick() {
    if (!music.on || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // chatter
    crowdG.gain.setTargetAtTime(lv.crowd * 0.5 + lv.dinner * 0.25, now, 0.6);
    for (const v of crowdG.voices) {
      if (now < v.t) continue;
      v.t = now + 0.09 + Math.random() * 0.22;
      v.f.frequency.setTargetAtTime(v.low + Math.random() * (Math.random() < 0.3 ? 1800 : 700), now, 0.03);
      v.g.gain.setTargetAtTime(Math.random() < 0.25 ? 0 : 0.25 + Math.random() * 0.5, now, 0.04);
    }
    // the lion dance band
    if (lv.lion > 0.02) {
      if (nextLion < now) nextLion = now + 0.05;
      while (nextLion < now + 0.25) {
        const s = BEAT[lionStep++ % BEAT.length], a = lv.lion * (0.85 + Math.random() * 0.3);
        if (s === 'd') drum(nextLion, a); else if (s === 'c') cymbal(nextLion, a); else if (s === 'g') gong(nextLion, a);
        nextLion += 0.19;
      }
    }
    // bowls, spoons and chopsticks round the table
    if (lv.dinner > 0.02 && now > nextClink) {
      nextClink = now + 0.25 + Math.random() * 1.1;
      const f = 1900 + Math.random() * 1600;
      tone(now, f, { dur: 0.25, amp: 0.05 * lv.dinner, type: 'sine' }); tone(now, f * 2.7, { dur: 0.12, amp: 0.02 * lv.dinner });
      if (Math.random() < 0.4) hit(now + 0.08, { type: 'bandpass', freq: 3200, q: 3, dur: 0.03, amp: 0.05 * lv.dinner }); // chopsticks
    }
    // a string of firecrackers: rapid sharp cracks, the odd louder bang
    if (lv.crackle > 0.02) {
      if (nextCrack < now) nextCrack = now + 0.02;
      while (nextCrack < now + 0.12) {
        const big = Math.random() < 0.08;
        hit(nextCrack, { type: 'highpass', freq: big ? 700 : 1600 + Math.random() * 1500, dur: big ? 0.12 : 0.02 + Math.random() * 0.025, amp: lv.crackle * (big ? 0.5 : 0.12 + Math.random() * 0.2) });
        nextCrack += 0.018 + Math.random() * 0.05;
      }
    }
    // now and then, a string going off somewhere far away in the town
    if (lv.distant && now > nextPop) {
      nextPop = now + 8 + Math.random() * 14;
      const n = 20 + Math.floor(Math.random() * 30);
      for (let i = 0; i < n; i++) hit(now + i * (0.03 + Math.random() * 0.04), { type: 'bandpass', freq: 1400, q: 0.7, dur: 0.03, amp: 0.03 * lv.distant * (0.5 + Math.random()) });
    }
  }

  return {
    set(levels) { Object.assign(lv, levels); if (!ctx && music.ctx) setup(); },
    // a firework bursting overhead: a soft boom, then a fizzle of sparks (farther = quieter, and later)
    boom(dist) {
      if (!ctx || !music.on) return;
      const a = Math.max(0.05, Math.min(1, 40 / (dist + 10))), t = ctx.currentTime + Math.min(0.5, dist / 340);
      hit(t, { type: 'lowpass', freq: 220, dur: 1.3, amp: 0.5 * a, attack: 0.01 });
      tone(t, 70, { dur: 0.6, amp: 0.25 * a, drop: 0.6 });
      for (let i = 0; i < 10; i++) hit(t + 0.15 + Math.random() * 0.8, { type: 'highpass', freq: 4000, dur: 0.02, amp: 0.04 * a });
    },
    // a rocket going up: a rising whistle
    whistle(dist) {
      if (!ctx || !music.on) return;
      const a = Math.max(0.05, Math.min(1, 30 / (dist + 10))), t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(2300 + Math.random() * 600, t + 0.6);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.04 * a, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.7);
    },
  };
}
