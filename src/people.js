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
  G.leg = new THREE.BoxGeometry(0.17, 0.72, 0.2).translate(0, -0.36, 0);
  G.body = new THREE.CylinderGeometry(0.27, 0.4, 0.95, 8);
  G.arm = new THREE.BoxGeometry(0.13, 0.62, 0.15).translate(0, -0.3, 0);
  G.head = new THREE.SphereGeometry(0.27, 10, 8);
  G.hair = new THREE.SphereGeometry(0.29, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
  G.bun = new THREE.SphereGeometry(0.13, 6, 5);
  G.hand = new THREE.SphereGeometry(0.085, 6, 5).translate(0, -0.64, 0);
  G.shoe = new THREE.BoxGeometry(0.19, 0.11, 0.3).translate(0, -0.7, 0.05);
  G.belt = new THREE.CylinderGeometry(0.375, 0.385, 0.09, 8);
  G.collar = new THREE.TorusGeometry(0.2, 0.05, 4, 10).rotateX(Math.PI / 2);
  G.placket = new THREE.BoxGeometry(0.07, 0.86, 0.05);
  G.knots = mergeGeometries([0.15, 0, -0.15].map((y) => new THREE.SphereGeometry(0.035, 5, 4).translate(0.05, y, 0.03)));
  G.eyes = mergeGeometries([-1, 1].map((sx) => new THREE.SphereGeometry(0.034, 6, 5).translate(sx * 0.095, 0.03, 0.252)));
  G.cheeks = mergeGeometries([-1, 1].map((sx) => new THREE.SphereGeometry(0.05, 6, 5).scale(1, 0.6, 0.4).translate(sx * 0.15, -0.06, 0.215)));
  G.capTop = new THREE.SphereGeometry(0.3, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);
  G.capKnob = new THREE.SphereGeometry(0.06, 6, 5);
  G.brim = new THREE.CylinderGeometry(0.55, 0.62, 0.05, 14);
  G.crown = new THREE.ConeGeometry(0.34, 0.26, 14);
  G.braid = new THREE.CylinderGeometry(0.06, 0.04, 0.6, 5);
  G.band = new THREE.TorusGeometry(0.27, 0.04, 4, 12).rotateX(Math.PI / 2);
  return G;
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Styles: short hair, a bun, a long braid, an old man's melon cap, a straw hat, a headband, kids with twin buns.
export function makeFigure(o = {}) {
  geos();
  const g = new THREE.Group(), inner = new THREE.Group();
  g.add(inner);
  const kid = !!o.kid, elder = !kid && Math.random() < 0.2;
  const style = o.style ?? (kid ? pick(['twin', 'twin', 'short', 'band']) : pick(elder ? ['melon', 'melon', 'bun', 'short'] : ['short', 'short', 'bun', 'braid', 'band', 'hat']));
  const legMat = toon(o.pants ?? pick(PANTS)), shoeMat = toon(pick([0x1d1a1e, 0x2b2622, 0x7a2a2a]));
  const legs = [-0.13, 0.13].map((x) => {
    const l = new THREE.Group(); l.position.set(x, 0.74, 0); l.add(mesh(G.leg, legMat), mesh(G.shoe, shoeMat, false, false)); inner.add(l); return l;
  });
  const bodyMat = toon(o.shirt ?? pick(OLD_CLOTHES), { unique: true });
  const trimMat = toon(pick(TRIM));
  const body = mesh(G.body, bodyMat); body.position.y = 1.2; inner.add(body);
  // jacket details: belt, standing collar and a placket with knot buttons
  const belt = mesh(G.belt, trimMat, false, false); belt.position.y = 0.98; inner.add(belt);
  const collar = mesh(G.collar, trimMat, false, false); collar.position.y = 1.66; inner.add(collar);
  const pl = new THREE.Group(); pl.position.set(0, 1.22, 0.335); pl.rotation.x = -0.136; inner.add(pl);
  pl.add(mesh(G.placket, trimMat, false, false), mesh(G.knots, toon(0xf2c14a), false, false));
  const skinMat = toon(o.skin ?? pick(SKIN));
  const arms = [-0.36, 0.36].map((x) => {
    const a = new THREE.Group(); a.position.set(x, 1.6, 0); a.rotation.z = x < 0 ? -0.12 : 0.12; a.add(mesh(G.arm, bodyMat), mesh(G.hand, skinMat, false, false)); inner.add(a); return a;
  });
  const head = mesh(G.head, skinMat); head.position.y = 1.92; inner.add(head);
  head.add(mesh(G.eyes, toon(0x1d1820), false, false));
  if (kid || Math.random() < 0.45) head.add(mesh(G.cheeks, toon(0xf28a8a), false, false));
  const hairMat = toon(o.hair ?? (elder ? 0xc9c2ba : pick(HAIR)));
  const add = (geo, mat, x, y, z, rx = 0) => { const m = mesh(geo, mat, false, false); m.position.set(x, y, z); m.rotation.x = rx; inner.add(m); return m; };
  if (style !== 'melon' && style !== 'hat') add(G.hair, hairMat, 0, 1.95, -0.03, -0.35);
  if (style === 'bun') add(G.bun, hairMat, 0, 2.08, -0.22);
  if (style === 'twin') { add(G.bun, hairMat, -0.2, 2.12, -0.05); add(G.bun, hairMat, 0.2, 2.12, -0.05); add(G.capKnob, toon(0xe0353b), -0.2, 2.24, -0.05).scale.setScalar(0.9); add(G.capKnob, toon(0xe0353b), 0.2, 2.24, -0.05).scale.setScalar(0.9); }
  if (style === 'braid') add(G.braid, hairMat, 0, 1.68, -0.27, 0.15);
  if (style === 'band') add(G.band, toon(0xe0353b), 0, 2.0, -0.02, -0.25);
  if (style === 'melon') { add(G.capTop, toon(0x22202a), 0, 1.97, 0); add(G.capKnob, toon(0xd23a32), 0, 2.27, 0); }
  if (style === 'hat') { add(G.hair, hairMat, 0, 1.95, -0.03, -0.35); add(G.brim, toon(0xe2c27a), 0, 2.12, 0); add(G.crown, toon(0xd8b468), 0, 2.27, 0); }
  const hand = new THREE.Group(); hand.position.set(0, 1.2, 0.45); inner.add(hand);
  const sc = kid ? 0.66 : (elder ? 0.94 : 0.96 + Math.random() * 0.1);
  inner.scale.set(sc * (kid ? 1 : 0.95 + Math.random() * 0.12), sc, sc);
  return { g, inner, legs, arms, bodyMat, hand, head };
}

const randIn = (a) => V(a.x[0] + Math.random() * (a.x[1] - a.x[0]), 0, a.z[0] + Math.random() * (a.z[1] - a.z[0]));

export class Agent {
  constructor(home, kid = false) {
    this.fig = makeFigure({ kid });
    this.g = this.fig.g;
    this.home = home; this.kid = kid;
    this.speed = kid ? 2.7 : 1.8 + Math.random() * 0.6;
    this.path = []; this.mode = 'hidden'; this.area = null; this.wait = 0; this.look = null;
    this.t = Math.random() * 10; this.item = null; this.sitting = false; this.anim = null; this.onArrive = null;
    this.oldColor = new THREE.Color(this.fig.bodyMat.color);
    this.newColor = new THREE.Color(pick(NEW_CLOTHES));
    this.clothesT = 0; this.clothesTarget = 0; this.clothesDelay = 0;
    this.g.visible = false;
  }
  get pos() { return this.g.position; }

  setItem(obj) {
    if (this.item) this.fig.hand.remove(this.item);
    this.item = obj || null;
    if (obj) this.fig.hand.add(obj);
  }
  sit(on, look) {
    this.sitting = on;
    this.fig.inner.position.y = on ? -0.3 : 0;
    this.fig.legs.forEach((l) => (l.rotation.x = on ? -1.45 : 0));
    if (look) this.look = look;
  }
  leaveHome() {
    if (!this.g.visible) {
      this.g.visible = true;
      this.g.position.copy(this.home.door);
      this.path = this.home.route.map((p) => p.clone());
    }
  }
  reset() { this.sit(false); this.anim = null; this.onArrive = null; this.path = []; this.chase = null; this.chaseT = 0; }

  goTo(p, look, instant, onArrive) {
    this.reset();
    this.look = look || null;
    if (instant) {
      this.g.visible = true; this.g.position.copy(p); this.mode = 'stand'; this.faceLook(true);
      if (onArrive) onArrive(this);
      return this;
    }
    this.leaveHome();
    this.path.push(p.clone()); this.mode = 'go'; this.onArrive = onArrive || null;
    return this;
  }
  wander(area, instant) {
    this.reset(); this.area = area;
    if (instant) { this.g.visible = true; this.g.position.copy(randIn(area)); this.mode = 'wander'; this.wait = Math.random() * 2; return this; }
    this.leaveHome();
    this.path.push(randIn(area)); this.mode = 'wander';
    return this;
  }
  goHome(instant) {
    this.reset(); this.setItem(null);
    if (!this.g.visible) { this.mode = 'hidden'; return this; }
    if (instant) { this.hide(); return this; }
    this.path = [...this.home.route.slice().reverse(), this.home.door].map((p) => p.clone());
    this.mode = 'home';
    return this;
  }
  hide() { this.g.visible = false; this.mode = 'hidden'; this.path = []; this.setItem(null); this.sit(false); }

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
    this.t += dt;
    const pos = this.pos;
    let moving = false;
    if (this.chase) {
      this.chaseT -= dt;
      if (this.chaseT <= 0) { this.chaseT = 0.35; this.path = [this.chase()]; this.mode = 'chase'; }
    }
    if (this.path.length) {
      const tgt = this.path[0], dx = tgt.x - pos.x, dz = tgt.z - pos.z, dist = Math.hypot(dx, dz), step = this.speed * dt;
      if (dist <= step) { pos.x = tgt.x; pos.z = tgt.z; this.path.shift(); }
      else { pos.x += dx / dist * step; pos.z += dz / dist * step; }
      if (dist > 0.001) this.faceTo(Math.atan2(dx, dz), dt);
      moving = true;
      if (!this.path.length) {
        if (this.mode === 'home') { this.hide(); return; }
        if (this.mode === 'wander') this.wait = 0.6 + Math.random() * 3;
        if (this.mode === 'go') { this.mode = 'stand'; const cb = this.onArrive; this.onArrive = null; if (cb) cb(this); }
      }
    } else if (this.mode === 'wander') {
      this.wait -= dt;
      if (this.wait <= 0) this.path.push(randIn(this.area));
    } else if (this.look) this.faceLook(false, dt);

    // limbs
    const [lL, lR] = this.fig.legs, [aL, aR] = this.fig.arms;
    if (!this.sitting) {
      const sw = moving ? Math.sin(this.t * (this.kid ? 13 : 10)) * 0.6 : 0;
      lL.rotation.x += (sw - lL.rotation.x) * 0.3; lR.rotation.x += (-sw - lR.rotation.x) * 0.3;
      pos.y = moving ? Math.abs(Math.sin(this.t * (this.kid ? 13 : 10))) * 0.07 : 0;
    }
    let al = moving ? -Math.sin(this.t * 10) * 0.5 : 0, ar = -al;
    if (this.item) { al = ar = -1.1; }
    switch (this.anim) {
      case 'cheer': al = -2.7 + Math.sin(this.t * 9) * 0.3; ar = -2.7 + Math.cos(this.t * 9) * 0.3; pos.y = Math.max(0, Math.sin(this.t * 7)) * 0.25; break;
      case 'paste': al = -2.5; ar = -2.3 + Math.sin(this.t * 4) * 0.2; break;
      case 'bow': this.fig.inner.rotation.x = Math.max(0, Math.sin(this.t * 1.6)) * 0.45; al = ar = -0.9; break;
      case 'sweep': al = ar = -0.8 + Math.sin(this.t * 5) * 0.4; this.fig.inner.rotation.y = Math.sin(this.t * 5) * 0.25; break;
      case 'eat': ar = -1.2 + Math.max(0, Math.sin(this.t * 3 + this.home.door.x)) * 0.6; al = -0.4; break;
      case 'drum': al = -1.6 + Math.abs(Math.sin(this.t * 8)) * 0.8; ar = -1.6 + Math.abs(Math.cos(this.t * 8)) * 0.8; break;
      default: if (!this.anim) { this.fig.inner.rotation.x *= 0.9; this.fig.inner.rotation.y *= 0.9; }
    }
    aL.rotation.x += (al - aL.rotation.x) * 0.25; aR.rotation.x += (ar - aR.rotation.x) * 0.25;
  }
}
