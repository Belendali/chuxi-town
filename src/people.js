// Townsfolk: tiny toon figures and a simple walker that follows waypoints,
// wanders inside an area, stands facing something, or sits down.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, mesh, V } from './town.js';

export const OLD_CLOTHES = [0x4a6fa5, 0x5d7f6a, 0x8a7f72, 0x3f5a7a, 0x6b6f8a, 0x9a8a6a, 0x56706a, 0x7a6a8a];
export const NEW_CLOTHES = [0xe0353b, 0xf07aa8, 0xff9a3c, 0xd02d5a, 0xf2b93a, 0x2fb39b, 0xe85a7a, 0xc9302c];
const SKIN = [0xf2c9a0, 0xe8b48a, 0xd9a077];
const HAIR = [0x2a2220, 0x3a2a22, 0x1e1a1a];
const TRIM = [0xf2c14a, 0xf7efe2, 0x2b2622, 0xd23a32, 0x2fa38c];
const PANTS = [0x2e2a33, 0x3b3550, 0x4a3a30, 0x2a3a4a];

const G = {};
function geos() {
  if (G.leg) return G;
  // limbs in two parts with a round joint between, so knees and elbows can bend
  G.thigh = new THREE.CylinderGeometry(0.095, 0.086, 0.36, 7).translate(0, -0.18, 0);
  G.knee = new THREE.SphereGeometry(0.087, 8, 6);
  G.shin = new THREE.CylinderGeometry(0.084, 0.076, 0.34, 7).translate(0, -0.17, 0);
  G.shoe = new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.95, 0.7, 1.5).translate(0, -0.36, 0.04);
  G.body = new THREE.CylinderGeometry(0.26, 0.36, 0.82, 12).translate(0, 0.04, 0);
  G.hem = new THREE.CylinderGeometry(0.36, 0.42, 0.16, 12).translate(0, -0.42, 0);
  G.gown = new THREE.CylinderGeometry(0.36, 0.44, 0.75, 12).translate(0, -0.78, 0);
  G.skirt = new THREE.CylinderGeometry(0.33, 0.5, 0.82, 14).translate(0, -0.78, 0);
  G.pleats = mergeGeometries(Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return new THREE.BoxGeometry(0.035, 0.8, 0.02).rotateY(-a).translate(Math.sin(a) * 0.43, -0.78, Math.cos(a) * 0.43); }));
  G.upperArm = new THREE.CylinderGeometry(0.09, 0.1, 0.3, 7).translate(0, -0.15, 0);
  G.elbow = new THREE.SphereGeometry(0.088, 8, 6);
  G.foreArm = new THREE.CylinderGeometry(0.076, 0.088, 0.28, 7).translate(0, -0.14, 0);
  G.cuff = new THREE.CylinderGeometry(0.105, 0.105, 0.07, 8).translate(0, -0.27, 0);
  G.hand = new THREE.SphereGeometry(0.075, 8, 6).translate(0, -0.36, 0);
  G.neck = new THREE.CylinderGeometry(0.085, 0.095, 0.14, 8);
  G.head = new THREE.SphereGeometry(0.3, 18, 14);
  G.ears = mergeGeometries([-1, 1].map((sx) => new THREE.SphereGeometry(0.06, 6, 5).scale(0.5, 1, 0.8).translate(sx * 0.29, -0.01, 0)));
  G.hair = new THREE.SphereGeometry(0.318, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  G.bangs = new THREE.SphereGeometry(0.322, 14, 4, Math.PI / 2 - 1.0, 2.0, Math.PI * 0.2, Math.PI * 0.17);
  G.bun = new THREE.SphereGeometry(0.14, 8, 6);
  G.belt = new THREE.CylinderGeometry(0.345, 0.355, 0.08, 12);
  G.collar = new THREE.CylinderGeometry(0.13, 0.15, 0.1, 10, 1, true);
  G.placket = new THREE.BoxGeometry(0.06, 0.76, 0.04);
  G.knots = mergeGeometries([0.22, 0.04, -0.14].map((y) => new THREE.BoxGeometry(0.11, 0.028, 0.03).translate(0.04, y, 0.025)));
  G.eyes = mergeGeometries([-1, 1].map((sx) => new THREE.SphereGeometry(0.036, 8, 6).scale(1, 1.25, 0.6).translate(sx * 0.1, 0.02, 0.28)));
  G.brows = mergeGeometries([-1, 1].map((sx) => new THREE.BoxGeometry(0.08, 0.018, 0.02).rotateZ(sx * -0.12).translate(sx * 0.1, 0.1, 0.285)));
  G.mouth = new THREE.TorusGeometry(0.035, 0.009, 4, 8, Math.PI).rotateZ(Math.PI).translate(0, -0.08, 0.288);
  G.cheeks = mergeGeometries([-1, 1].map((sx) => new THREE.SphereGeometry(0.055, 8, 6).scale(1, 0.6, 0.35).translate(sx * 0.17, -0.05, 0.245)));
  G.capTop = new THREE.SphereGeometry(0.325, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
  G.capKnob = new THREE.SphereGeometry(0.06, 8, 6);
  G.brim = new THREE.CylinderGeometry(0.58, 0.66, 0.05, 18);
  G.crown = new THREE.ConeGeometry(0.36, 0.28, 18);
  G.braid = mergeGeometries([0, 1, 2, 3].map((i) => new THREE.SphereGeometry(0.065 - i * 0.006, 6, 5).scale(1, 1.4, 1).translate(0, -i * 0.15, 0)));
  G.band = new THREE.TorusGeometry(0.3, 0.035, 5, 16).rotateX(Math.PI / 2);
  G.tigerEars = mergeGeometries([-1, 1].map((sx) => new THREE.SphereGeometry(0.085, 6, 5).scale(1, 1, 0.5).translate(sx * 0.2, 0.25, 0)));
  G.tigerStripes = mergeGeometries([-0.12, 0, 0.12].map((x) => new THREE.BoxGeometry(0.03, 0.12, 0.03).translate(x, 0.24, 0.17)));
  return G;
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const SKIRTS = [0x2b3a66, 0x8a2a3a, 0x3a5a4a, 0xb3862e, 0x5a3a6a];

// Outfits: short jacket and trousers, a long gown (older men), or a jacket over a pleated skirt.
// Hair: short, bun with bangs, long braid, headband, an old man's melon cap, a straw hat; small kids wear tiger hats.
export function makeFigure(o = {}) {
  geos();
  const g = new THREE.Group(), inner = new THREE.Group();
  g.add(inner);
  const kid = !!o.kid, elder = o.elder ?? (!kid && Math.random() < 0.2);
  const style = o.style ?? (kid ? pick(['twin', 'twin', 'tiger', 'short', 'band']) : pick(elder ? ['melon', 'melon', 'bun', 'short'] : ['short', 'short', 'bun', 'braid', 'band', 'hat']));
  const outfit = o.outfit ?? (kid ? 'pants' : style === 'melon' ? 'gown' : (style === 'bun' || style === 'braid') && Math.random() < 0.6 ? 'skirt' : 'pants');
  const legMat = toon(o.pants ?? pick(PANTS)), shoeMat = toon(pick([0x1d1a1e, 0x2b2622, 0x7a2a2a]));
  const legs = [-0.12, 0.12].map((x) => {
    const l = new THREE.Group(); l.position.set(x, 0.74, 0); l.add(mesh(G.thigh, legMat)); inner.add(l);
    const knee = new THREE.Group(); knee.position.y = -0.36; l.add(knee);
    knee.add(mesh(G.knee, legMat, false, false), mesh(G.shin, legMat), mesh(G.shoe, shoeMat, false, false));
    l.userData.knee = knee; return l;
  });
  const bodyMat = toon(o.shirt ?? pick(OLD_CLOTHES), { unique: true });
  const trimMat = toon(pick(TRIM));
  const torso = new THREE.Group(); torso.position.y = 1.22; inner.add(torso);
  torso.add(mesh(G.body, bodyMat));
  if (outfit === 'gown') torso.add(mesh(G.gown, bodyMat));
  else if (outfit === 'skirt') { const sk = toon(pick(SKIRTS)); torso.add(mesh(G.skirt, sk), mesh(G.pleats, toon(0xf2c14a), false, false)); }
  else torso.add(mesh(G.hem, bodyMat));
  // jacket details: belt, standing collar and a placket with frog buttons
  const belt = mesh(G.belt, trimMat, false, false); belt.position.y = -0.2; torso.add(belt);
  const collar = mesh(G.collar, trimMat, false, false); collar.position.y = 0.47; torso.add(collar);
  const pl = new THREE.Group(); pl.position.set(0.02, 0.05, 0.31); pl.rotation.x = -0.12; torso.add(pl);
  pl.add(mesh(G.placket, trimMat, false, false), mesh(G.knots, toon(0xf2c14a), false, false));
  const skinMat = toon(o.skin ?? pick(SKIN));
  const arms = [-0.34, 0.34].map((x) => {
    const a = new THREE.Group(); a.position.set(x, 1.6, 0); a.rotation.z = x < 0 ? -0.1 : 0.1;
    a.add(mesh(G.upperArm, bodyMat)); inner.add(a);
    const el = new THREE.Group(); el.position.y = -0.29; a.add(el);
    el.add(mesh(G.elbow, bodyMat, false, false), mesh(G.foreArm, bodyMat), mesh(G.cuff, trimMat, false, false), mesh(G.hand, skinMat, false, false));
    a.userData.elbow = el; return a;
  });
  const neck = mesh(G.neck, skinMat, false, false); neck.position.y = 1.72; inner.add(neck);
  const head = new THREE.Group(); head.position.y = 1.98; inner.add(head);
  head.add(mesh(G.head, skinMat), mesh(G.ears, skinMat, false, false));
  const ink = toon(0x1d1820);
  head.add(mesh(G.eyes, ink, false, false), mesh(G.mouth, toon(0x9a3a3a), false, false));
  if (!kid) head.add(mesh(G.brows, toon(elder ? 0xc9c2ba : 0x2a2220), false, false));
  if (kid || Math.random() < 0.5) head.add(mesh(G.cheeks, toon(0xf28a8a), false, false));
  const hairMat = toon(o.hair ?? (elder ? 0xc9c2ba : pick(HAIR)));
  const add = (geo, mat, x, y, z, rx = 0) => { const m = mesh(geo, mat, false, false); m.position.set(x, y, z); m.rotation.x = rx; head.add(m); return m; };
  if (style !== 'melon' && style !== 'tiger') add(G.hair, hairMat, 0, 0.03, -0.035, -0.4);
  if (style === 'bun' || style === 'twin' || style === 'braid') add(G.bangs, hairMat, 0, 0, 0);
  if (style === 'bun') { add(G.bun, hairMat, 0, 0.14, -0.27); add(G.capKnob, toon(0xd23a32), 0.08, 0.24, -0.25).scale.set(0.6, 2.2, 0.6); }
  if (style === 'twin') { for (const sx of [-1, 1]) { add(G.bun, hairMat, sx * 0.22, 0.2, -0.04); add(G.band, toon(0xe0353b), sx * 0.22, 0.2, -0.04).scale.setScalar(0.42); } }
  if (style === 'braid') add(G.braid, hairMat, 0, -0.2, -0.3, 0.15);
  if (style === 'band') add(G.band, toon(0xe0353b), 0, 0.07, -0.02, -0.25);
  if (style === 'melon') { add(G.capTop, toon(0x22202a), 0, 0.04, 0); add(G.capKnob, toon(0xd23a32), 0, 0.37, 0); add(G.band, toon(0x4a3a2a), 0, 0.05, 0).scale.setScalar(1.08); }
  if (style === 'hat') { add(G.brim, toon(0xe2c27a), 0, 0.2, 0); add(G.crown, toon(0xd8b468), 0, 0.36, 0); add(G.band, toon(0xc9302c), 0, 0.24, 0).scale.setScalar(0.9); }
  if (style === 'tiger') {
    add(G.capTop, toon(0xf28a1e), 0, 0.03, 0); add(G.tigerEars, toon(0xf28a1e), 0, 0, 0); add(G.tigerStripes, toon(0x2b2220), 0, 0, 0);
    add(G.band, toon(0xfff3e0), 0, 0.03, 0).scale.setScalar(1.08);
  }
  const hand = new THREE.Group(); hand.position.set(0, 1.2, 0.45); inner.add(hand);
  const sc = kid ? 0.66 : (elder ? 0.94 : 0.96 + Math.random() * 0.1);
  inner.scale.set(sc * (kid ? 1 : 0.95 + Math.random() * 0.12), sc, sc);
  return { g, inner, legs, arms, bodyMat, hand, head, torso, elder };
}

const randIn = (a) => V(a.x[0] + Math.random() * (a.x[1] - a.x[0]), 0, a.z[0] + Math.random() * (a.z[1] - a.z[0]));
// an area may be several rectangles; each walker keeps to one of them
const pickRect = (area) => (area.rects ? area.rects[Math.floor(Math.random() * area.rects.length)] : area);

// ---------- walkways ----------
// A small graph of points along the lanes, plaza and street. Walkers travel node to node,
// so they go around houses, stalls and tables instead of through them.
let NAV = null;
export const navNodes = () => NAV;
export function setNav(points, links) {
  const nodes = {};
  for (const [k, x, z] of points) nodes[k] = { k, p: V(x, 0, z), n: [] };
  for (const [a, b] of links) { nodes[a].n.push(nodes[b]); nodes[b].n.push(nodes[a]); }
  NAV = Object.values(nodes);
}
const segDist = (p, a, b) => {
  const abx = b.x - a.x, abz = b.z - a.z, L = abx * abx + abz * abz || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / L));
  return Math.hypot(p.x - (a.x + abx * t), p.z - (a.z + abz * t));
};
export function navPath(a, b) {
  if (!NAV || Math.hypot(a.x - b.x, a.z - b.z) < 2.5) return [];
  const near = (p) => { let best = null, bd = 1e9; for (const n of NAV) { const d = Math.hypot(n.p.x - p.x, n.p.z - p.z); if (d < bd) { bd = d; best = n; } } return best; };
  const s = near(a), t = near(b);
  const dist = new Map([[s, 0]]), prev = new Map(), open = [s];
  while (open.length) {
    open.sort((x, y) => dist.get(x) - dist.get(y));
    const u = open.shift();
    if (u === t) break;
    for (const v of u.n) {
      const d = dist.get(u) + u.p.distanceTo(v.p);
      if (d < (dist.get(v) ?? 1e9)) { dist.set(v, d); prev.set(v, u); if (!open.includes(v)) open.push(v); }
    }
  }
  const out = [];
  for (let u = t; u; u = prev.get(u)) out.unshift(u.p);
  if (out[0] !== s.p) return [];
  // don't walk back to a node we are already past, at either end
  if (out.length > 1 && segDist(a, out[0], out[1]) < 1.2) out.shift();
  if (out.length > 1 && segDist(b, out[out.length - 2], out[out.length - 1]) < 1.2) out.pop();
  return out.map((p) => p.clone());
}

// Keep people from walking through each other: a soft push apart, plus a sidestep to the right
// when someone is coming straight at you. Seated people never move; busy ones barely give way.
const RAD = { kid: 0.27, adult: 0.34 };
// fade a figure in or out (its materials are made its own the first time)
export function figAlpha(fig, a) {
  if (!fig.mats) {
    const map = new Map();
    fig.g.traverse((o) => { if (!o.isMesh) return; if (!map.has(o.material)) map.set(o.material, o.material.clone()); o.material = map.get(o.material); });
    if (map.has(fig.bodyMat)) fig.bodyMat = map.get(fig.bodyMat);
    fig.mats = [...map.values()];
  }
  for (const m of fig.mats) { const t = a < 0.999; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = a; m.depthWrite = a > 0.6; }
}
// walls nobody walks through: boxes {x, z, c, s, hw, hd} (centre, cos/sin of the y rotation, half sizes)
function pushOutOfWalls(a, walls) {
  const r = (a.kid ? RAD.kid : RAD.adult) + 0.06, p = a.pos;
  for (const w of walls) {
    const dx = p.x - w.x, dz = p.z - w.z;
    let lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
    const ex = w.hw + r - Math.abs(lx), ez = w.hd + r - Math.abs(lz);
    if (ex <= 0 || ez <= 0) continue;
    if (ex < ez) lx = Math.sign(lx || 1) * (w.hw + r); else lz = Math.sign(lz || 1) * (w.hd + r);
    p.x = w.x + lx * w.c + lz * w.s; p.z = w.z - lx * w.s + lz * w.c;
  }
}
export function separate(list, obstacles, dt, walls = []) {
  for (const a of list) if (a.g.visible && !a.sitting) pushOutOfWalls(a, walls);
  const n = list.length, k = Math.min(1, dt * 10);
  for (let i = 0; i < n; i++) {
    const a = list[i]; if (!a.g.visible || a.ghostT > 0) continue;
    const ra = a.kid ? RAD.kid : RAD.adult, ma = a.mob(), pa = a.pos;
    for (const o of obstacles) {
      if (!ma) break;
      const dx = pa.x - o.x, dz = pa.z - o.z, min = ra + o.r + 0.08, d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2) || 1e-3, f = (min - d) * k;
      pa.x += dx / d * f; pa.z += dz / d * f;
    }
    for (let j = i + 1; j < n; j++) {
      const b = list[j]; if (!b.g.visible || b.ghostT > 0) continue;
      const pb = b.pos, dx = pb.x - pa.x, dz = pb.z - pa.z, d2 = dx * dx + dz * dz;
      if (d2 > 4) continue;
      const rb = b.kid ? RAD.kid : RAD.adult, min = ra + rb + 0.1, mb = b.mob();
      a.dodge(dx, dz, min, dt); b.dodge(-dx, -dz, min, dt);
      if (d2 >= min * min || ma + mb === 0) continue;
      let d = Math.sqrt(d2), nx, nz;
      if (d < 1e-3) { const r = (i * 7 + j * 13) % 6.28; nx = Math.cos(r); nz = Math.sin(r); d = 0; } else { nx = dx / d; nz = dz / d; }
      const f = (min - d) * k / (ma + mb);
      pa.x -= nx * f * ma; pa.z -= nz * f * ma;
      pb.x += nx * f * mb; pb.z += nz * f * mb;
    }
  }
}

export class Agent {
  constructor(home, kid = false) {
    this.fig = makeFigure({ kid });
    this.g = this.fig.g;
    this.home = home; this.kid = kid;
    this.speed = kid ? 2.7 : 1.8 + Math.random() * 0.6;
    this.calm = this.fig.elder; // older folk: steadier steps, no jumping about
    this.path = []; this.mode = 'hidden'; this.area = null; this.wait = 0; this.look = null;
    this.t = Math.random() * 10; this.item = null; this.sitting = false; this.anim = null; this.onArrive = null;
    this.oldColor = new THREE.Color(this.fig.bodyMat.color);
    this.newColor = new THREE.Color(pick(NEW_CLOTHES));
    this.clothesT = 0; this.clothesTarget = 0; this.clothesDelay = 0;
    this.stuck = 0; this.yieldT = 0; this.ghostT = 0; this.px = 0; this.pz = 0;
    this.alpha = 1; this.fadeTo = 1;
    this.g.visible = false;
  }
  get pos() { return this.g.position; }
  // how readily this person gives way (0 = not at all)
  mob() {
    if (this.sitting) return 0;
    if (this.yieldT > 0) return 1.3;
    if (this.path.length) return 1;
    if (this.mode === 'wander') return 0.8;
    if (this.mode === 'browse') return 0.5;
    return this.anim ? 0.12 : 0.6;
  }
  // walking toward someone who is in the way: drift to the right to pass them
  dodge(dx, dz, min, dt) {
    if (!this.path.length || this.chase || this.yieldT > 0) return;
    const t = this.path[0], hx = t.x - this.pos.x, hz = t.z - this.pos.z, hl = Math.hypot(hx, hz);
    if (hl < 0.3) return;
    const fx = hx / hl, fz = hz / hl, ahead = dx * fx + dz * fz, side = dx * fz - dz * fx;
    if (ahead <= 0 || ahead > 1.8 || Math.abs(side) > min + 0.15) return;
    const s = (side >= 0 ? -1 : 1) * this.speed * 0.55 * dt * (1 - ahead / 1.8);
    this.pos.x += fz * s; this.pos.z -= fx * s;
  }

  setItem(obj) {
    if (this.item) this.fig.hand.remove(this.item);
    this.item = obj || null;
    if (obj) this.fig.hand.add(obj);
  }
  sit(on, look) {
    this.sitting = on;
    this.fig.inner.position.y = on ? -0.3 : 0;
    this.fig.legs.forEach((l) => { l.rotation.x = on ? -1.45 : 0; l.userData.knee.rotation.x = on ? 1.45 : 0; });
    if (look) this.look = look;
  }
  // the doorstep, right in front of the door (houses only)
  step() { const h = this.home; return h.group ? h.group.localToWorld(h.doorLocal.clone().add(new THREE.Vector3(0, 0, -1.9))).setY(0) : null; }
  setAlpha(a) { this.alpha = a; this.fadeTo = a; if (a < 1 || this.fig.mats) figAlpha(this.fig, a); }
  // out of the front door: appear on the doorstep, fading in as they step out
  leaveHome() {
    if (!this.g.visible) {
      const st = this.step();
      this.g.visible = true;
      this.g.position.copy(st || this.home.door);
      this.path = [...(st ? [this.home.door.clone()] : []), ...this.home.route.map((p) => p.clone())];
      this.setAlpha(0); this.fadeTo = 1;
    }
  }
  // the walk from where this path currently ends to p, along the walkways
  via(p) { const from = this.path.length ? this.path[this.path.length - 1] : this.pos; return navPath(from, p); }
  homePath() {
    const st = this.step();
    const back = [...this.home.route.slice().reverse(), this.home.door, ...(st ? [st] : [])].map((p) => p.clone());
    return [...navPath(this.pos, back[0]), ...back];
  }
  reset() { this.sit(false); this.anim = null; this.onArrive = null; this.path = []; this.chase = null; this.chaseT = 0; if (this.g.visible) this.fadeTo = 1; }

  goTo(p, look, instant, onArrive) {
    this.reset();
    this.look = look || null;
    if (instant) {
      this.g.visible = true; this.g.position.copy(p); this.mode = 'stand'; this.faceLook(true); if (this.alpha < 1) this.setAlpha(1);
      if (onArrive) onArrive(this);
      return this;
    }
    this.leaveHome();
    this.path.push(...this.via(p), p.clone()); this.mode = 'go'; this.onArrive = onArrive || null;
    return this;
  }
  wander(area, instant) {
    this.reset(); this.area = pickRect(area);
    if (instant) { this.g.visible = true; this.g.position.copy(randIn(this.area)); this.mode = 'wander'; this.wait = Math.random() * 2; return this; }
    this.leaveHome();
    const q = randIn(this.area);
    this.path.push(...this.via(q), q); this.mode = 'wander';
    return this;
  }
  // stroll from stall to stall, stopping to look at the goods
  shop(stalls, instant) {
    const s = stalls[Math.floor(Math.random() * stalls.length)];
    const side = V(s.stand.x - s.front.x, 0, s.stand.z - s.front.z).normalize();
    const p = s.front.clone().add(V(-side.z, 0, side.x).multiplyScalar((Math.random() - 0.5) * 2.6)).addScaledVector(side, 0.6 + Math.random() * 0.5);
    this.goTo(p, s.stand, instant, (x) => { x.anim = 'browse'; x.mode = 'browse'; x.wait = 3 + Math.random() * 5; x.stalls = stalls; });
    this.stalls = stalls;
    return this;
  }
  goHome(instant) {
    this.reset(); this.setItem(null);
    if (!this.g.visible) { this.mode = 'hidden'; return this; }
    if (instant) { this.hide(); return this; }
    this.path = this.homePath();
    this.mode = 'home';
    return this;
  }
  hide() { this.g.visible = false; this.mode = 'hidden'; this.path = []; this.setItem(null); this.sit(false); if (this.alpha < 1) this.setAlpha(1); }

  faceTo(yaw, dt) {
    let d = yaw - this.g.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.g.rotation.y += d * Math.min(1, dt * 8);
  }
  faceLook(snap, dt = 0.016) {
    if (!this.look) return;
    const yaw = Math.atan2(this.look.x - this.pos.x, this.look.z - this.pos.z);
    if (snap) this.g.rotation.y = yaw; else this.faceTo(yaw, dt);
  }
  wearNew(on, delay = 0) { this.clothesTarget = on ? 1 : 0; this.clothesDelay = delay; }

  update(dt) {
    // clothes fade
    if (this.clothesDelay > 0) this.clothesDelay -= dt;
    else if (this.clothesT !== this.clothesTarget) {
      this.clothesT = THREE.MathUtils.clamp(this.clothesT + Math.sign(this.clothesTarget - this.clothesT) * dt * 0.8, 0, 1);
      this.fig.bodyMat.color.copy(this.oldColor).lerp(this.newColor, this.clothesT);
    }
    if (!this.g.visible) return;
    if (this.alpha !== this.fadeTo) {
      this.alpha = this.fadeTo > this.alpha ? Math.min(this.fadeTo, this.alpha + dt * 1.8) : Math.max(this.fadeTo, this.alpha - dt * 1.8);
      figAlpha(this.fig, this.alpha);
      if (this.alpha <= 0) { this.hide(); return; }
    }
    this.t += dt;
    const pos = this.pos;
    let moving = false;
    if (this.chase) {
      this.chaseT -= dt;
      if (this.chaseT <= 0) { this.chaseT = 0.35; this.path = [this.chase()]; this.mode = 'chase'; }
    }
    // jams: if someone barely moves for a while, they either step aside and wait, or (if that fails) slip past
    const moved = Math.hypot(pos.x - this.px, pos.z - this.pz); this.px = pos.x; this.pz = pos.z;
    if (this.yieldT > 0) this.yieldT -= dt;
    if (this.ghostT > 0) this.ghostT -= dt;
    if (this.path.length && this.yieldT <= 0 && this.ghostT <= 0 && !this.chase) {
      this.stuck = moved < this.speed * dt * 0.3 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2);
      if (this.stuck > 2.2) { this.ghostT = 1.4; this.stuck = 0; }
      else if (this.stuck > 0.6 && !this.yielded && Math.random() < 0.5) { this.yieldT = 1.3; this.yielded = true; }
    } else if (!this.path.length) { this.stuck = 0; this.yielded = false; }
    if (this.path.length && this.yieldT <= 0) {
      const tgt = this.path[0], dx = tgt.x - pos.x, dz = tgt.z - pos.z, dist = Math.hypot(dx, dz), step = this.speed * dt;
      if (dist <= step) { pos.x = tgt.x; pos.z = tgt.z; this.path.shift(); }
      else { pos.x += dx / dist * step; pos.z += dz / dist * step; }
      if (dist > 0.001) this.faceTo(Math.atan2(dx, dz), dt);
      moving = true;
      if (!this.path.length) {
        if (this.mode === 'home') { this.mode = 'enter'; this.fadeTo = 0; } // in through the door
        if (this.mode === 'wander') this.wait = 0.6 + Math.random() * 3;
        if (this.mode === 'go') { this.mode = 'stand'; const cb = this.onArrive; this.onArrive = null; if (cb) cb(this); }
      }
    } else if (this.mode === 'wander') {
      this.wait -= dt;
      if (this.wait <= 0) this.path.push(randIn(this.area));
    } else if (this.mode === 'browse') {
      this.faceLook(false, dt);
      this.wait -= dt;
      if (this.wait <= 0) this.shop(this.stalls, false);
    } else if (this.look) this.faceLook(false, dt);

    // limbs
    const [lL, lR] = this.fig.legs, [aL, aR] = this.fig.arms, calm = this.calm;
    // stride follows walking speed; the knee folds as each leg swings through
    const f = this.kid ? 13 : THREE.MathUtils.clamp(this.speed * 3.4, 6, 11), ph = this.t * f;
    if (!this.sitting) {
      const amp = calm ? 0.42 : 0.6, sw = moving ? Math.sin(ph) * amp : 0;
      const kL = moving ? Math.max(0, -Math.cos(ph)) * (calm ? 0.55 : 0.8) + 0.08 : 0.04, kR = moving ? Math.max(0, Math.cos(ph)) * (calm ? 0.55 : 0.8) + 0.08 : 0.04;
      lL.rotation.x += (sw - lL.rotation.x) * 0.3; lR.rotation.x += (-sw - lR.rotation.x) * 0.3;
      lL.userData.knee.rotation.x += (kL - lL.userData.knee.rotation.x) * 0.3; lR.userData.knee.rotation.x += (kR - lR.userData.knee.rotation.x) * 0.3;
      pos.y = moving ? Math.abs(Math.sin(ph)) * (calm ? 0.025 : 0.06) : 0;
    }
    let al = moving ? -Math.sin(ph) * (calm ? 0.32 : 0.5) : 0, ar = -al;
    let el = moving ? -0.35 : -0.12, er = el; // elbows: a natural soft bend
    if (this.item) { al = ar = -1.1; el = er = -0.55; }
    switch (this.anim) {
      case 'cheer':
        if (calm) { al = -2.0 + Math.sin(this.t * 4) * 0.15; ar = -2.0 + Math.cos(this.t * 4) * 0.15; el = er = -0.45; pos.y = Math.max(0, Math.sin(this.t * 4)) * 0.04; }
        else { al = -2.7 + Math.sin(this.t * 9) * 0.3; ar = -2.7 + Math.cos(this.t * 9) * 0.3; el = er = -0.25; pos.y = Math.max(0, Math.sin(this.t * 7)) * 0.25; }
        break;
      case 'paste': al = -2.4; ar = -2.2 + Math.sin(this.t * 4) * 0.2; el = -0.5; er = -0.35; break;
      case 'bow': this.fig.inner.rotation.x = Math.max(0, Math.sin(this.t * 1.6)) * 0.45; al = ar = -0.7; el = er = -0.9; break;
      case 'sweep': al = ar = -0.7 + Math.sin(this.t * 5) * 0.35; el = er = -0.5; this.fig.inner.rotation.y = Math.sin(this.t * 5) * 0.25; break;
      case 'eat': ar = -0.5 + Math.max(0, Math.sin(this.t * 3 + this.home.door.x)) * 0.3; er = -1.7 + Math.max(0, Math.sin(this.t * 3 + this.home.door.x)) * 0.5; al = -0.3; el = -0.9; break;
      case 'vend': { // call out, offer goods, nod, glance around
        const ph = (this.t * 0.45 + this.home.door.x * 0.13) % 4;
        if (ph < 1) { ar = -2.3 + Math.sin(this.t * 7) * 0.3; er = -0.6; al = -0.3; el = -0.4; }
        else if (ph < 2) { al = ar = -1.0; el = er = -0.5; this.fig.inner.rotation.x += (0.12 - this.fig.inner.rotation.x) * 0.1; }
        else if (ph < 3) { al = ar = -0.25; el = er = -0.3; this.fig.inner.rotation.x = Math.max(0, Math.sin(this.t * 5)) * 0.12; }
        else { ar = -0.3; er = -1.2; al = -0.2; el = -0.3; this.fig.inner.rotation.y = Math.sin(this.t * 1.3) * 0.45; this.fig.inner.rotation.x *= 0.9; }
        if (ph < 3) this.fig.inner.rotation.y *= 0.9;
        break;
      }
      case 'browse': { // point at something, lean in, nod
        const ph = (this.t * 0.5 + this.home.door.z * 0.1) % 3;
        if (ph < 1.2) { ar = -1.35; er = -0.15; al = -0.15; el = -0.3; this.fig.inner.rotation.x += (0.1 - this.fig.inner.rotation.x) * 0.1; }
        else if (ph < 2) { al = ar = -0.35; el = er = -0.4; this.fig.inner.rotation.x = Math.max(0, Math.sin(this.t * 4)) * 0.1; }
        else { al = -0.5; ar = -0.5; el = er = -1.1; this.fig.inner.rotation.x *= 0.9; } // hands clasped in front
        this.fig.inner.rotation.y = 0;
        break;
      }
      case 'point': ar = -1.45; er = -0.1; al = -0.2; el = -0.3; break;
      case 'give': ar = -1.1; er = -0.45; al = -0.9; el = -0.6; break;
      case 'wish': al = ar = -0.7; el = er = -1.3; this.fig.inner.rotation.x += (0.12 - this.fig.inner.rotation.x) * 0.1; break;
      case 'drum': al = -1.1 + Math.abs(Math.sin(this.t * 8)) * 0.6; ar = -1.1 + Math.abs(Math.cos(this.t * 8)) * 0.6; el = er = -0.9; break;
      default: if (!this.anim) { this.fig.inner.rotation.x *= 0.9; this.fig.inner.rotation.y *= 0.9; }
    }
    // tapped: a little hop and a wave while they talk
    if (this.talkT > 0) {
      this.talkT -= dt;
      if (calm) { ar = -1.9; er = -0.9 + Math.sin(this.t * 5) * 0.25; } // a steady hand raised, the forearm waving a little
      else {
        ar = -2.3 + Math.sin(this.t * 8) * 0.2; er = -0.5 + Math.sin(this.t * 8) * 0.3;
        if (!this.sitting) pos.y = Math.max(pos.y, Math.sin(Math.min(1, (2.8 - this.talkT) * 3) * Math.PI) * 0.2);
      }
    }
    aL.rotation.x += (al - aL.rotation.x) * 0.25; aR.rotation.x += (ar - aR.rotation.x) * 0.25;
    const eL = aL.userData.elbow, eR = aR.userData.elbow;
    eL.rotation.x += (el - eL.rotation.x) * 0.25; eR.rotation.x += (er - eR.rotation.x) * 0.25;
  }
}
