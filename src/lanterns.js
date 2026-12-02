// 花灯: the night market dressed like a lantern festival.
// Criss-cross strings of coloured paper lanterns and fairy bulbs over the flower street,
// a lantern gate at each end, rabbit lanterns, lotus lamps on the lake,
// and a big glowing carp carried along the street on poles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, mesh, V, glowMat, C } from './town.js';
import { makeFigure } from './people.js';
import { DISC, rimR } from './landscape.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const COLORS = [0xff7ab8, 0xb68cff, 0xffa040, 0xe8382c, 0xffd060, 0x7fe0cc];

function sag(a, b, t, drop) { return a.clone().lerp(b, t).add(V(0, -Math.sin(Math.PI * t) * drop, 0)); }

export function buildFestival(scene) {
  const fest = { group: new THREE.Group(), lights: [] };
  scene.add(fest.group);
  const G = fest.group;

  // ---- poles along both edges of the street, and lantern strings criss-crossing between them ----
  const X = [-30, -26, -22, -18, -14, -10, -6, -2, 2, 6, 10, 14, 18, 22, 26, 30];
  const ZF = 11.05, ZB = 16.6, TOP = 4.4;
  const poles = [];
  for (const x of X) for (const z of [ZF, ZB]) poles.push(new THREE.CylinderGeometry(0.05, 0.07, TOP, 5).translate(x, TOP / 2, z));
  G.add(mesh(mergeGeometries(poles), toon(0x8a6a3a)));

  const lines = [];
  for (let i = 0; i < X.length - 1; i++) {
    lines.push([V(X[i], TOP, ZF), V(X[i + 1], TOP, ZB)], [V(X[i + 1], TOP, ZF), V(X[i], TOP, ZB)]);
  }
  const wire = [];
  const bodies = COLORS.map(() => []), caps = [], tassels = [], bulbs = [];
  const sphere = new THREE.SphereGeometry(1, 12, 9), drum = new THREE.CylinderGeometry(1, 1, 1.6, 10);
  for (const [a, b] of lines) {
    const pts = [];
    for (let k = 0; k <= 10; k++) pts.push(sag(a, b, k / 10, 0.7));
    wire.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.018, 3));
    for (let k = 0; k < 14; k++) { const p = sag(a, b, (k + 0.5) / 14, 0.7); bulbs.push(p.add(V(0, -0.05, 0))); }
    for (const t of [0.22, 0.5, 0.78]) {
      const p = sag(a, b, t, 0.7), r = rnd(0.2, 0.32), ci = Math.floor(rnd(0, COLORS.length)), shape = Math.random();
      const y = p.y - 0.45 - r;
      const geo = (shape < 0.6 ? sphere.clone().scale(r, r * 1.08, r) : shape < 0.85 ? drum.clone().scale(r * 0.9, r, r * 0.9) : sphere.clone().scale(r * 0.8, r * 1.5, r * 0.8)).translate(p.x, y, p.z);
      bodies[ci].push(geo);
      const h = shape < 0.85 ? r * 1.1 : r * 1.5;
      caps.push(new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 0.22, 8).translate(p.x, y + h, p.z), new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 0.22, 8).translate(p.x, y - h, p.z));
      caps.push(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 3).translate(p.x, p.y - 0.22, p.z));
      tassels.push(new THREE.CylinderGeometry(r * 0.08, r * 0.2, r * 0.9, 5).translate(p.x, y - h - r * 0.55, p.z));
    }
  }
  G.add(mesh(mergeGeometries(wire), toon(C.dark), false, false));
  bodies.forEach((list, i) => { if (list.length) G.add(mesh(mergeGeometries(list), glowMat(COLORS[i], 1.05), false, false)); });
  G.add(mesh(mergeGeometries(caps), toon(C.gold), false, false));
  G.add(mesh(mergeGeometries(tassels), toon(0xe8382c), false, false));
  const bulbM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), glowMat(0xfff0b0, 2.2, 0xffd070), bulbs.length);
  const m4 = new THREE.Matrix4();
  bulbs.forEach((p, i) => bulbM.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
  G.add(bulbM);

  // ---- lantern gates at both ends of the street ----
  for (const sx of [-1, 1]) {
    const gate = new THREE.Group(), red = toon(C.red), x = sx * 39.5;
    for (const z of [10.6, 15.6]) gate.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 5.6, 8).translate(0, 2.8, z - 13.1), red));
    const arc = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12; arc.push(V(0, 5.5 + Math.sin(Math.PI * t) * 0.8, -3.0 + 6.0 * t)); }
    gate.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 24, 0.22, 6), red));
    gate.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc.map((p) => p.clone().add(V(0, 0.32, 0)))), 24, 0.07, 4), toon(C.gold)));
    const plaque = mesh(new THREE.PlaneGeometry(2.4, 0.8), new THREE.MeshToonMaterial({ map: plaqueTex(sx < 0 ? '花街' : '灯会') }), false, false);
    plaque.position.set(sx * -0.25, 5.2, 0); plaque.rotation.y = -sx * Math.PI / 2; gate.add(plaque);
    const gl = [];
    for (let k = 1; k < 6; k++) { const t = k / 6, z = -3 + 6 * t, y = 5.5 + Math.sin(Math.PI * t) * 0.8 - 0.9; gl.push(sphere.clone().scale(0.32, 0.36, 0.32).translate(0, y, z)); }
    gate.add(mesh(mergeGeometries(gl), glowMat(0xe8382c, 1.8), false, false));
    gate.position.set(x, 0, 13.1); G.add(gate);
  }

  // ---- rabbit lanterns at the plaza's street corners ----
  for (const [x, z, ry] of [[-5.2, 8.2, 0.4], [5.6, 8.1, -0.5]]) {
    const r = new THREE.Group(), white = glowMat(0xfff4ec, 1.3, 0xffe0c8), pink = glowMat(0xff9ac0, 1.6);
    r.add(mesh(new THREE.SphereGeometry(0.6, 14, 10).scale(1.3, 0.95, 0.9).translate(0, 0.95, 0), white, false, false));
    r.add(mesh(new THREE.SphereGeometry(0.4, 12, 9).translate(0.75, 1.35, 0), white, false, false));
    for (const s of [-1, 1]) {
      r.add(mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 3, 0.6).rotateZ(-0.25).translate(0.68, 1.95, s * 0.14), pink, false, false));
      r.add(mesh(new THREE.SphereGeometry(0.05, 6, 5).translate(1.05, 1.42, s * 0.18), toon(0xd0202a), false, false));
    }
    const wh = [];
    for (const wx of [-0.5, 0.5]) for (const s of [-1, 1]) wh.push(new THREE.TorusGeometry(0.22, 0.05, 5, 12).translate(wx, 0.22, s * 0.5));
    r.add(mesh(mergeGeometries(wh), toon(C.wood)));
    r.add(mesh(new THREE.BoxGeometry(1.3, 0.06, 1.0).translate(0, 0.34, 0), toon(C.wood)));
    r.position.set(x, 0, z); r.rotation.y = ry; G.add(r);
  }

  // ---- lotus lamps floating on the lake (night only) ----
  const lotusGeo = [];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    lotusGeo.push(new THREE.SphereGeometry(0.22, 6, 4).scale(0.5, 0.4, 1).translate(0, 0.12, 0.2).rotateX(-0.6).rotateY(a));
  }
  const lotusPetals = mergeGeometries(lotusGeo), lotusCore = new THREE.SphereGeometry(0.08, 6, 5).translate(0, 0.22, 0);
  const LN = 46;
  const lotus = new THREE.InstancedMesh(lotusPetals, glowMat(0xff8fc4, 2.2), LN), core = new THREE.InstancedMesh(lotusCore, glowMat(0xffe080, 3, 0xffc040), LN);
  const lotusData = [];
  for (let i = 0; i < LN; i++) {
    const a = rnd(0, Math.PI * 2), r = rimR(a) + 4 + rnd(0, 14);
    lotusData.push({ x: DISC.x + Math.cos(a) * r, z: DISC.z + Math.sin(a) * r, ph: rnd(0, 6), s: rnd(1.2, 2.0), drift: rnd(-0.02, 0.02), a, r });
  }
  G.add(lotus, core);
  const lotusLights = [];

  // ---- the carp lantern, carried on poles ----
  const fish = makeCarp();
  const bearers = [];
  for (let i = 0; i < 6; i++) {
    const f = makeFigure({ shirt: [0xd9302c, 0x2fa38c, 0xf2b93a][i % 3], style: i % 2 ? 'band' : 'short', outfit: 'pants', elder: false });
    f.arms.forEach((a) => (a.rotation.x = -2.9));
    f.pole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 5).translate(0, 2.55, 0.25), toon(C.wood));
    f.g.add(f.pole);
    G.add(f.g); bearers.push(f);
  }
  G.add(fish.group); fest.fish = fish; fest.bearers = bearers;
  const route = new THREE.CatmullRomCurve3([[-30, 12.4], [0, 12.2], [30, 12.4], [34, 13.8], [30, 15.2], [0, 15.4], [-30, 15.2], [-34, 13.8]].map(([x, z]) => V(x, 0, z)), true, 'centripetal');
  const RL = route.getLength();
  let dist = 0, t = 0;

  // ---- a few coloured lights over the street ----
  for (const [x, c] of [[-24, 0xff6fb0], [-8, 0xffa040], [8, 0xb68cff], [24, 0xff6fb0]]) {
    const l = new THREE.PointLight(c, 0, 18, 1.6); l.position.set(x, 3.6, 13.8); scene.add(l); fest.lights.push(l);
  }

  fest.update = (dt, idx, night) => {
    t += dt;
    for (const l of fest.lights) l.intensity = night * 6;
    // lotus lamps bob on the water and drift round the island
    const showLotus = idx >= 8 && idx <= 11;
    lotus.visible = core.visible = showLotus;
    if (showLotus) {
      lotusData.forEach((d, i) => {
        d.a += d.drift * dt;
        const x = DISC.x + Math.cos(d.a) * d.r, z = DISC.z + Math.sin(d.a) * d.r, y = -2.55 + Math.sin(t * 1.3 + d.ph) * 0.05;
        m4.compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t + d.ph) * 0.06, d.ph, 0)), V(d.s, d.s, d.s));
        lotus.setMatrixAt(i, m4); core.setMatrixAt(i, m4);
      });
      lotus.instanceMatrix.needsUpdate = core.instanceMatrix.needsUpdate = true;
    }
    // the carp parade walks the street at 亥
    const on = idx === 9;
    fish.group.visible = on; bearers.forEach((b) => (b.g.visible = on));
    if (!on) return;
    dist = (dist + dt * 1.6) % RL;
    const u = dist / RL, p = route.getPointAt(u), tan = route.getTangentAt(u), yaw = Math.atan2(tan.x, tan.z);
    fish.group.position.set(p.x, 3.55 + Math.sin(t * 2.2) * 0.12, p.z);
    fish.group.rotation.set(0, yaw - Math.PI / 2, Math.sin(t * 1.1) * 0.05);
    fish.body.rotation.y = Math.sin(t * 2.4) * 0.08;
    fish.tail.rotation.y = Math.sin(t * 2.4 - 0.8) * 0.45;
    bearers.forEach((b, i) => {
      const along = [-1.9, -1.9, 0, 0, 1.9, 1.9][i], side = i % 2 ? 0.42 : -0.42;
      const q = route.getPointAt(((dist + along) / RL + 1) % 1);
      b.g.position.set(q.x + tan.z * side, Math.abs(Math.sin(t * 9 + i)) * 0.05, q.z - tan.x * side);
      b.g.rotation.y = yaw;
      b.legs[0].rotation.x = Math.sin(t * 9 + i) * 0.5; b.legs[1].rotation.x = -b.legs[0].rotation.x;
    });
  };
  return fest;
}

function plaqueTex(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 86;
  const g = c.getContext('2d');
  g.fillStyle = '#2b2220'; g.fillRect(0, 0, 256, 86);
  g.strokeStyle = '#f1c25a'; g.lineWidth = 5; g.strokeRect(6, 6, 244, 74);
  g.fillStyle = '#f1c25a'; g.font = '60px "Ma Shan Zheng", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// A glowing paper carp, about six units long, head toward +x, with painted scales.
function makeCarp() {
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#ff6a3a'); gr.addColorStop(0.35, '#ffb347'); gr.addColorStop(0.75, '#ffd98a'); gr.addColorStop(1, '#ff8a4a');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(200,40,30,0.55)'; g.lineWidth = 3;
    for (let y = 30; y < 220; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < 256; x += 22) { g.beginPath(); g.arc(x, y, 11, 0, Math.PI); g.stroke(); }
    g.strokeStyle = 'rgba(120,40,20,0.35)'; g.lineWidth = 2;
    for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const paper = glowMat(0xffffff, 0.75, 0xffffff, { map: tex, emissiveMap: tex, side: THREE.DoubleSide });
  const fin = glowMat(0xff4a2a, 1.0, 0xff5030, { side: THREE.DoubleSide });
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const prof = [[0.02, -2.6], [0.35, -2.2], [0.75, -1.4], [1.0, -0.4], [1.02, 0.5], [0.85, 1.4], [0.55, 2.1], [0.2, 2.5], [0.01, 2.6]].map(([r, y]) => new THREE.Vector2(r, y));
  const bodyGeo = new THREE.LatheGeometry(prof, 20).rotateZ(-Math.PI / 2).scale(1, 0.95, 0.62);
  body.add(mesh(bodyGeo, paper, false, false));
  // ribs of the bamboo frame
  const ribs = [];
  [[-1.6, 0.66], [-0.6, 0.93], [0.4, 0.99], [1.4, 0.83]].forEach(([x, k]) => ribs.push(new THREE.TorusGeometry(1, 0.02, 4, 20).rotateY(Math.PI / 2).scale(1, k, 0.62 * k).translate(x, 0, 0)));
  body.add(mesh(mergeGeometries(ribs), toon(0x9a3a1a), false, false));
  // eyes
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(1.75, 0.22, s * 0.46); e.rotation.y = s > 0 ? 0 : Math.PI;
    e.add(mesh(new THREE.CircleGeometry(0.3, 16), toon(0xfff6e8), false, false));
    const ring = mesh(new THREE.RingGeometry(0.12, 0.22, 16), toon(0x2fa3b8), false, false); ring.position.z = 0.01; e.add(ring);
    const pupil = mesh(new THREE.CircleGeometry(0.11, 12), toon(0x1d1820), false, false); pupil.position.z = 0.02; e.add(pupil);
    body.add(e);
  }
  // spiky dorsal fin
  const dorsal = new THREE.Shape(); dorsal.moveTo(-1.6, 0);
  for (let k = 0; k <= 6; k++) { const x = -1.6 + k * 0.5; dorsal.lineTo(x + 0.15, 0.95 - Math.abs(k - 3) * 0.08); dorsal.lineTo(x + 0.4, 0.2); }
  dorsal.lineTo(1.6, 0); dorsal.lineTo(-1.6, 0);
  const df = mesh(new THREE.ShapeGeometry(dorsal), fin, false, false); df.position.y = 0.85; body.add(df);
  // side fins
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-0.9, -0.5); sh.lineTo(-0.5, 0.1); sh.lineTo(0, 0);
    const f = mesh(new THREE.ShapeGeometry(sh), fin, false, false); f.position.set(0.9, -0.45, s * 0.55); f.rotation.x = s * 0.5; body.add(f);
  }
  // tail
  const tail = new THREE.Group(); tail.position.x = -2.5; group.add(tail);
  const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.quadraticCurveTo(-1.0, 1.4, -1.8, 1.5); ts.quadraticCurveTo(-1.1, 0.2, -1.8, -1.3); ts.quadraticCurveTo(-0.9, -1.1, 0, 0);
  tail.add(mesh(new THREE.ShapeGeometry(ts), fin, false, false));
  return { group, body, tail };
}
