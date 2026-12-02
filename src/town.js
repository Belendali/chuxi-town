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

let stoneTex, roofMatCache;
const stoneCache = new Map();
function stoneMat(rx, ry) {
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
  const k = rx.toFixed(1) + '|' + ry.toFixed(1);
  if (!stoneCache.has(k)) {
    const t = stoneTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    stoneCache.set(k, toon(0xffffff, { unique: true, map: t }));
  }
  return stoneCache.get(k);
}
function roofMat() {
  if (!roofMatCache) {
    const t = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#625852'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) {
        g.fillStyle = '#4a423e'; g.fillRect(x, 0, 5, h);
        g.fillStyle = '#776d66'; g.fillRect(x + 7, 0, 4, h);
      }
      for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(0, y, w, 3); }
    });
    roofMatCache = toon(0xffffff, { unique: true, map: t });
  }
  return roofMatCache;
}
function stripeMat(color) {
  const t = canvasTex(128, 32, (g, w, h) => {
    for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#f7efe2' : color; g.fillRect(x, 0, 16, h); }
  });
  return toon(0xffffff, { unique: true, map: t });
}
function textTex(text, vertical, bg = '#d42a26', fg = '#f6cf62') {
  const n = text.length, W = vertical ? 64 : 64 * n, H = vertical ? 64 * n : 64;
  return canvasTex(W, H, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(246,207,98,0.55)'; g.lineWidth = 3; g.strokeRect(4, 4, W - 8, H - 8);
    g.fillStyle = fg; g.font = '46px "Ma Shan Zheng", "Noto Serif SC", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < n; i++) g.fillText(text[i], vertical ? 32 : 32 + 64 * i, vertical ? 34 + 64 * i : 34);
  }, false);
}
const texMats = new Map();
function textMat(text, vertical, bg, fg) {
  const k = text + vertical + bg;
  if (!texMats.has(k)) texMats.set(k, toon(0xffffff, { unique: true, map: textTex(text, vertical, bg, fg) }));
  return texMats.get(k);
}

// Lanterns and lit windows share materials so night can switch them on all at once.
export const glow = {};
function makeGlowMats() {
  glow.lantern = new THREE.MeshToonMaterial({ color: 0xe0302a, gradientMap: gradMap(), emissive: 0xff3a14, emissiveIntensity: 0 });
  glow.window = new THREE.MeshToonMaterial({ color: 0x3fae9a, gradientMap: gradMap(), emissive: 0xffa040, emissiveIntensity: 0 });
  glow.fire = new THREE.MeshToonMaterial({ color: 0xff7a2a, gradientMap: gradMap(), emissive: 0xff6a1a, emissiveIntensity: 0.4 });
  glow.candle = new THREE.MeshToonMaterial({ color: 0xffd36a, gradientMap: gradMap(), emissive: 0xffb040, emissiveIntensity: 1.2 });
}

export function makeLantern(r = 0.42) {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(r, 12, 10), glow.lantern, true, false);
  body.scale.y = 1.12; g.add(body);
  const capGeo = new THREE.CylinderGeometry(r * 0.55, r * 0.55, r * 0.25, 10);
  const top = mesh(capGeo, toon(C.gold)); top.position.y = r * 1.1; g.add(top);
  const bot = mesh(capGeo, toon(C.gold)); bot.position.y = -r * 1.1; g.add(bot);
  const tassel = mesh(new THREE.CylinderGeometry(r * 0.1, r * 0.22, r * 0.9, 6), toon(C.gold));
  tassel.position.y = -r * 1.7; g.add(tassel);
  const str = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 4), toon(C.dark));
  str.position.y = r * 1.1 + 0.35; g.add(str);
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
  g.add(mesh(geo, roofMat()));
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

function gable(d, wallH, h, curl, depth, top0) {
  const sh = new THREE.Shape(), z0 = d / 2, N = 14, pts = [];
  sh.moveTo(-z0, 0);
  for (let i = 0; i <= N; i++) {
    const z = -z0 + (2 * z0) * i / N, y = top0 + prof(h, Math.abs(z) / depth, 1, curl) + 0.28;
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
  g.add(box(w, wallH, d, stoneMat(w / 5, wallH / 5), 0, base + wallH / 2, 0));
  // painted frieze under the eaves
  g.add(box(w - 0.2, 0.4, 0.14, toon(o.accent ?? C.pinkSoft), 0, T - 0.25, fz + 0.07));
  g.add(box(w - 0.2, 0.07, 0.16, toon(C.teal), 0, T - 0.48, fz + 0.08));
  // door
  g.add(box(2.3, 2.7, 0.16, toon(o.accent2 ?? C.pink), 0, base + 1.35, fz + 0.05));
  g.add(box(1.7, 2.35, 0.2, toon(C.wood), 0, base + 1.18, fz + 0.06));
  const fu = mesh(new THREE.PlaneGeometry(0.62, 0.62), textMat('福', true), false, false);
  fu.position.set(0, base + 1.55, fz + 0.17); fu.rotation.z = Math.PI / 4; g.add(fu);
  g.add(box(2.6, 0.2, 0.9, toon(C.cream), 0, 0.1, fz + 0.75));
  // windows
  if (w >= 7) {
    for (const sx of [-1, 1]) {
      const x = sx * w * 0.3;
      g.add(box(1.4, 1.4, 0.12, toon(C.pink), x, base + wallH * 0.52, fz + 0.04));
      g.add(box(1.05, 1.05, 0.18, glow.window, x, base + wallH * 0.52, fz + 0.05));
      for (const k of [-1, 0, 1]) g.add(box(0.06, 1.05, 0.22, toon(C.dark), x + k * 0.3, base + wallH * 0.52, fz + 0.05));
    }
  }
  // couplets (hidden until 卯时)
  const cp = COUPLETS[o.couplet ?? 0];
  const couplets = new THREE.Group();
  for (const sx of [-1, 1]) {
    const p = mesh(new THREE.PlaneGeometry(0.42, 2.0), textMat(sx < 0 ? cp[1] : cp[0], true), false, false);
    p.position.set(sx * 1.42, base + 1.35, fz + 0.1); couplets.add(p);
  }
  const top = mesh(new THREE.PlaneGeometry(2.0, 0.42), textMat(cp[2], false), false, false);
  top.position.set(0, base + 2.95, fz + 0.1); couplets.add(top);
  couplets.visible = false; g.add(couplets);
  // lanterns
  const lanterns = [];
  for (const sx of [-1, 1]) {
    const l = makeLantern(0.4); l.position.set(sx * 1.95, T - 1.0, fz + 0.55); g.add(l); lanterns.push(l);
  }
  // roof + gables
  const roof = buildRoof(w, d, rh, { curl, ornate: o.ornate, ridge: o.ridge, dragons: o.dragons ?? 0.55, under: o.under });
  roof.position.y = T; g.add(roof);
  const depth = d / 2 + 0.9;
  for (const sx of [-1, 1]) {
    const { geo, pts } = gable(d, wallH, rh, curl, depth, T);
    const m = mesh(geo, o.gablePink ? toon(0xf19ac0) : stoneMat(0.2, 0.2));
    m.rotation.y = -Math.PI / 2; m.position.x = sx < 0 ? -w / 2 : w / 2 + 0.4; g.add(m);
    g.add(tube(pts.map(([z, y]) => V(sx * (w / 2 + 0.2), y + 0.05, z)), 0.13, toon(o.gablePink ? C.teal : C.pink)));
  }
  // door trees (appear once bought at the flower street)
  const doorTrees = [];
  for (const sx of [-1, 1]) {
    const t = makeMandarin(0.85); t.position.set(sx * 2.0, base, fz + 1.35); t.visible = false; g.add(t); doorTrees.push(t);
  }
  return { group: g, doorLocal: V(0, 0, fz + 2.4), couplets, lanterns, doorTrees, smokeLocal: V(w * 0.22, T + rh * 0.9, -d * 0.25), w, d };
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
      or: mergeGeometries(ors),
    };
  }
  const g = new THREE.Group();
  g.add(mesh(_mand.pot, toon(C.terracotta)), mesh(_mand.band, toon(C.red)), mesh(_mand.trunk, toon(C.wood)));
  g.add(mesh(_mand.fol, toon(C.leaf, { flatShading: true })), mesh(_mand.or, toon(C.orange)));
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
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.5, 0.9, 4, 7).translate(0, 2, 0), toon(0x6b5444)));
  const parts = [];
  for (let i = 0; i < 7; i++) parts.push(new THREE.IcosahedronGeometry(rnd(1.8, 2.6), 0).translate(rnd(-2.4, 2.4), rnd(4.2, 6), rnd(-2.4, 2.4)));
  g.add(mesh(mergeGeometries(parts), toon(0x3f8f55, { flatShading: true })));
  g.scale.setScalar(s);
  return g;
}

function makeStall(color) {
  const g = new THREE.Group(), W = 4.2, D = 2.4, H = 2.7, wood = toon(C.wood);
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) {
    const p = mesh(new THREE.CylinderGeometry(0.07, 0.07, H, 5), wood); p.position.set(x, H / 2, z); g.add(p);
  }
  const sm = stripeMat(color);
  const aw = box(W + 0.5, 0.08, D + 0.7, sm, 0, H + 0.1, 0); aw.rotation.x = 0.14; g.add(aw);
  g.add(box(W + 0.5, 0.38, 0.05, sm, 0, H - 0.2, D / 2 + 0.36));
  g.add(box(W - 0.4, 0.75, 1.1, wood, 0, 0.38, 0.25));
  const items = [], trees = [];
  for (let i = 0; i < 4; i++) {
    const f = makeFlowers(['mum', 'narc', 'mum', 'narc'][i], 0.55); f.position.set(-1.35 + i * 0.9, 0.76, 0.25); g.add(f); items.push(f);
  }
  for (let i = 0; i < 3; i++) {
    const t = makeMandarin(0.75); t.position.set(-1.35 + i * 1.35, 0, D / 2 + 1.0); g.add(t); items.push(t); trees.push(t);
  }
  const pb = makeFlowers('peach', 0.9); pb.position.set(W / 2 + 0.6, 0, D / 2 + 0.3); g.add(pb); items.push(pb);
  return { group: g, items, trees, standLocal: V(0, 0, -0.75), frontLocal: V(0, 0, D / 2 + 2.4) };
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

// ---------- the whole town ----------
export function buildTown(scene) {
  makeGlowMats();
  const town = { houses: [], stalls: [], lights: [] };
  const plaza = box(26, 0.08, 13.5, pavingMat(), 0, 0.04, 2); plaza.castShadow = false; scene.add(plaza);
  const street = box(76, 0.06, 4.2, pavingMat(), 0, 0.03, 13.1); street.castShadow = false; scene.add(street);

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
  for (const sx of [-1, 1]) { // stone lions
    const lion = new THREE.Group();
    lion.add(box(1.1, 0.8, 1.3, toon(0xb9b2a8), 0, 0.4, 0));
    const b = mesh(new THREE.SphereGeometry(0.55, 8, 6), toon(0x9d978e, { flatShading: true })); b.position.set(0, 1.2, -0.1); b.scale.set(1, 1.1, 1.2); lion.add(b);
    const hd = mesh(new THREE.IcosahedronGeometry(0.5, 0), toon(0x8f8980, { flatShading: true })); hd.position.set(0, 1.85, 0.25); lion.add(hd);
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
  const L1 = addHouse(-22, -16.5, { w: 9, d: 6.5, couplet: 1 }, [[-22, -9], [-22, -4.2]]);
  addHouse(-33, -14, { w: 8, d: 7, couplet: 2, accent: 0xf3c0a0, gablePink: true }, [[-33, -4]]);
  const R1 = addHouse(21, -14, { w: 9, d: 7, couplet: 2, gablePink: true }, []);
  addHouse(32, -15, { w: 8, d: 7, couplet: 1, accent: 0xb9e6d8 }, [[32, -5]]);
  addHouse(-14, -30, { w: 10, d: 7, couplet: 0 }, [[-14, -23.5], [-12.5, -23.5], [-12.5, -6]]);
  addHouse(2, -31.5, { w: 11, d: 7, couplet: 1, accent: 0xf7a9c8, gablePink: true }, [[2, -24.5], [12, -24.5], [12, -6]]);
  addHouse(18, -30, { w: 10, d: 7, couplet: 2, accent: 0xb9e6d8 }, [[12.5, -23.5], [12.5, -6]]);
  addHouse(-31, -29, { w: 9, d: 7, couplet: 0 }, [[-31, -23.5], [-12.5, -23.5], [-12.5, -6]]);
  addHouse(33, -29, { w: 9, d: 7, couplet: 1 }, [[33, -23], [26.7, -23], [26.7, -6]]);

  // courtyard in front of L1
  const cy = new THREE.Group(), wallM = stoneMat(1.2, 0.4), cap = toon(C.pink);
  const cz0 = -13.1, cz1 = -4.9, cx0 = -26.6, cx1 = -17.4;
  const wall = (x, z, w, d) => { cy.add(box(w, 1.7, d, wallM, x, 0.85, z)); cy.add(box(w + 0.1, 0.16, d + 0.1, cap, x, 1.75, z)); };
  wall(cx0, (cz0 + cz1) / 2, 0.4, cz1 - cz0); wall(cx1, (cz0 + cz1) / 2, 0.4, cz1 - cz0);
  wall((cx0 - 1.3 + -22) / 2 + 0.05, cz1, (-22 - 1.3) - cx0, 0.4); wall((cx1 + 1.3 + -22) / 2 - 0.05, cz1, cx1 - (-22 + 1.3), 0.4);
  cy.add(box(0.35, 2.6, 0.5, toon(C.pink), -23.4, 1.3, cz1)); cy.add(box(0.35, 2.6, 0.5, toon(C.pink), -20.6, 1.3, cz1));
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
  town.courtyard = { center: tc, seats, area: { x: [cx0 + 0.8, cx1 - 0.8], z: [cz0 + 0.6, -6] }, gate: V(-22, 0, -4.2) };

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
    const s = makeStall(colors[ci++ % colors.length]);
    s.group.position.set(x, 0, z); s.group.rotation.y = rot; scene.add(s.group); s.group.updateMatrixWorld(true);
    s.stand = s.group.localToWorld(s.standLocal.clone()); s.front = s.group.localToWorld(s.frontLocal.clone());
    s.items.forEach((it) => (it.visible = false));
    town.stalls.push(s);
  };
  for (const x of [-28, -21, -14, 14, 21, 28]) addStall(x, 9.4, 0);
  for (const x of [-28, -21, -14, -7, 0, 7, 14, 21, 28]) addStall(x, 18.3, Math.PI);

  // lantern string over the street
  const wireMat = toon(C.dark);
  for (const x of [-34, 0, 34]) { const p = mesh(new THREE.CylinderGeometry(0.1, 0.12, 5.2, 6), toon(C.red)); p.position.set(x, 2.6, 13.6); scene.add(p); }
  scene.add(tube([V(-34, 5.1, 13.6), V(-17, 4.5, 13.6), V(0, 5.1, 13.6), V(17, 4.5, 13.6), V(34, 5.1, 13.6)], 0.03, wireMat));
  for (let x = -32; x <= 32; x += 2.6) {
    const sag = 4.5 + Math.pow(Math.abs(((x % 34) + 34) % 34 - 17) / 17, 2) * 0.6;
    const l = makeLantern(0.28); l.position.set(x, sag - 0.55, 13.6); scene.add(l);
  }

  // drum (未时)
  const drum = new THREE.Group();
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 5), toon(C.wood)); l.position.set(x, 0.5, z); drum.add(l); }
  drum.add(mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.8, 18).translate(0, 1.4, 0), toon(C.red)));
  drum.add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.04, 18).translate(0, 1.82, 0), toon(0xf1e1c0)));
  drum.position.set(-8.5, 0, 4.5); drum.visible = false; scene.add(drum);
  town.drum = drum;

  // trees around the edge
  for (const [x, z, s] of [[-44, -18, 1.2], [44, -20, 1.3], [-46, 4, 1], [45, 6, 1.1], [-8, -42, 1.2], [26, -42, 1], [-36, -36, 1.1]]) {
    const t = makeBanyan(s); t.position.set(x, 0, z); t.rotation.y = rnd(0, 6); scene.add(t);
  }

  // warm lights for the night
  for (const p of [V(-3.1, 3.5, -4), V(3.1, 3.5, -4), V(-17, 4, 13.6), V(17, 4, 13.6), V(0, 4, 13.6)]) {
    const l = new THREE.PointLight(0xff8a4a, 0, 22, 1.6); l.position.copy(p); scene.add(l); town.lights.push(l);
  }
  town.tableLight = new THREE.PointLight(0xffa050, 0, 10, 1.5); town.tableLight.position.set(tc.x, 2.2, tc.z); scene.add(town.tableLight);
  town.fcLight = new THREE.PointLight(0xffe08a, 0, 16, 1.5); town.fcLight.position.copy(town.firecracker.top).add(V(0, -2.5, 0)); scene.add(town.fcLight);

  town.L1 = L1; town.R1 = R1;
  return town;
}
