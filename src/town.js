// The town itself: houses with curled Chaoshan roofs, the ancestral hall, the flower street,
// a courtyard for the reunion dinner, the bathing tub, trees and the painted ground.
// Everything is procedural — no model files.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = {
  stone: 0x9a958d, roofEdge: 0xe2445c, pink: 0xf27fae, pinkSoft: 0xf6b3cb,
  teal: 0x2bb39b, jade: 0x7fd6b5, red: 0xd9302c, gold: 0xf1b53c, wood: 0x6e4430, dark: 0x2c2624,
  cream: 0xf1e7d6, leaf: 0x3f9a4a, orange: 0xff8a1e, terracotta: 0xc0643a, blue: 0x3f7fe0,
};

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- materials ----------
let _grad;
function gradMap() {
  if (!_grad) {
    _grad = new THREE.DataTexture(new Uint8Array([105, 185, 255]), 3, 1, THREE.RedFormat);
    _grad.minFilter = _grad.magFilter = THREE.NearestFilter;
    _grad.needsUpdate = true;
  }
  return _grad;
}
const _mats = new Map();
export function toon(color, opts = {}) {
  const { unique = false, ...rest } = opts;
  const key = color + '|' + JSON.stringify(rest);
  if (!unique && _mats.has(key)) return _mats.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradMap(), ...rest });
  if (!unique) _mats.set(key, m);
  return m;
}
export function mesh(geo, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
function tube(points, r, mat, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  return mesh(new THREE.TubeGeometry(curve, Math.max(10, points.length * 4), r, 6, closed), mat, true, false);
}
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

let stoneTex;
const roofCache = new Map();
const stoneCache = new Map();
function stoneMat(rx, ry, tint = 0xffffff) {
  if (!stoneTex) {
    stoneTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#8a857e'; g.fillRect(0, 0, w, h);
      const rh = 21;
      for (let r = 0; r * rh < h; r++) {
        const off = (r % 2) * 24;
        for (let x = -48; x < w; x += 48) {
          const s = rnd(-14, 14);
          g.fillStyle = `rgb(${168 + s},${163 + s},${156 + s})`;
          g.fillRect(x + off + 2, r * rh + 2, 44, rh - 3);
        }
      }
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(60,55,50,${rnd(0.05, 0.18)})`;
        g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3));
      }
    });
  }
  const k = rx.toFixed(1) + '|' + ry.toFixed(1) + '|' + tint;
  if (!stoneCache.has(k)) {
    const t = stoneTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    stoneCache.set(k, toon(tint, { unique: true, map: t }));
  }
  return stoneCache.get(k);
}
// roof tile tones: [base, groove, highlight]
export const ROOF = { grey: ['#625852', '#4a423e', '#776d66'], slate: ['#5a5f70', '#43475a', '#727a8c'], brown: ['#6e584a', '#544237', '#86705f'], moss: ['#5d6458', '#454b42', '#747d6d'] };
function roofMat(tone = 'grey') {
  if (!roofCache.has(tone)) {
    const [b, gr, hi] = ROOF[tone];
    const t = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = b; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) {
        g.fillStyle = gr; g.fillRect(x, 0, 5, h);
        g.fillStyle = hi; g.fillRect(x + 7, 0, 4, h);
      }
      for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(0, y, w, 3); }
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0.02, 0.07)})`; g.fillRect(Math.floor(rnd(0, 8)) * 16 + 7, rnd(0, h), 4, rnd(6, 20)); }
    });
    roofCache.set(tone, toon(0xffffff, { unique: true, map: t }));
  }
  return roofCache.get(tone);
}
const _frieze = new Map();
function friezeMat(color, w) {
  const key = color + '|' + Math.round(w);
  if (_frieze.has(key)) return _frieze.get(key);
  const hex = '#' + new THREE.Color(color).getHexString();
  const t = canvasTex(512, 48, (g) => {
    g.fillStyle = hex; g.fillRect(0, 0, 512, 48);
    g.fillStyle = '#2bb39b'; g.fillRect(0, 0, 512, 5); g.fillRect(0, 43, 512, 5);
    for (let x = 30; x < 512; x += 120) { // a painted panel: blue cloud scrolls around a flower
      g.fillStyle = 'rgba(255,250,240,0.85)'; g.fillRect(x - 26, 10, 92, 28);
      g.strokeStyle = '#3f7fe0'; g.lineWidth = 3;
      for (const dx of [-8, 48]) { g.beginPath(); g.arc(x + dx, 24, 7, 0, Math.PI * 1.5); g.stroke(); }
      g.fillStyle = '#e2445c'; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.arc(x + 20 + Math.cos(a) * 6, 24 + Math.sin(a) * 6, 5, 0, 7); g.fill(); }
      g.fillStyle = '#f1b53c'; g.beginPath(); g.arc(x + 20, 24, 4, 0, 7); g.fill();
      g.fillStyle = '#3f9a4a'; g.beginPath(); g.ellipse(x + 2, 30, 6, 3, 0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 38, 30, 6, 3, -0.4, 0, 7); g.fill();
    }
  });
  t.repeat.set(Math.max(1, w / 6), 1);
  const m = new THREE.MeshToonMaterial({ map: t, gradientMap: gradMap() });
  _frieze.set(key, m); return m;
}

function stripeMat(color) {
  const t = canvasTex(128, 32, (g, w, h) => {
    for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#f7efe2' : color; g.fillRect(x, 0, 16, h); }
  });
  return toon(0xffffff, { unique: true, map: t });
}
function textTex(text, vertical, bg = '#d42a26', fg = '#f6cf62', aspect = 0) {
  const n = text.length;
  if (aspect) { // drawn at the plane's own proportions, so the characters are never stretched or clipped
    const W = vertical ? 96 : Math.round(96 * aspect), H = vertical ? Math.round(96 / aspect) : 96;
    const step = ((vertical ? H : W) - 20) / n, fs = Math.min((vertical ? W : H) * 0.7, step * 0.84);
    return canvasTex(W, H, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(246,207,98,0.6)'; g.lineWidth = 3; g.strokeRect(5, 5, W - 10, H - 10);
      g.fillStyle = fg; g.font = `${fs}px "Ma Shan Zheng", "Noto Serif SC", serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < n; i++) g.fillText(text[i], vertical ? W / 2 : 10 + step * (i + 0.5), vertical ? 10 + step * (i + 0.5) + fs * 0.04 : H / 2 + fs * 0.04);
    }, false);
  }
  const W = vertical ? 64 : 64 * n, H = vertical ? 64 * n : 64;
  return canvasTex(W, H, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(246,207,98,0.55)'; g.lineWidth = 3; g.strokeRect(4, 4, W - 8, H - 8);
    g.fillStyle = fg; g.font = '46px "Ma Shan Zheng", "Noto Serif SC", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < n; i++) g.fillText(text[i], vertical ? 32 : 32 + 64 * i, vertical ? 34 + 64 * i : 34);
  }, false);
}
const texMats = new Map();
function textMat(text, vertical, bg, fg, aspect = 0) {
  const k = text + vertical + bg + aspect;
  if (!texMats.has(k)) texMats.set(k, toon(0xffffff, { unique: true, map: textTex(text, vertical, bg, fg, aspect) }));
  return texMats.get(k);
}

// Lanterns and lit windows share materials so night can switch them on all at once.
export const glow = { list: [] };
// a paper/glass material that lights up at night; `k` is how bright it gets
export function glowMat(color, k = 1.6, emissive = color, opts = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradMap(), emissive, emissiveIntensity: 0, ...opts });
  glow.list.push({ m, k });
  return m;
}
function makeGlowMats() {
  glow.lantern = new THREE.MeshToonMaterial({ color: 0xe0302a, gradientMap: gradMap(), emissive: 0xff3a14, emissiveIntensity: 0 });
  glow.window = new THREE.MeshToonMaterial({ color: 0x3fae9a, gradientMap: gradMap(), emissive: 0xffa040, emissiveIntensity: 0 });
  glow.fire = new THREE.MeshToonMaterial({ color: 0xff7a2a, gradientMap: gradMap(), emissive: 0xff6a1a, emissiveIntensity: 0.4 });
  glow.lamp = new THREE.MeshToonMaterial({ color: 0xf6e2b0, gradientMap: gradMap(), emissive: 0xffb050, emissiveIntensity: 0 });
  glow.candle = new THREE.MeshToonMaterial({ color: 0xffd36a, gradientMap: gradMap(), emissive: 0xffb040, emissiveIntensity: 1.2 });
}

const _lanternGeo = new Map();
export function makeLantern(r = 0.42) {
  if (!_lanternGeo.has(r)) {
    const ribs = [];
    for (let k = 0; k < 6; k++) ribs.push(new THREE.TorusGeometry(r * 1.01, r * 0.025, 3, 18).scale(1, 1.12, 1).rotateY((k / 6) * Math.PI));
    const caps = [
      new THREE.CylinderGeometry(r * 0.5, r * 0.6, r * 0.18, 12).translate(0, r * 1.08, 0),
      new THREE.CylinderGeometry(r * 0.38, r * 0.5, r * 0.14, 12).translate(0, r * 1.22, 0),
      new THREE.CylinderGeometry(r * 0.6, r * 0.5, r * 0.18, 12).translate(0, -r * 1.08, 0),
      new THREE.SphereGeometry(r * 0.12, 8, 6).translate(0, -r * 1.32, 0),
    ];
    const strands = [];
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; strands.push(new THREE.CylinderGeometry(r * 0.035, r * 0.05, r * 1.0, 4).translate(Math.cos(a) * r * 0.06, -r * 1.85, Math.sin(a) * r * 0.06).rotateZ(Math.cos(a) * 0.05)); }
    _lanternGeo.set(r, {
      body: new THREE.SphereGeometry(r, 16, 12).scale(1, 1.12, 1),
      ribs: mergeGeometries(ribs), caps: mergeGeometries(caps), tassel: mergeGeometries(strands),
      str: new THREE.CylinderGeometry(0.02, 0.02, 0.7, 4).translate(0, r * 1.25 + 0.35, 0),
    });
  }
  const G = _lanternGeo.get(r), g = new THREE.Group();
  g.add(mesh(G.body, glow.lantern, true, false));
  g.add(mesh(G.ribs, toon(0xb8862a), false, false));
  g.add(mesh(G.caps, toon(C.gold), false, false));
  g.add(mesh(G.tassel, toon(C.red), false, false));
  g.add(mesh(G.str, toon(C.dark), false, false));
  return g;
}

// ---------- roofs ----------
// Concave slope that curls up at both ends, like the swallow-tail roofs in Chaoshan.
const prof = (h, v, ua, curl) => h * (1 - v) - h * 0.16 * Math.sin(Math.PI * v) + curl * Math.pow(ua, 3) * (0.35 + 0.65 * v);

export function buildRoof(w, d, h, o = {}) {
  const over = o.over ?? 0.9, curl = o.curl ?? 1, half = w / 2 + over * 0.5, depth = d / 2 + over;
  const P = (u, v, s) => V(u * half, prof(h, v, Math.abs(u), curl), s * v * depth);
  const segX = 24, segV = 10, pos = [], uv = [], idx = [];
  for (const s of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      for (let i = 0; i <= segX; i++) {
        const u = i / segX * 2 - 1, p = P(u, v, s);
        pos.push(p.x, p.y, p.z); uv.push(p.x / 8, v * depth / 8);
      }
    }
    for (let j = 0; j < segV; j++) for (let i = 0; i < segX; i++) {
      const a = base + j * (segX + 1) + i, b = a + 1, c = a + segX + 1, e = c + 1;
      if (s > 0) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(mesh(geo, roofMat(o.tone)));
  const under = mesh(geo, toon(o.under ?? C.pinkSoft, { side: THREE.BackSide }), false, true);
  under.position.y = -0.04; g.add(under);
  const edge = toon(o.edge ?? C.roofEdge);
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 16; i++) pts.push(P(i / 8 - 1, 1, s).add(V(0, -0.04, 0)));
    g.add(tube(pts, 0.17, edge));
  }
  for (const u of [-1, 1]) {
    const pts = [];
    for (let j = -8; j <= 8; j++) pts.push(P(u, Math.abs(j) / 8, Math.sign(j) || 1));
    g.add(tube(pts, 0.14, edge));
  }
  // ridge with swallow-tail ends
  const ry = (u) => prof(h, 0, Math.abs(u), curl) + 0.15;
  const rp = [V(-half - 0.9, ry(1) + 0.9 * curl + 0.4, 0), V(-half - 0.3, ry(1) + 0.25 * curl, 0)];
  for (let i = 0; i <= 12; i++) { const u = (i / 6 - 1) * 0.96; rp.push(V(u * half, ry(u), 0)); }
  rp.push(V(half + 0.3, ry(1) + 0.25 * curl, 0), V(half + 0.9, ry(1) + 0.9 * curl + 0.4, 0));
  g.add(tube(rp, 0.26, toon(o.ridge ?? C.teal)));
  g.add(tube(rp.map((p) => p.clone().add(V(0, 0.2, 0))), 0.09, toon(C.red)));
  for (const sx of [-1, 1]) {
    const tip = mesh(new THREE.ConeGeometry(0.22, 0.9, 6), toon(C.jade));
    tip.position.copy(rp[sx < 0 ? 0 : rp.length - 1]); tip.rotation.z = -sx * 0.7; g.add(tip);
  }
  if (o.dragons) {
    for (const sx of [-1, 1]) {
      const d = makeQianci(o.dragons, sx);
      d.position.set(sx * half * 0.86, ry(0.86) + 0.12, 0);
      g.add(d);
    }
  }
  if (o.ornate) {
    const pearl = mesh(new THREE.SphereGeometry(0.42, 12, 10), toon(C.red));
    pearl.position.set(0, h + 0.85, 0); g.add(pearl);
    for (const sx of [-1, 1]) {
      const arc = mesh(new THREE.TorusGeometry(0.75, 0.16, 6, 14, Math.PI * 1.2), toon(C.teal));
      arc.position.set(sx * 1.5, h + 0.75, 0); arc.rotation.z = sx > 0 ? 0 : Math.PI * 0.2; g.add(arc);
      const fl = mesh(new THREE.ConeGeometry(0.18, 0.7, 5), toon(C.jade));
      fl.position.set(sx * 2.4, h + 0.75, 0); fl.rotation.z = -sx * 0.5; g.add(fl);
    }
  }
  return g;
}

// 嵌瓷: a ceramic-mosaic dragon on the ridge, tail at the end, head turned to the centre.
function makeQianci(s = 1, side = 1) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(V(-t * 2.4, Math.sin(t * Math.PI * 1.7) * 0.5 + t * 0.55 + (1 - t) * 0.6, 0)); }
  g.add(tube(pts, 0.16, toon(C.teal)));
  for (let i = 1; i < 11; i += 1) {
    const sp = mesh(new THREE.ConeGeometry(0.07, 0.34, 4), toon(i % 2 ? C.red : C.gold));
    sp.position.copy(pts[i]).add(V(0, 0.2, 0)); sp.rotation.z = 0.3; g.add(sp);
  }
  const head = mesh(new THREE.IcosahedronGeometry(0.28, 0), toon(C.jade, { flatShading: true }));
  head.position.copy(pts[12]).add(V(-0.12, 0.08, 0)); g.add(head);
  for (const z of [-0.12, 0.12]) { const h = mesh(new THREE.ConeGeometry(0.05, 0.4, 4), toon(C.gold)); h.position.copy(head.position).add(V(0.12, 0.3, z)); h.rotation.z = 0.6; g.add(h); }
  const fl = mesh(new THREE.ConeGeometry(0.16, 0.5, 5), toon(C.red)); fl.position.copy(pts[0]).add(V(0.1, 0.25, 0)); fl.rotation.z = -0.5; g.add(fl);
  g.scale.set(side * s, s, s);
  return g;
}

function gable(d, wallH, h, curl, depth, top0, style = 'roof') {
  const sh = new THREE.Shape(), z0 = d / 2, N = 28, pts = [];
  sh.moveTo(-z0, 0);
  for (let i = 0; i <= N; i++) {
    const z = -z0 + (2 * z0) * i / N, u = Math.abs(z) / z0;
    let y = top0 + prof(h, Math.abs(z) / depth, 1, curl) + 0.28;
    if (style === 'round') y += 0.75 * Math.pow(Math.cos(u * Math.PI / 2), 0.7) * (1 - u * 0.3);
    if (style === 'wave') y += 0.42 * Math.abs(Math.sin(u * Math.PI * 1.5)) * (1 - u * 0.5);
    sh.lineTo(z, y); pts.push([z, y]);
  }
  sh.lineTo(z0, 0); sh.lineTo(-z0, 0);
  return { geo: new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false }), pts };
}

// ---------- houses ----------
const COUPLETS = [['天增岁月人增寿', '春满乾坤福满门', '万象更新'], ['一帆风顺年年好', '万事如意步步高', '吉星高照'], ['花开富贵家家乐', '灯照吉祥岁岁欢', '五福临门']];

export function makeHouse(o = {}) {
  const w = o.w ?? 9, d = o.d ?? 7, wallH = o.wallH ?? 3.6, rh = o.roofH ?? 2.4, curl = o.curl ?? 1.0;
  const base = 0.3, T = base + wallH, fz = d / 2;
  const g = new THREE.Group();
  g.add(box(w + 0.7, base, d + 0.7, toon(C.cream), 0, base / 2, 0));
  const wallMat = o.plaster ? toon(o.plaster) : stoneMat(w / 5, wallH / 5, o.tint ?? 0xffffff);
  g.add(box(w, wallH, d, wallMat, 0, base + wallH / 2, 0));
  if (o.plaster) { // plastered walls keep a stone plinth
    g.add(box(w + 0.04, 0.9, d + 0.04, stoneMat(w / 5, 0.2, o.tint ?? 0xffffff), 0, base + 0.45, 0));
  }
  // painted frieze under the eaves: clouds and flowers on a coloured band
  g.add(box(w - 0.2, 0.4, 0.14, friezeMat(o.accent ?? C.pinkSoft, w), 0, T - 0.25, fz + 0.07));
  // little wooden brackets carrying the eave
  { const br = []; for (let x = -w / 2 + 0.5; x <= w / 2 - 0.4; x += 0.9) br.push(new THREE.BoxGeometry(0.16, 0.16, 0.42).translate(x, T - 0.02, fz + 0.24), new THREE.BoxGeometry(0.1, 0.1, 0.22).translate(x, T - 0.15, fz + 0.14));
    g.add(mesh(mergeGeometries(br), toon(C.wood))); }
  // granite quoins at the front corners
  { const q = [];
    for (let y = base + 0.25, k = 0; y < T - 0.6; y += 0.5, k++) for (const sx of [-1, 1]) {
      const lw = k % 2 ? 0.55 : 0.32;
      q.push(new THREE.BoxGeometry(lw, 0.44, 0.06).translate(sx * (w / 2 - lw / 2 + 0.02), y, fz + 0.03));
      q.push(new THREE.BoxGeometry(0.06, 0.44, k % 2 ? 0.32 : 0.55).translate(sx * (w / 2 + 0.03), y, fz - (k % 2 ? 0.16 : 0.27)));
    }
    g.add(mesh(mergeGeometries(q), toon(0xd8d0c2))); }
  g.add(box(w - 0.2, 0.07, 0.16, toon(C.teal), 0, T - 0.48, fz + 0.08));
  // door
  g.add(box(2.3, 2.7, 0.16, toon(o.accent2 ?? C.pink), 0, base + 1.35, fz + 0.05));
  // a dark doorway behind two hinged leaves (door gods, knockers, 福 across the middle) that can swing open
  g.add(box(1.7, 2.35, 0.02, toon(0x1e1410), 0, base + 1.18, fz + 0.14));
  const leaves = [];
  for (const sx of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.85, base + 1.27, fz + 0.18); g.add(pv);
    pv.add(box(0.85, 2.2, 0.08, toon(C.wood), -sx * 0.425, 0, 0));
    pv.add(box(0.5, 0.9, 0.04, toon(sx < 0 ? 0xc93a2e : 0xd8a23a), -sx * 0.43, -0.02, 0.05));
    const plate = mesh(new THREE.CircleGeometry(0.09, 10), toon(C.gold), false, false); plate.position.set(-sx * 0.65, 0.03, 0.045); pv.add(plate);
    const ring = mesh(new THREE.TorusGeometry(0.08, 0.018, 4, 12), toon(0xc8902a), false, false); ring.position.set(-sx * 0.65, -0.07, 0.055); pv.add(ring);
    leaves.push(pv);
  }
  const fu = mesh(new THREE.PlaneGeometry(0.62, 0.62), textMat('福', true), false, false);
  fu.position.set(0.85, 0.28, 0.06); fu.rotation.z = Math.PI / 4; leaves[0].add(fu);
  g.add(box(2.6, 0.2, 0.9, toon(C.cream), 0, 0.1, fz + 0.75));
  // granite door frame, threshold, a second step and brass knockers
  const granite = toon(0xd8d0c2);
  g.add(box(2.9, 0.32, 0.24, granite, 0, base + 2.84, fz + 0.1));
  for (const sx of [-1, 1]) g.add(box(0.26, 2.7, 0.22, granite, sx * 1.29, base + 1.35, fz + 0.09));
  g.add(box(2.4, 0.16, 0.3, granite, 0, base + 0.08, fz + 0.18));
  g.add(box(3.0, 0.12, 0.5, toon(0xcfc6b6), 0, 0.06, fz + 1.35));
  // windows: square lattice, round moon windows, and an upper row on tall houses
  const winY = o.upper ? base + 1.6 : base + wallH * 0.52;
  if (w >= 7) {
    for (const sx of [-1, 1]) {
      const x = sx * Math.max(w * 0.3, 2.75); // clear of the couplet scrolls
      if (o.round) {
        g.add(mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 20).rotateX(Math.PI / 2).translate(x, winY, fz + 0.04), toon(o.accent ?? C.pink)));
        g.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.16, 20).rotateX(Math.PI / 2).translate(x, winY, fz + 0.05), glow.window));
        for (const k of [-1, 1]) g.add(box(0.05, 1.1, 0.2, toon(C.dark), x + k * 0.2, winY, fz + 0.06));
        g.add(box(1.1, 0.05, 0.2, toon(C.dark), x, winY, fz + 0.06));
        const ring = mesh(new THREE.TorusGeometry(0.69, 0.06, 5, 28), granite, false, false); ring.position.set(x, winY, fz + 0.12); g.add(ring);
      } else {
        g.add(box(1.4, 1.4, 0.12, toon(C.pink), x, winY, fz + 0.04));
        g.add(box(1.05, 1.05, 0.18, glow.window, x, winY, fz + 0.05));
        // 冰裂 / grid lattice and a stone sill
        const lat = [];
        for (const k of [-1, 0, 1]) lat.push(new THREE.BoxGeometry(0.05, 1.05, 0.06).translate(x + k * 0.3, winY, fz + 0.16));
        for (const k of [-1, 0, 1]) lat.push(new THREE.BoxGeometry(1.05, 0.05, 0.06).translate(x, winY + k * 0.3, fz + 0.16));
        lat.push(new THREE.BoxGeometry(0.3, 0.3, 0.05).translate(x, winY, fz + 0.17));
        g.add(mesh(mergeGeometries(lat), toon(C.dark)));
        g.add(box(0.26, 0.26, 0.06, toon(C.red), x, winY, fz + 0.18));
        g.add(box(1.6, 0.12, 0.3, granite, x, winY - 0.76, fz + 0.12));
      }
      if (o.upper) {
        for (const k of [-1, 1]) {
          const ux = x + k * 0.55;
          g.add(box(0.7, 0.8, 0.12, toon(C.cream), ux, base + wallH - 1.25, fz + 0.04));
          g.add(box(0.5, 0.6, 0.16, glow.window, ux, base + wallH - 1.25, fz + 0.05));
        }
      }
    }
    if (o.upper) g.add(box(w - 0.6, 0.16, 0.5, toon(C.wood), 0, base + wallH - 1.95, fz + 0.25)); // little eave between floors
  }
  // couplets (hidden until 卯时)
  const cp = COUPLETS[o.couplet ?? 0];
  const couplets = new THREE.Group();
  // on the outermost face: the scrolls just outside the granite door posts, the banner on the front of the lintel
  for (const sx of [-1, 1]) {
    const p = mesh(new THREE.PlaneGeometry(0.4, 2.0), textMat(sx < 0 ? cp[1] : cp[0], true, undefined, undefined, 0.4 / 2.0), false, false);
    p.position.set(sx * 1.66, base + 1.3, fz + 0.24); couplets.add(p);
  }
  const top = mesh(new THREE.PlaneGeometry(1.9, 0.38), textMat(cp[2], false, undefined, undefined, 1.9 / 0.38), false, false);
  top.position.set(0, base + 2.84, fz + 0.245); couplets.add(top);
  couplets.visible = false; g.add(couplets);
  // lanterns
  const lanterns = [];
  for (const sx of [-1, 1]) {
    const l = makeLantern(0.4); l.position.set(sx * 2.25, T - 0.95, fz + 0.55); g.add(l); lanterns.push(l);
  }
  // roof + gables
  const roof = buildRoof(w, d, rh, { curl, ornate: o.ornate, ridge: o.ridge, dragons: o.dragons ?? 0.55, under: o.under, tone: o.tone });
  roof.position.y = T; g.add(roof);
  const depth = d / 2 + 0.9;
  for (const sx of [-1, 1]) {
    const { geo, pts } = gable(d, wallH, rh, curl, depth, T, o.gable);
    const m = mesh(geo, o.gablePink ? toon(0xf19ac0) : o.plaster ? toon(o.plaster) : stoneMat(0.2, 0.2, o.tint ?? 0xffffff));
    m.rotation.y = -Math.PI / 2; m.position.x = sx < 0 ? -w / 2 : w / 2 + 0.4; g.add(m);
    g.add(tube(pts.map(([z, y]) => V(sx * (w / 2 + 0.2), y + 0.05, z)), 0.13, toon(o.gablePink ? C.teal : C.pink)));
  }
  // a lower side wing with its own small roof
  if (o.wing) {
    const ww = Math.min(4.2, w * 0.45), wd = d * 0.72, wh = wallH * 0.72, sx = o.wing, wx = sx * (w / 2 + ww / 2 - 0.05);
    g.add(box(ww, wh, wd, wallMat, wx, base + wh / 2, -d * 0.1));
    const wr = buildRoof(ww, wd, 1.15, { curl: 0.45, over: 0.6, tone: o.tone, dragons: 0 });
    wr.position.set(wx + sx * 0.25, base + wh, -d * 0.1); g.add(wr);
    g.add(box(0.9, 1.6, 0.1, toon(C.wood), wx, base + 0.8, -d * 0.1 + wd / 2 + 0.03));
  }
  // drying poles / jars / a bench by the wall, so no two houses read the same
  if (o.jars) for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(0.32, 8, 6).scale(1, 1.15, 1).translate(o.jars * (w / 2 - 0.6) - o.jars * i * 0.7, base + 0.34, fz + 0.55), toon(0x7a4a32)));
  if (o.bench) g.add(box(1.8, 0.12, 0.45, toon(C.wood), -o.bench * (w / 2 - 1.3), base + 0.45, fz + 0.45), box(0.1, 0.45, 0.4, toon(C.wood), -o.bench * (w / 2 - 0.5), base + 0.22, fz + 0.45), box(0.1, 0.45, 0.4, toon(C.wood), -o.bench * (w / 2 - 2.1), base + 0.22, fz + 0.45));
  // door trees (appear once bought at the flower street)
  const doorTrees = [];
  for (const sx of [-1, 1]) {
    const t = makeMandarin(0.85); t.position.set(sx * 2.0, base, fz + 1.35); t.visible = false; g.add(t); doorTrees.push(t);
  }
  g.userData.talk = 'house';
  return { group: g, cp, leaves, doorLocal: V(0, 0, fz + 2.4), couplets, lanterns, doorTrees, smokeLocal: V(w * 0.22, T + rh * 0.9, -d * 0.25), w, d };
}

// ---------- plants & props ----------
let _mand;
export function makeMandarin(s = 1) {
  if (!_mand) {
    const ors = [];
    for (let i = 0; i < 16; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.random() * 1.25 + 0.25;
      const dir = V(Math.sin(ph) * Math.cos(th), Math.cos(ph) * 0.95, Math.sin(ph) * Math.sin(th));
      ors.push(new THREE.SphereGeometry(0.13, 6, 5).translate(dir.x * 0.86, 1.45 + dir.y * 0.82, dir.z * 0.86));
    }
    _mand = {
      pot: new THREE.CylinderGeometry(0.42, 0.32, 0.6, 10).translate(0, 0.3, 0),
      band: new THREE.CylinderGeometry(0.44, 0.44, 0.14, 10).translate(0, 0.42, 0),
      trunk: new THREE.CylinderGeometry(0.06, 0.08, 0.5, 5).translate(0, 0.8, 0),
      fol: new THREE.IcosahedronGeometry(0.85, 1).scale(1, 0.95, 1).translate(0, 1.45, 0),
      fol2: mergeGeometries([0, 2.1, 4.2].map((a) => new THREE.IcosahedronGeometry(0.4, 1).translate(Math.cos(a) * 0.5, 1.85, Math.sin(a) * 0.5))),
      packets: mergeGeometries([0.6, 2.7, 4.8].map((a) => new THREE.BoxGeometry(0.14, 0.22, 0.03).rotateY(-a).translate(Math.cos(a) * 0.88, 1.25, Math.sin(a) * 0.88))),
      rim: new THREE.TorusGeometry(0.42, 0.04, 4, 14).rotateX(Math.PI / 2).translate(0, 0.6, 0),
      or: mergeGeometries(ors),
    };
  }
  const g = new THREE.Group();
  g.add(mesh(_mand.pot, toon(C.terracotta)), mesh(_mand.band, toon(C.red)), mesh(_mand.trunk, toon(C.wood)));
  g.add(mesh(_mand.fol, toon(C.leaf, { flatShading: true })), mesh(_mand.fol2, toon(0x5cb35a, { flatShading: true })), mesh(_mand.or, toon(C.orange)));
  g.add(mesh(_mand.packets, toon(C.red), false, false), mesh(_mand.rim, toon(0xa8502e)));
  g.rotation.y = Math.random() * 6.28;
  g.scale.setScalar(s);
  return g;
}

export function makeFlowers(kind = 'peach', s = 1) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.45, 8).translate(0, 0.22, 0), toon(kind === 'peach' ? 0x2c6fb0 : C.terracotta)));
  const dots = [];
  if (kind === 'peach') {
    for (let b = 0; b < 4; b++) {
      const a = b * 1.6 + rnd(0, 0.5), tilt = rnd(0.15, 0.45), L = rnd(1.4, 2.1);
      const br = mesh(new THREE.CylinderGeometry(0.03, 0.05, L, 4), toon(C.wood));
      br.position.set(Math.cos(a) * Math.sin(tilt) * L / 2, 0.45 + L / 2, Math.sin(a) * Math.sin(tilt) * L / 2);
      br.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt); g.add(br);
      for (let k = 0; k < 9; k++) {
        const t = rnd(0.3, 1);
        dots.push(new THREE.SphereGeometry(0.1, 5, 4).translate(Math.cos(a) * Math.sin(tilt) * L * t + rnd(-0.12, 0.12), 0.45 + L * t * Math.cos(tilt), Math.sin(a) * Math.sin(tilt) * L * t + rnd(-0.12, 0.12)));
      }
    }
    g.add(mesh(mergeGeometries(dots), toon(0xff8fbf)));
  } else {
    for (let k = 0; k < 14; k++) {
      const a = rnd(0, 6.28), r = rnd(0, 0.32);
      dots.push(new THREE.SphereGeometry(0.13, 6, 5).translate(Math.cos(a) * r, 0.6 + rnd(0, 0.25), Math.sin(a) * r));
    }
    g.add(mesh(mergeGeometries(dots), toon(kind === 'mum' ? 0xffc928 : 0xe04a9a)));
  }
  g.scale.setScalar(s);
  return g;
}

function makeBanyan(s = 1) {
  const g = new THREE.Group(), bark = toon(0x6b5444);
  g.add(mesh(new THREE.CylinderGeometry(0.45, 1.0, 4, 9).translate(0, 2, 0), bark));
  for (let k = 0; k < 4; k++) { // buttress roots
    const a = k * 1.57 + rnd(-0.3, 0.3);
    g.add(tube([V(Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5), V(Math.cos(a) * 1.1, 0.3, Math.sin(a) * 1.1), V(Math.cos(a) * 1.5, 0.02, Math.sin(a) * 1.5)], 0.18, bark));
  }
  const tips = [];
  for (let k = 0; k < 5; k++) { // branches
    const a = k * 1.26 + rnd(-0.3, 0.3), L = rnd(1.8, 2.6), tip = V(Math.cos(a) * L, rnd(4.6, 5.6), Math.sin(a) * L);
    g.add(tube([V(0, 3.4, 0), V(Math.cos(a) * L * 0.5, 4.3, Math.sin(a) * L * 0.5), tip], 0.16, bark)); tips.push(tip);
  }
  const roots = [];
  for (let k = 0; k < 9; k++) { const t = tips[k % tips.length], h = rnd(1.6, 3.2); roots.push(new THREE.CylinderGeometry(0.025, 0.035, h, 3).translate(t.x * rnd(0.5, 1) + rnd(-0.3, 0.3), t.y - h / 2 - 0.3, t.z * rnd(0.5, 1) + rnd(-0.3, 0.3))); }
  g.add(mesh(mergeGeometries(roots), toon(0x7a6450)));
  const dark = [], light = [];
  for (const t of tips) {
    dark.push(new THREE.IcosahedronGeometry(rnd(1.5, 2.1), 1).translate(t.x, t.y + 0.6, t.z));
    light.push(new THREE.IcosahedronGeometry(rnd(0.9, 1.3), 1).translate(t.x * 1.05 + rnd(-0.4, 0.4), t.y + 1.5, t.z * 1.05 + rnd(-0.4, 0.4)));
  }
  dark.push(new THREE.IcosahedronGeometry(2.4, 1).translate(0, 6.2, 0));
  g.add(mesh(mergeGeometries(dark), toon(0x3f8f55, { flatShading: true })));
  g.add(mesh(mergeGeometries(light), toon(0x62b36a, { flatShading: true })));
  // red wishing ribbon round the trunk
  g.add(mesh(new THREE.TorusGeometry(0.62, 0.06, 5, 16).rotateX(Math.PI / 2).translate(0, 1.6, 0), toon(C.red)));
  for (const sx of [-1, 1]) { const tail = box(0.1, 0.7, 0.02, toon(C.red), sx * 0.12, 1.25, 0.66); tail.rotation.z = sx * 0.2; g.add(tail); }
  g.scale.setScalar(s);
  return g;
}

// What each stall sells. All goods sit on the counter (top at y 0.76, z -0.3..0.8) or hang from the awning.
const STALL_KINDS = ['mandarin', 'peach', 'lantern', 'kueh', 'narc', 'couplet', 'candy', 'mandarin', 'firecracker', 'pinwheel', 'mum', 'fruit', 'peach', 'mandarin', 'lantern'];
const CTOP = 0.76;
function stallGoods(kind, g, items, trees, W, D, H) {
  const add = (o) => { g.add(o); items.push(o); return o; };
  const merged = (geos, mat) => add(mesh(mergeGeometries(geos), mat));
  if (kind === 'mandarin') {
    for (let i = 0; i < 3; i++) { const t = makeMandarin(0.75); t.position.set(-1.35 + i * 1.35, 0, D / 2 + 1.0); add(t); trees.push(t); }
    for (let i = 0; i < 4; i++) { const t = makeMandarin(0.36); t.position.set(-1.35 + i * 0.9, CTOP, 0.25); add(t); }
  } else if (kind === 'peach') {
    for (let i = 0; i < 3; i++) { const f = makeFlowers('peach', 0.55); f.position.set(-1.2 + i * 1.2, CTOP, 0.25); add(f); }
    for (const x of [-1.6, 1.7]) { const f = makeFlowers('peach', 0.95); f.position.set(x, 0, D / 2 + 0.6); add(f); }
  } else if (kind === 'mum' || kind === 'narc') {
    for (let i = 0; i < 5; i++) { const f = makeFlowers(kind === 'mum' ? 'mum' : i % 2 ? 'narc' : 'mum', 0.5); f.position.set(-1.5 + i * 0.75, CTOP, 0.1 + (i % 2) * 0.35); add(f); }
    if (kind === 'narc') { // narcissus bowls: white petals, gold cups, blade leaves
      const bowls = [], leaves = [], pet = [], cups = [];
      for (let i = 0; i < 3; i++) {
        const x = -1.2 + i * 1.2, z = D / 2 + 0.7;
        bowls.push(new THREE.CylinderGeometry(0.42, 0.3, 0.25, 12).translate(x, 0.12, z));
        for (let k = 0; k < 8; k++) leaves.push(new THREE.ConeGeometry(0.04, 0.8, 3).rotateZ(rnd(-0.4, 0.4)).translate(x + rnd(-0.2, 0.2), 0.6, z + rnd(-0.2, 0.2)));
        for (let k = 0; k < 6; k++) { const px = x + rnd(-0.25, 0.25), py = 0.85 + rnd(0, 0.2), pz = z + rnd(-0.25, 0.25); pet.push(new THREE.SphereGeometry(0.09, 6, 4).scale(1, 0.4, 1).translate(px, py, pz)); cups.push(new THREE.SphereGeometry(0.04, 5, 4).translate(px, py + 0.04, pz)); }
      }
      merged(bowls, toon(0x3f6fc0)); merged(leaves, toon(0x4f9a5a)); merged(pet, toon(0xfffaf0)); merged(cups, toon(0xffc928));
    }
  } else if (kind === 'lantern') {
    for (let i = 0; i < 5; i++) { const l = makeLantern(0.24); l.position.set(-1.8 + i * 0.9, H - 0.75, D / 2 + 0.2); add(l); }
    for (let i = 0; i < 4; i++) { const l = makeLantern(0.16); l.position.set(-1.4 + i * 0.9, CTOP + 0.2, 0.3); add(l); }
  } else if (kind === 'couplet') {
    const texts = ['春满人间', '福寿安康', '吉祥如意', '年年有余'];
    for (let i = 0; i < 4; i++) { const p = mesh(new THREE.PlaneGeometry(0.32, 1.3), textMat(texts[i], true), false, false); p.position.set(-1.5 + i * 1.0, H - 1.05, D / 2 + 0.25); add(p); }
    for (let i = 0; i < 6; i++) { const f = mesh(new THREE.PlaneGeometry(0.5, 0.5), textMat('福', true), false, false); f.rotation.set(-Math.PI / 2, 0, Math.PI / 4 + rnd(-0.2, 0.2)); f.position.set(-1.5 + i * 0.6, CTOP + 0.02, 0.15 + (i % 2) * 0.35); add(f); }
  } else if (kind === 'candy') {
    const reds = [], golds = [], pinks = [], lids = [];
    for (let i = 0; i < 9; i++) {
      const x = -1.6 + (i % 5) * 0.8, z = i < 5 ? 0.05 : 0.5, sz = rnd(0.35, 0.5);
      const geo = new THREE.BoxGeometry(sz, rnd(0.2, 0.35), sz * 0.8).translate(x, CTOP + 0.15, z);
      (i % 3 === 0 ? reds : i % 3 === 1 ? golds : pinks).push(geo);
      if (i % 2 === 0) { reds.push(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 12).translate(x + 0.15, CTOP + 0.45, z)); lids.push(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 12).translate(x + 0.15, CTOP + 0.56, z)); }
    }
    merged(reds, toon(0xd8302a)); merged(golds, toon(0xf2c14a)); merged(pinks, toon(0xf27fae)); merged(lids, toon(0xf2c14a));
  } else if (kind === 'firecracker') {
    const rolls = [], caps = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7 - r; i++) {
      rolls.push(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 7).rotateZ(Math.PI / 2).translate(-1.2 + (i + r * 0.5) * 0.4, CTOP + 0.1 + r * 0.18, 0.25));
      caps.push(new THREE.CylinderGeometry(0.105, 0.105, 0.06, 7).rotateZ(Math.PI / 2).translate(-0.84 + (i + r * 0.5) * 0.4, CTOP + 0.1 + r * 0.18, 0.25));
    }
    merged(rolls, toon(0xd8302a)); merged(caps, toon(0xf2c14a));
    for (const x of [-1.6, 1.6]) { // hanging strings
      const segs = [];
      for (let i = 0; i < 12; i++) segs.push(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 6).rotateZ(i % 2 ? 0.6 : -0.6).translate(x + (i % 2 ? 0.06 : -0.06), H - 0.5 - i * 0.1, D / 2 + 0.25));
      merged(segs, toon(0xd8302a));
    }
  } else if (kind === 'pinwheel') {
    const sticks = [], blades = [[], [], [], []], cols = [0xe0353b, 0xf2c14a, 0x2fa38c, 0xf27fae];
    for (let i = 0; i < 11; i++) {
      const x = -1.75 + i * 0.35, z = 0.25 + (i % 2) * 0.3, h = 0.9 + (i % 3) * 0.25, top = CTOP + h;
      sticks.push(new THREE.CylinderGeometry(0.02, 0.02, h, 4).translate(x, CTOP + h / 2, z));
      const spin = rnd(0, 6);
      for (let k = 0; k < 4; k++) blades[(k + i) % 4].push(new THREE.ConeGeometry(0.13, 0.26, 3).translate(0, 0.13, 0).rotateZ(spin + k * Math.PI / 2).scale(1, 1, 0.2).translate(x, top, z + 0.05));
    }
    merged(sticks, toon(C.wood)); blades.forEach((b, k) => merged(b, toon(cols[k], { side: THREE.DoubleSide })));
  } else if (kind === 'kueh') { // trays of pink peach-shaped 红桃粿 and green 鼠曲粿
    const trays = [], pink = [], green = [];
    for (let t = 0; t < 3; t++) {
      const x = -1.25 + t * 1.25;
      trays.push(new THREE.CylinderGeometry(0.55, 0.5, 0.08, 14).translate(x, CTOP + 0.04, 0.25));
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * 6.28, r = k === 6 ? 0 : 0.3;
        (t === 1 ? green : pink).push(new THREE.SphereGeometry(0.13, 8, 6, 0, 6.28, 0, Math.PI / 2).scale(1, 0.7, 1.2).rotateY(rnd(0, 3)).translate(x + Math.cos(a) * r, CTOP + 0.08, 0.25 + Math.sin(a) * r));
      }
    }
    merged(trays, toon(0x9a6a44)); merged(pink, toon(0xf06a8c)); merged(green, toon(0x5a8a4a));
    // steamer stack in front
    const st = []; for (let i = 0; i < 3; i++) st.push(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 14).translate(1.9, 0.13 + i * 0.27, D / 2 + 0.8));
    merged(st, toon(0xc9a46a));
  } else if (kind === 'fruit') {
    const baskets = [], oranges = [], pomelos = [];
    for (let i = 0; i < 4; i++) {
      const x = -1.4 + i * 0.95;
      baskets.push(new THREE.CylinderGeometry(0.42, 0.32, 0.25, 10).translate(x, CTOP + 0.12, 0.25));
      for (let k = 0; k < 9; k++) {
        const a = rnd(0, 6.28), r = rnd(0, 0.28), geo = (i % 2 ? pomelos : oranges);
        geo.push(new THREE.SphereGeometry(i % 2 ? 0.17 : 0.12, 7, 5).translate(x + Math.cos(a) * r, CTOP + 0.3 + rnd(0, 0.12), 0.25 + Math.sin(a) * r));
      }
    }
    merged(baskets, toon(0xb08a55)); merged(oranges, toon(C.orange)); merged(pomelos, toon(0xd8e07a));
  }
}

function makeStall(color, kind) {
  const g = new THREE.Group(), W = 4.2, D = 2.4, H = 2.7, wood = toon(C.wood);
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) {
    const p = mesh(new THREE.CylinderGeometry(0.07, 0.07, H, 5), wood); p.position.set(x, H / 2, z); g.add(p);
  }
  const sm = stripeMat(color);
  const aw = box(W + 0.5, 0.08, D + 0.7, sm, 0, H + 0.1, 0); aw.rotation.x = 0.14; g.add(aw);
  g.add(box(W + 0.5, 0.38, 0.05, sm, 0, H - 0.2, D / 2 + 0.36));
  g.add(box(W - 0.4, 0.75, 1.1, wood, 0, 0.38, 0.25));
  // pennants along the front and sides of the awning
  const pen = [[], []];
  const tri = (x, z, ry) => new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.17, 0), new THREE.Vector2(0.17, 0), new THREE.Vector2(0, -0.32)])).rotateY(ry).translate(x, H - 0.38, z);
  let k = 0;
  for (let x = -W / 2 - 0.08; x <= W / 2 + 0.1; x += 0.36) pen[k++ % 2].push(tri(x, D / 2 + 0.38, 0));
  for (const sx of [-1, 1]) for (let z = -D / 2 + 0.1; z <= D / 2 + 0.2; z += 0.36) pen[k++ % 2].push(tri(sx * (W / 2 + 0.26), z, Math.PI / 2));
  g.add(mesh(mergeGeometries(pen[0]), toon(new THREE.Color(color).getHex(), { side: THREE.DoubleSide }), false, false));
  g.add(mesh(mergeGeometries(pen[1]), toon(0xfbf3e4, { side: THREE.DoubleSide }), false, false));
  // red cloth over the counter front, with a gold hem
  g.add(box(W - 0.3, 0.5, 0.03, toon(C.red), 0, 0.5, 0.82));
  g.add(box(W - 0.3, 0.06, 0.035, toon(C.gold), 0, 0.27, 0.83));
  g.add(box(W - 0.3, 0.04, 1.14, toon(C.red), 0, 0.765, 0.25));
  // the stall's name on a hanging wooden sign
  const SIGN = { mandarin: '年桔', peach: '桃花', lantern: '花灯', kueh: '红桃粿', narc: '水仙', couplet: '春联', candy: '糖果', firecracker: '炮仗', pinwheel: '风车', mum: '菊花', fruit: '潮州柑' };
  if (SIGN[kind]) {
    const txt = SIGN[kind], sign = mesh(new THREE.PlaneGeometry(0.38, 0.3 * txt.length + 0.16), textMat(txt, true, '#6e4430', '#f6cf62'), false, false);
    sign.position.set(-W / 2 + 0.05, H - 0.95 - 0.15 * txt.length, D / 2 + 0.12); g.add(sign);
  }
  // crates and a basket behind the counter
  g.add(box(0.6, 0.45, 0.5, toon(0x9a6a40), W / 2 - 0.55, 0.23, -0.85), box(0.5, 0.35, 0.45, toon(0x8a5a36), W / 2 - 0.6, 0.63, -0.85));
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.4, 10).translate(-W / 2 + 0.55, 0.2, -0.9), toon(0xc9a060)));
  const items = [], trees = [];
  stallGoods(kind, g, items, trees, W, D, H);
  return { group: g, items, trees, kind, standLocal: V(0, 0, -0.75), frontLocal: V(0, 0, D / 2 + 2.4) };
}

// ---------- ground ----------
function makeGround() {
  const geo = new THREE.PlaneGeometry(190, 170, 190, 170);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const stops = [
    [-60, 0xcfe0a4], [-34, 0xdfe8b4], [-24, 0xf1e3c4], [7, 0xf3e4c6], [17.5, 0xf5e8cf],
    [19.5, 0xa8e07c], [21.5, 0xf2e07a], [23.5, 0x4f8ff0], [33, 0x3366e0], [38, 0x8a7ae8], [44, 0xf27fb3], [60, 0xf8a86c], [90, 0xf9c08a],
  ].map(([z, h]) => [z, new THREE.Color(h)]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z0 = p.getZ(i);
    const z = z0 + Math.sin(x * 0.13) * 1.1 + Math.sin(x * 0.045 + 1.3) * 2.0;
    let k = 0; while (k < stops.length - 2 && z > stops[k + 1][0]) k++;
    const [za, ca] = stops[k], [zb, cb] = stops[k + 1];
    const t = THREE.MathUtils.clamp((z - za) / (zb - za), 0, 1);
    c.copy(ca).lerp(cb, t * t * (3 - 2 * t));
    const n = (Math.sin(x * 0.7 + z0 * 0.3) + Math.sin(x * 0.21 - z0 * 0.9)) * 0.012;
    col[i * 3] = c.r + n; col[i * 3 + 1] = c.g + n; col[i * 3 + 2] = c.b + n;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = mesh(geo, toon(0xffffff, { unique: true, vertexColors: true }), false, true);
  m.position.y = -0.01;
  return m;
}

// 条石: long granite slabs in staggered rows, a little moss in the joints. `rx, ry` = tiles across the surface.
let _slabTex;
const slabCache = new Map();
export function slabMat(rx, ry) {
  if (!_slabTex) {
    _slabTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#ab9c90'; g.fillRect(0, 0, w, h);
      const tones = [[222, 210, 194], [214, 203, 192], [228, 214, 198], [206, 196, 190], [218, 200, 192]];
      for (let y = 0; y < h; y += 32) {
        let x = -rnd(0, 60);
        while (x < w) {
          const sw = rnd(48, 112), [r, gg, b] = tones[Math.floor(rnd(0, tones.length))], s = rnd(-8, 8);
          g.fillStyle = `rgb(${r + s},${gg + s},${b + s})`; g.fillRect(x + 1.5, y + 1.5, sw - 3, 29);
          g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 1.5, y + 1.5, sw - 3, 2);
          for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(90,80,70,${rnd(0.04, 0.12)})`; g.fillRect(x + rnd(4, sw - 6), y + rnd(4, 26), rnd(2, 6), 1.5); }
          x += sw;
        }
        for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(110,150,90,${rnd(0.25, 0.5)})`; g.fillRect(rnd(0, w), y + rnd(-1, 1), rnd(4, 14), 2.5); }
      }
    });
  }
  const k = rx.toFixed(1) + '|' + ry.toFixed(1);
  if (!slabCache.has(k)) { const t = _slabTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); slabCache.set(k, toon(0xffffff, { unique: true, map: t })); }
  return slabCache.get(k);
}
// a flat slab path from a to b (world xz), `y` keeps overlapping paths from fighting
function path(scene, a, b, wdt = 2, y = 0.05) {
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  if (L < 0.5) return;
  const m = mesh(new THREE.BoxGeometry(wdt, 0.04, L + wdt * 0.6), slabMat(wdt / 4, (L + wdt * 0.6) / 4), false, true);
  m.position.set((a.x + b.x) / 2, y - 0.02, (a.z + b.z) / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  scene.add(m);
}

// 宫灯 street lamp on a post with a bracket
export function makeStreetLamp() {
  const g = new THREE.Group(), post = toon(0x5a2e26), red = toon(C.red), gold = toon(C.gold);
  g.add(box(0.6, 0.3, 0.6, toon(0xb9b0a4), 0, 0.15, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.4, 6).translate(0, 1.85, 0), post));
  g.add(box(1.0, 0.1, 0.1, post, 0.4, 3.35, 0));
  g.add(mesh(new THREE.ConeGeometry(0.12, 0.25, 6).translate(0, 3.65, 0), gold));
  const lamp = new THREE.Group(); lamp.position.set(0.8, 2.7, 0); g.add(lamp);
  lamp.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4).translate(0, 0.55, 0), toon(C.dark)));
  lamp.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.55, 6), glow.lamp, false, false));
  lamp.add(mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.14, 6).translate(0, 0.34, 0), red));
  lamp.add(mesh(new THREE.CylinderGeometry(0.36, 0.2, 0.12, 6).translate(0, -0.33, 0), red));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; lamp.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 3).translate(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3), red, false, false)); }
  lamp.add(mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.4, 5).translate(0, -0.6, 0), toon(C.red)));
  return g;
}

// 年画 for the old painting seller
function paintingTex(kind) {
  return canvasTex(128, 224, (g, w, h) => {
    g.fillStyle = kind === 'fu' ? '#d42a26' : '#f4ead6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = kind === 'fu' ? '#f1c25a' : '#c9302c'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
    if (kind === 'baby') { // a chubby child hugging a carp: 连年有余
      g.fillStyle = '#ff8a1e'; g.beginPath(); g.ellipse(64, 150, 40, 22, -0.3, 0, 6.28); g.fill();
      g.beginPath(); g.moveTo(100, 132); g.lineTo(118, 112); g.lineTo(116, 150); g.fill();
      g.fillStyle = '#d9302c'; g.beginPath(); g.ellipse(64, 112, 30, 34, 0, 0, 6.28); g.fill();
      g.fillStyle = '#f6d2b4'; g.beginPath(); g.arc(64, 64, 26, 0, 6.28); g.fill();
      g.fillStyle = '#1d1820'; g.beginPath(); g.arc(64, 44, 18, Math.PI, 0); g.fill();
      g.fillStyle = '#f28a8a'; g.beginPath(); g.arc(52, 72, 5, 0, 6.28); g.arc(76, 72, 5, 0, 6.28); g.fill();
      g.fillStyle = '#4f9a5a'; g.beginPath(); g.ellipse(36, 196, 26, 10, 0.3, 0, 6.28); g.ellipse(94, 198, 24, 9, -0.3, 0, 6.28); g.fill();
      g.fillStyle = '#f27fae'; g.beginPath(); g.ellipse(64, 192, 12, 16, 0, 0, 6.28); g.fill();
    } else if (kind === 'god') { // a door guardian
      g.fillStyle = '#2a5a9a'; g.beginPath(); g.moveTo(64, 70); g.lineTo(108, 206); g.lineTo(20, 206); g.fill();
      g.fillStyle = '#d9302c'; g.fillRect(30, 110, 68, 20);
      g.fillStyle = '#f1c25a'; g.fillRect(58, 74, 12, 120);
      g.fillStyle = '#e9b48a'; g.beginPath(); g.arc(64, 56, 22, 0, 6.28); g.fill();
      g.fillStyle = '#1d1820'; g.beginPath(); g.moveTo(46, 62); g.lineTo(64, 100); g.lineTo(82, 62); g.fill(); g.fillRect(42, 30, 44, 10);
    } else if (kind === 'shan') { // ink landscape
      for (const [x, y, s, a] of [[40, 120, 46, 0.35], [92, 100, 52, 0.5], [64, 160, 60, 0.7]]) {
        const gr = g.createLinearGradient(0, y - s, 0, y + s * 0.5); gr.addColorStop(0, `rgba(40,50,70,${a})`); gr.addColorStop(1, 'rgba(40,50,70,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - s, y + s * 0.5); g.quadraticCurveTo(x - s * 0.2, y - s * 1.2, x, y - s); g.quadraticCurveTo(x + s * 0.3, y - s * 0.8, x + s, y + s * 0.5); g.fill();
      }
      g.fillStyle = '#2b2622'; g.fillRect(56, 196, 20, 3); g.fillRect(64, 186, 2, 10);
      g.fillStyle = '#d9302c'; g.fillRect(100, 24, 10, 12);
    } else if (kind === 'plum') {
      g.strokeStyle = '#3a2a22'; g.lineWidth = 5; g.beginPath(); g.moveTo(20, 210); g.quadraticCurveTo(60, 140, 50, 90); g.quadraticCurveTo(46, 50, 100, 30); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(54, 120); g.lineTo(100, 100); g.moveTo(48, 70); g.lineTo(20, 50); g.stroke();
      g.fillStyle = '#f27fae'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(rnd(20, 108), rnd(26, 150), rnd(3, 6), 0, 6.28); g.fill(); }
    } else {
      g.fillStyle = '#f1c25a'; g.font = '96px "Ma Shan Zheng", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 64, 112);
    }
  }, false);
}
function makePainter() {
  const g = new THREE.Group(), wood = toon(C.wood);
  for (const x of [-1.9, 1.9]) g.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.5, 5).translate(x, 1.25, -0.6), wood));
  g.add(tube([V(-1.9, 2.35, -0.6), V(0, 2.25, -0.6), V(1.9, 2.35, -0.6)], 0.02, toon(C.dark)));
  ['baby', 'shan', 'fu', 'god', 'plum'].forEach((k, i) => {
    const x = -1.5 + i * 0.75, y = 1.55;
    const p = mesh(new THREE.PlaneGeometry(0.62, 1.08), toon(0xffffff, { unique: true, map: paintingTex(k), side: THREE.DoubleSide }), false, false);
    p.position.set(x, y, -0.58); p.rotation.y = rnd(-0.06, 0.06); g.add(p);
    for (const dy of [0.56, -0.56]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5).rotateZ(Math.PI / 2).translate(x, y + dy, -0.56), toon(0x7a3a26)));
  });
  // low table with rolled scrolls, a stool, and a paper parasol
  g.add(box(1.6, 0.5, 0.7, wood, 0.9, 0.25, 0.55));
  const rolls = [];
  for (let i = 0; i < 6; i++) rolls.push(new THREE.CylinderGeometry(0.07, 0.07, 0.65, 6).rotateZ(Math.PI / 2).rotateY(rnd(-0.3, 0.3)).translate(0.5 + (i % 3) * 0.38, 0.57 + Math.floor(i / 3) * 0.13, 0.4 + (i % 2) * 0.2));
  g.add(mesh(mergeGeometries(rolls), toon(0xf4ead6)));
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.42, 8).translate(-0.6, 0.21, 0.3), wood));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.7, 4).translate(-1.3, 1.35, 0.6), wood));
  const para = mesh(new THREE.ConeGeometry(1.5, 0.55, 14, 1, true).translate(-1.3, 2.8, 0.6), toon(0xd9302c, { side: THREE.DoubleSide }));
  g.add(para);
  g.add(mesh(new THREE.TorusGeometry(1.48, 0.04, 4, 20).rotateX(Math.PI / 2).translate(-1.3, 2.53, 0.6), toon(C.gold)));
  return { group: g, seatLocal: V(-0.6, 0, 0.3), calloutLocal: V(-0.6, 3.2, 0.4) };
}

function pavingMat() {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e9d9c4'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
      const s = rnd(-10, 10);
      g.fillStyle = `rgb(${226 + s},${210 + s},${192 + s})`; g.fillRect(x + 1, y + 1, 30, 30);
    }
  });
  t.repeat.set(6, 3.2);
  return toon(0xffffff, { unique: true, map: t });
}

// a small round table with a hot pot, six stools and a lantern on a pole: 围炉 at the door
export function makeDinnerTable() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 18).translate(0, 0.78, 0), toon(0x8a3a24)));
  g.add(mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.76, 8).translate(0, 0.38, 0), toon(C.wood)));
  g.add(mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.28, 12).translate(0, 0.96, 0), toon(0x33302c)));
  g.add(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 12).translate(0, 1.1, 0), glow.fire, false, false));
  const dishes = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + 0.3; dishes.push(new THREE.CylinderGeometry(0.17, 0.12, 0.06, 8).translate(Math.cos(a) * 0.68, 0.86, Math.sin(a) * 0.68)); }
  g.add(mesh(mergeGeometries(dishes), toon(0xf7f1e6)));
  const seats = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.25, p = V(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4);
    g.add(mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.42, 8).translate(p.x, 0.21, p.z), toon(C.wood)));
    seats.push(p);
  }
  const pole = mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 5).translate(1.9, 1.3, -0.9), toon(C.wood)); g.add(pole);
  g.add(box(0.6, 0.05, 0.05, toon(C.wood), 1.65, 2.55, -0.9));
  const l = makeLantern(0.26); l.position.set(1.4, 2.05, -0.9); g.add(l);
  return { group: g, seats };
}

// ---------- the whole town ----------
export function buildTown(scene) {
  makeGlowMats();
  const town = { houses: [], stalls: [], lights: [] };
  const plaza = box(26, 0.08, 13.5, slabMat(6.5, 3.4), 0, 0.04, 2); plaza.castShadow = false; scene.add(plaza);
  // a ring of darker kerb stones around the plaza
  for (const [x, z, w, d] of [[0, -4.85, 26.4, 0.3], [0, 8.85, 26.4, 0.3], [-13.1, 2, 0.3, 14], [13.1, 2, 0.3, 14]]) { const k = box(w, 0.1, d, toon(0xb3a69a), x, 0.05, z); k.castShadow = false; scene.add(k); }
  const street = box(76, 0.06, 4.2, slabMat(19, 1.05), 0, 0.03, 13.1); street.castShadow = false; scene.add(street);

  const addHouse = (x, z, o, route = []) => {
    const h = makeHouse(o);
    h.group.position.set(x, 0, z); if (o.rot) h.group.rotation.y = o.rot;
    scene.add(h.group); h.group.updateMatrixWorld(true);
    h.door = h.group.localToWorld(h.doorLocal.clone());
    h.smoke = h.group.localToWorld(h.smokeLocal.clone());
    h.route = route.map(([a, b]) => V(a, 0, b));
    h.residents = [];
    town.houses.push(h);
    return h;
  };

  // --- ancestral hall ---
  const hall = makeHouse({ w: 16, d: 10, wallH: 4.6, roofH: 3.6, curl: 1.7, ornate: true, couplet: 0, accent: 0xf7a9c8, dragons: 1.1, gablePink: true });
  hall.group.position.set(0, 0, -14); scene.add(hall.group);
  const hz = 5; // front of hall in its local space
  const hg = hall.group;
  hg.add(box(12.4, 0.45, 4.6, toon(C.cream), 0, 0.22, hz + 2.3));
  for (const x of [-4.6, -1.7, 1.7, 4.6]) {
    const col = mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.75, 10), toon(C.red)); col.position.set(x, 0.45 + 1.87, hz + 4.0); hg.add(col);
  }
  hg.add(box(12.2, 0.4, 0.35, toon(C.red), 0, 0.45 + 3.7, hz + 4.0));
  const porch = buildRoof(12.6, 3.8, 1.15, { curl: 0.9, over: 0.6 }); porch.position.set(0, 0.45 + 3.85, hz + 2.4); hg.add(porch);
  const plaque = mesh(new THREE.PlaneGeometry(2.6, 0.85), textMat('宗祠', false, '#2b2220', '#f1c25a'), false, false);
  plaque.position.set(0, 0.45 + 3.1, hz + 4.2); hg.add(plaque);
  for (const x of [-3.1, 3.1]) { const l = makeLantern(0.62); l.position.set(x, 0.45 + 2.8, hz + 4.0); hg.add(l); hall.lanterns.push(l); }
  for (const sx of [-1, 1]) { // stone lions on carved plinths, red silk balls for the new year
    const lion = makeStoneLion(sx); lion.userData.talk = 'lion';
    lion.position.set(sx * 3.6, 0, hz + 6.2); hg.add(lion);
  }
  // offering table (午时)
  const offering = new THREE.Group();
  offering.add(box(3.4, 0.9, 1.4, toon(C.red), 0, 0.45, 0));
  offering.add(box(3.5, 0.08, 1.5, toon(C.gold), 0, 0.92, 0));
  const burner = mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.4, 10), toon(C.gold)); burner.position.set(0, 1.15, 0); offering.add(burner);
  for (const x of [-0.08, 0, 0.08]) { const st = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4), toon(0x8a3a2a)); st.position.set(x, 1.6, 0); offering.add(st); }
  for (const x of [-1.3, 1.3]) {
    const cdl = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 8), toon(C.red)); cdl.position.set(x, 1.25, 0); offering.add(cdl);
    const fl = mesh(new THREE.SphereGeometry(0.07, 6, 5), glow.candle, false, false); fl.position.set(x, 1.62, 0); offering.add(fl);
  }
  const fruit = [];
  for (const [x, y, z] of [[-0.7, 0, 0], [-0.55, 0, 0.2], [-0.85, 0, 0.2], [-0.7, 0.18, 0.12], [0.7, 0, 0], [0.55, 0, 0.2], [0.85, 0, 0.2], [0.7, 0.18, 0.12]])
    fruit.push(new THREE.SphereGeometry(0.15, 7, 6).translate(x, 1.1 + y, z));
  offering.add(mesh(mergeGeometries(fruit), toon(C.orange)));
  offering.position.set(0, 0, hz + 7.8); offering.visible = false; hg.add(offering);
  hg.updateMatrixWorld(true);
  hall.door = hg.localToWorld(hall.doorLocal.clone());
  hall.offering = offering;
  hall.offeringPos = hg.localToWorld(V(0, 0, hz + 7.8));
  hall.incense = hg.localToWorld(V(0, 2.0, hz + 7.8));
  hall.porchFront = hg.localToWorld(V(0, 0, hz + 5));
  town.hall = hall;

  // --- firecracker pole by the plaza ---
  const fc = new THREE.Group();
  const pole = mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.6, 6), toon(0xb7b25a)); pole.position.set(0, 3.3, 0); pole.rotation.z = -0.22; fc.add(pole);
  const topP = V(Math.sin(0.22) * 6.6, Math.cos(0.22) * 6.6, 0);
  const string = new THREE.Group(); string.position.copy(topP); fc.add(string);
  const segGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.16, 6), segs = [];
  for (let i = 0; i < 34; i++) {
    const s = mesh(segGeo, toon(i % 6 === 5 ? C.gold : C.red), true, false);
    s.position.set((i % 2 ? 0.1 : -0.1), -0.25 - i * 0.12, 0); s.rotation.z = (i % 2 ? 0.6 : -0.6); string.add(s); segs.push(s);
  }
  fc.position.set(6.8, 0, -2.2); scene.add(fc); fc.updateMatrixWorld(true);
  town.firecracker = { group: fc, segs, top: fc.localToWorld(topP.clone()) };

  // --- houses: front row, back row ---
  // Front-left house has a walled courtyard where the reunion dinner happens.
  const L1 = addHouse(-22, -16.5, { w: 9, d: 6.5, couplet: 1, tone: 'brown', gable: 'round', bench: 1 }, [[-23, -11.5], [-25.3, -11.2], [-25.3, -6.6], [-22, -5.3], [-22, -4.4]]);
  addHouse(-33.5, -13.6, { w: 7.4, d: 6.6, wallH: 3.2, roofH: 2.1, curl: 0.7, couplet: 2, accent: 0xf3c0a0, gablePink: true, tone: 'slate', rot: 0.14, wing: -1, jars: -1 }, [[-33, -4]]);
  const R1 = addHouse(21, -14.2, { w: 9.6, d: 7, couplet: 2, gablePink: true, round: true, rot: -0.05, wing: 1, gable: 'wave' }, []);
  addHouse(32.6, -15.8, { w: 8, d: 7.4, wallH: 5.2, roofH: 2.6, couplet: 1, accent: 0xb9e6d8, upper: true, plaster: 0xf3e9da, tone: 'moss', rot: -0.16 }, [[32, -5]]);
  addHouse(-14.5, -30.4, { w: 11, d: 7, wallH: 3.3, roofH: 2.2, curl: 0.8, couplet: 0, tint: 0xf6e8e2, tone: 'slate', rot: 0.05, jars: 1 }, [[-14, -23.5], [-12.5, -23.5], [-12.5, -6]]);
  addHouse(2, -32.2, { w: 12, d: 7.6, wallH: 5.4, roofH: 3, curl: 1.3, couplet: 1, accent: 0xf7a9c8, gablePink: true, upper: true, gable: 'round' }, [[2, -24.5], [12, -24.5], [12, -6]]);
  addHouse(18.6, -29.6, { w: 8.4, d: 6.8, couplet: 2, accent: 0xb9e6d8, plaster: 0xf6ede0, tone: 'brown', rot: -0.09, wing: 1, round: true, bench: -1 }, [[12.5, -23.5], [12.5, -6]]);
  addHouse(-31.4, -28.4, { w: 9, d: 7, wallH: 3.9, couplet: 0, tint: 0xece6f2, rot: 0.2, gable: 'wave', wing: -1 }, [[-31, -23.5], [-12.5, -23.5], [-12.5, -6]]);
  addHouse(33.4, -29.2, { w: 7.6, d: 6.6, wallH: 3.3, roofH: 2, curl: 0.6, couplet: 1, tint: 0xfff0dc, tone: 'moss', rot: -0.24, jars: -1 }, [[33, -23], [26.7, -23], [26.7, -6]]);

  // courtyard in front of L1
  const cy = new THREE.Group(), wallM = stoneMat(1.2, 0.4), cap = toon(C.pink);
  const cz0 = -13.1, cz1 = -4.9, cx0 = -26.6, cx1 = -17.4;
  const cwalls = []; // for walking: nobody goes through these
  const wall = (x, z, w, d) => { cy.add(box(w, 1.7, d, wallM, x, 0.85, z)); cy.add(box(w + 0.1, 0.16, d + 0.1, cap, x, 1.75, z)); cwalls.push([x, z, w + 0.1, d + 0.1]); };
  wall(cx0, (cz0 + cz1) / 2, 0.4, cz1 - cz0); wall(cx1, (cz0 + cz1) / 2, 0.4, cz1 - cz0);
  wall((cx0 - 1.3 + -22) / 2 + 0.05, cz1, (-22 - 1.3) - cx0, 0.4); wall((cx1 + 1.3 + -22) / 2 - 0.05, cz1, cx1 - (-22 + 1.3), 0.4);
  cy.add(box(0.35, 2.6, 0.5, toon(C.pink), -23.4, 1.3, cz1)); cy.add(box(0.35, 2.6, 0.5, toon(C.pink), -20.6, 1.3, cz1));
  cwalls.push([-23.4, cz1, 0.35, 0.5], [-20.6, cz1, 0.35, 0.5]);
  cy.add(box(3.2, 0.35, 0.55, toon(C.pink), -22, 2.6, cz1));
  const floor = box(cx1 - cx0, 0.06, cz1 - cz0, toon(0xe7d8c8), (cx0 + cx1) / 2, 0.05, (cz0 + cz1) / 2); floor.castShadow = false; cy.add(floor);
  const tc = V(-22, 0, -8.9);
  const table = new THREE.Group();
  table.add(mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.12, 20), toon(0x8a3a24))); table.children[0].position.y = 0.82;
  const leg = mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.8, 8), toon(C.wood)); leg.position.y = 0.4; table.add(leg);
  const pot = mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.35, 12), toon(0x33302c)); pot.position.y = 1.05; table.add(pot);
  const soup = mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 12), glow.fire, false, false); soup.position.y = 1.22; table.add(soup);
  const dishes = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; dishes.push(new THREE.CylinderGeometry(0.22, 0.16, 0.08, 8).translate(Math.cos(a) * 1.0, 0.92, Math.sin(a) * 1.0)); }
  table.add(mesh(mergeGeometries(dishes), toon(0xf7f1e6)));
  table.position.copy(tc); cy.add(table);
  const seats = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.2, p = V(tc.x + Math.cos(a) * 2.1, 0, tc.z + Math.sin(a) * 2.1);
    const st = mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.45, 8), toon(C.wood)); st.position.set(p.x, 0.22, p.z); cy.add(st);
    seats.push(p);
  }
  scene.add(cy);
  town.courtyard = { center: tc, seats, area: { x: [cx0 + 0.8, cx1 - 0.8], z: [cz0 + 0.6, -6] }, gate: V(-22, 0, -4.2), walls: cwalls };

  // lanes between the houses, and a short path from every door to its lane
  for (const [a, b] of [[[-36, -4.6], [36, -4.6]], [[-33, -23.8], [34, -23.8]], [[-12.5, -23.8], [-12.5, -4.6]], [[12.5, -23.8], [12.5, -4.6]], [[26.7, -23.8], [26.7, -4.6]]])
    path(scene, V(a[0], 0, a[1]), V(b[0], 0, b[1]), 2.1, 0.05);
  for (const h of town.houses) {
    if (h === L1) continue;
    const to = h.route.length ? h.route[0] : V(h.door.x, 0, -4.6);
    path(scene, h.door, V(to.x, 0, to.z), 1.4, 0.045);
  }

  // reunion dinners at the other homes: at the door, or across the back lane
  town.dinners = [];
  [[1, -36.4, -7.6], [2, 23.9, -7.8], [3, 35.2, -8.4], [4, -16.2, -21.1], [5, 4.2, -21.4], [6, 19.6, -21], [7, -29.8, -20.9], [8, 31.4, -21.4]].forEach(([hi, x, z]) => {
    const t = makeDinnerTable(); t.group.position.set(x, 0, z); t.group.rotation.y = rnd(0, 6.28); t.group.visible = false; scene.add(t.group); t.group.updateMatrixWorld(true);
    town.dinners.push({ group: t.group, home: town.houses[hi], center: V(x, 0, z), seats: t.seats.map((p) => t.group.localToWorld(p.clone())) });
  });

  // bathing tub in front of R1
  const tub = new THREE.Group();
  tub.add(mesh(new THREE.CylinderGeometry(1.15, 0.95, 0.8, 18, 1, true).translate(0, 0.4, 0), toon(0xa0683e, { side: THREE.DoubleSide })));
  for (const y of [0.18, 0.62]) tub.add(mesh(new THREE.TorusGeometry(1.08 - y * 0.1, 0.04, 4, 20).rotateX(Math.PI / 2).translate(0, y, 0), toon(C.dark)));
  const water = mesh(new THREE.CircleGeometry(1.08, 20).rotateX(-Math.PI / 2).translate(0, 0.65, 0), toon(0xffd28a), false, true);
  tub.add(water);
  const leaves = [];
  for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), r = rnd(0, 0.85); leaves.push(new THREE.SphereGeometry(0.12, 5, 3).scale(1.4, 0.2, 0.7).rotateY(rnd(0, 3)).translate(Math.cos(a) * r, 0.67, Math.sin(a) * r)); }
  tub.add(mesh(mergeGeometries(leaves), toon(C.leaf)));
  const floatOr = [];
  for (let i = 0; i < 5; i++) { const a = rnd(0, 6.28), r = rnd(0.2, 0.8); floatOr.push(new THREE.SphereGeometry(0.15, 7, 5).translate(Math.cos(a) * r, 0.68, Math.sin(a) * r)); }
  tub.add(mesh(mergeGeometries(floatOr), toon(C.orange)));
  tub.position.set(17.2, 0, -6.6); tub.visible = false; scene.add(tub);
  town.tub = { group: tub, pos: tub.position.clone() };

  // flower street stalls
  const colors = ['#e2445c', '#2bb39b', '#f27fae', '#f1b53c', '#3f7fe0'];
  let ci = 0;
  const addStall = (x, z, rot) => {
    const s = makeStall(colors[ci % colors.length], STALL_KINDS[ci % STALL_KINDS.length]); ci++;
    s.group.position.set(x, 0, z); s.group.rotation.y = rot; scene.add(s.group); s.group.updateMatrixWorld(true);
    s.stand = s.group.localToWorld(s.standLocal.clone()); s.front = s.group.localToWorld(s.frontLocal.clone());
    s.items.forEach((it) => (it.visible = false));
    town.stalls.push(s);
  };
  for (const x of [-28, -21, -14, 14, 21, 28]) addStall(x, 9.4, 0);
  for (const x of [-28, -21, -14, -7, 0, 7, 14, 21, 28]) addStall(x, 18.3, Math.PI);

  // drum (未时)
  const drum = new THREE.Group();
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 5), toon(C.wood)); l.position.set(x, 0.5, z); drum.add(l); }
  drum.add(mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.8, 18).translate(0, 1.4, 0), toon(C.red)));
  drum.add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.04, 18).translate(0, 1.82, 0), toon(0xf1e1c0)));
  drum.position.set(-8.5, 0, 4.5); drum.visible = false; scene.add(drum);
  town.drum = drum; drum.userData.talk = 'drum';

  // trees around the edge
  for (const [x, z, s] of [[-44, -18, 1.2], [44, -20, 1.3], [-46, 4, 1], [45, 6, 1.1], [-8, -42, 1.2], [26, -42, 1], [-36, -36, 1.1]]) {
    const t = makeBanyan(s); t.userData.talk = 'banyan'; t.position.set(x, 0, z); t.rotation.y = rnd(0, 6); scene.add(t);
  }

  // street lamps along the lanes and the street
  town.lamps = [];
  for (const [x, z, ry] of [[-30, -3.2, 0], [-17, -3.2, 0], [30, -3.2, Math.PI], [19.5, -3.2, Math.PI], [-13.9, -13, -Math.PI / 2], [13.9, -18, Math.PI / 2], [-22, -22.3, 0], [4, -22.4, 0], [22, -22.3, Math.PI], [-14, 8.4, 0], [14, 8.4, Math.PI], [-37, 12.8, 0], [37, 12.8, Math.PI]]) {
    const l = makeStreetLamp(); l.position.set(x, 0, z); l.rotation.y = ry; scene.add(l); town.lamps.push(l);
  }
  // the old man's New Year painting stand, between the plaza and the street
  const painter = makePainter();
  painter.group.position.set(-11, 0, 3); painter.group.rotation.y = Math.PI / 2; scene.add(painter.group); painter.group.updateMatrixWorld(true);
  town.painter = { group: painter.group, seat: painter.group.localToWorld(painter.seatLocal.clone()), callout: painter.group.localToWorld(painter.calloutLocal.clone()) };

  // a well, bamboo groves and a wood pile between the houses
  const well = new THREE.Group();
  well.add(mesh(new THREE.CylinderGeometry(0.9, 1, 0.8, 12, 1, true).translate(0, 0.4, 0), stoneMat(1, 0.3, 0xf2ece4)));
  well.add(mesh(new THREE.TorusGeometry(0.95, 0.12, 5, 14).rotateX(Math.PI / 2).translate(0, 0.8, 0), toon(C.cream)));
  well.add(mesh(new THREE.CircleGeometry(0.85, 14).rotateX(-Math.PI / 2).translate(0, 0.55, 0), toon(0x3a6a8a)));
  for (const sx of [-1, 1]) well.add(box(0.12, 1.9, 0.12, toon(C.wood), sx * 0.95, 0.95, 0));
  well.add(box(2.3, 0.12, 0.16, toon(C.wood), 0, 1.9, 0));
  well.add(mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.35, 8).translate(0.3, 0.98, 0.55), toon(0x8a6a3a)));
  well.position.set(-6.4, 0, -26.4); well.userData.talk = 'well'; scene.add(well);
  const bamboo = (x, z, n = 9) => {
    const b = new THREE.Group(), stems = [], leaves = [];
    for (let i = 0; i < n; i++) {
      const px = rnd(-1.3, 1.3), pz = rnd(-1.3, 1.3), h = rnd(4.5, 7.5), lean = rnd(-0.12, 0.12);
      stems.push(new THREE.CylinderGeometry(0.07, 0.09, h, 5).translate(0, h / 2, 0).rotateZ(lean).translate(px, 0, pz));
      for (let k = 0; k < 4; k++) leaves.push(new THREE.ConeGeometry(0.5, 1.4, 4).rotateZ(rnd(1.2, 1.9) * (k % 2 ? 1 : -1)).rotateY(rnd(0, 6)).translate(px - lean * h * 0.8, h * rnd(0.6, 1), pz));
    }
    b.add(mesh(mergeGeometries(stems), toon(0x7fae5a)));
    b.add(mesh(mergeGeometries(leaves), toon(0x4f9a5a, { flatShading: true })));
    b.position.set(x, 0, z); scene.add(b);
  };
  bamboo(-40, -24); bamboo(40.5, -22, 11); bamboo(-6, -39, 7); bamboo(-22.5, -38, 8);
  const pile = new THREE.Group(), logs = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) logs.push(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 7).rotateX(Math.PI / 2).translate((i - (3 - r) / 2) * 0.46, 0.22 + r * 0.4, 0));
  pile.add(mesh(mergeGeometries(logs), toon(0x9a6a44)));
  pile.position.set(11.5, 0, -38.5); pile.rotation.y = 0.3; scene.add(pile);

  // warm lights for the night
  for (const p of [V(-3.1, 3.5, -4), V(3.1, 3.5, -4), V(-17, 4, 13.6), V(17, 4, 13.6), V(0, 4, 13.6)]) {
    const l = new THREE.PointLight(0xff8a4a, 0, 22, 1.6); l.position.copy(p); scene.add(l); town.lights.push(l);
  }
  town.tableLight = new THREE.PointLight(0xffa050, 0, 10, 1.5); town.tableLight.position.set(tc.x, 2.2, tc.z); scene.add(town.tableLight);
  town.fcLight = new THREE.PointLight(0xffe08a, 0, 16, 1.5); town.fcLight.position.copy(town.firecracker.top).add(V(0, -2.5, 0)); scene.add(town.fcLight);

  town.L1 = L1; town.R1 = R1;
  return town;
}

// A seated stone lion facing +z, about 2.6 tall with its plinth. sx = -1 is the male (paw on an embroidered ball),
// sx = 1 the female (paw on a cub). Both wear a red silk ball for the new year.
export function makeStoneLion(sx) {
  const g = new THREE.Group();
  const stone = toon(0xbdb5a9, { flatShading: true }), deep = toon(0x9c948a, { flatShading: true }), base = toon(0xa8a196);
  const red = toon(0xe23a2c), dark = toon(0x4a423c);
  const add = (geo, mat, x, y, z, sxs = 1, sys = 1, szs = 1) => { const m = mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sxs, sys, szs); g.add(m); return m; };
  const S = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
  // plinth: foot, carved panel with a red cloud motif, cap
  add(new THREE.BoxGeometry(1.4, 0.22, 1.6), base, 0, 0.11, 0);
  add(new THREE.BoxGeometry(1.15, 0.55, 1.35), stone, 0, 0.495, 0);
  add(new THREE.BoxGeometry(0.85, 0.34, 0.02), deep, 0, 0.5, 0.68);
  for (const x of [-0.18, 0.18]) add(new THREE.TorusGeometry(0.09, 0.025, 4, 10, Math.PI * 1.5), red, x, 0.5, 0.7);
  add(new THREE.BoxGeometry(1.32, 0.12, 1.52), base, 0, 0.83, 0);
  const Y = 0.89;
  // body: haunches, chest, legs
  add(S(0.42), stone, 0, Y + 0.36, -0.22, 1.2, 0.85, 1.05);
  add(S(0.37), stone, 0, Y + 0.7, 0.04, 1.0, 1.25, 0.9);
  for (const x of [-1, 1]) {
    add(S(0.2), stone, x * 0.36, Y + 0.18, -0.02, 0.9, 1, 1.4);              // hind paws
    const raised = x === -sx;                                                  // the paw on the ball / cub
    const leg = add(new THREE.CylinderGeometry(0.1, 0.12, 0.62, 7), stone, x * 0.22, Y + 0.33 + (raised ? 0.14 : 0), 0.32);
    leg.rotation.x = raised ? 0.35 : 0;
    add(S(0.13), stone, x * 0.22, Y + 0.06 + (raised ? 0.32 : 0), 0.42 + (raised ? 0.06 : 0), 1.1, 0.7, 1.3);
  }
  // head: big round face, curly mane, bulging eyes, broad nose, open mouth with a stone ball
  add(S(0.36), stone, 0, Y + 1.2, 0.22, 1.15, 1.0, 0.95);
  const curls = [];
  for (let row = 0; row < 3; row++) for (let k = 0; k < 9; k++) {
    const a = (k / 8 - 0.5) * Math.PI * 1.35, rr = 0.4 + row * 0.03, h = 0.32 - row * 0.28;
    curls.push(S(0.1, 0).translate(Math.sin(a) * rr, Y + 1.2 + h, 0.12 + Math.cos(a) * rr * 0.35 - row * 0.12));
  }
  for (let k = 0; k < 7; k++) curls.push(S(0.09, 0).translate((k - 3) * 0.1, Y + 0.88 - Math.abs(k - 3) * 0.02, 0.36)); // beard
  for (let k = 0; k < 5; k++) curls.push(S(0.1, 0).translate(0, Y + 0.55 + k * 0.05, -0.62 - k * 0.04));        // tail curls
  g.add(mesh(mergeGeometries(curls), deep));
  for (const x of [-1, 1]) {
    add(S(0.085), toon(0xd8d1c6), x * 0.15, Y + 1.3, 0.48);
    add(S(0.04, 0), dark, x * 0.15, Y + 1.3, 0.56);
    add(new THREE.BoxGeometry(0.17, 0.05, 0.08), deep, x * 0.15, Y + 1.41, 0.46).rotation.z = x * 0.25;
    add(S(0.08, 0), deep, x * 0.34, Y + 1.42, 0.12);                          // ears
  }
  add(S(0.11), stone, 0, Y + 1.2, 0.56, 1.5, 0.8, 0.9);                       // nose
  add(S(0.12), dark, 0, Y + 1.04, 0.47, 1.5, 0.6, 0.5);                       // mouth
  add(S(0.06), stone, 0, Y + 1.04, 0.5);                                      // ball in the mouth
  // under the raised paw
  const px = -sx * 0.22;
  if (sx < 0) {
    add(new THREE.IcosahedronGeometry(0.18, 1), deep, px, Y + 0.18, 0.46);
    add(new THREE.TorusGeometry(0.18, 0.025, 4, 14), stone, px, Y + 0.18, 0.46).rotation.y = 0.6;
  } else {
    add(S(0.13), stone, px, Y + 0.13, 0.5, 1.1, 0.8, 1.2);
    add(S(0.09), stone, px, Y + 0.26, 0.58);
  }
  // red silk sash and a big silk flower on the chest
  add(new THREE.TorusGeometry(0.3, 0.05, 6, 18), red, 0, Y + 0.95, 0.12, 1, 1, 0.9).rotation.x = Math.PI / 2 + 0.35;
  const flower = new THREE.Group(); flower.position.set(0, Y + 0.84, 0.43); g.add(flower);
  for (let k = 0; k < 6; k++) { const pt = mesh(S(0.08, 1), red); const a = k / 6 * Math.PI * 2; pt.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0); pt.scale.set(1, 1, 0.6); flower.add(pt); }
  const fc = mesh(S(0.05, 1), toon(C.gold)); fc.position.z = 0.03; flower.add(fc);
  for (const x of [-1, 1]) { const rb = mesh(new THREE.BoxGeometry(0.06, 0.32, 0.02), red); rb.position.set(x * 0.06, -0.2, 0.02); rb.rotation.z = x * 0.25; flower.add(rb); }
  g.rotation.y = -sx * 0.18; // turned a little toward the plaza's centre line
  return g;
}
