import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildTown, glow, makeMandarin, makeLantern, V } from './town.js';
import { Agent, makeFigure, setNav, separate } from './people.js';
import { Sparks, Smoke, Scraps } from './fx.js';
import { Parade } from './parade.js';
import { SHICHEN } from './shichen.js';
import { makeTerrace, makeLake, makeMountains, makeSky, makeClouds, DISC, rimR } from './landscape.js';
import { PaintShader } from './paint.js';
import { buildFestival, makeLotusLantern } from './lanterns.js';
import { createMusic } from './music.js';

// ---------- renderer / camera ----------
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
const DPR = Math.min(devicePixelRatio, 1.75);
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xfbe9dc, 150, 560);
const camera = new THREE.PerspectiveCamera(30, 1, 1, 2600);
const CAM_DIR = V(-0.55, 0.62, 1).normalize();
const HOME = { target: V(0, 0, -4), az: Math.atan2(CAM_DIR.x, CAM_DIR.z), polar: Math.acos(CAM_DIR.y), dist: 112 };
camera.position.copy(HOME.target).addScaledVector(CAM_DIR, HOME.dist);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 9;
controls.zoomToCursor = true;
controls.minPolarAngle = 0.4; controls.maxPolarAngle = 1.28;
controls.screenSpacePanning = false;
controls.zoomSpeed = 1.2;

let homeDist = HOME.dist;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight, a = w / h;
  camera.aspect = a; camera.updateProjectionMatrix();
  homeDist = HOME.dist * Math.max(1, 1.05 / a);
  controls.maxDistance = homeDist * 1.9;
  scene.fog.near = homeDist + 45; scene.fog.far = homeDist + 470;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloom.setSize(w, h);
  paint.uniforms.res.value.set(w * DPR, h * DPR);
  sparks.mat.size = 4 * DPR;
}

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xffffff, 0xb09a80, 1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 320 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xff9ac0, 0.35); // pink back light for silhouettes
scene.add(rim, rim.target);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.5, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const paint = new ShaderPass(PaintShader);
composer.addPass(paint);

// ---------- world ----------
await Promise.race([document.fonts.load('46px "Ma Shan Zheng"').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
const sky = makeSky(); scene.add(sky.group);
scene.add(makeTerrace(), makeLake(), makeMountains(HOME.az));
const clouds = makeClouds(); scene.add(clouds.group);
const town = buildTown(scene);
const fest = buildFestival(scene);
const sparks = new Sparks(scene);
const smoke = new Smoke(scene);
const scraps = new Scraps(scene, V(7.5, 0, -1));
const parade = new Parade(scene);
resize();
addEventListener('resize', resize);

// ---------- people ----------
const agents = [];
const homes = town.houses;
for (let i = 0; i < 8; i++) agents.push(new Agent(town.L1, i >= 6));
homes.forEach((h) => {
  if (h === town.L1) return;
  for (let i = 0; i < 4; i++) agents.push(new Agent(h, i === 3));
});
const vendors = [];
for (let i = 0; i < 9; i++) { const a = new Agent(homes[1 + (i % (homes.length - 1))], false); a.vendor = true; vendors.push(a); agents.push(a); }
agents.forEach((a) => scene.add(a.g));
const family = agents.filter((a) => a.home === town.L1);

// ---------- kids running through town (outside the schedule) ----------
const LOOPS = [
  [[-12.5, 11.8], [12.5, 11.8], [12.5, -4.6], [-12.5, -4.6]],
  [[-30, 12.4], [-12.5, 12.4], [-12.5, -23.8], [12.5, -23.8], [12.5, 12.4], [30, 12.4], [30, 15.2], [-30, 15.2]],
];
const runners = [];
function runLoop(a, loop, i) {
  const [x, z] = loop[i % loop.length];
  a.goTo(V(x + (Math.random() - 0.5) * 0.8, 0, z + (Math.random() - 0.5) * 0.8), null, false, () => runLoop(a, loop, i + 1));
}
[[0, 0], [0, 1], [0, 2], [1, 0], [1, 1]].forEach(([li, k]) => {
  const [x, z] = LOOPS[li][0];
  const a = new Agent({ door: V(x, 0, z), route: [], residents: [] }, true);
  a.speed = k === 0 ? 3.5 : 3.35 - k * 0.05;
  a.loop = LOOPS[li]; a.leader = k === 0 ? null : runners.find((r) => r.loop === LOOPS[li] && !r.leader);
  scene.add(a.g); runners.push(a);
});
function pinwheel() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 4).translate(0, 0.35, 0), new THREE.MeshToonMaterial({ color: 0x6e4430 })));
  const hub = new THREE.Group(); hub.position.set(0, 0.72, 0.05); g.add(hub);
  [0xe0353b, 0xf2c14a, 0x2fa38c, 0xf27fae].forEach((c, k) => {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 3).translate(0, 0.13, 0).scale(1, 1, 0.2), new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide }));
    b.rotation.z = k * Math.PI / 2; hub.add(b);
  });
  g.userData.hub = hub;
  return g;
}
const pw = pinwheel(); runners[0].setItem(pw);
const crowd = [...agents, ...runners];
function setRunners(on) {
  for (const a of runners) {
    if (!on) { a.hide(); a.chase = null; continue; }
    if (a.g.visible) continue;
    if (!a.leader) { a.g.visible = false; runLoop(a, a.loop, 1); if (a === runners[0]) a.setItem(pw); }
    else {
      const L = a.leader; a.g.visible = true; a.g.position.copy(a.home.door).add(V(-1 - Math.random(), 0, 0.5));
      a.mode = 'chase'; a.chase = () => L.pos.clone().add(V((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2)); a.chaseT = 0;
    }
  }
}

// ---------- the old man selling New Year paintings, and the market calls ----------
const elder = makeFigure({ style: 'melon', shirt: 0x3f4a6a, hair: 0xc9c2ba });
elder.g.position.copy(town.painter.seat); elder.g.rotation.y = Math.PI / 2;
elder.inner.position.y = -0.3; elder.legs.forEach((l) => (l.rotation.x = -1.45));
scene.add(elder.g);
function bubble(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const font = LANG.en ? 'italic 600 40px "Cormorant Garamond", serif' : '44px "Ma Shan Zheng", serif';
  g.font = font;
  const W = Math.ceil(64 + g.measureText(text).width), H = 92;
  c.width = W; c.height = H;
  g.fillStyle = 'rgba(251,243,230,0.96)'; g.strokeStyle = '#c9302c'; g.lineWidth = 4;
  g.beginPath(); g.roundRect(4, 4, W - 8, H - 26, 30); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(W / 2 - 12, H - 23); g.lineTo(W / 2, H - 4); g.lineTo(W / 2 + 12, H - 23); g.fill(); g.stroke();
  g.fillStyle = '#c9302c'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, W / 2, (H - 22) / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, fog: false }));
  sp.scale.set(W / H * 1.15, 1.15, 1); sp.renderOrder = 5; sp.visible = false;
  scene.add(sp);
  return sp;
}
const CALLS = {
  mandarin: ['年桔咯 大吉大利', 'Lucky mandarins!'], peach: ['桃花开 好运来', 'Peach blossom, good luck!'], lantern: ['红灯笼', 'Red lanterns!'],
  kueh: ['红桃粿 热乎乎', 'Hot rice cakes!'], narc: ['水仙花', 'Narcissus!'], couplet: ['春联福字', 'Couplets & 福!'], candy: ['糖果饼食', 'New Year sweets!'],
  firecracker: ['炮仗', 'Firecrackers!'], pinwheel: ['风车转转', 'Pinwheels!'], mum: ['菊花', 'Chrysanthemums!'], fruit: ['潮州柑', 'Chaozhou mandarins!'],
};
const calls = [{ text: ['年画 好年画', 'New Year prints!'], pos: town.painter.callout.clone(), period: 7, phase: 0.5, elder: true }];
const seen = new Set();
town.stalls.forEach((st, i) => {
  if (seen.has(st.kind) || !CALLS[st.kind]) return; seen.add(st.kind);
  calls.push({ text: CALLS[st.kind], pos: st.group.position.clone().add(V(0, 3.7, 0)), period: 8 + (i % 4) * 1.3, phase: i * 1.7 });
});
function drawCalls() {
  for (const c of calls) {
    if (c.sp) { scene.remove(c.sp); c.sp.material.map.dispose(); c.sp.material.dispose(); }
    c.sp = bubble(c.text[LANG.en ? 1 : 0]);
  }
}
let callT = 0;
// people who don't use the walk graph but still take up room
const obs = [];
function obstacles() {
  obs.length = 0;
  const add = (p, r) => obs.push({ x: p.x, z: p.z, r });
  if (elder.g.visible) add(elder.g.position, 0.45);
  if (parade.active) {
    add(parade.lionPos, 1.2);
    parade.dragon.forEach(({ fig }) => add(fig.g.position, 0.34));
    parade.drummers.forEach((f) => add(f.g.position, 0.34));
  }
  if (fest.fish.group.visible) fest.bearers.forEach((b) => add(b.g.position, 0.34));
  return obs;
}
function updateCalls(dt, idx) {
  callT += dt;
  const open = idx >= 2 && idx <= 9;
  elder.g.visible = open;
  let waving = false;
  for (const c of calls) {
    const u = ((callT + c.phase) % c.period), on = open && u < 2.6;
    c.sp.visible = on;
    if (!on) continue;
    const a = Math.min(1, u / 0.3, (2.6 - u) / 0.4);
    c.sp.material.opacity = a; c.sp.position.copy(c.pos).add(V(0, u * 0.18, 0));
    c.sp.material.color.setScalar(1 - 0.5 * night); // keep the paper under the bloom threshold at night
    if (c.elder) waving = true;
  }
  const arm = elder.arms[1];
  arm.rotation.x += ((waving ? -2.3 + Math.sin(callT * 8) * 0.25 : -0.5) - arm.rotation.x) * 0.15;
  elder.arms[0].rotation.x = -0.6;
}

const AREAS = {
  street: { x: [-32, 32], z: [12.3, 14.4] },
  plaza: { x: [-7.8, 9.5], z: [1.0, 7.6] },
  fronts: { rects: [{ x: [-35, -14], z: [-5.3, -3.9] }, { x: [14, 35], z: [-5.0, -3.9] }] },
  tub: { x: [15.5, 19.5], z: [-5.5, -3.5] },
  // around the dinner table, never through it
  courtyard: { rects: [{ x: [-25.9, -24.8], z: [-12, -6] }, { x: [-19.2, -18.1], z: [-12, -6] }, { x: [-25.6, -18.4], z: [-6.2, -5.5] }] },
};

// ---------- walkways ----------
{
  const pts = [], links = [];
  const chain = (keys) => { for (let i = 1; i < keys.length; i++) links.push([keys[i - 1], keys[i]]); };
  const add = (k, x, z) => { pts.push([k, x, z]); return k; };
  // street, and the alleys behind both rows of stalls
  const sx = [-32, -24.5, -17.5, -10.5, -3.5, 3.5, 10.5, 17.5, 24.5, 32];
  chain(sx.map((x) => add('S' + x, x, 12.9)));
  chain([-31, -28, -24.5, -21, -17.5, -14].map((x) => add('BW' + x, x, 7.2)));
  chain([14, 17.5, 21, 24.5, 28, 31].map((x) => add('BE' + x, x, 7.2)));
  const bb = [-31, -28, -24.5, -21, -17.5, -14, -10.5, -7, -3.5, 0, 3.5, 7, 10.5, 14, 17.5, 21, 24.5, 28, 31];
  chain(bb.map((x) => add('BB' + x, x, 20.6)));
  for (const x of [-24.5, -17.5, -10.5, -3.5, 3.5, 10.5, 17.5, 24.5]) links.push(['S' + x, 'BB' + x]);
  for (const x of [-24.5, -17.5]) links.push(['S' + x, 'BW' + x]);
  for (const x of [17.5, 24.5]) links.push(['S' + x, 'BE' + x]);
  links.push(['S-32', 'BW-31'], ['S-32', 'BB-31'], ['S32', 'BE31'], ['S32', 'BB31']);
  // plaza
  for (const [k, x, z] of [['P1', -7.6, 7.2], ['P2', 0, 7.2], ['P3', 8, 7.2], ['P4', -7.6, 1.8], ['P5', 0, 1.8], ['P6', 8, 1.8], ['N1', -9.5, -2.2], ['N2', 9.5, -2.2]]) add(k, x, z);
  chain(['P1', 'P2', 'P3']); chain(['P4', 'P5', 'P6']); links.push(['P1', 'P4'], ['P2', 'P5'], ['P3', 'P6'], ['P4', 'N1'], ['P6', 'N2']);
  links.push(['P1', 'S-10.5'], ['P2', 'S-3.5'], ['P2', 'S3.5'], ['P3', 'S10.5'], ['P1', 'BW-14'], ['P3', 'BE14']);
  // lane in front of the houses (split by the hall's porch), the three north–south lanes and the back lane
  chain([-36, -33, -27, -22, -17, -12.5].map((x) => add('F' + x, x, -4.6)));
  chain([12.5, 17, 21, 26.7, 32, 36].map((x) => add('F' + x, x, -4.6)));
  links.push(['N1', 'F-12.5'], ['N2', 'F12.5']);
  chain([-33, -31, -22, -12.5, -6, 0, 2, 12.5, 18, 26.7, 33].map((x) => add('B' + x, x, -23.8)));
  for (const x of [-12.5, 12.5, 26.7]) { add('L' + x, x, -14); chain(['F' + x, 'L' + x, 'B' + x]); }
  // the L1 courtyard, through its gate
  for (const [k, x, z] of [['G', -22, -5.3], ['CW', -25.3, -6.6], ['CE', -18.7, -6.6], ['CWN', -25.3, -11.2], ['CEN', -18.7, -11.2]]) add(k, x, z);
  links.push(['F-22', 'G'], ['G', 'CW'], ['G', 'CE'], ['CW', 'CWN'], ['CE', 'CEN']);
  setNav(pts, links);
}

// ---------- small helpers handed to the schedule ----------
const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
function arc(center, rMin, rMax, a0, a1, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (n === 1 ? 0.5 : i / (n - 1)) + (Math.random() - 0.5) * 0.12;
    const r = rMin + Math.random() * (rMax - rMin);
    out.push(V(center.x + Math.sin(a) * r, 0, center.z + Math.cos(a) * r));
  }
  return out;
}
let doorTreeCount = 0;
const doorTrees = homes.flatMap((h) => h.doorTrees);
function setDoorTrees(n) {
  doorTreeCount = Math.min(n, doorTrees.length); doorTrees.forEach((t, i) => (t.visible = i < doorTreeCount));
  if (game.ready) town.L1.doorTrees.forEach((t) => (t.visible = !!game.done.tree && state.idx >= 3));
}
function stallTreesLeft(fraction) {
  town.stalls.forEach((s) => s.trees.forEach((t, i) => (t.visible = s.items[0].visible && i / s.trees.length < fraction)));
}

const api = {
  town, agents, vendors, family, AREAS, arc, parade,
  free: null,
  take(n, filter = () => true) {
    const out = [];
    for (let i = 0; i < api.free.length && out.length < n;) {
      if (filter(api.free[i])) out.push(api.free.splice(i, 1)[0]); else i++;
    }
    return out;
  },
  adults: (n) => api.take(n, (a) => !a.kid && !a.vendor),
  kids: (n) => api.take(n, (a) => a.kid),
  vendorsTo(n, instant) {
    const vs = api.take(n, (a) => a.vendor);
    api.staffed = [];
    vs.forEach((a, i) => { const s = town.stalls[(i * 2) % town.stalls.length]; api.staffed.push(s); a.goTo(s.stand, s.front, instant, (x) => (x.anim = 'vend')); });
    return vs;
  },
  staffed: [],
  shop(a, instant) { a.shop(api.staffed.length ? api.staffed : town.stalls, instant); },
  carryTree(a, instant) {
    const treeStalls = town.stalls.filter((x) => x.trees.length);
    const s = treeStalls[Math.floor(Math.random() * treeStalls.length)];
    a.goTo(s.front, s.stand, instant, () => {
      const t = makeMandarin(0.5); t.position.set(0, -0.45, 0.05); a.setItem(t);
      a.mode = 'go'; a.look = null;
      a.path = a.homePath();
      a.onArrive = () => { a.setItem(null); setDoorTrees(doorTreeCount + 1); a.hide(); a.wander(AREAS.street, false); };
    });
  },
  lantern(a) { const l = makeLantern(0.18); l.position.set(0, 0.2, 0.15); a.setItem(l); },
  redEnvelope(a) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.04), new THREE.MeshToonMaterial({ color: 0xd9302c })); a.setItem(e); },
  broom(a) {
    const b = new THREE.Group();
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 4), new THREE.MeshToonMaterial({ color: 0x8a6a3a })); st.rotation.x = 1.1; b.add(st);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 6), new THREE.MeshToonMaterial({ color: 0xd8c27a })); head.position.set(0, -0.5, 0.45); b.add(head);
    a.setItem(b);
  },
};

// ---------- time ----------
// dayPos runs 0..12 through the shichen in the order of the day: 寅 … 丑.
const state = { dayPos: 0.3, idx: -1, auto: true, jump: null, secPerShichen: 34 };
// 帮阿嬷过年: one small task in some shichen (filled in further down)
const game = { ready: false, done: {}, skipped: {}, fired: false };
const START_HOURS = SHICHEN.map((s) => s.start);
const hourOf = (dp) => (3 + dp * 2) % 24;

function applyShichen(idx, instant) {
  state.idx = idx;
  const S = SHICHEN[idx];
  api.free = shuffle(agents.slice());
  // set dressing by time of day
  town.stalls.forEach((s) => s.items.forEach((it) => (it.visible = idx >= 2 && idx <= 9)));
  stallTreesLeft(idx <= 3 ? 1 : 0.34);
  town.hall.offering.visible = idx >= 4 && idx <= 5;
  town.tub.group.visible = idx >= 6 && idx <= 7;
  town.dinners.forEach((d) => (d.group.visible = idx === 8));
  town.drum.visible = idx === 5;
  parade.setActive(idx === 5);
  if (idx < 3 || idx === 0) setDoorTrees(0);
  else if (idx === 3) setDoorTrees(instant ? Math.floor(doorTrees.length * 0.35) : 0);
  else setDoorTrees(doorTrees.length);
  homes.concat([town.hall]).forEach((h, i) => {
    if (h === town.L1 && game.ready) { h.couplets.visible = !!game.done.couplet; return; }
    const show = idx >= 1;
    if (idx === 1 && !instant) setTimeout(() => (h.couplets.visible = true), 600 + i * 900);
    else h.couplets.visible = show;
  });
  const wearNew = idx >= 6;
  agents.forEach((a, i) => a.wearNew(wearNew, wearNew && idx === 6 && !instant ? 1 + Math.random() * 8 : 0));
  if (instant) agents.forEach((a) => { a.clothesT = wearNew ? 1 : 0; a.fig.bodyMat.color.copy(a.oldColor).lerp(a.newColor, a.clothesT); });
  if (idx === 10) scraps.set(instant ? 300 : scraps.n);
  else if (idx === 11) scraps.set(scraps.cap);
  else scraps.set(0);
  town.firecracker.segs.forEach((s) => (s.visible = true));
  state.burnt = 0;
  game.fired = !!(game.done.fire || game.skipped.fire);
  if (game.ready) gameEnter(idx);

  agents.forEach((a) => { a.setItem(null); a.anim = null; });
  S.setup(api, instant);
  for (const a of api.free) a.goHome(instant);
  updateCaption(idx);
  setRunners(idx >= 1 && idx <= 10);
  if (!intro.on) follow(idx);
}

// ---------- lighting keyframes ----------
// [hour, sky top, horizon/fog, sun colour, sun strength, hemi sky, hemi ground, hemi strength, night]
const K = [
  [0, 0x12163f, 0x34306c, 0x9aa8ff, 0.35, 0x5560a8, 0x2a2340, 0.55, 1],
  [4, 0x181d4c, 0x463c82, 0x9aa8ff, 0.35, 0x5a64ac, 0x2a2340, 0.55, 1],
  [5.5, 0x6c6cc2, 0xf3a3b8, 0xffa890, 0.7, 0xa8a6e0, 0x7a5a6a, 0.75, 0.55],
  [7, 0xa9c6ee, 0xfbe0cc, 0xffd2a0, 1.25, 0xdfe6ff, 0xa08a78, 0.9, 0.05],
  [10, 0xb3d3f2, 0xfbeee0, 0xfff0dc, 1.5, 0xeef2ff, 0xb8a088, 1.0, 0],
  [14, 0xb3d3f2, 0xfbefe2, 0xfffaf0, 1.55, 0xf0f4ff, 0xb8a088, 1.0, 0],
  [16.5, 0xe2c2dc, 0xfbdcc0, 0xffc88a, 1.35, 0xf0e0d8, 0xa88070, 0.95, 0],
  [18, 0x8a7ac8, 0xf6a088, 0xff8a5a, 0.95, 0xd0a0c0, 0x7a5060, 0.8, 0.35],
  [19.3, 0x2e2a6a, 0xa8689c, 0xb08ad0, 0.45, 0x7070b0, 0x40304a, 0.62, 0.85],
  [21, 0x12163f, 0x34306c, 0x9aa8ff, 0.35, 0x5560a8, 0x2a2340, 0.55, 1],
  [24, 0x12163f, 0x34306c, 0x9aa8ff, 0.35, 0x5560a8, 0x2a2340, 0.55, 1],
];
const cA = new THREE.Color(), cB = new THREE.Color(), tmpC = new THREE.Color();
let night = 0;
function light(hour) {
  let k = 0; while (k < K.length - 2 && hour > K[k + 1][0]) k++;
  const a = K[k], b = K[k + 1], t = THREE.MathUtils.clamp((hour - a[0]) / (b[0] - a[0]), 0, 1), s = t * t * (3 - 2 * t);
  const mix = (i, target) => target.copy(cA.setHex(a[i])).lerp(cB.setHex(b[i]), s);
  mix(1, sky.mat.uniforms.top.value);
  mix(2, sky.mat.uniforms.horizon.value);
  scene.fog.color.copy(sky.mat.uniforms.horizon.value);
  sky.mat.uniforms.bottom.value.copy(sky.mat.uniforms.horizon.value).lerp(tmpC.setHex(0xf08cb8), 0.5);
  mix(3, sun.color); sun.intensity = THREE.MathUtils.lerp(a[4], b[4], s);
  mix(5, hemi.color); mix(6, hemi.groundColor); hemi.intensity = THREE.MathUtils.lerp(a[7], b[7], s);
  night = THREE.MathUtils.lerp(a[8], b[8], s);
  // shadow light: sun arc in the day, a cool moon from the side at night
  const dayAng = ((hour - 6) / 12) * Math.PI;
  const dir = night > 0.5 ? V(-0.6, 0.75, 0.35) : V(Math.cos(dayAng) * 0.8, Math.max(0.35, Math.sin(dayAng)), 0.55);
  sun.position.copy(controls.target).addScaledVector(dir.normalize(), 130);
  sun.target.position.copy(controls.target);
  rim.position.copy(controls.target).add(V(20, 30, -80)); rim.target.position.copy(controls.target);
  rim.intensity = 0.25 + night * 0.25;
  // painted sun and moon in the sky behind the town
  const sd = V(Math.cos(dayAng) * 0.9, Math.sin(dayAng) * 0.45 + 0.02, -0.8).normalize();
  sky.sun.position.copy(camera.position).addScaledVector(sd, 950); sky.sun.lookAt(camera.position);
  sky.sun.material.opacity = (1 - night) * THREE.MathUtils.clamp(Math.sin(dayAng) * 4 + 0.6, 0, 1);
  sky.sun.material.color.setHex(Math.sin(dayAng) < 0.35 ? 0xff7a52 : 0xffd2a0);
  sky.moon.position.copy(camera.position).addScaledVector(V(0.4, 0.32, -0.86).normalize(), 950); sky.moon.lookAt(camera.position);
  sky.moon.material.opacity = night;
  clouds.mat.color.setRGB(1, 1, 1).lerp(tmpC.setHex(0x4a4890), night * 0.75);
  clouds.under.color.setHex(0xf6b9cf).lerp(tmpC.setHex(0x2e2a6a), night * 0.7);
  glow.lantern.emissiveIntensity = 0.15 + night * 2.2;
  glow.window.emissiveIntensity = night * 1.4;
  glow.lamp.emissiveIntensity = night * 1.9;
  for (const g of glow.list) g.m.emissiveIntensity = g.k * (0.06 + night);
  town.lights.forEach((l) => (l.intensity = night * 9));
  bloom.strength = 0.1 + night * 0.6;
  bloom.threshold = night > 0.4 ? 0.72 : 0.92;
  paint.uniforms.night.value = night;
  smoke.tint = 0.45 + (1 - night) * 0.55;
  document.body.classList.toggle('night', night > 0.55);
}

// ---------- per-frame events ----------
let acc = { smoke: 0, fire: 0, crack: 0 };
function events(dt, idx, p) {
  const t = performance.now() / 1000;
  // chimney smoke: early fires at 寅, cooking at 酉/戌
  const chim = idx === 0 ? 2 : idx === 7 ? homes.length : idx === 8 ? 5 : 0;
  acc.smoke += dt;
  if (acc.smoke > 0.35) {
    acc.smoke = 0;
    for (let i = 0; i < chim; i++) smoke.emit(homes[i].smoke, { size: 1.0, rise: 1.6, life: 5, opacity: 0.45, color: 0xefe8e0 });
    if (idx === 4) { smoke.emit(town.hall.incense, { size: 0.4, rise: 0.9, life: 4, opacity: 0.35, spread: 0.1, grow: 2 }); }
    if (idx === 6) smoke.emit(V(town.tub.pos.x, 0.9, town.tub.pos.z), { size: 0.7, rise: 0.8, life: 2.5, opacity: 0.3, spread: 1.2 });
  }
  // firecrackers: a short string at noon offerings, a long roaring one at midnight
  const fcActive = (idx === 4 && p > 0.35 && p < 0.65) || (idx === 10 && game.fired);
  town.fcLight.intensity = 0;
  if (fcActive) {
    const segs = town.firecracker.segs;
    state.burnt = (state.burnt || 0) + dt * 6;
    if (state.burnt >= segs.length + 6) { state.burnt = 0; segs.forEach((s) => (s.visible = true)); }
    const k = Math.min(segs.length - 1, Math.floor(state.burnt));
    for (let i = segs.length - 1; i > segs.length - 1 - k; i--) segs[i].visible = false;
    const top = town.firecracker.top;
    const fire = V(top.x + 0.05, top.y - 0.25 - (segs.length - k) * 0.12, top.z);
    if (state.burnt < segs.length) {
      sparks.crackle(fire.x, fire.y, fire.z, 14);
      acc.crack += dt;
      if (acc.crack > 0.08) { acc.crack = 0; smoke.emit(fire, { size: 0.9, rise: 1.4, life: 3, opacity: 0.55, color: 0xdcd6cf, spread: 0.6 }); }
      town.fcLight.intensity = (Math.random() < 0.5 ? 7 : 2) * (0.4 + night);
      if (idx === 10) scraps.set(scraps.n + dt * 30);
    }
  }
  // fireworks
  const rate = idx === 10 ? (game.fired ? 2.2 : 0.12) : idx === 9 && p > 0.6 ? 0.35 : idx === 11 && p < 0.15 ? 0.5 : 0;
  acc.fire += dt * rate;
  while (acc.fire > 1) {
    acc.fire -= 1;
    const hues = [0xff4a6a, 0xffc040, 0x5ad0ff, 0xff7ad0, 0x8aff8a, 0xffffff];
    sparks.rocket(-24 + Math.random() * 48, -30 + Math.random() * 22, 16 + Math.random() * 9, hues[Math.floor(Math.random() * hues.length)]);
  }
  // reunion dinner glow
  town.tableLight.intensity = idx === 8 ? 8 * (0.8 + Math.sin(t * 9) * 0.1) : 0;
  glow.fire.emissiveIntensity = idx === 8 ? 1.6 : 0.3;
}

// ---------- language ----------
const LANG = { en: false };
{
  const q = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem('chuxiLang'); } catch (e) { /* private mode */ }
  LANG.en = (q || saved || (/^zh/i.test(navigator.language) ? 'zh' : 'en')) === 'en';
}
const UI = {
  zh: { h1: '除夕小镇', zin: '拉近（双击场景也可拉近）', musicOn: '关闭音乐', musicOff: '打开音乐', zout: '拉远', reset: '回到全景', play: '自动播放', pause: '暂停', now: '十二时辰',
    tp: '一个潮汕小镇的一天', tem: "A Chaoshan town, New Year's Eve", skip: '跳过 ›', lang: 'EN', langTitle: 'English' },
  en: { h1: 'Chuxi Town', zin: 'Zoom in (or double-click the scene)', musicOn: 'Music off', musicOff: 'Music on', zout: 'Zoom out', reset: 'Back to the whole town', play: 'Play', pause: 'Pause', now: 'The twelve hours',
    tp: 'A day in a Chaoshan town', tem: '除夕 · New Year\'s Eve', skip: 'Skip ›', lang: '中', langTitle: '中文' },
};
const ampm = (h) => { h %= 24; return { n: h % 12 || 12, s: h < 12 ? 'am' : 'pm' }; };
const enRange = (s) => { const a = ampm(s.start), b = ampm(s.start + 2); return a.s === b.s ? `${a.n}–${b.n} ${b.s}` : `${a.n} ${a.s}–${b.n} ${b.s}`; };

// ---------- UI ----------
// A sundial: midnight (子) at the top, noon (午) at the bottom; the needle points at the hour.
const hoursEl = document.getElementById('hours');
const dialEl = document.getElementById('sundial');
const needle = document.getElementById('needle');
const nowBtn = document.getElementById('now');
const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三'];
const cnRange = (s) => `${CN[s.start]}时至${CN[(s.start + 2) % 24] || '零'}时`;
const hourBtns = SHICHEN.map((s, i) => {
  const b = document.createElement('button');
  b.className = 'hr'; b.textContent = s.zhi; b.dataset.t = s.range;
  const a = ((s.start + 1) % 24) / 24 * Math.PI * 2, R = 86;
  b.style.setProperty('--x', `${(Math.sin(a) * R).toFixed(1)}px`);
  b.style.setProperty('--y', `${(-Math.cos(a) * R).toFixed(1)}px`);
  b.style.setProperty('--i', i);
  b.onclick = (e) => { e.stopPropagation(); jumpTo(i); dialEl.classList.remove('open'); };
  hoursEl.appendChild(b);
  return b;
});
nowBtn.onclick = () => dialEl.classList.toggle('open');
const prog = { style: {} };
const cap = {
  box: document.getElementById('cap'), time: document.getElementById('c-time'), title: document.getElementById('c-title'),
  en: document.getElementById('c-en'), desc: document.getElementById('c-desc'), spots: document.getElementById('c-spots'),
};
cap.box.onclick = () => cap.box.classList.toggle('open');
function updateCaption(idx) {
  const S = SHICHEN[idx];
  hourBtns.forEach((b, i) => b.classList.toggle('on', i === idx));
  nowBtn.textContent = S.zhi;
  cap.box.classList.remove('in'); void cap.box.offsetWidth; cap.box.classList.add('in');
  const en = LANG.en;
  cap.time.textContent = en ? `${S.py} hour · ${enRange(S)}` : `${S.zhi}时 · ${cnRange(S)}`;
  cap.title.textContent = en ? S.titleEn : S.title.replace('，', '');
  cap.en.textContent = en ? S.title : S.en;
  cap.desc.textContent = en ? S.descEn : S.desc;
  cap.spots.innerHTML = '';
  S.spots.forEach(([label, x, z, zoom], k) => {
    const b = document.createElement('button');
    b.textContent = en ? S.spotsEn[k] : label;
    b.onclick = (e) => { e.stopPropagation(); focus(V(x, 0, z), zoom ?? 2.0); };
    cap.spots.appendChild(b);
  });
}
function jumpTo(i) {
  state.auto = false; syncAuto();
  state.jump = { from: state.dayPos, to: i + 0.5, t: 0 };
  applyShichen(i, true);
}
const autoBtn = document.getElementById('auto');
function syncAuto() { autoBtn.querySelector('span').textContent = state.auto ? '❚❚' : '▶'; autoBtn.title = UI[LANG.en ? 'en' : 'zh'][state.auto ? 'pause' : 'play']; }
autoBtn.onclick = () => { state.auto = !state.auto; syncAuto(); };
document.getElementById('reset').onclick = () => focus(HOME.target, 1, 2.2);
syncAuto();
const langBtn = document.getElementById('lang');
function setLang(en, save) {
  LANG.en = en;
  if (save) try { localStorage.setItem('chuxiLang', en ? 'en' : 'zh'); } catch (e) { /* private mode */ }
  const T = UI[en ? 'en' : 'zh'], $ = (id) => document.getElementById(id);
  document.documentElement.lang = en ? 'en' : 'zh-CN';
  document.body.classList.toggle('en', en);
  document.querySelector('header h1').textContent = T.h1;
  $('zin').title = T.zin; $('zout').title = T.zout; $('reset').title = T.reset; nowBtn.title = T.now;
  document.querySelector('#title p').textContent = T.tp; document.querySelector('#title em').textContent = T.tem;
  $('skip').textContent = T.skip;
  langBtn.textContent = T.lang; langBtn.title = T.langTitle;
  hourBtns.forEach((b, i) => (b.dataset.t = en ? `${SHICHEN[i].py} · ${enRange(SHICHEN[i])}` : SHICHEN[i].range));
  syncAuto(); syncMusic();
  drawCalls();
  if (game.ready) renderTask();
  if (state.idx != null && state.idx >= 0) updateCaption(state.idx);
}
// background music: starts with the first click or key press (browsers block sound before that)
const music = createMusic();
try { if (localStorage.getItem('chuxiMusic') === 'off') music.setOn(false); } catch (e) { /* private mode */ }
const musicBtn = document.getElementById('music');
function syncMusic() {
  const T = UI[LANG.en ? 'en' : 'zh'];
  musicBtn.classList.toggle('off', !music.on);
  musicBtn.title = music.on ? T.musicOn : T.musicOff;
}
musicBtn.onclick = (e) => {
  e.stopPropagation();
  music.setOn(!music.on); syncMusic();
  try { localStorage.setItem('chuxiMusic', music.on ? 'on' : 'off'); } catch (err) { /* private mode */ }
};
const wake = () => { if (music.on && !music.started) music.start(); };
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
langBtn.onclick = (e) => { e.stopPropagation(); setLang(!LANG.en, true); };

let camTween = null;
const sph = () => { const o = camera.position.clone().sub(controls.target); const d = o.length(); return { az: Math.atan2(o.x, o.z), polar: Math.acos(o.y / d), d }; };
// fly to p: the view turns a little toward the spot's side of town and settles at homeDist / zoom
function focus(p, zoom, dur = 2.4, spin = 0) {
  const s0 = sph(), home = p.distanceTo(HOME.target) < 0.01;
  let az1 = (home ? HOME.az : HOME.az + THREE.MathUtils.clamp(p.x * 0.012, -0.35, 0.35)) + spin;
  az1 = s0.az + Math.atan2(Math.sin(az1 - s0.az), Math.cos(az1 - s0.az));
  const polar1 = home ? HOME.polar : HOME.polar - 0.06 * Math.min(1, zoom - 1);
  camTween = { from: controls.target.clone(), to: p.clone(), a0: s0.az, a1: az1, p0: s0.polar, p1: polar1, d0: s0.d, d1: homeDist / zoom, t: 0, dur };
}
// follow the town: each new shichen glides the camera to its main spot
function follow(idx) {
  const tk = game.ready && pendingTask(idx);
  if (tk) { focus(tk.pos.clone().setY(0), tk.zoom, 3.2); return; }
  const [, x, z, zoom] = SHICHEN[idx].spots[0];
  focus(V(x, 0, z), THREE.MathUtils.clamp((zoom ?? 2) * 0.85, 1.15, 1.9), 3.2);
}
controls.addEventListener('start', () => { camTween = null; });
// zoom: buttons, + / - keys, double-click to fly in on a spot
function zoomBy(f) {
  const s0 = sph(), d1 = THREE.MathUtils.clamp(s0.d * f, controls.minDistance, controls.maxDistance);
  camTween = { from: controls.target.clone(), to: controls.target.clone(), a0: s0.az, a1: s0.az, p0: s0.polar, p1: s0.polar, d0: s0.d, d1, t: 0, dur: 0.6 };
}
document.getElementById('zin').onclick = () => zoomBy(0.6);
document.getElementById('zout').onclick = () => zoomBy(1.65);
addEventListener('keydown', (e) => { if (e.key === '=' || e.key === '+') zoomBy(0.6); if (e.key === '-' || e.key === '_') zoomBy(1.65); });
const ray = new THREE.Raycaster(), ground = new THREE.Plane(V(0, 1, 0), 0);
renderer.domElement.addEventListener('dblclick', (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = ray.ray.intersectPlane(ground, V());
  if (!hit) return;
  const s0 = sph(), d1 = Math.max(controls.minDistance, s0.d * 0.5);
  camTween = { from: controls.target.clone(), to: hit, a0: s0.az, a1: s0.az, p0: s0.polar, p1: s0.polar, d0: s0.d, d1, t: 0, dur: 1.2 };
});

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') jumpTo((state.idx + 1) % 12);
  if (e.key === 'ArrowLeft') jumpTo((state.idx + 11) % 12);
  if (e.key === ' ') { state.auto = !state.auto; syncAuto(); }
});

// ---------- loop ----------
const params = new URLSearchParams(location.search);
const intro = { on: !params.has('still') && !params.has('nointro') && !params.has('t'), t: 0, dur: 11 };
const startIdx = params.has('t') ? (+params.get('t') % 12) : intro.on ? 0 : 2;
state.dayPos = intro.on ? 1.0 : startIdx + 0.5;
applyShichen(startIdx, true);
if (params.has('still') || intro.on) { state.auto = false; syncAuto(); }
if (intro.on) document.body.classList.add('intro');
const skip = () => { if (intro.on) intro.t = Math.max(intro.t, intro.dur - 0.01); };
document.getElementById('skip').onclick = skip;
addEventListener('keydown', skip);

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function placeCam(target, az, polar, dist) {
  controls.target.copy(target);
  camera.position.set(target.x + Math.sin(polar) * Math.sin(az) * dist, target.y + Math.cos(polar) * dist, target.z + Math.sin(polar) * Math.cos(az) * dist);
  camera.lookAt(target);
}
// keyframes in (az offset, polar, distance); distances are in world units so the path threads the mountain gaps
const INTRO_KEYS = [
  { at: 0, az: 0.32, polar: 0.98, d: 430, tg: V(0, 0, -12) },
  { at: 0.42, az: 0.16, polar: 1.34, d: 150, tg: V(0, 3, -4) },
  { at: 0.72, az: -0.42, polar: 1.24, d: 88, tg: V(4, 1, 2) },
  { at: 1, az: 0, polar: HOME.polar, d: -1, tg: HOME.target },
];
const cr = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
function introAt(u) {
  const K = INTRO_KEYS.map((k) => ({ ...k, d: k.d < 0 ? homeDist : k.d }));
  let i = 0; while (i < K.length - 2 && u > K[i + 1].at) i++;
  const t = (u - K[i].at) / (K[i + 1].at - K[i].at);
  const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[i + 1], k3 = K[Math.min(K.length - 1, i + 2)];
  const f = (key) => cr(k0[key], k1[key], k2[key], k3[key], t);
  const tg = V(cr(k0.tg.x, k1.tg.x, k2.tg.x, k3.tg.x, t), cr(k0.tg.y, k1.tg.y, k2.tg.y, k3.tg.y, t), cr(k0.tg.z, k1.tg.z, k2.tg.z, k3.tg.z, t));
  return { tg, az: HOME.az + f('az'), polar: f('polar'), d: f('d') };
}
function runIntro(rawDt) {
  intro.t += rawDt;
  const u = Math.min(1, intro.t / intro.dur), e = 0.5 - 0.5 * Math.cos(Math.PI * u);
  const k = introAt(e);
  placeCam(k.tg, k.az, k.polar, k.d);
  // dawn breaks while we fly in
  state.dayPos = 1.0 + 1.5 * ease(Math.min(1, u * 1.1));
  const idx = Math.floor(state.dayPos);
  if (idx !== state.idx) applyShichen(idx, false);
  document.body.classList.toggle('titled', intro.t > 1.4 && intro.t < 6.4);
  if (u >= 1) {
    intro.on = false;
    document.body.classList.remove('intro', 'titled');
    state.auto = true; syncAuto();
    if (game.ready) { renderTask(); follow(state.idx); }
  }
}

const clock = new THREE.Clock();
let first = true;
function frame() {
  const rawDt = Math.min(clock.getDelta(), 0.5), dt = Math.min(rawDt, 0.05);
  controls.enabled = !intro.on;
  if (intro.on) runIntro(rawDt);
  else if (state.jump) {
    const j = state.jump; j.t = Math.min(1, j.t + rawDt / 1.4);
    const e = j.t < 0.5 ? 2 * j.t * j.t : 1 - Math.pow(-2 * j.t + 2, 2) / 2;
    state.dayPos = j.from + (j.to - j.from) * e;
    if (j.t >= 1) state.jump = null;
  } else if (state.auto) {
    state.dayPos += rawDt / state.secPerShichen;
    if (game.ready && pendingTask(state.idx) && state.dayPos > state.idx + 0.96) state.dayPos = state.idx + 0.96;
    if (state.dayPos >= 12) state.dayPos -= 12;
    const idx = Math.floor(state.dayPos);
    if (idx !== state.idx) applyShichen(idx, false);
  }
  const hour = hourOf(state.dayPos);
  light(hour);
  needle.style.transform = `rotate(${(hour / 24) * 360}deg)`;
  events(dt, state.idx, state.dayPos - Math.floor(state.dayPos));

  if (camTween && !intro.on) {
    const c = camTween; c.t = Math.min(1, c.t + rawDt / c.dur);
    const e = c.t < 0.5 ? 4 * c.t ** 3 : 1 - (-2 * c.t + 2) ** 3 / 2;
    // a slight lift in the middle of the move, like a crane
    const lift = Math.sin(Math.PI * e) * Math.min(0.12, c.from.distanceTo(c.to) * 0.004);
    placeCam(c.from.clone().lerp(c.to, e), c.a0 + (c.a1 - c.a0) * e, c.p0 + (c.p1 - c.p0) * e - lift, c.d0 + (c.d1 - c.d0) * e + lift * 60);
    if (c.t >= 1) camTween = null;
  }
  if (!intro.on) {
    // keep the view over the town
    const tg = controls.target, clamp = V(THREE.MathUtils.clamp(tg.x, -35, 35), 0, THREE.MathUtils.clamp(tg.z, -32, 24));
    if (!clamp.equals(tg)) { const d = clamp.sub(tg); tg.add(d); camera.position.add(d); }
    controls.update();
  }
  for (const c of clouds.group.children) {
    const u = c.userData; u.a += u.s * dt;
    c.position.x = Math.cos(u.a) * u.r; c.position.z = -6 + Math.sin(u.a) * u.r; c.rotation.y = -u.a + Math.PI / 2;
  }

  for (const a of agents) a.update(dt);
  for (const a of runners) a.update(dt);
  separate(crowd, obstacles(), dt);
  pw.userData.hub.rotation.z -= dt * 9;
  updateCalls(dt, state.idx);
  fest.update(dt, state.idx, night);
  music.setNight(night);
  parade.update(dt);
  sparks.update(dt);
  smoke.update(dt);
  composer.render();
  if (game.wantShot) { game.wantShot = false; game.shot = renderer.domElement.toDataURL('image/jpeg', 0.88); showPostcard(); }
  if (game.ready) gameFrame(dt);
  if (first) { first = false; document.body.classList.add('ready'); }
  requestAnimationFrame(frame);
}
// ---------- 帮阿嬷过年: help Grandma get ready for the new year ----------
// Six small things to do through the day. While one is waiting the clock holds at the end of its shichen;
// a pin marks the spot; tap it (or the card) to do it. After the midnight firecrackers: a postcard.
const mandStall = town.stalls.find((s) => s.kind === 'mandarin');
const shoreA = Math.PI / 2, shoreR = rimR(shoreA) + 1.2;
const TASKS = {
  2: { id: 'couplet', pos: town.L1.door.clone(), y: 4.2, zoom: 2.4 },
  3: { id: 'tree', pos: mandStall.group.position.clone(), y: 4.4, zoom: 2.2 },
  4: { id: 'incense', pos: town.hall.offeringPos.clone(), y: 3.4, zoom: 2.4 },
  8: { id: 'hongbao', pos: town.courtyard.center.clone(), y: 3.2, zoom: 2.6 },
  9: { id: 'lotus', pos: V(DISC.x + Math.cos(shoreA) * shoreR, -2.3, DISC.z + Math.sin(shoreA) * shoreR), y: 2.4, zoom: 1.8 },
  10: { id: 'fire', pos: town.firecracker.group.position.clone(), y: 7.4, zoom: 2.2 },
};
const ORDER = ['couplet', 'tree', 'incense', 'hongbao', 'lotus', 'fire'];
const GT = {
  zh: {
    who: '阿嬷说', skip: '跳过',
    couplet: ['阿嬷家还没贴春联', '点一下阿嬷家的大门', '春联贴好了，福字也倒着贴上了', '贴春联'],
    tree: ['去花街挑一对年桔', '点一下年桔摊', '一对年桔摆在门口，大吉大利', '买年桔'],
    incense: ['去祠堂给祖先上一炷香', '点一下祠堂前的供桌', '香点上了，保佑一家平安', '上香'],
    hongbao: ['开饭啦，给孩子们派压岁钱', '点一下阿嬷家的饭桌', '孩子们收到红包，笑开了花', '派压岁钱'],
    lotus: ['到湖边放一盏莲花灯', '点一下湖边的标记', '莲花灯慢慢漂远了', '放莲花灯'],
    fire: ['子时到了，点燃鞭炮迎新年', '点一下祠堂边的鞭炮', '新年快乐！', '放鞭炮'],
    pcTitle: '我的除夕', pcSub: '在除夕小镇，帮阿嬷过了一个年', save: '保存明信片', again: '再过一次年', close: '关闭', skipped: '（跳过了）',
  },
  en: {
    who: 'Grandma says', skip: 'Skip',
    couplet: ["Grandma's door still needs couplets", 'Tap her front door', "Couplets up, and the 福 too", 'Couplets'],
    tree: ['Pick a pair of mandarin trees', 'Tap the mandarin stall', 'Mandarins by the door: good luck!', 'Mandarin trees'],
    incense: ['Light incense for the ancestors', 'Tap the altar at the hall', 'Incense lit for the family', 'Incense'],
    hongbao: ["Dinner's on! Hand out red envelopes", "Tap Grandma's dinner table", 'Big smiles from the kids', 'Red envelopes'],
    lotus: ['Float a lotus lamp on the lake', 'Tap the pin by the water', 'Your lamp drifts away', 'Lotus lamp'],
    fire: ['Midnight! Light the firecrackers', 'Tap the firecrackers by the hall', 'Happy New Year!', 'Firecrackers'],
    pcTitle: 'My New Year\'s Eve', pcSub: 'Spent New Year\'s Eve helping Grandma in Chuxi Town', save: 'Save postcard', again: 'Do it again', close: 'Close', skipped: '(skipped)',
  },
};
const gt = () => GT[LANG.en ? 'en' : 'zh'];
function pendingTask(idx) { const t = TASKS[idx]; return t && !game.done[t.id] && !game.skipped[t.id] ? t : null; }

// the pin over the spot, and a pulsing ring on the ground
const pinTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#d63a2f'; g.strokeStyle = '#fbeee0'; g.lineWidth = 7;
  g.beginPath(); g.arc(64, 58, 46, Math.PI * 0.82, Math.PI * 2.18); g.lineTo(64, 150); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#f6cf62'; g.font = '52px "Ma Shan Zheng", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 64, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const pin = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTex, depthTest: false, transparent: true, fog: false }));
pin.scale.set(1.5, 1.875, 1); pin.renderOrder = 9; pin.center.set(0.5, 0); scene.add(pin);
const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.45, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, depthWrite: false, fog: false }));
ring.renderOrder = 8; scene.add(ring);
pin.visible = ring.visible = false;

const taskEl = document.getElementById('task');
let taskDoneT = 0, taskDoneId = null;
function renderTask() {
  const T = gt(), tk = !intro.on && pendingTask(state.idx);
  taskEl.querySelector('.who').textContent = T.who;
  taskEl.querySelector('.skip').textContent = T.skip;
  if (taskDoneT > 0 && taskDoneId) {
    taskEl.className = 'show done';
    taskEl.querySelector('.t1').textContent = '✓ ' + T[taskDoneId][2]; taskEl.querySelector('.t2').textContent = '';
  } else if (tk) {
    taskEl.className = 'show';
    taskEl.querySelector('.t1').textContent = T[tk.id][0]; taskEl.querySelector('.t2').textContent = T[tk.id][1];
  } else taskEl.className = '';
}
taskEl.onclick = (e) => { e.stopPropagation(); const tk = pendingTask(state.idx); if (tk) focus(tk.pos.clone().setY(0), tk.zoom, 1.6); };
taskEl.querySelector('.skip').onclick = (e) => {
  e.stopPropagation(); const tk = pendingTask(state.idx); if (!tk) return;
  game.skipped[tk.id] = true;
  if (tk.id === 'fire') { game.fired = true; game.endT = 6; }
  renderTask();
};

function gameEnter(idx) {
  if (myLotus) myLotus.g.visible = idx >= 9 && idx <= 11;
  renderTask();
}

// effects for each finished task
let myLotus = null;
const envelopes = [];
function completeTask(tk) {
  game.done[tk.id] = true;
  music.chime();
  const p = tk.pos.clone().setY(tk.pos.y + 1.6);
  sparks.burst(p.x, p.y, p.z, 0xffd060, 120, 6); sparks.burst(p.x, p.y, p.z, 0xff5a4a, 60, 4);
  if (tk.id === 'couplet') town.L1.couplets.visible = true;
  if (tk.id === 'tree') {
    town.L1.doorTrees.forEach((t) => (t.visible = true));
    const d = town.L1.door; sparks.burst(d.x, 1.5, d.z, 0xffa030, 80, 4);
  }
  if (tk.id === 'incense') for (let k = 0; k < 10; k++) smoke.emit(town.hall.incense, { size: 0.5, rise: 1.1, life: 5, opacity: 0.4, spread: 0.3, grow: 2 });
  if (tk.id === 'hongbao') {
    agents.filter((a) => a.home === town.L1 && a.kid && a.g.visible).concat(agents.filter((a) => a.home === town.L1 && a.g.visible).slice(0, 3)).forEach((a, i) => {
      const e = new THREE.Group();
      e.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.05), toonRed));
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.06), toonGold); f.rotation.z = Math.PI / 4; e.add(f);
      e.position.copy(a.pos).add(V(0, 1.7, 0)); scene.add(e); envelopes.push({ e, t: -i * 0.15, y0: e.position.y });
    });
  }
  if (tk.id === 'lotus') {
    if (!myLotus) { const g = makeLotusLantern(); g.scale.setScalar(0.55); scene.add(g); myLotus = { g, r: shoreR }; }
    myLotus.r = shoreR; myLotus.g.visible = true;
  }
  if (tk.id === 'fire') { game.fired = true; game.endT = 7; }
  taskDoneId = tk.id; taskDoneT = 2.8;
  renderTask();
}
const toonRed = new THREE.MeshToonMaterial({ color: 0xd9302c }), toonGold = new THREE.MeshToonMaterial({ color: 0xf1b53c });

// tap: anywhere near the pin or the spot on screen
const down = { x: 0, y: 0, t: 0 };
renderer.domElement.addEventListener('pointerdown', (e) => { down.x = e.clientX; down.y = e.clientY; down.t = performance.now(); });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (intro.on || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 600) return;
  const tk = pendingTask(state.idx); if (!tk) return;
  const r = renderer.domElement.getBoundingClientRect();
  const near = (w) => { const q = w.clone().project(camera); return Math.hypot((q.x * 0.5 + 0.5) * r.width + r.left - e.clientX, (-q.y * 0.5 + 0.5) * r.height + r.top - e.clientY) < 70; };
  if (near(tk.pos) || near(tk.pos.clone().setY(tk.pos.y + 1)) || near(pin.position.clone().add(V(0, 0.9, 0)))) completeTask(tk);
});

let gameT = 0;
function gameFrame(dt) {
  gameT += dt;
  const tk = !intro.on && pendingTask(state.idx);
  pin.visible = ring.visible = !!tk;
  if (tk) {
    pin.position.copy(tk.pos).setY(tk.pos.y + tk.y - 1 + Math.abs(Math.sin(gameT * 3)) * 0.5);
    ring.position.copy(tk.pos).setY(tk.pos.y + 0.08);
    const k = (gameT * 0.8) % 1; ring.scale.setScalar(0.8 + k * 0.9); ring.material.opacity = 0.9 * (1 - k);
  }
  if (taskDoneT > 0) { taskDoneT -= dt; if (taskDoneT <= 0) { taskDoneId = null; renderTask(); } }
  for (let i = envelopes.length - 1; i >= 0; i--) {
    const v = envelopes[i]; v.t += dt; if (v.t < 0) continue;
    v.e.position.y = v.y0 + v.t * 0.9; v.e.rotation.y = v.t * 5;
    if (v.t > 2.4) { scene.remove(v.e); envelopes.splice(i, 1); }
  }
  if (myLotus && myLotus.g.visible) {
    myLotus.r = Math.min(shoreR + 18, myLotus.r + dt * 0.55);
    myLotus.g.position.set(DISC.x + Math.cos(shoreA) * myLotus.r, -2.55 + Math.sin(gameT * 1.4) * 0.05, DISC.z + Math.sin(shoreA) * myLotus.r);
    myLotus.g.rotation.y = gameT * 0.1;
  }
  if (game.endT > 0 && state.idx === 10) { game.endT -= dt; if (game.endT <= 0) { game.endT = -1; game.wantShot = true; } }
}

// the postcard
const pcEl = document.getElementById('postcard');
function showPostcard() {
  const T = gt();
  pcEl.querySelector('img').src = game.shot;
  pcEl.querySelector('h3').textContent = T.pcTitle;
  pcEl.querySelector('.sub').textContent = T.pcSub;
  pcEl.querySelector('ul').innerHTML = ORDER.map((id) => `<li class="${game.done[id] ? 'ok' : ''}">${game.done[id] ? '✓' : '○'} ${T[id][3]}${game.done[id] ? '' : ' ' + T.skipped}</li>`).join('');
  pcEl.querySelector('.save').textContent = T.save; pcEl.querySelector('.again').textContent = T.again; pcEl.querySelector('.close').textContent = T.close;
  pcEl.classList.add('show');
  state.auto = false; syncAuto();
}
pcEl.querySelector('.close').onclick = () => { pcEl.classList.remove('show'); state.auto = true; syncAuto(); };
pcEl.querySelector('.again').onclick = () => {
  pcEl.classList.remove('show');
  game.done = {}; game.skipped = {}; game.fired = false;
  if (myLotus) myLotus.g.visible = false;
  jumpTo(1); state.auto = true; syncAuto();
};
pcEl.querySelector('.save').onclick = () => {
  const T = gt(), W = 1200, H = 1500, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#f3ece0'; g.fillRect(0, 0, W, H);
  const img = pcEl.querySelector('img');
  const iw = img.naturalWidth, ih = img.naturalHeight, ar = 1100 / 760, sw = Math.min(iw, ih * ar), sh = sw / ar;
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 50, 50, 1100, 760);
  g.strokeStyle = 'rgba(43,36,34,.25)'; g.lineWidth = 2; g.strokeRect(50, 50, 1100, 760);
  g.fillStyle = '#d63a2f'; g.fillRect(70, 860, 110, 110);
  g.fillStyle = '#fbeee0'; g.font = '78px "Ma Shan Zheng", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('年', 125, 918);
  g.textAlign = 'left'; g.fillStyle = '#2b2422';
  g.font = (LANG.en ? 'italic 500 64px "Cormorant Garamond", serif' : '72px "Ma Shan Zheng", serif'); g.fillText(T.pcTitle, 210, 900);
  g.font = '30px "Noto Serif SC", serif'; g.fillStyle = 'rgba(43,36,34,.7)'; g.fillText(T.pcSub, 212, 960);
  g.font = '34px "Noto Serif SC", serif';
  ORDER.forEach((id, i) => {
    g.fillStyle = game.done[id] ? '#d63a2f' : 'rgba(43,36,34,.4)';
    g.fillText(`${game.done[id] ? '✓' : '○'}  ${T[id][3]}`, 90 + (i % 2) * 540, 1080 + Math.floor(i / 2) * 80);
  });
  g.font = '26px "Noto Serif SC", serif'; g.fillStyle = 'rgba(43,36,34,.5)'; g.textAlign = 'right'; g.fillText(LANG.en ? 'Chuxi Town' : '除夕小镇', 1130, 1440);
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = LANG.en ? 'my-new-years-eve.png' : '我的除夕.png'; a.click();
};
game.ready = true;
renderTask();
if (!intro.on && state.idx >= 0) { gameEnter(state.idx); follow(state.idx); }

setLang(LANG.en, false);
frame();
window.__town = { state, jumpTo, agents, town, camera, controls, intro, focus, fest, runners, parade };
