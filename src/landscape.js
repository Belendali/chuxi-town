// The world around the town: a round terrace sitting in a lake, rings of mountains,
// a painted sky dome with sun and moon, and drifting auspicious clouds.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, mesh, V } from './town.js';

export const DISC = { x: 0, z: -6, r: 52 };

const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// The shore is not a perfect circle: its radius wobbles with the angle (a = atan2(z, x) around the disc centre).
export function rimR(a) {
  return DISC.r * (1.03 + 0.045 * Math.sin(3 * a + 1.1) + 0.03 * Math.sin(5 * a + 0.4) + 0.018 * Math.sin(11 * a + 2.3) + 0.01 * Math.sin(19 * a + 0.7));
}
const RIM_DROP = 1.3; // the grass bank slopes down this much toward the water
const topY = (rr) => { const s = smooth(0.9, 1, rr); return -RIM_DROP * s * s; };
let _ls = 3;
const lr = () => ((_ls = (_ls * 16807) % 2147483647) / 2147483647);

// ---------- round terrace ----------
export function makeTerrace() {
  const g = new THREE.Group();
  // top surface: a disc with the painted colour bands of the poster
  const geo = new THREE.CircleGeometry(DISC.r, 160, 0, Math.PI * 2);
  // add rings so vertex colours have resolution
  const ring = new THREE.RingGeometry(0.01, DISC.r, 160, 60);
  ring.rotateX(-Math.PI / 2);
  geo.dispose();
  const p = ring.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const stops = [
    [-60, 0xcfe0a4], [-40, 0xd9e6b0], [-26, 0xf1e3c4], [7, 0xf3e4c6], [17.5, 0xf5e8cf],
    [19.8, 0xa6de86], [25, 0xd6e88a], [30, 0xf3df8e], [35, 0xf7b8c6], [42, 0xf39cbc], [60, 0xf6a88a],
  ].map(([z, h]) => [z, new THREE.Color(h)]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + DISC.x, z0 = p.getZ(i) + DISC.z;
    const z = z0 + Math.sin(x * 0.13) * 1.1 + Math.sin(x * 0.045 + 1.3) * 2.0;
    let k = 0; while (k < stops.length - 2 && z > stops[k + 1][0]) k++;
    const [za, ca] = stops[k], [zb, cb] = stops[k + 1];
    c.copy(ca).lerp(cb, smooth(za, zb, z));
    // a soft darker rim near the edge of the terrace
    const rr = Math.hypot(p.getX(i), p.getZ(i)) / DISC.r;
    c.offsetHSL(0, 0.05 * rr, -0.06 * smooth(0.82, 1, rr));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  // grass bank and a sandy lip toward the edge, then bend the edge into the wobbly shore and let it slope down
  const grass = new THREE.Color(0x9fcf7e), sand = new THREE.Color(0xecd5b0);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), rr = r / DISC.r, a = Math.atan2(z, x);
    c.setRGB(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
    c.lerp(grass, smooth(0.86, 0.95, rr) * (0.5 + 0.2 * Math.sin(a * 7)));
    c.lerp(sand, smooth(0.975, 1, rr) * 0.8);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    const k = smooth(0.7, 1, rr), sc = 1 + (rimR(a) / DISC.r - 1) * k;
    const bump = 0.22 * Math.sin(x * 0.5) * Math.sin(z * 0.6) * smooth(0.85, 0.93, rr) * (1 - smooth(0.97, 1, rr));
    p.setXYZ(i, x * sc, topY(rr) + bump, z * sc);
  }
  ring.computeVertexNormals();
  ring.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const wc = document.createElement('canvas'); wc.width = wc.height = 1024;
  const wg = wc.getContext('2d'); wg.fillStyle = '#ffffff'; wg.fillRect(0, 0, 1024, 1024);
  const tints = ['255,190,210', '190,235,200', '255,230,170', '200,210,255', '255,255,255'];
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 1024, y = Math.random() * 1024, r = 20 + Math.random() * 90, tc = tints[Math.floor(Math.random() * tints.length)];
    const gr = wg.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${tc},0.28)`); gr.addColorStop(0.7, `rgba(${tc},0.12)`); gr.addColorStop(1, `rgba(${tc},0)`);
    wg.fillStyle = gr; wg.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 4000; i++) { wg.fillStyle = `rgba(120,90,80,${Math.random() * 0.06})`; wg.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
  const wtex = new THREE.CanvasTexture(wc); wtex.colorSpace = THREE.SRGBColorSpace;
  const top = mesh(ring, toon(0xffffff, { unique: true, vertexColors: true, map: wtex }), false, true);
  top.position.set(DISC.x, -0.01, DISC.z);
  g.add(top);
  g.add(makeShore());
  return g;
}

// ---------- shore ----------
// An earthy bank under the wobbly edge, a foam line where it meets the lake, and rocks, grass, shrubs and reeds.
function makeShore() {
  const g = new THREE.Group();
  const N = 260, ROWS = 6, OUT = 2.4, DROP = 1.7, y0 = -RIM_DROP - 0.01;
  const pos = [], col = [], idx = [], c = new THREE.Color();
  const layers = [[0, 0xe9cfa6], [0.22, 0xdca184], [0.5, 0xc97f7e], [0.8, 0x9a6680], [1, 0x7c5a7c]].map(([t, h]) => [t, new THREE.Color(h)]);
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, R0 = rimR(a);
    for (let j = 0; j <= ROWS; j++) {
      const t = j / ROWS;
      const wob = j === 0 ? 0 : (Math.sin(a * 23 + j * 1.7) * 0.35 + Math.sin(a * 41 + j) * 0.2) * t;
      const r = R0 + OUT * Math.pow(t, 0.8) + wob;
      pos.push(DISC.x + Math.cos(a) * r, y0 - DROP * t, DISC.z + Math.sin(a) * r);
      let k = 0; while (k < layers.length - 2 && t > layers[k + 1][0]) k++;
      c.copy(layers[k][1]).lerp(layers[k + 1][1], (t - layers[k][0]) / (layers[k + 1][0] - layers[k][0]));
      c.offsetHSL(0, 0, Math.sin(a * 17 + t * 9) * 0.03);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < ROWS; j++) {
    const A = i * (ROWS + 1) + j, B = A + ROWS + 1;
    idx.push(A, A + 1, B, B, A + 1, B + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  g.add(mesh(geo, toon(0xffffff, { unique: true, vertexColors: true, side: THREE.DoubleSide }), false, true));

  // foam where the bank meets the water
  const fp = [], fi = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, R = rimR(a) + OUT * 0.72;
    const w = 0.5 + 0.45 * Math.max(0, Math.sin(a * 13 + 0.5));
    fp.push(DISC.x + Math.cos(a) * R, -2.54, DISC.z + Math.sin(a) * R, DISC.x + Math.cos(a) * (R + w), -2.54, DISC.z + Math.sin(a) * (R + w));
    if (i < N) fi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi);
  g.add(new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })));

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  const place = (im, i, x, y, z, sx, sy, sz, ry, rx = 0, rz = 0) => {
    q.setFromEuler(e.set(rx, ry, rz)); m4.compose(pv.set(x, y, z), q, sv.set(sx, sy, sz)); im.setMatrixAt(i, m4);
  };
  const onTop = (a, rr) => { const R = rimR(a) * rr; return [DISC.x + Math.cos(a) * R, topY(rr), DISC.z + Math.sin(a) * R]; };

  // rocks along the bank and a few on the grass
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, toon(0xffffff, { unique: true, flatShading: true }), 70);
  const rockCols = [0xcbb9c4, 0xb5a8cc, 0xdcc3b2, 0xa99ab8].map((h) => new THREE.Color(h));
  for (let i = 0; i < 70; i++) {
    const a = lr() * Math.PI * 2, R0 = rimR(a);
    let x, y, z;
    if (i < 56) { const t = 0.15 + lr() * 0.8, r = R0 + OUT * t; x = DISC.x + Math.cos(a) * r; z = DISC.z + Math.sin(a) * r; y = y0 - DROP * t + 0.15; }
    else [x, y, z] = onTop(a, 0.9 + lr() * 0.07);
    const s = 0.45 + lr() * (i % 9 === 0 ? 1.4 : 0.8);
    place(rocks, i, x, y, z, s * (1 + lr() * 0.5), s * (0.5 + lr() * 0.3), s, lr() * 6, lr() * 0.4, lr() * 0.4);
    rocks.setColorAt(i, rockCols[i % rockCols.length]);
  }
  rocks.castShadow = true; rocks.receiveShadow = true;
  g.add(rocks);

  // grass tufts: three blades each
  const blade = new THREE.ConeGeometry(0.12, 1, 4).translate(0, 0.5, 0);
  const TUFTS = 190, grassM = new THREE.InstancedMesh(blade, toon(0xffffff, { unique: true, flatShading: true }), TUFTS * 3);
  const gCols = [0x7fbf6a, 0x9fd27a, 0x5ea56c, 0xb7d98a].map((h) => new THREE.Color(h));
  for (let i = 0; i < TUFTS; i++) {
    const a = lr() * Math.PI * 2, [x, y, z] = onTop(a, 0.86 + lr() * 0.13), h = 0.5 + lr() * 0.7, col = gCols[i % gCols.length];
    for (let k = 0; k < 3; k++) {
      place(grassM, i * 3 + k, x + (k - 1) * 0.15, y - 0.05, z + (k % 2) * 0.12, 1, h * (0.7 + k * 0.2), 1, lr() * 6, (k - 1) * 0.35, (lr() - 0.5) * 0.4);
      grassM.setColorAt(i * 3 + k, col);
    }
  }
  g.add(grassM);

  // round shrubs, some in blossom
  const shrubGeo = new THREE.IcosahedronGeometry(1, 1);
  const SHR = 46, shrubs = new THREE.InstancedMesh(shrubGeo, toon(0xffffff, { unique: true, flatShading: true }), SHR);
  const sCols = [0x5fa36e, 0x77b86e, 0x4c8f6a, 0xf3a3bd, 0xf7c0cf].map((h) => new THREE.Color(h));
  for (let i = 0; i < SHR; i++) {
    const a = lr() * Math.PI * 2, [x, y, z] = onTop(a, 0.9 + lr() * 0.07), s = 0.7 + lr() * 0.9;
    place(shrubs, i, x, y + s * 0.35, z, s * 1.2, s * 0.8, s, lr() * 6);
    shrubs.setColorAt(i, sCols[i % 7 < 5 ? i % 3 : 3 + (i % 2)]);
  }
  shrubs.castShadow = true;
  g.add(shrubs);

  // reeds standing in the shallows
  const reed = new THREE.ConeGeometry(0.06, 1, 3).translate(0, 0.5, 0);
  const RC = 34, reeds = new THREE.InstancedMesh(reed, toon(0xffffff, { unique: true }), RC * 5);
  const rCols = [0x8fbf6a, 0xc9b46a, 0x7aa860].map((h) => new THREE.Color(h));
  for (let i = 0; i < RC; i++) {
    const a = lr() * Math.PI * 2, r = rimR(a) + OUT + 0.6 + lr() * 1.8;
    const x = DISC.x + Math.cos(a) * r, z = DISC.z + Math.sin(a) * r;
    for (let k = 0; k < 5; k++) {
      place(reeds, i * 5 + k, x + (lr() - 0.5) * 0.8, -2.6, z + (lr() - 0.5) * 0.8, 1, 1.2 + lr() * 1.2, 1, 0, (lr() - 0.5) * 0.3, (lr() - 0.5) * 0.3);
      reeds.setColorAt(i * 5 + k, rCols[(i + k) % 3]);
    }
  }
  g.add(reeds);
  return g;
}

// ---------- lake ----------
export function makeLake() {
  const geo = new THREE.RingGeometry(DISC.r * 0.95, 900, 128, 30);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const near = new THREE.Color(0x3a7ff0), mid = new THREE.Color(0x8fb4f4), far = new THREE.Color(0xf6a6c8);
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    c.copy(near).lerp(mid, smooth(DISC.r + 4, 110, r)).lerp(far, smooth(110, 220, r));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = mesh(geo, toon(0xffffff, { unique: true, vertexColors: true }), false, true);
  m.position.set(DISC.x, -2.6, DISC.z);
  // a few painted ripple lines
  const ripples = new THREE.Group();
  const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, fog: true });
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, r = DISC.r + 8 + Math.random() * 50, L = 3 + Math.random() * 6;
    const rp = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.18).rotateX(-Math.PI / 2), rm);
    rp.position.set(DISC.x + Math.cos(a) * r, -2.5, DISC.z + Math.sin(a) * r);
    rp.rotation.y = -a + Math.PI / 2;
    ripples.add(rp);
  }
  const g = new THREE.Group(); g.add(m, ripples);
  return g;
}

// ---------- mountains ----------
// Pointed karst-like peaks in three colour layers (teal, pink, lavender), with mist between them.
let _seed = 7;
const rand = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647);

function peakGeo(r, h, low, high) {
  const geo = new THREE.ConeGeometry(1, 1, 9, 7).toNonIndexed();
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const cl = new THREE.Color(low), ch = new THREE.Color(high), jit = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = y + 0.5, ang = Math.atan2(z, x);
    const key = Math.round(ang * 100) + '|' + Math.round(t * 100);
    if (!jit.has(key)) jit.set(key, 0.82 + rand() * 0.36);
    const rr = r * Math.pow(1 - t, 1.45) * (t > 0.98 ? 0 : jit.get(key));
    p.setXYZ(i, Math.cos(ang) * rr, t * h, Math.sin(ang) * rr);
    c.copy(cl).lerp(ch, Math.pow(t, 0.75));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

function peakLayer({ rMin, rMax, n, hMin, hMax, wMin, wMax, low, high, frontAz, gap, frontScale }) {
  const geos = [];
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2 + rand() * 0.2;
    const d = Math.abs(Math.atan2(Math.sin(th - frontAz), Math.cos(th - frontAz)));
    if (d < gap) continue;
    const f = THREE.MathUtils.lerp(frontScale, 1, smooth(gap, gap + 1.2, d));
    const r = rMin + rand() * (rMax - rMin), h = (hMin + rand() * (hMax - hMin)) * f, w = wMin + rand() * (wMax - wMin);
    const g = peakGeo(w, h, low, high);
    g.rotateY(rand() * 6.28);
    g.translate(DISC.x + Math.cos(th) * r, -2.6, DISC.z + Math.sin(th) * r);
    geos.push(g);
    if (rand() < 0.6) { // a smaller shoulder peak
      const g2 = peakGeo(w * 0.6, h * (0.45 + rand() * 0.2), low, high);
      g2.translate(DISC.x + Math.cos(th + 0.05) * (r + w * 0.5), -2.6, DISC.z + Math.sin(th + 0.05) * (r + w * 0.5));
      geos.push(g2);
    }
  }
  return mesh(mergeGeometries(geos), toon(0xffffff, { unique: true, vertexColors: true, flatShading: true }), false, false);
}

function mistTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  for (let i = 0; i < 520; i++) {
    const a = Math.random() * Math.PI * 2, r = 512 * (0.5 + Math.random() * 0.45);
    const x = 512 + Math.cos(a) * r, y = 512 + Math.sin(a) * r, s = 30 + Math.random() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// A continuous range: a ring of terrain whose ridge rises and falls around the lake,
// with peaks, saddles and spurs, low in front so the town stays in view.
function rangeLayer({ rIn, rOut, hMin, hMax, low, high, frontAz, gap, frontScale, seed }) {
  _seed = seed;
  const waves = [2, 3, 5, 7, 9, 13, 17, 23, 31].map((k, i) => ({ k, ph: rand() * 6.28, w: 1 / (1 + i * 0.55) }));
  const wsum = waves.reduce((t, w) => t + w.w, 0);
  const spikes = [7, 11, 16, 23, 29].map((k) => ({ k, ph: rand() * 6.28, w: 0.4 + rand() * 0.6 }));
  const ridge = (a) => { // 0..1: a rolling ridge line with sharp karst peaks standing out of it
    let v = 0; for (const w of waves) v += w.w * (1 - Math.abs(Math.sin(w.k * a * 0.5 + w.ph)));
    let p = 0; for (const s of spikes) p = Math.max(p, s.w * Math.pow(1 - Math.abs(Math.sin(s.k * a * 0.5 + s.ph)), 7));
    return 0.55 * Math.pow(v / wsum, 2.6) + 0.45 * p;
  };
  const offs = (a) => 0.5 + 0.18 * Math.sin(3 * a + seed) + 0.1 * Math.sin(7 * a + seed * 2); // ridge line wanders in and out
  const NA = 420, NR = 18, pos = [], col = [], idx = [], cl = new THREE.Color(low), ch = new THREE.Color(high), c = new THREE.Color();
  let mx = 0;
  for (let i = 0; i <= NA; i++) mx = Math.max(mx, ridge((i / NA) * Math.PI * 2));
  for (let i = 0; i <= NA; i++) {
    const a = (i / NA) * Math.PI * 2;
    const d = Math.abs(Math.atan2(Math.sin(a - frontAz), Math.cos(a - frontAz)));
    const f = THREE.MathUtils.lerp(frontScale, 1, smooth(gap * 0.4, gap + 0.9, d));
    const H = (hMin + (hMax - hMin) * ridge(a) / mx) * f, t0 = offs(a);
    for (let j = 0; j <= NR; j++) {
      const t = j / NR, r = rIn + (rOut - rIn) * t;
      // cross-section: steep rise to the ridge line at t0, longer fall behind it
      const prof = t < t0 ? Math.pow(Math.sin((t / t0) * Math.PI / 2), 2.4) : Math.pow(Math.cos(((t - t0) / (1 - t0)) * Math.PI / 2), 1.4);
      const jit = j === 0 || j === NR ? 0 : (rand() - 0.5) * 0.22 * H;
      const y = Math.max(0, H * prof + jit * prof);
      pos.push(DISC.x + Math.cos(a) * r, -2.7 + y, DISC.z + Math.sin(a) * r);
      const k = H > 0 ? y / (hMax * 0.9) : 0;
      c.copy(cl).lerp(ch, THREE.MathUtils.clamp(Math.pow(k, 0.8), 0, 1));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) {
    const A = i * (NR + 1) + j, B = A + NR + 1;
    idx.push(A, B, A + 1, A + 1, B, B + 1);
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  return mesh(geo, toon(0xffffff, { unique: true, vertexColors: true, flatShading: true, side: THREE.DoubleSide }), false, false);
}

export function makeMountains(frontAz) {
  const g = new THREE.Group();
  g.add(rangeLayer({ rIn: 80, rOut: 114, hMin: 2, hMax: 36, low: 0x2f9a84, high: 0xcdeedb, frontAz, gap: 1.0, frontScale: 0, seed: 11 }));
  g.add(rangeLayer({ rIn: 110, rOut: 178, hMin: 8, hMax: 74, low: 0xcf6c9e, high: 0xfbe0ea, frontAz, gap: 0.5, frontScale: 0.22, seed: 29 }));
  g.add(rangeLayer({ rIn: 172, rOut: 300, hMin: 26, hMax: 135, low: 0x6f6cc4, high: 0xf1eafb, frontAz, gap: 0.12, frontScale: 0.5, seed: 47 }));
  // mist rings
  const tex = mistTexture();
  for (const [y, size, op] of [[3, 420, 0.32], [12, 560, 0.26], [24, 700, 0.2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, depthWrite: false, fog: true }));
    m.position.set(DISC.x, y, DISC.z); m.renderOrder = 2; m.userData.spin = (Math.random() - 0.5) * 0.004;
    g.add(m);
  }
  // little islands with pines in the lake
  for (let i = 0; i < 6; i++) {
    const a = frontAz + Math.PI + (i - 2.5) * 0.5 + (rand() - 0.5) * 0.2, r = 60 + rand() * 8;
    const isl = new THREE.Group();
    isl.add(mesh(new THREE.CylinderGeometry(2.2, 3.2, 1.4, 7).translate(0, -2.2, 0), toon(0xe9a4b8)));
    for (let k = 0; k < 3; k++) isl.add(mesh(new THREE.ConeGeometry(0.9, 3.4, 6).translate((k - 1) * 1.1, 0.2 + (k % 2) * 0.4, (k % 2) * 0.6), toon(0x2f8a6e, { flatShading: true })));
    isl.position.set(DISC.x + Math.cos(a) * r, 0, DISC.z + Math.sin(a) * r);
    g.add(isl);
  }
  return g;
}

// ---------- sky ----------
export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0xf6e4d0) }, horizon: { value: new THREE.Color(0xfbe9dc) }, bottom: { value: new THREE.Color(0xf08cb8) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vP;
      void main(){ float y = vP.y; vec3 c = y > 0. ? mix(horizon, top, pow(smoothstep(0., .55, y), .8)) : mix(horizon, bottom, smoothstep(0., -.25, y));
      gl_FragColor = vec4(c, 1.); }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1100, 32, 16), mat);
  dome.renderOrder = -10;
  // sun and moon discs
  const disc = (hex, r) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: hex, fog: false, transparent: true, depthWrite: false }));
    return m;
  };
  const sun = disc(0xff8a5a, 26), moon = disc(0xfff4d8, 16);
  const g = new THREE.Group(); g.add(dome, sun, moon);
  return { group: g, mat, sun, moon };
}

// ---------- clouds ----------
export function makeClouds() {
  const g = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
  const under = new THREE.MeshToonMaterial({ color: 0xf6b9cf, transparent: true, opacity: 0.95 });
  for (let i = 0; i < 16; i++) {
    const parts = [], parts2 = [];
    const n = 4 + Math.floor(Math.random() * 4), L = 8 + Math.random() * 10;
    for (let k = 0; k < n; k++) {
      const x = (k / (n - 1) - 0.5) * L, r = 2.2 + Math.random() * 2.4 * (1 - Math.abs(k / (n - 1) - 0.5));
      parts.push(new THREE.SphereGeometry(r, 12, 8).scale(1, 0.55, 0.7).translate(x, r * 0.25, 0));
    }
    parts2.push(new THREE.CapsuleGeometry(1.0, L * 0.9, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.55, 1.2).translate(0, -0.2, 0));
    const c = new THREE.Group();
    c.add(new THREE.Mesh(mergeGeometries(parts), mat), new THREE.Mesh(mergeGeometries(parts2), under));
    const a = Math.random() * Math.PI * 2, r = 85 + Math.random() * 120;
    c.position.set(DISC.x + Math.cos(a) * r, 16 + Math.random() * 34, DISC.z + Math.sin(a) * r);
    c.rotation.y = -a + Math.PI / 2 + (Math.random() - 0.5) * 0.5;
    c.userData = { a, r, s: 0.004 + Math.random() * 0.006 };
    g.add(c);
  }
  return { group: g, mat, under };
}
