// Townsfolk: tiny toon figures and a simple walker that follows waypoints,
// wanders inside an area, stands facing something, or sits down.
import * as THREE from 'three';
import { toon, mesh, V } from './town.js';

export const OLD_CLOTHES = [0x4a6fa5, 0x5d7f6a, 0x8a7f72, 0x3f5a7a, 0x6b6f8a, 0x9a8a6a, 0x56706a, 0x7a6a8a];
export const NEW_CLOTHES = [0xe0353b, 0xf07aa8, 0xff9a3c, 0xd02d5a, 0xf2b93a, 0x2fb39b, 0xe85a7a, 0xc9302c];
const SKIN = [0xf2c9a0, 0xe8b48a, 0xd9a077];
const HAIR = [0x2a2220, 0x3a2a22, 0x1e1a1a, 0xb8b0a8];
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
  return G;
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function makeFigure(o = {}) {
  geos();
  const g = new THREE.Group(), inner = new THREE.Group();
  g.add(inner);
  const legMat = toon(o.pants ?? pick(PANTS));
  const legs = [-0.13, 0.13].map((x) => {
    const l = new THREE.Group(); l.position.set(x, 0.74, 0); l.add(mesh(G.leg, legMat)); inner.add(l); return l;
  });
  const bodyMat = toon(o.shirt ?? pick(OLD_CLOTHES), { unique: true });
  const body = mesh(G.body, bodyMat); body.position.y = 1.2; inner.add(body);
  const arms = [-0.36, 0.36].map((x) => {
    const a = new THREE.Group(); a.position.set(x, 1.6, 0); a.rotation.z = x < 0 ? -0.12 : 0.12; a.add(mesh(G.arm, bodyMat)); inner.add(a); return a;
  });
  const head = mesh(G.head, toon(o.skin ?? pick(SKIN))); head.position.y = 1.92; inner.add(head);
  const hairMat = toon(o.hair ?? pick(HAIR));
  const hair = mesh(G.hair, hairMat); hair.position.set(0, 1.95, -0.03); hair.rotation.x = -0.35; inner.add(hair);
  if (o.bun ?? Math.random() < 0.4) { const b = mesh(G.bun, hairMat); b.position.set(0, 2.08, -0.22); inner.add(b); }
  const hand = new THREE.Group(); hand.position.set(0, 1.2, 0.45); inner.add(hand);
  inner.scale.setScalar(o.kid ? 0.66 : 1);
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
