// The world around the town: a round terrace sitting in a lake, rings of mountains,
// a painted sky dome with sun and moon, and drifting auspicious clouds.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, mesh, V } from './town.js';

export const DISC = { x: 0, z: -6, r: 52 };

const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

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
  // cross-section: layered earth like a diorama
  const t = document.createElement('canvas'); t.width = 8; t.height = 128;
  const x = t.getContext('2d');
  [['#f6d7c3', 0, 18], ['#ef9fb6', 18, 40], ['#e46f8d', 40, 64], ['#f2a873', 64, 90], ['#c9617a', 90, 128]].forEach(([cc, a, b]) => { x.fillStyle = cc; x.fillRect(0, a, 8, b - a); });
  const tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.SRGBColorSpace;
  const side = mesh(new THREE.CylinderGeometry(DISC.r, DISC.r * 0.97, 3.2, 160, 1, true), toon(0xffffff, { unique: true, map: tex }), false, true);
  side.position.set(DISC.x, -1.6, DISC.z);
  g.add(side);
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

export function makeMountains(frontAz) {
  const g = new THREE.Group();
  g.add(peakLayer({ rMin: 74, rMax: 96, n: 26, hMin: 12, hMax: 30, wMin: 8, wMax: 13, low: 0x2f9a84, high: 0xbfead2, frontAz, gap: 0.75, frontScale: 0.35 }));
  g.add(peakLayer({ rMin: 108, rMax: 150, n: 30, hMin: 26, hMax: 56, wMin: 13, wMax: 21, low: 0xcf6c9e, high: 0xfadbe6, frontAz, gap: 0.35, frontScale: 0.45 }));
  g.add(peakLayer({ rMin: 170, rMax: 240, n: 34, hMin: 48, hMax: 96, wMin: 22, wMax: 34, low: 0x6f6cc4, high: 0xeee6fa, frontAz, gap: 0, frontScale: 0.6 }));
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
