// 未时: a lion dance leads a golden dragon around the plaza and down the flower street.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, mesh, V, C, glowMat } from './town.js';
import { makeFigure } from './people.js';

function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

// 醒狮: a southern lion with a big round head, forehead mirror, single horn, fluffy fur trim and a flapping jaw,
// and a draped, scaled cloth body over two dancers' legs.
function lionTex() {
  // u runs round the body (hem at both edges), v along it
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#e23a2c'; g.fillRect(0, 0, 256, 128);
  for (let x = 24; x < 232; x += 14) for (let y = (x / 14) % 2 ? 7 : -7; y < 140; y += 14) {
    const mid = Math.abs(x - 128) < 40;
    g.fillStyle = mid ? '#f4c23a' : '#f0562f'; g.beginPath(); g.arc(x, y, 7, -Math.PI / 2, Math.PI / 2); g.fill();
    g.strokeStyle = '#a8231c'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 7, -Math.PI / 2, Math.PI / 2); g.stroke();
  }
  for (const [x, col] of [[0, '#3c6be0'], [7, '#f4c23a'], [14, '#2fa38c']]) { g.fillStyle = col; g.fillRect(x, 0, 7, 128); g.fillRect(256 - x - 7, 0, 7, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
}

function fluff(points, r, mat) {
  return mesh(mergeGeometries(points.map(([x, y, z, k = 1]) => new THREE.IcosahedronGeometry(r * k, 1).translate(x, y, z))), mat, false, false);
}

function makeLion() {
  const g = new THREE.Group();
  const red = toon(0xe23a2c), gold = toon(0xf4c23a), white = toon(0xfbf6ee), dark = toon(0x1c1a1a), pink = toon(0xff8fb0);
  const jade = toon(0x2fa38c), pants = toon(0xf2b93a), silver = toon(0xe8eef4);
  const sph = (parent, r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 16, 12), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m; };

  // body: a draped cloth half-tube with a fur fringe along its hem and a fluffy tail
  const body = new THREE.Group(); g.add(body);
  const cloth = mesh(new THREE.CylinderGeometry(0.72, 0.78, 2.4, 20, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2),
    new THREE.MeshToonMaterial({ map: lionTex(), side: THREE.DoubleSide }));
  cloth.position.set(0, 1.25, -0.25); cloth.scale.set(1, 0.95, 1); body.add(cloth);
  const hem = [];
  for (let z = -1.4; z <= 0.95; z += 0.18) for (const sx of [-1, 1]) hem.push([sx * 0.76, 1.22, z, 1 + Math.random() * 0.3]);
  for (let z = -1.4; z <= 0.95; z += 0.22) hem.push([0, 2.0, z, 1.3]);
  body.add(fluff(hem, 0.11, white));
  const tail = fluff([[0, 1.75, -1.55, 1.6], [0, 1.95, -1.7, 1.2], [0.12, 1.6, -1.65, 1.1], [-0.12, 1.6, -1.65, 1.1]], 0.14, white); body.add(tail);

  // the two dancers' legs: yellow trousers with fur at the knee and black shoes
  const legs = [];
  for (const [x, z] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -1.0], [0.3, -1.0]]) {
    const l = new THREE.Group(); l.position.set(x, 0.85, z);
    l.add(mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.72, 8).translate(0, -0.38, 0), pants));
    l.add(fluff([[0, -0.32, 0.06], [0.08, -0.34, 0.02], [-0.08, -0.34, 0.02], [0, -0.36, -0.06]], 0.08, white));
    const shoe = mesh(new THREE.SphereGeometry(0.12, 8, 6), dark); shoe.position.set(0, -0.78, 0.06); shoe.scale.set(1, 0.6, 1.5); l.add(shoe);
    g.add(l); legs.push(l);
  }

  // head
  const head = new THREE.Group(); head.position.set(0, 1.7, 1.1); g.add(head);
  sph(head, 0.7, red, 0, 0.12, -0.05, 1.12, 0.95, 0.95);           // dome
  sph(head, 0.56, gold, 0, -0.02, 0.32, 1.18, 0.75, 0.72);         // painted face
  sph(head, 0.2, red, 0, 0.0, 0.78, 1.3, 0.9, 0.9);                // nose
  for (const x of [-1, 1]) sph(head, 0.045, dark, x * 0.09, -0.05, 0.95);
  // forehead mirror and horn
  const mirror = mesh(new THREE.CircleGeometry(0.15, 16), silver, false, false); mirror.position.set(0, 0.52, 0.6); mirror.rotation.x = -0.35; head.add(mirror);
  const rim = mesh(new THREE.TorusGeometry(0.16, 0.035, 5, 18), gold, false, false); rim.position.copy(mirror.position); rim.rotation.x = -0.35; head.add(rim);
  const horn = mesh(new THREE.ConeGeometry(0.09, 0.36, 8), gold); horn.position.set(0, 0.86, 0.3); horn.rotation.x = 0.45; head.add(horn);
  sph(head, 0.07, jade, 0, 1.0, 0.38);
  // big eyes with green lids and white lashes
  for (const x of [-1, 1]) {
    sph(head, 0.2, white, x * 0.3, 0.3, 0.55);
    sph(head, 0.1, dark, x * 0.31, 0.29, 0.72);
    sph(head, 0.035, white, x * 0.28, 0.33, 0.8);
    const lid = mesh(new THREE.SphereGeometry(0.215, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.3), jade); lid.position.set(x * 0.3, 0.3, 0.55); lid.rotation.x = 0.5; head.add(lid);
    // ears
    const ear = mesh(new THREE.ConeGeometry(0.17, 0.42, 6), gold); ear.position.set(x * 0.62, 0.62, -0.05); ear.rotation.set(-0.3, 0, -x * 0.7); head.add(ear);
    const inner = mesh(new THREE.ConeGeometry(0.1, 0.3, 6), pink); inner.position.set(x * 0.6, 0.6, 0.02); inner.rotation.set(-0.3, 0, -x * 0.7); head.add(inner);
  }
  // fur: brows, a halo round the face, and cheeks
  const fur = [];
  for (const x of [-1, 1]) for (let k = 0; k < 4; k++) fur.push([x * (0.16 + k * 0.08), 0.52 + Math.sin(k) * 0.04, 0.62 - k * 0.03, 1.1]);
  for (let k = 0; k <= 18; k++) { const a = (k / 18) * Math.PI * 1.4 - Math.PI * 0.2; fur.push([Math.cos(a) * 0.78, -0.05 + Math.sin(a) * 0.62, 0.25 - Math.abs(Math.sin(a)) * 0.05, 1.25]); }
  for (const x of [-1, 1]) fur.push([x * 0.55, -0.22, 0.45, 1.3], [x * 0.45, -0.32, 0.55, 1.1]);
  head.add(fluff(fur, 0.11, white));
  // flapping lower jaw with teeth, tongue and a white beard
  const mouth = new THREE.Group(); mouth.position.set(0, -0.4, 0.5); head.add(mouth);
  const jaw = mesh(new THREE.SphereGeometry(0.42, 14, 10), red); jaw.scale.set(1.05, 0.32, 0.75); mouth.add(jaw);
  const tongue = mesh(new THREE.SphereGeometry(0.22, 10, 8), pink); tongue.position.set(0, 0.07, 0.08); tongue.scale.set(1, 0.3, 1.1); mouth.add(tongue);
  for (let k = 0; k < 6; k++) { const t = mesh(new THREE.ConeGeometry(0.04, 0.12, 4), white); const a = (k / 5 - 0.5) * 1.8; t.position.set(Math.sin(a) * 0.34, 0.13, Math.cos(a) * 0.24); mouth.add(t); }
  const beard = []; for (let k = 0; k < 9; k++) beard.push([(k - 4) * 0.08, -0.15 - Math.abs(k - 4) * -0.01 - (k % 2) * 0.06, 0.18 - Math.abs(k - 4) * 0.03, 1.1]);
  for (let k = 0; k < 5; k++) beard.push([(k - 2) * 0.09, -0.3, 0.14, 1.2]);
  mouth.add(fluff(beard, 0.1, white));
  // the dancer's legs under the head move with the front pair, so nothing else is needed here
  return { g, body, legs, head, mouth };
}

// ---- the golden dragon: a scaled cloth body stretched over the poles, a big carved head, and a pearl to chase ----
function scaleTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f4c23a'; g.fillRect(0, 0, 256, 256);
  // scales over the back and sides
  for (let y = 96; y < 256; y += 16) for (let x = (y / 16) % 2 ? 8 : -8; x < 272; x += 16) {
    g.fillStyle = (x + y) % 48 ? '#f7cf52' : '#eab02c'; g.beginPath(); g.arc(x, y, 9, 0, Math.PI); g.fill();
    g.strokeStyle = '#c98a1c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9, 0, Math.PI); g.stroke();
  }
  for (let y = 0; y < 96; y += 16) for (let x = (y / 16) % 2 ? 8 : -8; x < 272; x += 16) {
    g.strokeStyle = '#d39a26'; g.lineWidth = 2; g.beginPath(); g.arc(x, y + 6, 9, 0, Math.PI); g.stroke();
  }
  // belly plates (bottom of the ring) and a red ridge along the spine (top)
  g.fillStyle = '#fbe7b0'; g.fillRect(0, 44, 256, 40);
  g.strokeStyle = '#d9a446'; g.lineWidth = 3; for (let x = 0; x < 256; x += 21) { g.beginPath(); g.moveTo(x, 44); g.lineTo(x + 6, 84); g.stroke(); }
  g.fillStyle = '#e23a2c'; g.fillRect(0, 182, 256, 22);
  g.fillStyle = '#2fa38c'; g.fillRect(0, 178, 256, 4); g.fillRect(0, 204, 256, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 1); return t;
}

function tube(pts, r, mat) { return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(x, y, z))), 16, r, 5), mat, false, false); }

function makeDragonHead() {
  const g = new THREE.Group();
  const gold = toon(0xf4c23a), red = toon(0xe23a2c), jade = toon(0x2fa38c), white = toon(0xfaf3e6), dark = toon(0x1c1a1a), pink = toon(0xff8fb0), cream = toon(0xfbe7b0);
  const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 14, 10), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  sph(0.55, gold, 0, 0.05, 0, 1.05, 0.85, 1.05);            // skull
  sph(0.42, gold, 0, 0.02, 0.55, 0.85, 0.55, 1.05);         // upper snout
  sph(0.3, red, 0, 0.2, 0.62, 0.9, 0.35, 0.95);             // red bridge of the nose
  sph(0.19, red, 0, 0.12, 1.0, 1.35, 0.85, 0.9);            // nose bulb
  for (const s of [-1, 1]) sph(0.05, dark, s * 0.1, 0.1, 1.15);
  // teeth along the upper jaw
  for (let k = 0; k < 6; k++) { const t = mesh(new THREE.ConeGeometry(0.045, 0.14, 4), white); const a = (k / 5 - 0.5) * 1.6; t.position.set(Math.sin(a) * 0.32, -0.19, 0.6 + Math.cos(a) * 0.38); t.rotation.x = Math.PI; g.add(t); }
  // lower jaw on a hinge, with a tongue and a white beard
  const jaw = new THREE.Group(); jaw.position.set(0, -0.15, 0.15); g.add(jaw);
  const lj = mesh(new THREE.SphereGeometry(0.36, 12, 8), red); lj.position.set(0, -0.08, 0.45); lj.scale.set(0.9, 0.36, 1.05); jaw.add(lj);
  const tongue = mesh(new THREE.SphereGeometry(0.2, 8, 6), pink); tongue.position.set(0, 0.0, 0.55); tongue.scale.set(0.8, 0.25, 1.2); jaw.add(tongue);
  for (let k = 0; k < 7; k++) { const b = mesh(new THREE.ConeGeometry(0.07, 0.5, 5), white); b.position.set((k - 3) * 0.09, -0.32, 0.35 - Math.abs(k - 3) * 0.04); b.rotation.x = Math.PI + 0.35; jaw.add(b); }
  // big round eyes with heavy red brows
  for (const s of [-1, 1]) {
    sph(0.17, white, s * 0.3, 0.3, 0.4);
    sph(0.085, dark, s * 0.32, 0.31, 0.53);
    const brow = mesh(new THREE.ConeGeometry(0.12, 0.5, 5), red); brow.position.set(s * 0.3, 0.5, 0.33); brow.rotation.set(-1.1, 0, -s * 0.5); g.add(brow);
    // forked antlers
    g.add(tube([[s * 0.2, 0.42, 0.05], [s * 0.35, 0.8, -0.2], [s * 0.42, 1.05, -0.6]], 0.055, cream));
    g.add(tube([[s * 0.33, 0.75, -0.15], [s * 0.6, 0.95, -0.2], [s * 0.7, 1.1, -0.35]], 0.04, cream));
    // long whiskers sweeping back
    g.add(tube([[s * 0.2, 0.05, 1.0], [s * 0.6, 0.1, 1.15], [s * 1.0, -0.1, 0.85], [s * 1.25, 0.15, 0.35], [s * 1.2, 0.35, -0.1]], 0.025, red));
    // ears
    const ear = mesh(new THREE.ConeGeometry(0.13, 0.42, 5), jade); ear.position.set(s * 0.52, 0.3, -0.15); ear.rotation.set(-0.9, 0, -s * 0.9); g.add(ear);
  }
  // flame-like mane behind the head
  for (let k = 0; k < 13; k++) {
    const a = (k / 12) * Math.PI * 1.5 - Math.PI * 0.75;
    const m = mesh(new THREE.ConeGeometry(0.12, 0.75, 5), k % 3 ? red : jade);
    m.position.set(Math.sin(a) * 0.48, 0.05 + Math.cos(a) * 0.42, -0.42);
    m.rotation.set(-2.0, 0, -a * 0.9); g.add(m);
  }
  return { g, jaw };
}

function makeDragonBody() {
  const R = 84, S = 12, F = 26;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array((R + 1) * (S + 1) * 3), uv = new Float32Array((R + 1) * (S + 1) * 2), idx = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) {
    const k = i * (S + 1) + j; uv[k * 2] = i / R; uv[k * 2 + 1] = j / S;
    if (i < R && j < S) { const a = k, b = k + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const tex = scaleTex();
  const body = mesh(geo, new THREE.MeshToonMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.28, side: THREE.DoubleSide }), true, false);
  body.frustumCulled = false;
  // red fins along the spine
  const fs = new THREE.Shape(); fs.moveTo(-0.35, 0); fs.quadraticCurveTo(-0.05, 0.25, 0.3, 0.75); fs.quadraticCurveTo(0.2, 0.3, 0.35, 0); fs.lineTo(-0.35, 0);
  const fins = new THREE.InstancedMesh(new THREE.ShapeGeometry(fs), toon(0xe23a2c, { side: THREE.DoubleSide }), F);
  fins.frustumCulled = false;
  // a fringe of cloth hanging from the belly
  const fringe = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.38).translate(0, -0.19, 0), toon(0xe23a2c, { side: THREE.DoubleSide }), R);
  fringe.frustumCulled = false;
  // forked tail fin
  const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.quadraticCurveTo(0.5, 0.8, 1.2, 1.0); ts.quadraticCurveTo(0.7, 0.2, 1.3, -0.7); ts.quadraticCurveTo(0.5, -0.5, 0, 0);
  const tail = mesh(new THREE.ShapeGeometry(ts), toon(0xe23a2c, { side: THREE.DoubleSide }), true, false);
  const up = V(0, 1, 0), T = V(), N = V(), Sd = V(), c = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const rad = (u) => 0.5 * (1 - 0.78 * Math.pow(u, 1.7)) * (1 + 0.12 * Math.exp(-u * 30));
  const frame = (curve, u) => {
    curve.getPointAt(u, c); curve.getTangentAt(u, T);
    Sd.crossVectors(T, up).normalize(); N.crossVectors(Sd, T).normalize();
  };
  function update(pts) {
    const last = pts[pts.length - 1], prev = pts[pts.length - 2];
    const curve = new THREE.CatmullRomCurve3([...pts, last.clone().add(last.clone().sub(prev).multiplyScalar(0.8))], false, 'centripetal');
    for (let i = 0; i <= R; i++) {
      const u = i / R; frame(curve, u); const r = rad(u);
      for (let j = 0; j <= S; j++) {
        const th = (j / S) * Math.PI * 2, k = (i * (S + 1) + j) * 3, cs = Math.cos(th) * r, sn = Math.sin(th) * r * 0.9;
        pos[k] = c.x + Sd.x * cs + N.x * sn; pos[k + 1] = c.y + Sd.y * cs + N.y * sn; pos[k + 2] = c.z + Sd.z * cs + N.z * sn;
      }
      if (i < R) {
        m4.makeBasis(T, N, Sd).setPosition(c.x - N.x * r * 0.85, c.y - N.y * r * 0.85, c.z - N.z * r * 0.85);
        fringe.setMatrixAt(i, m4.multiply(new THREE.Matrix4().makeScale(1, 0.6 + r, 1)));
      }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    for (let k = 0; k < F; k++) {
      const u = 0.04 + (k / F) * 0.9; frame(curve, u); const r = rad(u);
      m4.makeBasis(T, N, Sd).scale(V(r * 1.4, r * 1.4, 1)).setPosition(c.x + N.x * r * 0.8, c.y + N.y * r * 0.8, c.z + N.z * r * 0.8);
      fins.setMatrixAt(k, m4);
    }
    fins.instanceMatrix.needsUpdate = fringe.instanceMatrix.needsUpdate = true;
    frame(curve, 0.995);
    m4.makeBasis(T, N, Sd); q.setFromRotationMatrix(m4);
    tail.position.copy(c); tail.quaternion.copy(q);
    frame(curve, 0.0);
    return { p: c.clone(), t: T.clone(), n: N.clone() };
  }
  return { meshes: [body, fins, fringe, tail], update };
}

function makeDragon(n = 11) {
  const segs = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group();
    const pole = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 5), toon(C.wood)); s.add(pole); s.userData.pole = pole;
    const fig = makeFigure({ shirt: 0xf2b93a, pants: 0xd9302c, kid: false, style: 'band', outfit: 'pants', elder: false });
    segs.push({ s, fig });
  }
  return segs;
}

function makePearl() {
  const g = new THREE.Group();
  const ball = mesh(new THREE.IcosahedronGeometry(0.36, 2), glowMat(0xffe7a0, 0.6, 0xffd060)); ball.position.y = 0; g.add(ball);
  for (let k = 0; k < 7; k++) { const f = mesh(new THREE.ConeGeometry(0.09, 0.5, 5), toon(0xe23a2c)); const a = k / 7 * Math.PI * 2; f.position.set(Math.cos(a) * 0.36, 0.15, Math.sin(a) * 0.36); f.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); g.add(f); }
  const pole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5).translate(0, -1.0, 0), toon(C.wood)); g.add(pole);
  return g;
}

export class Parade {
  constructor(scene) {
    // out through the ancestral hall's door, one lap of the flower street, and back in through the same door
    const pts = [[0, -12], [0, -9.4], [0, -6.5], [0, -3.6], [0, 0], [3, 3.2], [6, 6], [14, 12.4], [20, 12.6], [22, 13.4], [20, 14.3], [14, 14.4], [0, 13.6],
      [-14, 14.4], [-20, 14.3], [-22, 13.4], [-20, 12.6], [-14, 12.4], [-6, 6], [-3, 3.2], [0, 0], [0, -3.6], [0, -6.5], [0, -9.4], [0, -12]];
    this.curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal');
    this.L = this.curve.getLength();
    this.speed = 3.2;
    // where the lap proper starts and ends (out on the square, past the hall steps)
    this.lapStart = this.L; this.lapEnd = 0;
    for (let i = 0; i <= 800; i++) { const d = (i / 800) * this.L; if (this.curve.getPointAt(i / 800).z > -0.5) { this.lapStart = Math.min(this.lapStart, d); this.lapEnd = Math.max(this.lapEnd, d); } }
    this.doors = [];
    this.group = new THREE.Group(); scene.add(this.group);
    this.lion = makeLion(); this.group.add(this.lion.g);
    this.dragon = makeDragon();
    for (const { s, fig } of this.dragon) { this.group.add(s); this.group.add(fig.g); fig.arms.forEach((a) => (a.rotation.x = -2.8)); }
    this.body = makeDragonBody(); this.body.meshes.forEach((m) => this.group.add(m));
    this.head = makeDragonHead(); this.head.g.scale.setScalar(1.15); this.group.add(this.head.g);
    // the pearl the dragon chases, carried by its own dancer
    this.pearl = makePearl(); this.group.add(this.pearl);
    this.pearlFig = makeFigure({ shirt: 0xe23a2c, pants: 0xf2b93a, style: 'band', outfit: 'pants', elder: false });
    this.pearlFig.arms.forEach((a) => (a.rotation.x = -2.6)); this.group.add(this.pearlFig.g);
    // two drummers by the drum
    this.drummers = [0, 1].map((i) => {
      const f = makeFigure({ shirt: 0xd9302c, pants: 0x2e2a33, style: 'band', outfit: 'pants', elder: false }); f.g.position.set(-8.5 + (i ? 1.4 : -1.4), 0, 4.5 + (i ? 0.6 : -0.6)); f.g.rotation.y = i ? -2.2 : 1.0; this.group.add(f.g); return f;
    });
    this.s = 0; this.t = 0; this.active = false; this.home = true; this.doorT = 0; this.group.visible = false;
  }
  setActive(on) {
    if (on && !this.active) { this.s = -6; this.t = 0; this.home = false; }
    if (!on) { this.home = true; this.doorT = 0; this.setDoors(0); }
    this.active = on; this.group.visible = on;
  }
  setDoors(k) { this.doors.forEach((d, i) => (d.rotation.y = (i ? -1 : 1) * k * 1.75)); }
  // the last dancer in line (the dragon's tail)
  get tailS() { return this.s - (this.dragon.length - 1) * 1.2; }
  at(dist) { const u = Math.min(1, Math.max(0, dist / this.L)); return { p: this.curve.getPointAt(u), tan: this.curve.getTangentAt(u) }; }
  get lionPos() { return this.lion.g.position; }
  update(dt) {
    if (!this.active) return;
    this.t += dt;
    // the door swings open, they file out once it is open, and it shuts again behind the tail
    if (!this.home && this.tailS >= this.L - 0.2) this.home = true;
    const want = this.t > 0.3 && !this.home ? 1 : 0;
    this.doorT += Math.sign(want - this.doorT) * Math.min(Math.abs(want - this.doorT), dt * 0.9);
    this.setDoors(this.doorT * this.doorT * (3 - 2 * this.doorT));
    if (this.t > 1.4 && !this.home) this.s += dt * this.speed;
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
    const pts = [];
    this.dragon.forEach(({ s, fig }, i) => {
      const { p: q, tan: tq } = this.at(this.s - i * 1.2);
      const yaw = Math.atan2(tq.x, tq.z);
      const side = Math.sin(t * 2.5 - i * 0.55) * 0.75;
      fig.g.position.set(q.x, Math.abs(Math.sin(t * 9 + i)) * 0.07, q.z);
      fig.g.rotation.y = yaw;
      fig.legs[0].rotation.x = Math.sin(t * 9 + i) * 0.5; fig.legs[1].rotation.x = -fig.legs[0].rotation.x;
      fig.arms.forEach((a, k) => (a.rotation.x = -2.75 + Math.sin(t * 2.5 - i * 0.55 + k) * 0.12));
      const y = 3.0 + Math.sin(t * 3.5 - i * 0.7) * 0.65 + (i === 0 ? 0.25 : 0);
      s.position.set(q.x + Math.cos(yaw) * side, y, q.z - Math.sin(yaw) * side);
      const pole = s.userData.pole, len = Math.max(0.2, y - 2.15);
      pole.scale.y = len / 1.9; pole.position.y = -len / 2;
      pts.push(s.position);
    });
    const h = this.body.update(pts);
    const hg = this.head.g;
    hg.position.copy(h.p).addScaledVector(h.t, -0.35).addScaledVector(h.n, 0.15);
    hg.lookAt(hg.position.clone().sub(h.t).addScaledVector(h.n, -0.15));
    hg.rotateZ(Math.sin(t * 2.1) * 0.12);
    this.head.jaw.rotation.x = 0.15 + Math.max(0, Math.sin(t * 3.1)) * 0.35;
    // pearl dancer leads, teasing the head
    const { p: pp, tan: pt } = this.at(this.s + 2.4);
    const pyaw = Math.atan2(pt.x, pt.z), pside = Math.sin(t * 1.8) * 0.9;
    this.pearlFig.g.position.set(pp.x, Math.abs(Math.sin(t * 9)) * 0.07, pp.z);
    this.pearlFig.g.rotation.y = pyaw;
    this.pearlFig.legs[0].rotation.x = Math.sin(t * 9) * 0.5; this.pearlFig.legs[1].rotation.x = -this.pearlFig.legs[0].rotation.x;
    this.pearl.position.set(pp.x + Math.cos(pyaw) * pside * 0.5, 3.4 + Math.sin(t * 4) * 0.35, pp.z - Math.sin(pyaw) * pside * 0.5);
    this.pearl.rotation.y = t * 2;
    // drummers
    this.drummers.forEach((f, i) => {
      f.arms[0].rotation.x = -1.6 + Math.abs(Math.sin(t * 8 + i)) * 0.9;
      f.arms[1].rotation.x = -1.6 + Math.abs(Math.cos(t * 8 + i)) * 0.9;
    });
  }
}
