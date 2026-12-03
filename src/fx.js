// Fireworks, firecracker sparks, smoke puffs and red paper scraps.
import * as THREE from 'three';
import { toon } from './town.js';

export class Sparks {
  constructor(scene, cap = 5000) {
    this.cap = cap; this.head = 0;
    this.pos = new Float32Array(cap * 3); this.col = new Float32Array(cap * 3);
    this.vel = new Float32Array(cap * 3); this.base = new Float32Array(cap * 3);
    this.life = new Float32Array(cap); this.max = new Float32Array(cap);
    this.kind = new Uint8Array(cap); this.grav = new Float32Array(cap);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.geo = geo;
    this.mat = new THREE.PointsMaterial({ size: 4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 5;
    scene.add(this.points);
    this.tmp = new THREE.Color();
  }
  spawn(x, y, z, vx, vy, vz, c, life, kind = 0, grav = 1) {
    const i = this.head; this.head = (i + 1) % this.cap;
    const k = i * 3;
    this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z;
    this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz;
    this.base[k] = c.r; this.base[k + 1] = c.g; this.base[k + 2] = c.b;
    this.life[i] = life; this.max[i] = life; this.kind[i] = kind; this.grav[i] = grav;
  }
  burst(x, y, z, hex, n = 150, speed = 10) {
    const c = this.tmp;
    const shape = Math.random();
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const s = speed * (shape < 0.5 ? 0.85 + Math.random() * 0.15 : 0.3 + Math.random() * 0.7);
      c.setHex(hex).offsetHSL((Math.random() - 0.5) * 0.06, 0, (Math.random() - 0.5) * 0.15);
      this.spawn(x, y, z, r * Math.cos(th) * s, u * s, r * Math.sin(th) * s, c, 1.4 + Math.random() * 0.9, 0, 0.35);
    }
  }
  rocket(x, z, topY, hex) {
    const vy = 26, life = (topY - 1) / vy;
    this.tmp.setHex(0xffe0a0);
    this.spawn(x, 1, z, (Math.random() - 0.5) * 1.5, vy, (Math.random() - 0.5) * 1.5, this.tmp, life, 1, 0);
    this.rocketHex = this.rocketHex || new Map();
    this.rocketHex.set((this.head - 1 + this.cap) % this.cap, hex);
  }
  crackle(x, y, z, n = 10) {
    const c = this.tmp;
    for (let i = 0; i < n; i++) {
      c.setHex(Math.random() < 0.6 ? 0xfff2b0 : 0xffa040);
      this.spawn(x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.4, z + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 7, Math.random() * 5, (Math.random() - 0.5) * 7, c, 0.15 + Math.random() * 0.25, 0, 1);
    }
  }
  update(dt) {
    const { pos, vel, col, base, life, max, kind, grav } = this;
    const drag = Math.max(0, 1 - 1.1 * dt);
    for (let i = 0; i < this.cap; i++) {
      if (life[i] <= 0) continue;
      const k = i * 3;
      life[i] -= dt;
      if (life[i] <= 0) {
        col[k] = col[k + 1] = col[k + 2] = 0;
        if (kind[i] === 1) {
          const hex = this.rocketHex?.get(i) ?? 0xff5577;
          this.rocketHex?.delete(i);
          this.burst(pos[k], pos[k + 1], pos[k + 2], hex); if (this.onBurst) this.onBurst(pos[k], pos[k + 1], pos[k + 2]);
        }
        continue;
      }
      vel[k + 1] -= 9.8 * grav[i] * dt;
      if (kind[i] !== 1) { vel[k] *= drag; vel[k + 1] *= drag; vel[k + 2] *= drag; }
      pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      if (kind[i] === 1) {
        col[k] = 1; col[k + 1] = 0.85; col[k + 2] = 0.6;
        if (Math.random() < 0.7) { this.tmp.setRGB(1, 0.6, 0.3); this.spawn(pos[k], pos[k + 1], pos[k + 2], 0, -1, 0, this.tmp, 0.35, 0, 0.1); }
      } else {
        const f = life[i] / max[i], b = f * f * (1.2 + (Math.random() < 0.08 ? 0.8 : 0));
        col[k] = base[k] * b; col[k + 1] = base[k + 1] * b; col[k + 2] = base[k + 2] * b;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Smoke {
  constructor(scene, cap = 220) {
    const tex = puffTexture();
    this.pool = [];
    for (let i = 0; i < cap; i++) {
      const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
      const s = new THREE.Sprite(m); s.visible = false; scene.add(s);
      this.pool.push({ s, life: 0, max: 1, rise: 1, grow: 1, op: 0.5, base: new THREE.Color() });
    }
    this.head = 0; this.tint = 1;
  }
  emit(p, o = {}) {
    const it = this.pool[this.head]; this.head = (this.head + 1) % this.pool.length;
    const sp = o.spread ?? 0.3;
    it.s.position.set(p.x + (Math.random() - 0.5) * sp, p.y + (Math.random() - 0.5) * sp * 0.5, p.z + (Math.random() - 0.5) * sp);
    it.life = it.max = (o.life ?? 4) * (0.8 + Math.random() * 0.4);
    it.rise = o.rise ?? 1.2; it.grow = o.grow ?? 1.0; it.op = o.opacity ?? 0.5;
    it.size = (o.size ?? 0.8) * (0.8 + Math.random() * 0.4);
    it.base.setHex(o.color ?? 0xf4efe8);
    it.s.visible = true;
  }
  update(dt, wind = 0.5) {
    for (const it of this.pool) {
      if (it.life <= 0) continue;
      it.life -= dt;
      if (it.life <= 0) { it.s.visible = false; continue; }
      const t = 1 - it.life / it.max;
      it.s.position.y += it.rise * dt * (1 - t * 0.5);
      it.s.position.x += wind * dt * t;
      it.s.scale.setScalar(it.size * (1 + t * 2.2 * it.grow));
      it.s.material.opacity = it.op * Math.min(1, t * 6) * (1 - t);
      it.s.material.color.copy(it.base).multiplyScalar(this.tint);
    }
  }
}

export class Scraps {
  constructor(scene, center, cap = 1400) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 0.13), toon(0xd9302c, { side: THREE.DoubleSide }), cap);
    this.mesh.receiveShadow = true; this.mesh.count = 0; this.cap = cap; this.n = 0;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    for (let i = 0; i < cap; i++) {
      const r = Math.pow(Math.random(), 0.7) * (i < cap * 0.6 ? 5 : 11), a = Math.random() * Math.PI * 2;
      p.set(center.x + Math.cos(a) * r, 0.04 + Math.random() * 0.03, center.z + Math.sin(a) * r * 0.8);
      e.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.4, 0, Math.random() * Math.PI * 2);
      q.setFromEuler(e); s.setScalar(0.7 + Math.random() * 0.7);
      m.compose(p, q, s); this.mesh.setMatrixAt(i, m);
    }
    scene.add(this.mesh);
  }
  set(n) { this.n = Math.max(0, Math.min(this.cap, n)); this.mesh.count = Math.floor(this.n); }
}
