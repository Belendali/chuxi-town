// 未时: a lion dance leads a golden dragon around the plaza and down the flower street.
import * as THREE from 'three';
import { toon, mesh, V, C } from './town.js';
import { makeFigure } from './people.js';

function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

function makeLion() {
  const g = new THREE.Group();
  const red = toon(0xe23a2c), gold = toon(C.gold), white = toon(0xfaf3e6), pants = toon(0xf2b93a);
  const body = new THREE.Group(); g.add(body);
  body.add(box(1.25, 1.0, 2.3, red, 0, 1.35, -0.2));
  body.add(box(0.32, 0.14, 2.3, gold, 0, 1.9, -0.2));
  body.add(box(1.4, 0.3, 2.4, white, 0, 0.88, -0.2));
  const tail = mesh(new THREE.ConeGeometry(0.25, 0.8, 6), gold); tail.position.set(0, 1.5, -1.55); tail.rotation.x = -2.2; body.add(tail);
  const legs = [];
  for (const [x, z] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -1.0], [0.3, -1.0]]) {
    const l = new THREE.Group(); l.position.set(x, 0.8, z);
    l.add(box(0.22, 0.8, 0.24, pants, 0, -0.4, 0)); g.add(l); legs.push(l);
  }
  const head = new THREE.Group(); head.position.set(0, 1.7, 1.1); g.add(head);
  head.add(box(1.5, 1.25, 1.1, red, 0, 0, 0));
  head.add(box(1.55, 0.3, 1.15, gold, 0, 0.55, 0));
  const horn = mesh(new THREE.SphereGeometry(0.22, 8, 6), toon(C.jade)); horn.position.set(0, 0.62, 0.45); head.add(horn);
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.22, 8, 6), white); eye.position.set(sx * 0.4, 0.2, 0.55); head.add(eye);
    const pu = mesh(new THREE.SphereGeometry(0.1, 6, 5), toon(0x1c1a1a)); pu.position.set(sx * 0.4, 0.2, 0.74); head.add(pu);
    const ear = mesh(new THREE.ConeGeometry(0.16, 0.45, 5), gold); ear.position.set(sx * 0.62, 0.75, -0.1); ear.rotation.z = -sx * 0.5; head.add(ear);
  }
  const mouth = box(1.1, 0.32, 0.3, toon(0xff8fb0), 0, -0.4, 0.5); head.add(mouth);
  const beard = mesh(new THREE.SphereGeometry(0.35, 8, 6), white); beard.position.set(0, -0.68, 0.45); beard.scale.set(1.4, 0.7, 0.6); head.add(beard);
  return { g, body, legs, head, mouth };
}

function makeDragon(n = 11) {
  const segs = [], gold = toon(0xf4c23a), red = toon(0xe23a2c), jade = toon(C.jade);
  const geo = new THREE.SphereGeometry(0.55, 10, 8);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group();
    if (i === 0) {
      s.add(box(1.0, 0.85, 1.4, red, 0, 0, 0.2));
      s.add(box(1.05, 0.25, 1.0, gold, 0, -0.35, 0.55));
      for (const sx of [-1, 1]) {
        const e = mesh(new THREE.SphereGeometry(0.16, 6, 5), toon(0xfaf3e6)); e.position.set(sx * 0.35, 0.25, 0.75); s.add(e);
        const h = mesh(new THREE.ConeGeometry(0.1, 0.8, 5), jade); h.position.set(sx * 0.3, 0.75, -0.1); h.rotation.x = -0.6; s.add(h);
        const w = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), jade); w.position.set(sx * 0.7, -0.1, 0.9); w.rotation.set(0.3, 0, sx * 1.2); s.add(w);
      }
    } else {
      const b = mesh(geo, i % 2 ? gold : red); b.scale.set(1, 0.9, 1.35); s.add(b);
      const fin = mesh(new THREE.ConeGeometry(0.16, 0.5, 4), i % 2 ? red : gold); fin.position.y = 0.55; s.add(fin);
      if (i === n - 1) { const t = mesh(new THREE.ConeGeometry(0.4, 1.2, 6), red); t.rotation.x = -Math.PI / 2; t.position.z = -0.8; s.add(t); }
    }
    const pole = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 4), toon(C.wood)); pole.position.y = -1.3; s.add(pole);
    const fig = makeFigure({ shirt: 0xf2b93a, pants: 0xd9302c, kid: false, style: 'band', outfit: 'pants', elder: false });
    segs.push({ s, fig });
  }
  return segs;
}

export class Parade {
  constructor(scene) {
    const pts = [[0, 2], [-6, 6], [-14, 12.4], [-24, 12.4], [-30, 13.4], [-24, 14.4], [-14, 14.4], [0, 13.6], [14, 14.4], [24, 14.4], [30, 13.4], [24, 12.4], [14, 12.4], [6, 6]];
    this.curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), true, 'centripetal');
    this.L = this.curve.getLength();
    this.group = new THREE.Group(); scene.add(this.group);
    this.lion = makeLion(); this.group.add(this.lion.g);
    this.dragon = makeDragon();
    for (const { s, fig } of this.dragon) { this.group.add(s); this.group.add(fig.g); fig.arms.forEach((a) => (a.rotation.x = -2.8)); }
    // two drummers by the drum
    this.drummers = [0, 1].map((i) => {
      const f = makeFigure({ shirt: 0xd9302c, pants: 0x2e2a33, style: 'band', outfit: 'pants', elder: false }); f.g.position.set(-8.5 + (i ? 1.4 : -1.4), 0, 4.5 + (i ? 0.6 : -0.6)); f.g.rotation.y = i ? -2.2 : 1.0; this.group.add(f.g); return f;
    });
    this.s = 0; this.t = 0; this.active = false; this.group.visible = false;
  }
  setActive(on) {
    if (on && !this.active) this.s = 0;
    this.active = on; this.group.visible = on;
  }
  at(dist) { const u = ((dist / this.L) % 1 + 1) % 1; return { p: this.curve.getPointAt(u), tan: this.curve.getTangentAt(u) }; }
  get lionPos() { return this.lion.g.position; }
  update(dt) {
    if (!this.active) return;
    this.t += dt; this.s += dt * 2.4;
    const t = this.t;
    // lion
    const { p, tan } = this.at(this.s + 6);
    const L = this.lion;
    L.g.position.set(p.x, Math.abs(Math.sin(t * 6)) * 0.2, p.z);
    L.g.rotation.y = Math.atan2(tan.x, tan.z) + Math.sin(t * 1.3) * 0.35;
    const rear = Math.max(0, Math.sin(t * 0.8)) ** 6;
    L.head.position.y = 1.7 + Math.sin(t * 5) * 0.12 + rear * 1.2;
    L.head.rotation.x = -Math.sin(t * 5) * 0.15 - rear * 0.4;
    L.head.rotation.y = Math.sin(t * 2.3) * 0.35;
    L.mouth.position.y = -0.4 - Math.abs(Math.sin(t * 7)) * 0.12;
    L.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 10 + (i % 2) * Math.PI + (i > 1 ? 1 : 0)) * 0.6));
    // dragon
    this.dragon.forEach(({ s, fig }, i) => {
      const { p: q, tan: tq } = this.at(this.s - i * 1.25);
      const yaw = Math.atan2(tq.x, tq.z);
      const side = Math.sin(t * 2.5 - i * 0.55) * 0.7;
      fig.g.position.set(q.x, Math.abs(Math.sin(t * 9 + i)) * 0.07, q.z);
      fig.g.rotation.y = yaw;
      fig.legs[0].rotation.x = Math.sin(t * 9 + i) * 0.5; fig.legs[1].rotation.x = -fig.legs[0].rotation.x;
      s.position.set(q.x + Math.cos(yaw) * side, 3.2 + Math.sin(t * 3.5 - i * 0.7) * 0.75, q.z - Math.sin(yaw) * side);
      s.rotation.y = yaw;
      s.children[s.children.length - 1].position.y = -(s.position.y - 2.3) - 0.2; // pole reaches down to the hands
      s.children[s.children.length - 1].scale.y = (s.position.y - 2.1) / 1.9;
      s.children[s.children.length - 1].position.y = -(s.position.y - 2.1) / 2;
    });
    // drummers
    this.drummers.forEach((f, i) => {
      f.arms[0].rotation.x = -1.6 + Math.abs(Math.sin(t * 8 + i)) * 0.9;
      f.arms[1].rotation.x = -1.6 + Math.abs(Math.cos(t * 8 + i)) * 0.9;
    });
  }
}
