import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildTown, glow, makeMandarin, makeLantern, V } from './town.js';
import { Agent, makeFigure, setNav, separate, figAlpha, navNodes } from './people.js';
import { Sparks, Smoke, Scraps } from './fx.js';
import { Parade } from './parade.js';
import { SHICHEN } from './shichen.js';
import { makeTerrace, makeLake, makeMountains, makeSky, makeClouds, DISC, rimR } from './landscape.js';
import { PaintShader } from './paint.js';
import { buildFestival, makeLotusLantern } from './lanterns.js';
import { createMusic } from './music.js';
import { createAmbience } from './ambience.js';
import { createSays, personLine, vendorLine, note, coupletLine, gmaLine, ambLine, callLine } from './talk.js';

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
const sparks = new Sparks(scene, 14000);
const smoke = new Smoke(scene);
const scraps = new Scraps(scene, V(7.5, 0, -1));
const parade = new Parade(scene);
parade.doors = town.hall.leaves;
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
for (let i = 0; i < town.stalls.length; i++) { const a = new Agent(homes[1 + (i % (homes.length - 1))], false); a.vendor = true; vendors.push(a); agents.push(a); }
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
function setRunners(on, instant) {
  runners.forEach((a, i) => {
    if (!on) { a.chase = null; if (!a.g.visible) return; if (instant) { a.hide(); return; } a.home = homes[i % homes.length]; a.speed = 2.6; a.goHome(false); return; } // run home for the night
  });
  if (!on) return;
  for (const a of runners) {
    if (a.g.visible) continue;
    if (!a.leader) { a.g.visible = false; runLoop(a, a.loop, 1); if (a === runners[0]) a.setItem(pw); }
    else {
      const L = a.leader; a.g.visible = true; a.g.position.copy(a.home.door).add(V(-1 - Math.random(), 0, 0.5)); a.setAlpha(0); a.fadeTo = 1;
      a.mode = 'chase'; a.chase = () => L.pos.clone().add(V((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2)); a.chaseT = 0;
    }
  }
}

// ---------- the old man selling New Year paintings, and the market calls ----------
const elder = makeFigure({ style: 'melon', shirt: 0x3f4a6a, hair: 0xc9c2ba });
elder.g.position.copy(town.painter.seat); elder.g.rotation.y = Math.PI / 2;
elder.inner.position.y = -0.3; elder.legs.forEach((l) => { l.rotation.x = -1.45; l.userData.knee.rotation.x = 1.45; });
scene.add(elder.g); elder.g.userData.talk = 'painter'; elder.talkT = 0;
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
  for (const t of POTS) if (t.o.visible && t.o.parent.visible) add(t.p, t.r);
  for (const [x, z] of [[-5.2, 8.2], [5.6, 8.1]]) obs.push({ x, z, r: 1.1 }); // rabbit lanterns
  if (town.tub.group.visible) add(town.tub.pos, 1.35); // nobody steps into the mandarin water
  if (town.hall.offering.visible) for (const dx of [-1.3, -0.45, 0.45, 1.3]) add(V(town.hall.offeringPos.x + dx, 0, town.hall.offeringPos.z), 0.85);
  return obs;
}
// walls nobody walks through: the courtyard walls and every house's footprint
const WALLS = [
  ...town.courtyard.walls.map(([x, z, w, d]) => ({ x, z, c: 1, s: 0, hw: w / 2, hd: d / 2 })),
  ...town.houses.map((h) => ({ x: h.group.position.x, z: h.group.position.z, c: Math.cos(h.group.rotation.y), s: Math.sin(h.group.rotation.y), hw: h.w / 2, hd: h.d / 2 })),
];
// potted trees people must walk around (display trees at the stalls, pairs by the doors)
const POTS = [
  ...town.stalls.flatMap((s) => s.trees.map((o) => ({ o, p: o.getWorldPosition(V()), r: 0.6 }))),
  ...town.houses.flatMap((h) => h.doorTrees.map((o) => ({ o, p: o.getWorldPosition(V()), r: 0.66 }))),
];
// now and then a seller steps out beside the stall for a short rest, then goes back to selling
const REST = [['歇口气，饮杯茶', 'A quick breather, a cup of tea'], ['站久了，伸伸腰', 'Stretching my back'], ['食个粿垫垫肚', 'A rice cake to keep me going'], ['等下再来卖', 'Back in a minute']];
let breakT = 6;
function vendorBreaks(dt) {
  for (let i = breaks.length - 1; i >= 0; i--) {
    const b = breaks[i]; b.t -= dt;
    if (b.t <= 0 && b.a.mode !== 'go') { b.a.anim = null; b.a.goTo(b.s.stand, b.s.front, false, (x) => (x.anim = 'vend')); breaks.splice(i, 1); }
  }
  if (!stallOpen() || playing) return;
  breakT -= dt; if (breakT > 0) return;
  breakT = 6 + Math.random() * 8;
  if (breaks.length >= 2) return;
  const c = vendors.filter((a) => a.g.visible && a.stall && a.mode === 'stand' && a.pos.distanceTo(a.stall.stand) < 0.6 && !(state.idx === 3 && a.stall === mandStall0));
  if (!c.length) return;
  const a = c[Math.floor(Math.random() * c.length)], s = a.stall;
  const d = s.front.clone().sub(s.stand).normalize(), lat = V(d.z, 0, -d.x);
  const spot = s.stand.clone().addScaledVector(lat, Math.random() < 0.5 ? 2.4 : -2.4).addScaledVector(d, 0.8);
  a.anim = null;
  a.goTo(spot, s.front.clone().addScaledVector(d, 4), false, (x) => {
    if (Math.random() < 0.5) x.anim = 'eat';
    says.say(() => x.pos.clone().add(V(0, 2.0, 0)), L(REST[Math.floor(Math.random() * REST.length)]), { amb: true, key: x, dur: 2.4 });
  });
  breaks.push({ a, s, t: 8 + Math.random() * 6 });
}
let callDt = 0;
function updateCalls(dt, idx) {
  callT += dt; callDt = dt;
  const want = idx >= 2 && idx <= 9 ? 1 : 0; // he packs up and goes, never just gone
  if (elder.alpha === undefined) elder.alpha = want;
  if (elder.alpha !== want) { elder.alpha = want > elder.alpha ? Math.min(1, elder.alpha + callDt * 0.8) : Math.max(0, elder.alpha - callDt * 0.8); figAlpha(elder, elder.alpha); }
  elder.g.visible = elder.alpha > 0;
  // the old man waves when someone talks to him, and now and then on his own
  const waving = elder.talkT > 0 || (callT % 9) < 1.6;
  if (elder.talkT > 0) elder.talkT -= dt;
  const arm = elder.arms[1];
  arm.rotation.x += ((waving ? -2.3 + Math.sin(callT * 8) * 0.25 : -0.5) - arm.rotation.x) * 0.15;
  elder.arms[0].rotation.x = -0.6;
}

const AREAS = {
  street: { x: [-32, 32], z: [12.3, 14.4] },
  plaza: { x: [-7.8, 9.5], z: [1.0, 7.6] },
  fronts: { rects: [{ x: [-35, -14], z: [-4.1, -3.6] }, { x: [14, 35], z: [-5.0, -3.9] }] }, // the lane just outside the courtyard wall
  tub: { x: [15.5, 19.5], z: [-5.5, -3.5] },
  // around the dinner table, never through it
  courtyard: { rects: [{ x: [-25.6, -24.8], z: [-12, -6.2] }, { x: [-19.2, -18.4], z: [-12, -6.2] }, { x: [-25.4, -18.6], z: [-6.4, -5.9] }] },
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
  chain([-36, -33, -27, -22, -17, -12.5].map((x) => add('F' + x, x, x > -28 && x < -15 ? -4.0 : -4.6))); // clear of the courtyard's front wall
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
  // grandma's trees wait for the player through 巳; after that the family has bought them anyway
  if (game.ready) gmaTrees(state.idx);
}
function stallTreesLeft(fraction) {
  town.stalls.forEach((s) => s.trees.forEach((t, i) => (t.visible = s.items[0].visible && i / s.trees.length < fraction)));
}

const breaks = []; // sellers stepping out from behind the counter for a moment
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
  // while the market is open every stall keeps its own seller (the same one all day); before it opens only a few set up
  vendorsTo(n, instant) {
    if (api.staffed.length) return [];
    const open = state.idx >= 2 && state.idx <= 9;
    const vs = api.take(open ? vendors.length : n, (a) => a.vendor).sort((a, b) => vendors.indexOf(a) - vendors.indexOf(b));
    vs.forEach((a, i) => {
      const s = town.stalls[open ? vendors.indexOf(a) % town.stalls.length : (i * 2) % town.stalls.length];
      api.staffed.push(s); a.stall = s;
      a.goTo(s.stand, s.front, instant, (x) => (x.anim = 'vend'));
    });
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
      a.onArrive = () => { a.setItem(null); setDoorTrees(doorTreeCount + 1); a.wander(AREAS.street, false); };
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
const state = { dayPos: 0.3, idx: -1, auto: true, jump: null, secPerShichen: 30 };
// 帮阿嬷过年: one small task in some shichen (filled in further down)
const game = { ready: false, done: {}, skipped: {}, fired: false, placed: [false, false] };
function gmaTrees(idx) { town.L1.doorTrees.forEach((t, i) => (t.visible = idx >= 3 && (game.placed[i] || idx >= 4))); }
const START_HOURS = SHICHEN.map((s) => s.start);
const hourOf = (dp) => (3 + dp * 2) % 24;

function applyShichen(idx, instant) {
  state.idx = idx;
  const S = SHICHEN[idx];
  api.free = shuffle(agents.slice());
  api.staffed = []; breaks.length = 0;
  // set dressing by time of day
  town.stalls.forEach((s) => s.items.forEach((it) => (it.visible = idx >= 2 && idx <= 9)));
  stallTreesLeft(idx <= 3 ? 1 : 0.34);
  town.hall.offering.visible = idx === 4; // cleared away after the offerings, so the dancers can come out
  town.tub.group.visible = idx >= 6 && idx <= 7;
  town.dinners.forEach((d) => (d.group.visible = idx === 8));
  town.drum.visible = idx === 5;
  parade.setActive(idx === 5);
  if (idx < 3 || idx === 0) setDoorTrees(0);
  else if (idx === 3) setDoorTrees(instant ? Math.floor(doorTrees.length * 0.35) : 0);
  else setDoorTrees(doorTrees.length);
  homes.concat([town.hall]).forEach((h, i) => {
    if (h === town.L1 && game.ready) { h.couplets.visible = idx >= 1 && (!!game.done.couplet || idx >= 3); return; }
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
  if (game.ready) gameEnter(idx);

  agents.forEach((a) => { a.setItem(null); a.anim = null; });
  S.setup(api, instant);
  if (idx >= 2 && idx <= 9) api.vendorsTo(0, instant); // the night market and dinner hours too
  for (const a of api.free) a.goHome(instant);
  updateCaption(idx);
  setRunners(idx >= 1 && idx <= 10, instant);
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
  const fcActive = (idx === 4 && p > 0.35 && p < 0.65) || idx === 10;
  crackling = false;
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
      crackling = true;
      sparks.crackle(fire.x, fire.y, fire.z, 14);
      acc.crack += dt;
      if (acc.crack > 0.08) { acc.crack = 0; smoke.emit(fire, { size: 0.9, rise: 1.4, life: 3, opacity: 0.55, color: 0xdcd6cf, spread: 0.6 }); }
      town.fcLight.intensity = (Math.random() < 0.5 ? 7 : 2) * (0.4 + night);
      if (idx === 10) scraps.set(scraps.n + dt * 30);
    }
  }
  // fireworks
  const rate = idx === 10 ? 2.2 : idx === 9 && p > 0.6 ? 0.35 : idx === 11 && p < 0.15 ? 0.5 : 0;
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
  b.onclick = (e) => { e.stopPropagation(); if (coach) return nowBtn.onclick(); jumpTo(i); dialEl.classList.remove('open'); };
  hoursEl.appendChild(b);
  return b;
});
nowBtn.onclick = () => {
  if (coach) { dialEl.classList.remove('locked'); void dialEl.offsetWidth; dialEl.classList.add('locked'); return; } // not during the guide
  dialEl.classList.toggle('open');
};
const prog = { style: {} };
const cap = {
  box: document.getElementById('cap'), time: document.getElementById('c-time'), title: document.getElementById('c-title'),
  en: document.getElementById('c-en'), desc: document.getElementById('c-desc'), spots: document.getElementById('c-spots'),
};
cap.box.onclick = () => cap.box.classList.toggle('open');
function updateCaption(idx) {
  const S = SHICHEN[idx];
  hourBtns.forEach((b, i) => b.classList.toggle('on', i === idx));
  if (nowBtn.textContent !== S.zhi) { nowBtn.classList.remove('tick'); void nowBtn.offsetWidth; nowBtn.classList.add('tick'); }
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
// changing hour by hand (or a new day starting): the town fades through dusk-dark with the hour's name,
// changes behind the veil, then comes back. Always forwards round the clock.
const veilEl = document.getElementById('veil');
function turnTo(i) {
  let to = i + 0.5; if (to <= state.dayPos) to += 12;
  state.jump = { from: state.dayPos, to, t: 0, i, applied: false };
  const S = SHICHEN[i];
  veilEl.querySelector('b').textContent = LANG.en ? S.py : `${S.zhi}时`;
  veilEl.querySelector('span').textContent = LANG.en ? S.titleEn : S.title;
  veilEl.classList.add('on');
}
function jumpTo(i) {
  state.auto = false; syncAuto();
  turnTo(i);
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
  if (game.ready) renderHint();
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
// ---- the town's sounds: louder where the camera is looking, and when zoomed in ----
const amb = createAmbience(music);
let crackling = false;
function ambLevels() {
  const tg = controls.target, C = THREE.MathUtils.clamp;
  const close = C(1.3 - camera.position.distanceTo(tg) / 80, 0.15, 1);
  let n = 0; for (const a of crowd) if (a.g.visible && Math.abs(a.pos.x - tg.x) < 14 && Math.abs(a.pos.z - tg.z) < 14) n++;
  const idx = state.idx, din = [town.courtyard.center, ...town.dinners.map((d) => d.center)].reduce((m, p) => Math.min(m, p.distanceTo(tg)), 99);
  return {
    crowd: C(n / 16, 0, 1) * close * (idx === 0 || idx === 11 ? 0.4 : 1),
    lion: parade.active && !parade.home ? C(1 - parade.lionPos.distanceTo(tg) / 50, 0.1, 1) * (0.55 + 0.45 * close) : 0,
    dinner: idx === 8 ? C(1 - din / 28, 0, 1) * (0.4 + 0.6 * close) : 0,
    crackle: crackling ? C(1 - town.firecracker.top.distanceTo(tg) / 70, 0.2, 1) : 0,
    distant: idx >= 1 ? (idx >= 9 ? 1 : 0.45) : 0, // strings going off somewhere in town, more as midnight nears
  };
}
sparks.onBurst = (x, y, z) => amb.boom(camera.position.distanceTo(V(x, y, z)));
{ const rocket = sparks.rocket.bind(sparks); sparks.rocket = (x, z, topY, hex) => { rocket(x, z, topY, hex); if (Math.random() < 0.6) amb.whistle(camera.position.distanceTo(V(x, 1, z))); }; }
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
const FILM = params.has('film'); // a scripted trailer: driven frame by frame from outside, no UI
const film = { cam: null };
const intro = { on: !FILM && !params.has('still') && !params.has('nointro') && !params.has('t'), t: 0, dur: 13 };
const startIdx = params.has('t') ? (+params.get('t') % 12) : intro.on ? 0 : 2;
state.dayPos = intro.on ? 1.3 : startIdx + 0.5;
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
  state.dayPos = 1.3 + 1.2 * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, u * 1.05))); // a slow, soft dawn
  const idx = Math.floor(state.dayPos);
  if (idx !== state.idx) applyShichen(idx, false);
  document.body.classList.toggle('titled', intro.t > 1.4 && intro.t < 6.4);
  if (u >= 1) {
    intro.on = false;
    document.body.classList.remove('intro', 'titled');
    state.auto = true; syncAuto();
    if (game.ready) gameEnter(state.idx);
    coachGo(1);
  }
}

const clock = new THREE.Clock();
const DT_MAX = params.has('dtmax') ? +params.get('dtmax') : 0.05; // debug: let a throttled background tab still run in real time
let first = true;
let filmDt = 1 / 30, filmSkipRender = false;
function frame() {
  const rawDt = FILM ? filmDt : Math.min(clock.getDelta(), 0.5), dt = FILM ? filmDt : Math.min(rawDt, DT_MAX);
  controls.enabled = !intro.on;
  if (intro.on) runIntro(rawDt);
  else if (state.jump) {
    const j = state.jump; j.t = Math.min(1, j.t + rawDt / 3.4);
    if (!j.applied && j.t > 0.3) { j.applied = true; applyShichen(j.i, true); }
    if (j.applied && j.t > 0.5) veilEl.classList.remove('on');
    const u = THREE.MathUtils.clamp((j.t - 0.15) / 0.5, 0, 1), e = u * u * (3 - 2 * u); // the sky turns mostly while veiled
    state.dayPos = (j.from + (j.to - j.from) * e) % 12;
    if (j.t >= 1) state.jump = null;
  } else if (state.auto) {
    // once this hour's task is done (or let go), the clock hurries on to the next one
    const tkNow = TASKS[state.idx], hurry = game.ready && !coach && !howtoOn && (!tkNow || game.done[tkNow.id] || game.skipped[tkNow.id]) && !playing && !gmaBusy ? 3 : 1;
    state.dayPos += rawDt * hurry / state.secPerShichen;
    if ((playing || gmaBusy || (state.idx === 5 && parade.active && !parade.home)) && state.dayPos > state.idx + 0.97) state.dayPos = state.idx + 0.97; // let a little scene finish, and Grandma get home with what she carries
    if (state.dayPos >= 12) { state.dayPos = 11.999; turnTo(0); } // a new day: through the veil, not a sudden reset
    else { const idx = Math.floor(state.dayPos); if (idx !== state.idx) applyShichen(idx, false); }
  }
  const hour = hourOf(state.dayPos);
  light(hour);
  needle.style.transform = `rotate(${(hour / 24) * 360}deg)`;
  // the current hour's slice of the dial fills up as it passes
  if (state.idx >= 0) { const a0 = (SHICHEN[state.idx].start / 24) * 360; dialEl.style.setProperty('--a0', `${a0}deg`); dialEl.style.setProperty('--p', `${(state.dayPos - state.idx) * 30}deg`); }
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
    const tg = controls.target, clamp = V(THREE.MathUtils.clamp(tg.x, -35, 35), 0, THREE.MathUtils.clamp(tg.z, -32, playing || camTween ? 60 : 24));
    if (!clamp.equals(tg)) { const d = clamp.sub(tg); tg.add(d); camera.position.add(d); }
    controls.update();
  }
  for (const c of clouds.group.children) {
    const u = c.userData; u.a += u.s * dt;
    c.position.x = Math.cos(u.a) * u.r; c.position.z = -6 + Math.sin(u.a) * u.r; c.rotation.y = -u.a + Math.PI / 2;
  }

  for (const a of agents) a.update(dt);
  for (const a of runners) a.update(dt);
  if (game.ready) { gma.update(dt); if (lad.g.visible) lad.update(dt); }
  separate(crowd, obstacles(), dt, WALLS);
  pw.userData.hub.rotation.z -= dt * 9;
  updateCalls(dt, state.idx);
  if (game.ready) vendorBreaks(dt);
  fest.update(dt, state.idx, night);
  music.setNight(night);
  if (!intro.on) amb.set(ambLevels());
  parade.update(dt);
  sparks.update(dt);
  smoke.update(dt);
  if (FILM && film.cam) film.cam();
  if (!filmSkipRender) composer.render();
  if (game.wantShot) { game.wantShot = false; game.shot = renderer.domElement.toDataURL('image/jpeg', 0.88); }
  if (game.ready) gameFrame(dt);
  if (first) { first = false; document.body.classList.add('ready'); }
  if (!FILM) requestAnimationFrame(frame);
}
// ---------- 帮阿嬷过年: little things you can do for Grandma ----------
// Optional. A few seconds into some shichen a small tag appears at the spot (her door, a stall, the altar…).
// Tap it: the camera glides there, the little scene plays out, then the camera drifts back and the day goes on.
const mandStall = town.stalls.find((s) => s.kind === 'mandarin');
const shoreA = Math.PI / 2, shoreR = rimR(shoreA) + 1.2;
const TASKS = {
  2: { id: 'couplet', ic: '春', pos: town.L1.group.localToWorld(town.L1.doorLocal.clone().add(V(0, 3.1, -2.3))), zoom: 2.6 },
  3: { id: 'tree', ic: '桔', pos: mandStall.group.position.clone().setY(3.3), zoom: 2.4 },
  4: { id: 'incense', ic: '香', pos: town.hall.offeringPos.clone().setY(2.2), zoom: 2.6 },
  5: { id: 'lion', ic: '狮', pos: V(-1.8, 2.6, 6.3), zoom: 2.4 },
  6: { id: 'bath', ic: '洗', pos: town.tub.pos.clone().setY(2.2), zoom: 2.6 },
  8: { id: 'hongbao', ic: '利', pos: town.courtyard.center.clone().setY(2.2), zoom: 2.6 },
  10: { id: 'fire', ic: '烟', pos: V(0.5, 2.4, 3.5), zoom: 1.7 },
};
const ORDER = ['couplet', 'tree', 'incense', 'lion', 'bath', 'hongbao', 'fire'];
const GT = {
  zh: {
    couplet: ['帮阿嬷贴春联', '春联贴好了', '贴春联'], tree: ['挑一对年桔', '年桔抬回家了', '买年桔'],
    incense: ['给祖先上炷香', '香点上了', '上香'], lion: ['给醒狮挂青', '醒狮采青了', '醒狮采青'], bath: ['洗一盆橘子水', '洗得香喷喷', '洗橘子水'], hongbao: ['给孩子派红包', '孩子们笑开了花', '派红包'],
    lotus: ['放一盏莲花灯', '莲花灯漂远了', '放莲花灯'], fire: ['放一朵大烟花', '新年快乐！', '放烟花'],
    pcTitle: '我的除夕', pcSub: '在除夕小镇，帮阿嬷过了一个年', save: '保存明信片', again: '再过一次年', close: '关闭',
  },
  en: {
    couplet: ['Hang couplets for Grandma', 'Couplets up', 'Couplets'], tree: ['Pick mandarin trees', 'Carried home', 'Mandarin trees'],
    incense: ['Light incense', 'Incense lit', 'Incense'], lion: ['Greens for the lion', 'The lion took them', 'Lion dance'], bath: ['A mandarin wash', 'Fresh and lucky', 'Mandarin wash'], hongbao: ['Hand out red envelopes', 'Big smiles', 'Red envelopes'],
    lotus: ['Float a lotus lamp', 'Drifting away', 'Lotus lamp'], fire: ['Light a big firework', 'Happy New Year!', 'Fireworks'],
    pcTitle: "My New Year's Eve", pcSub: "Spent New Year's Eve helping Grandma in Chuxi Town", save: 'Save postcard', again: 'Do it again', close: 'Close',
  },
};
const gt = () => GT[LANG.en ? 'en' : 'zh'];
const SHOW_AFTER = 2;

const hintEl = document.getElementById('hint'), barEl = hintEl.querySelector('.bar i');
const HINT_DUR = 15; // seconds to decide; untapped, Grandma's task just doesn't happen this time
let hintLeft = HINT_DUR;
let hintT = 0, hintState = 'off'; // off | wait | show
function renderHint() {
  const tk = TASKS[state.idx]; if (!tk) return;
  const T = gt()[tk.id];
  hintEl.querySelector('.ic').textContent = tk.ic;
  hintEl.querySelector('.lb').textContent = T[0];
}
function gameEnter(idx) {
  if (idx === 0) game.done = {}; // a new day
  town.L1.couplets.visible = idx >= 1 && (!!game.done.couplet || idx >= 3);
  if (idx === 0) game.placed = [false, false];
  gmaTrees(idx);
  // the lad minds the mandarin stall beside his boss all market day, and walks home after
  if (idx >= 2 && idx <= 9) { if (state.jump || !lad.g.visible) { lad.setItem(null); lad.goTo(ladSpot, mandStall0.front, !!state.jump); } }
  else if (lad.g.visible) { if (state.jump) lad.hide(); else lad.goHome(false); }
  if (myLotus) myLotus.g.visible = idx >= 9 && idx <= 11 && !!game.done.lotus;
  if (!intro.on) gmaGo(idx, !gma.g.visible || state.jump || (idx - gmaIdx + 12) % 12 !== 1);
  gmaIdx = idx;
  const tk = TASKS[idx];
  hintT = 0; hintState = tk && !game.done[tk.id] && !intro.on ? 'wait' : 'off';
  hintEl.className = '';
  renderHint();
}
hintEl.onclick = (e) => {
  e.stopPropagation();
  const tk = TASKS[state.idx]; if (!tk || hintState !== 'show') return;
  hintState = 'off'; hintEl.className = '';
  if (coach) { coachGo(0); state.auto = true; syncAuto(); }
  startScene(tk);
};

// ---- talking: tap anyone or anything ----
const says = createSays(document.getElementById('says'));
const L = (pair) => pair[LANG.en ? 1 : 0];
const WHO = { gma: ['阿嬷', 'Grandma'], seller: ['老板', 'Seller'], kid: ['孙仔', 'Grandkid'], up: ['上联', '1st line'], down: ['下联', '2nd line'], top: ['横批', 'Banner'] };
const who = (k) => L(WHO[k]);
const tmpV = V(), tmpBox = new THREE.Box3();
function topOf(obj, lift = 0.6) { tmpBox.setFromObject(obj); const c = tmpBox.getCenter(V()); return () => V(c.x, tmpBox.max.y + lift, c.z); }
const visibleChain = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
const taggedOf = (o) => { for (let x = o; x; x = x.parent) if (x.userData.talk) return x; return null; };
const houseOf = new Map(town.houses.concat([town.hall]).map((h) => [h.group, h]));
town.hall.group.userData.talk = 'hall';
town.hall.offering.userData.talk = 'hallOffer';
town.tub.group.userData.talk = 'tub';
town.dinners.forEach((d) => (d.group.userData.talk = 'table'));
town.painter.group.userData.talk = 'painter';
town.firecracker.group.userData.talk = 'firecracker';
parade.group.userData.talk = 'dance';
const stallOf = new Map(town.stalls.map((s) => { s.group.userData.talk = 'stall'; return [s.group, s]; }));
const stallOpen = () => state.idx >= 2 && state.idx <= 9;

function personAt(cx, cy, r) {
  let best = null, bd = Infinity;
  for (const a of crowd) {
    if (!a.g.visible) continue;
    const h = a.kid ? 1.15 : 1.6;
    const p0 = tmpV.copy(a.pos).project(camera); if (p0.z > 1) continue;
    const fx = (p0.x * 0.5 + 0.5) * r.width + r.left, fy = (-p0.y * 0.5 + 0.5) * r.height + r.top;
    const p1 = tmpV.copy(a.pos).setY(a.pos.y + h).project(camera);
    const hx = (p1.x * 0.5 + 0.5) * r.width + r.left, hy = (-p1.y * 0.5 + 0.5) * r.height + r.top;
    const px = Math.hypot(hx - fx, hy - fy); // on-screen height of the person
    const d = Math.hypot(cx - (fx + hx) / 2, cy - (fy + hy) / 2);
    if (d < Math.max(14, px * 0.75) && d < bd) { bd = d; best = a; }
  }
  return best;
}
function talkPerson(a) {
  a.talkT = 2.8;
  if (!a.sitting) { a.yieldT = Math.max(a.yieldT, 2.8); a.g.rotation.y = Math.atan2(camera.position.x - a.pos.x, camera.position.z - a.pos.z); }
  if (a === gma) return gsay(gmaLine(state.idx));
  let line;
  if (a.vendor && stallOpen()) {
    const s = town.stalls.reduce((b, s) => (s.stand.distanceTo(a.pos) < b.d ? { s, d: s.stand.distanceTo(a.pos) } : b), { s: null, d: 3 }).s;
    line = s ? vendorLine(s.kind, true) : personLine(state.idx, 'adult');
  } else line = personLine(state.idx, a.kid ? 'kid' : a.fig.elder ? 'elder' : 'adult');
  says.say(() => a.pos.clone().add(V(0, a.kid ? 1.55 : 2.1, 0)), L(line), { key: a });
}
function talkThing(obj, hit) {
  const tag = obj.userData.talk;
  const at = (fn, text, o = {}) => says.say(fn, text, { note: true, key: obj, ...o });
  if (tag === 'house' || tag === 'hall') {
    const h = houseOf.get(obj);
    const door = () => h.group.localToWorld(h.doorLocal.clone().add(V(0, tag === 'hall' ? 6.4 : 4.6, -2.3)));
    if (!h.couplets.visible) return at(door, L(note('houseBare')));
    if (tag === 'hall' && Math.random() < 0.5) return at(door, L(note('hall')));
    if (state.idx >= 10 && Math.random() < 0.4) return at(door, L(note('houseNight')));
    return at(door, coupletLine(h.cp, LANG.en), { who: L(['春联', 'Couplets']), dur: 4.6 });
  }
  if (tag === 'stall') {
    const s = stallOf.get(obj), open = stallOpen();
    return says.say(open ? () => s.stand.clone().add(V(0, 2.2, 0)) : topOf(obj), L(vendorLine(s.kind, open)), { key: obj });
  }
  if (tag === 'painter') { elder.talkT = 2.6; return says.say(() => elder.g.position.clone().add(V(0, 1.9, 0)), L(note('painter')), { key: obj }); }
  if (tag === 'dance') {
    const lion = hit.point.distanceTo(parade.lionPos) < 3;
    const line = NOTES_DANCE[lion ? 0 : 1];
    return at(() => hit.point.clone().add(V(0, 2, 0)), L(line));
  }
  return at(topOf(obj, 0.5), L(note(tag)));
}
const NOTES_DANCE = [['舞狮：狮头一点，好运到家', 'Lion dance: one nod, luck comes home'], ['金龙：龙头一抬，风调雨顺', 'Golden dragon: good weather all year']];
function tapTalk(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect();
  const a = personAt(cx, cy, r);
  if (a) { talkPerson(a); return coachTapped(); }
  ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
  for (const h of ray.intersectObjects(scene.children, true)) {
    const o = h.object;
    if (o.isPoints || o.isSprite || o.isLine || (o.material?.transparent && !o.material.depthWrite) || !visibleChain(o)) continue; // mist, glows
    const t = taggedOf(o);
    if (t) { talkThing(t, h); return coachTapped(); }
    break; // something untagged is in front
  }
}
const tap = { x: 0, y: 0, t: 0 };
renderer.domElement.addEventListener('pointerdown', (e) => { tap.x = e.clientX; tap.y = e.clientY; tap.t = performance.now(); });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (intro.on || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 6 || performance.now() - tap.t > 450) return;
  tapTalk(e.clientX, e.clientY);
});

// ---- Grandma: one person walking one fixed route through the day ----
// She always walks from where she is to the next place (no jumps). At some stops a little task waits.
const gmaFig = makeFigure({ elder: true, style: 'bun', outfit: 'gown', shirt: 0x8e2f3e, hair: 0xdcd6cf, pants: 0x2b2622 });
const gma = new Agent(town.L1, false);
gma.fig = gmaFig; gma.g = gmaFig.g; gma.g.visible = false; gma.isGma = true;
gma.oldColor = gmaFig.bodyMat.color.clone(); gma.newColor = gma.oldColor.clone();
gma.g.userData.talk = null; gma.calm = true; scene.add(gma.g); crowd.push(gma);
// the mandarin seller's lad: helps carry her second pot home in 巳
const ladStall = town.stalls.find((s) => s.kind === 'mandarin');
const lad = new Agent(homes.slice().sort((a, b) => a.door.distanceTo(ladStall.stand) - b.door.distanceTo(ladStall.stand))[0], true);
lad.fig.bodyMat.color.set(0x3f6a8a); lad.speed = 1.7; lad.g.userData.talk = null; scene.add(lad.g); crowd.push(lad);
const gmaHead = () => gma.pos.clone().add(V(0, 2.05, 0));
const gsay = (pair, dur) => says.say(gmaHead, L(pair), { who: who('gma'), key: 'gma', dur });
const L1 = town.L1;
const doorG = L1.group.localToWorld(L1.doorLocal.clone().add(V(0, 0, -2.3))); // her front door, on the ground
const mandStall0 = town.stalls.find((s) => s.kind === 'mandarin');
const mDir = mandStall0.front.clone().sub(mandStall0.stand);
const ladSpot = mandStall0.stand.clone().addScaledVector(V(mDir.z, 0, -mDir.x).normalize(), 1.2); // beside the seller, behind the counter
const mSpot = mandStall0.front.clone().addScaledVector(mDir.clone().normalize(), 0.7).add(V(mDir.z, 0, -mDir.x).normalize().multiplyScalar(-1.0)); // well in front of the display trees
const shoreDir = V(Math.cos(shoreA), 0, Math.sin(shoreA)), shoreEdge = V(DISC.x, 0, DISC.z).addScaledVector(shoreDir, rimR(shoreA) - 0.9);
const altar = town.hall.offeringPos, table = town.courtyard.center, tubC = town.tub.pos;
// 未: she waits at the roadside where the lion passes, nearest point of the parade route to her favourite spot
const LION_W = V(-1.8, 0, 6.3); // open plaza, clear of the rabbit lanterns
const lionNear = (() => { const w = LION_W; let b = null; for (let i = 0; i < 600; i++) { const s = parade.L * 0.55 + (i / 600) * (parade.lapEnd - parade.L * 0.55), { p } = parade.at(s); /* on the way back */ const d = p.distanceTo(w); if (!b || d < b.d) b = { s, p, d }; } return b; })();
const lionSpot = lionNear.p.clone().add(LION_W.clone().sub(lionNear.p).normalize().multiplyScalar(2.6));
// where she is each hour: [spot, what she looks at, what she is doing]
const atDoor = [doorG.clone().add(V(3.1, 0, 2.3)), doorG, null]; // clear of the scroll and the potted tree
const ROUTE = [
  [doorG.clone().add(V(-1.0, 0, 1.9)), doorG, 'sweep'], // 寅 sweeping the doorstep
  atDoor, // 卯
  atDoor, // 辰 couplets
  [mSpot, mandStall0.stand, 'browse'], // 巳 mandarin trees
  [altar.clone().add(V(0.8, 0, 1.85)), altar, null], // 午 incense (the family elder bows on the other side)
  [lionSpot, lionNear.p, null], // 未 by the roadside, waiting for the lion
  [tubC.clone().add(V(-0.2, 0, 1.95)), tubC, null], // 申 by the mandarin-water tub, on the plaza side
  atDoor, // 酉 home to cook
  [table.clone().add(V(1.68, 0, -2.49)), table, null], // 戌 dinner: standing between two stools on the far side
  [shoreEdge.clone().add(V(-0.8, 0, 0)), shoreEdge.clone().addScaledVector(shoreDir, 4), null], // 亥 lake
  [V(0.5, 0, 4.5), V(0.5, 0, -8), null], // 子 plaza
  atDoor, // 丑
];
let gmaArrived = false, gmaIdx = -1, gmaBusy = false;
function gmaGo(idx, instant) {
  const [p, look, anim] = ROUTE[idx];
  gma.setItem(null); gma.talkT = 0; gmaBusy = false;
  const arrive = (a) => { gmaArrived = true; a.anim = anim; a.look = look; if (anim === 'browse') a.mode = 'stand'; };
  gmaArrived = false;
  if (instant || !gma.g.visible) { gma.goTo(p, look, true, arrive); return; }
  gma.goTo(p, look, false, arrive);
  // pace by the real path length: an old lady's steady walk, never a rush
  let len = 0, q = gma.pos;
  for (const w of gma.path) { len += q.distanceTo(w); q = w; }
  gma.speed = THREE.MathUtils.clamp(len / 15, 1.5, 2.3);
}
// face the camera while speaking, back to her business after
const gmaFace = (p) => { gma.look = p ? p.clone() : camera.position.clone(); };

// ---- the little scenes: one shot, a few lines, the thing happens, back to the town ----
// a framed shot: target on the ground, camera at (az, polar) and dist
function shot(tg, az, polar, dist, dur = 1.8, h = 1.3) {
  const s0 = sph();
  // aim at the subject's middle (h up), not its feet: slide the ground target back along the view
  tg = tg.clone().add(V(-Math.sin(az), 0, -Math.cos(az)).multiplyScalar(h * Math.tan(polar)));
  dist *= Math.max(1, 1.05 / camera.aspect); // narrow screens step back
  const a1 = s0.az + Math.atan2(Math.sin(az - s0.az), Math.cos(az - s0.az));
  camTween = { from: controls.target.clone(), to: tg.clone().setY(0), a0: s0.az, a1, p0: s0.polar, p1: polar, d0: s0.d, d1: dist, t: 0, dur };
}
const tweens = [];
const backOut = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
function pop(obj, delay = 0, dur = 0.6, axis = 'xyz') { const s0 = obj.userData.s0 || (obj.userData.s0 = obj.scale.clone()); tweens.push({ obj, s0, t: -delay, dur, axis }); if (axis.includes('x')) obj.scale.x = 0.001; if (axis.includes('y')) obj.scale.y = 0.001; if (axis.includes('z')) obj.scale.z = 0.001; }
const shrink = (obj, axis) => { const s0 = obj.userData.s0 || (obj.userData.s0 = obj.scale.clone()); obj.scale.copy(s0); if (axis.includes('x')) obj.scale.x = 0.001; if (axis.includes('y')) obj.scale.y = 0.001; };
let myLotus = null;
const envelopes = [];
const toonRed = new THREE.MeshToonMaterial({ color: 0xd9302c }), toonGold = new THREE.MeshToonMaterial({ color: 0xf1b53c });
const COUPLET_EN = { 吉星高照: ['Smooth sailing, year after year', 'All as you wish, higher every step', 'A lucky star shines down'] };

// the greens on their pole, gripped in her right hand and kept upright whatever the arm does
let heldQing = null;
const qTmp = new THREE.Quaternion();
function holdQing(q) {
  if (heldQing) heldQing.parent?.remove(heldQing);
  heldQing = q;
  if (q) { q.position.set(0, -0.36, 0.02); gma.fig.arms[1].userData.elbow.add(q); }
}
function keepQingUp() {
  if (!heldQing) return;
  heldQing.parent.updateWorldMatrix(true, false); heldQing.parent.getWorldQuaternion(qTmp);
  heldQing.quaternion.copy(qTmp.invert()).multiply(gma.g.quaternion);
}
const potInHand = (kid) => { const t = makeMandarin(0.5); t.position.set(0, kid ? -0.3 : -0.45, 0.05); return t; };
const pick = (...pairs) => pairs[Math.floor(Math.random() * pairs.length)]; // each task line has a few ways of saying it
const SCENES = {
  couplet() {
    const c = L1.couplets, [left, right, top] = c.children;
    c.visible = true; shrink(right, 'y'); shrink(left, 'y'); shrink(top, 'x');
    const en = COUPLET_EN[L1.cp[2]];
    const read = (pl, k, i, lift) => says.say(() => pl.getWorldPosition(V()).add(V(0, lift, 0.3)), LANG.en ? en[i] : L1.cp[i], { who: who(k), note: true, key: k, dur: 4.2 });
    return [
      [0, () => shot(doorG.clone().add(V(1.0, 0, 1.2)), -0.22, 1.1, 20, 1.8, 1.9)],
      [1.5, () => { gmaFace(); gma.anim = 'point'; gsay(pick(['来，帮阿嬷贴春联', 'Come, help me hang the couplets'], ['红纸贴上门，才像过年', 'Red paper on the door: now it feels like New Year'], ['先贴春联，福气进门', 'Couplets first, so luck comes in'])); }],
      [3.2, () => { pop(right, 0, 0.8, 'y'); gmaFace(doorG); gma.anim = 'paste'; read(right, 'up', 0, 1.25); }],
      [5.0, () => { pop(left, 0, 0.8, 'y'); read(left, 'down', 1, 1.25); }],
      [6.8, () => { pop(top, 0, 0.7, 'x'); read(top, 'top', 2, 0.5); music.chime(); const p = top.getWorldPosition(V()); sparks.burst(p.x, p.y, p.z + 0.4, 0xffd060, 110, 4); game.done.couplet = true; }],
      [8.6, () => { gmaFace(); gma.anim = 'cheer'; gsay(pick(['一帆风顺，步步高升，好意头！', 'Smooth sailing and onward: a lucky start!'], ['贴得端端正正，真靓！', 'Nice and straight. Lovely!'], ['红彤彤的，过年咯！', "All red and bright: it's New Year!"])); }],
      [10.8, () => { gma.anim = null; gmaFace(doorG); }], // she stays a while, admiring them
      [11.4, null],
    ];
  },
  tree() {
    const s = mandStall0, mid = s.stand.clone().lerp(s.front, 0.5);
    const seller = vendors.find((v) => v.g.visible && v.pos.distanceTo(s.stand) < 1.5);
    const sellerHead = () => (seller ? seller.pos : s.stand).clone().add(V(0, 2.1, 0));
    // the seller steps round the counter to meet her, so the two talk face to face in front of the trees
    const lat = V(mDir.z, 0, -mDir.x).normalize();
    const meet = s.front.clone().addScaledVector(mDir.clone().normalize(), 0.7).addScaledVector(lat, 0.7); // facing her, in front of the trees
    const round = [s.stand.clone().addScaledVector(lat, 2.6), s.front.clone().addScaledVector(lat, 2.6), meet];
    const walk = (pts, done) => { seller.reset(); seller.path = pts.map((p) => p.clone()); seller.mode = 'go'; seller.speed = 3.0; seller.onArrive = done; };
    const front = Math.atan2(mDir.x, mDir.z) + 0.75; // through the gap between the two stalls across the lane
    return [
      [0, () => { shot(gma.pos.clone().lerp(meet, 0.5).addScaledVector(mDir.clone().normalize(), -0.6), front, 1.18, 14, 1.8, 1.1); gmaFace(s.stand);
        if (seller) walk(round, (x) => { x.look = gma.pos.clone(); }); }],
      [1.6, () => { gma.anim = 'point'; gsay(pick(['老板，这年桔怎么卖？', 'How much for the mandarin trees?'], ['老板，挑对靓年桔！', 'A good pair of mandarin trees, please!'], ['今年的桔子生得好呀', 'Fine mandarins this year!']), 1.8); }],
      [3.4, () => { gmaFace(seller ? seller.pos : s.stand); if (seller) seller.talkT = 2.8; says.say(sellerHead, L(pick(['这对果多叶绿，挂满了！', 'This pair: loaded with fruit!'], ['阿嬷好眼光，这对最旺！', 'Good eye! This pair is the luckiest'], ['早上刚从园里搬来的', 'Fresh from the orchard this morning'])), { who: who('seller'), key: 'seller', dur: 1.9 }); }],
      [5.4, () => { gma.anim = 'cheer'; gsay(pick(['就要这对，大吉大利呀！', 'This pair then. Great luck!'], ['好，就这对，金灿灿！', 'This pair: all gold!'], ['大吉大利，就它了！', 'Great luck: these ones!'])); music.chime(); sparks.burst(mid.x, 2.6, mid.z, 0xffa030, 80, 4); game.done.tree = true; }],
      [7.3, () => { gma.anim = null; gma.setItem(potInHand()); gsay(pick(['多谢老板，抬回家咯', 'Thank you! Off home with it'], ['老板新年发财！', 'Prosperity to you!'], ['好，搬回家去', 'Right, home we go']), 1.9);
        if (seller) { seller.talkT = 1.6; says.say(sellerHead, L(pick(['阿弟，帮阿嬷搬一盆！', 'Lad, carry one for her!'], ['阿弟，送阿嬷一程！', 'Lad, help her home!'], ['阿弟，另一盆你来搬', 'Lad, you take the other one'])), { who: who('seller'), key: 'seller', dur: 1.8 }); }
        // the lad lifts the second pot and comes round the counter with it
        lad.reset(); lad.setItem(potInHand(true)); lad.speed = 1.8;
        lad.path = [s.stand.clone().addScaledVector(lat, 2.6), s.front.clone().addScaledVector(lat, 2.6), meet.clone().addScaledVector(lat, 1.0)]; lad.mode = 'go';
        lad.onArrive = (x) => { x.look = gma.pos.clone(); }; }],
      // they carry them home together and set one down on each side of her door
      [8.7, () => { gmaBusy = true; gma.speed = 1.6; lad.speed = 1.6;
        const out = L1.group.localToWorld(L1.doorLocal.clone()).sub(doorG).setY(0).normalize();
        const trees = L1.doorTrees.map((t) => t.getWorldPosition(V()).setY(0));
        const mine = trees[0].distanceTo(atDoor[0]) <= trees[1].distanceTo(atDoor[0]) ? 0 : 1;
        let left = 2;
        const setDown = (a, i) => { a.setItem(null); game.placed[i] = true; L1.doorTrees[i].visible = true; pop(L1.doorTrees[i], 0, 0.7); music.chime();
          if (--left === 0) { gmaBusy = false; gma.goTo(atDoor[0], doorG, false, (x) => { x.look = doorG; }); gsay(pick(['一边一盆，大吉大利！', 'One on each side: great luck!'], ['门口两盆桔，吉上加吉！', 'Two by the door: double luck!'], ['摆好咯，金桔迎春！', 'There: gold to greet the spring!']), 2.2); } };
        // in through the courtyard gate, up to the door, and set it down beside the door
        const by = (i) => trees[i].clone().lerp(V(doorG.x, 0, trees[i].z), 0.5).addScaledVector(out, 0.75);
        gma.goTo(by(mine), trees[mine], false, (x) => setDown(x, mine));
        lad.goTo(by(1 - mine), trees[1 - mine], false, (x) => { setDown(x, 1 - mine);
          lad.talkT = 1.6; says.say(() => lad.pos.clone().add(V(0, 1.55, 0)), L(pick(['阿嬷新年好！', 'Happy New Year, Grandma!'], ['阿嬷，摆好咯！', 'All set, Grandma!'], ['阿嬷，恭喜发财！', 'Prosperity, Grandma!'])), { amb: true, key: lad, dur: 1.6 });
          setTimeout(() => lad.goTo(s.front.clone().addScaledVector(lat, 2.6), null, false, (y) => { y.path = [s.stand.clone().addScaledVector(lat, 2.6), ladSpot.clone()]; y.mode = 'go'; y.onArrive = (z) => { z.look = s.front.clone(); }; }), 1600); });
        if (seller) walk([round[1], round[0], s.stand], (x) => { x.look = s.front; x.anim = 'vend'; }); }],
      [9.3, null],
    ];
  },
  incense() {
    const o = altar;
    return [
      [0, () => shot(o.clone().add(V(0.4, 0, 1.6)), -0.3, 0.9, 19)],
      [1.5, () => { gmaFace(); gsay(pick(['一炷清香，敬祖公', 'Incense for the ancestors'], ['点支香，敬敬老祖宗', 'A stick of incense for those before us'], ['祖公祖嬷，过年咯', "Ancestors, it's New Year"])); }],
      [3.2, () => { gmaFace(o); gma.anim = 'bow'; music.chime(); game.done.incense = true;
        for (let k = 0; k < 14; k++) setTimeout(() => smoke.emit(town.hall.incense, { size: 0.45, rise: 1.0, life: 5, opacity: 0.45, spread: 0.15, grow: 2.2 }), k * 160);
        sparks.burst(o.x, 1.8, o.z, 0xffc860, 50, 2.5); }],
      [5.2, () => { gsay(pick(['保佑全家平安，大细健康', 'Keep us safe and well, young and old'], ['保佑孩子读书好，出门平安', 'Keep the children bright and safe'], ['保佑来年顺顺利利', 'Bless the year ahead'])); }],
      [8.0, () => { gma.anim = null; }],
      [8.2, null],
    ];
  },
  lion() {
    // she holds up the 青 (greens with a red envelope) on a pole; the lion comes by and takes it
    const P = gma.pos.clone(), q = lionNear.p, arrive = 4.4;
    const toward = q.clone().sub(P).normalize();
    const qing = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 5), new THREE.MeshToonMaterial({ color: 0x8a6a3a })); pole.position.y = 0.35; qing.add(pole);
    const leaf = new THREE.MeshToonMaterial({ color: 0x5aa83c });
    for (const [x, y, r] of [[0, 1.15, 0.2], [0.12, 1.05, 0.15], [-0.12, 1.06, 0.15]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), leaf); m.position.set(x, y, 0); m.scale.y = 0.8; qing.add(m); }
    const env = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.03), toonRed); env.position.set(0, 0.86, 0.05); qing.add(env);
    return [
      [0, () => { parade.s = Math.max(parade.s, lionNear.s - 6 - parade.speed * arrive); // the lion is a few seconds up the road
        shot(P.clone().lerp(q, 0.5), 0.75, 1.1, 10, 1.8, 1.4); /* from her side of the road: she's in front, the lion passes behind, clear of the rabbit lanterns */ gmaFace(); holdQing(qing); gma.anim = 'point'; }],
      [1.5, () => { gsay(pick(['醒狮来咯，挂个青给它采！', 'Here comes the lion: hold up the greens!'], ['锣鼓响咯，狮子来啦！', "Hear the drums? The lion's coming!"], ['青挂高高，等狮子来采', 'Up high, for the lion to take']), 2.4); }],
      [3.0, () => { gma.speed = 1.3; gma.goTo(P.clone().addScaledVector(toward, 1.0), q, false, (x) => (x.anim = 'point')); }],
      [arrive, () => { holdQing(null); gma.anim = null; const h = parade.lion.head.getWorldPosition(V());
        sparks.burst(h.x, h.y + 0.4, h.z, 0xffd060, 90, 3.5); sparks.burst(h.x, h.y + 0.4, h.z, 0xff4a4a, 40, 2.5); music.chime(); game.done.lion = true;
        says.say(() => parade.lionPos.clone().add(V(0, 3.2, 0)), L(pick(['采青啦！', 'Greens taken!'], ['好！采到咯！', 'Bravo! Got it!'], ['醒狮采青咯！', 'The lion took them!'])), { amb: true, dur: 1.8 }); }],
      [5.8, () => { gmaFace(); gma.anim = 'cheer'; gsay(pick(['狮子采青，年年好彩头！', 'The lion took the greens: luck all year!'], ['好彩头，生意兴隆！', 'Good luck and good business!'], ['狮子一来，晦气都走咯！', "The lion's here: bad luck's gone!"])); }],
      [8.2, () => { gma.anim = null; gma.look = q.clone(); }],
      [8.6, null],
    ];
  },
  bath() {
    const c = tubC;
    const kid = crowd.filter((a) => a.kid && a.g.visible && a.pos.distanceTo(c) < 3.5).sort((a, b) => a.pos.distanceTo(gma.pos) - b.pos.distanceTo(gma.pos))[0];
    if (kid) { kid.clothesDelay = 99; kid.clothesT = 0; kid.fig.bodyMat.color.copy(kid.oldColor); } // still in old clothes till the wash
    const kidHead = () => kid.pos.clone().add(V(0, 1.55, 0));
    return [
      [0, () => shot(c.clone().lerp(gma.pos, 0.4), 0.9, 0.98, 14, 1.8, 1.0)], // from the plaza side, beside her, tub in view
      [1.4, () => { gmaFace(); gsay(pick(['来，洗橘子水，去旧迎新', 'Come, a mandarin wash: out with the old'], ['橘子水洗一洗，百病消', 'A mandarin wash keeps illness away'], ['来，洗洗手，洗洗面', 'Come, wash your hands and face']), 1.6); }],
      [3.0, () => { gmaFace(kid ? kid.pos : c); gma.anim = 'give'; music.chime();
        for (let k = 0; k < 4; k++) setTimeout(() => { sparks.burst(c.x, 0.9, c.z, 0xcfeeff, 45, 2.6); sparks.burst(c.x, 0.9, c.z, 0xffa030, 14, 2.2); }, k * 260);
        if (kid) { kid.talkT = 2.6; kid.anim = 'cheer'; says.say(kidHead, L(pick(['好香，橘子味！', 'Smells like mandarins!'], ['好凉，好香！', 'Cool and fragrant!'], ['阿嬷，水里有橘子叶！', "Grandma, there are leaves in it!"])), { who: who('kid'), key: 'kid', dur: 2.2 }); } }],
      [5.2, () => { if (kid) { kid.clothesT = 1; kid.clothesDelay = 0; kid.fig.bodyMat.color.copy(kid.newColor); pop(kid.g, 0, 0.6); const p = kid.pos; sparks.burst(p.x, 1.2, p.z, 0xffd060, 50, 2.4); }
        gma.anim = 'cheer'; gsay(pick(['洗干净，换新衫，大吉大利！', 'All clean, new clothes: great luck!'], ['新衫新鞋，新年新气象', 'New clothes for a new year'], ['洗得香喷喷，换新衫咯', 'Fresh and sweet: now new clothes'])); game.done.bath = true; }],
      [7.6, () => { gma.anim = null; if (kid) kid.anim = null; gmaFace(c); }],
      [8.0, null],
    ];
  },
  hongbao() {
    const c = table;
    const kid = family.find((a) => a.kid && a.g.visible);
    return [
      [0, () => shot(c.clone().add(V(0.6, 0, 0.8)), -0.4, 1.05, 20)],
      [1.5, () => { gmaFace(); gma.anim = 'give'; gsay(pick(['来来来，压岁钱！', 'Come, come: red envelopes!'], ['排好队，一人一封', 'Line up: one each!'], ['红包来咯，人人有份', 'Red envelopes for everyone!']), 2.1); }],
      [2.6, () => { music.chime(); game.done.hongbao = true;
        family.filter((a) => a.g.visible).slice(0, 6).forEach((a, i) => {
          const e = new THREE.Group();
          e.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.44, 0.05), toonRed));
          const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.06), toonGold); f.rotation.z = Math.PI / 4; e.add(f);
          e.position.copy(a.pos).add(V(0, 1.6, 0)); e.visible = false; scene.add(e); envelopes.push({ e, t: -i * 0.18, y0: e.position.y });
        }); }],
      [3.8, () => { if (kid) { kid.talkT = 2.8; says.say(() => kid.pos.clone().add(V(0, 1.55, 0)), L(pick(['阿嬷新年好，恭喜发财！', 'Happy New Year, Grandma!'], ['多谢阿嬷！身体健康！', 'Thank you, Grandma! Stay well!'], ['阿嬷长命百岁！', 'Long life, Grandma!'])), { who: who('kid'), key: 'kid' }); } }],
      [5.6, () => { gma.anim = 'cheer'; gsay(pick(['快高长大，读书聪明', 'Grow tall, study well'], ['乖，平平安安', 'Good kids. Stay safe'], ['压岁钱压岁，岁岁平安', 'Red envelopes for a safe year'])); }],
      [7.8, () => { gma.anim = null; gmaFace(c); }],
      [8.2, null],
    ];
  },
  lotus() {
    const out = shoreEdge.clone().addScaledVector(shoreDir, 4);
    return [
      [0, () => shot(shoreEdge.clone().addScaledVector(shoreDir, 2.5), Math.atan2(shoreDir.x, shoreDir.z) - 0.25, 1.14, 19)],
      [1.5, () => { gmaFace(); gsay(['放盏莲花灯，许个愿', 'Float a lotus lamp, make a wish']); }],
      [3.0, () => {
        if (!myLotus) { const g = makeLotusLantern(); g.scale.setScalar(0.55); scene.add(g); myLotus = { g, r: shoreR }; }
        myLotus.r = shoreR - 0.6; myLotus.g.visible = true; pop(myLotus.g, 0, 0.8); music.chime(); game.done.lotus = true;
        gmaFace(out); gma.anim = 'wish'; }],
      [4.6, () => { gsay(['愿全家平平安安，年年有余', 'May we all be safe, with plenty every year']); }],
      [7.8, () => { gma.anim = null; }],
      [8.0, null],
    ];
  },
  fire() {
    const p = ROUTE[10][0];
    const hues = [0xffd060, 0xff4a6a, 0xff9a3a, 0xffffff, 0xff7ad0, 0x5ad0ff, 0x8aff8a];
    const hue = () => hues[Math.floor(Math.random() * hues.length)];
    return [
      [0, () => shot(p.clone().add(V(0, 0, -1)), -0.3, 1.12, 15, 1.6, 1.4)],
      [1.3, () => { gmaFace(); gma.anim = 'point'; gsay(pick(['子时到啦，放烟花！', 'Midnight! Light the fireworks!'], ['十二点咯，点烟花！', 'Midnight: light it up!'], ['新年到，放烟花咯！', 'The New Year is here: fireworks!'])); }],
      [2.6, () => { gma.anim = null; gmaFace(V(1, 9.5, -4));
        [0xffd060, 0xff4a6a, 0xff9a3a].forEach((c, i) => setTimeout(() => sparks.rocket(-1.5 + i * 1.5, -3, 14 + i, c), i * 250));
        // pull right back: the whole town, the sky over it filling up
        shot(V(2, 0, -4), -0.2, 1.2, 92, 3.2, 11); game.done.fire = true; }],
      [3.4, () => {
        for (let k = 0; k < 40; k++) setTimeout(() => sparks.rocket(-30 + Math.random() * 60, -32 + Math.random() * 40, 16 + Math.random() * 12, hue()), k * 85);
        // the big one: a ring of blooms right across the sky at once
        setTimeout(() => { for (let k = 0; k < 9; k++) sparks.burst(-28 + k * 7, 23 + (k % 2) * 4, -12 + (k % 3) * 3, hue(), 240, 11); sparks.burst(2, 30, -10, 0xffd060, 420, 15); }, 3700);
        game.shotT = 4.0; game.endT = 7.5; }],
      [5.6, () => { gma.anim = 'cheer'; gsay(pick(['新年快乐！', 'Happy New Year!'], ['新年快乐，万事如意！', 'Happy New Year! May all go well!'], ['过年咯！', "It's the New Year!"]));
        crowd.filter((a) => a !== gma && a.g.visible && a.pos.distanceTo(p) < 9).slice(0, 3).forEach((a, i) => setTimeout(() => talkPerson(a), 300 + i * 450)); }],
      [9.6, null],
    ];
  },
};
let playing = null;
function startScene(tk) {
  says.clear();
  playing = { tk, idx: state.idx, t: 0, steps: SCENES[tk.id](), i: 0 };
}
function endScene(back) {
  if (!back) holdQing(null);
  playing = null;
  if (!back) { // the hour moved on mid-scene: put things back as they were
    tweens.length = 0;
    [...L1.couplets.children, ...L1.doorTrees].forEach((o) => o.userData.s0 && o.scale.copy(o.userData.s0));
  }
  if (back) follow(state.idx);
}
// small chatter that pops up on its own, so the town feels busy
let ambT = 2;
function ambient(dt, r) {
  ambT -= dt;
  if (ambT > 0) return;
  ambT = 1.4 + Math.random() * 1.8;
  if (playing || intro.on || says.ambCount() >= 3) return;
  const onScreen = (p) => { const q = tmpV.copy(p).project(camera); return q.z < 1 && Math.abs(q.x) < 0.85 && q.y > -0.7 && q.y < 0.8; };
  const open = town.stalls.filter((s) => stallOpen() && onScreen(s.stand));
  if (open.length && Math.random() < 0.4) {
    const s = open[Math.floor(Math.random() * open.length)];
    return says.say(() => s.stand.clone().add(V(0, 2.3, 0)), L(callLine(s.kind)), { amb: true, key: s, dur: 2.2 });
  }
  const ppl = crowd.filter((a) => a !== gma && a.g.visible && onScreen(a.pos));
  if (!ppl.length) return;
  const a = ppl[Math.floor(Math.random() * ppl.length)];
  says.say(() => a.pos.clone().add(V(0, a.kid ? 1.5 : 2.0, 0)), L(ambLine(state.idx)), { amb: true, key: a, dur: 2.2 });
}

let gameT = 0;
const proj = V();
function gameFrame(dt) {
  gameT += dt;
  // tag: wait a few seconds into the shichen, then show it over its spot
  const tk0 = TASKS[state.idx], lionOk = () => parade.active && parade.s + 6 < lionNear.s - parade.speed * 4.4 - 1;
  if (tk0 && tk0.id === 'lion' && hintState === 'show' && !lionOk()) { hintState = 'off'; hintEl.className = ''; }
  if (hintState === 'wait' && !intro.on && !howtoOn && !state.jump && !playing && (!tk0 || tk0.id !== 'lion' || lionOk())) { hintT += dt; if (hintT > SHOW_AFTER && gmaArrived) { hintState = 'show'; hintEl.className = 'show'; hintLeft = HINT_DUR; renderHint(); } }
  if (hintState === 'show' && !coach && !playing && !state.jump) {
    hintLeft -= dt; hintEl.classList.toggle('low', hintLeft < HINT_DUR * 0.3);
    if (hintLeft <= 0) { const tk = TASKS[state.idx]; if (tk) game.skipped[tk.id] = true; hintState = 'off'; hintEl.className = ''; }
  }
  barEl.style.transform = `scaleX(${Math.max(0, hintLeft / HINT_DUR)})`;
  document.body.classList.toggle('tasking', hintState === 'show');
  // the tag sits small at the bottom of the screen; tapping it takes the camera there
  const r = renderer.domElement.getBoundingClientRect();
  // a little scene in progress
  if (playing) {
    if (state.idx !== playing.idx) endScene(false);
    else {
      playing.t += dt;
      while (playing && playing.i < playing.steps.length && playing.steps[playing.i][0] <= playing.t) {
        const fn = playing.steps[playing.i++][1];
        if (fn) fn(); else endScene(true);
      }
    }
  }
  coachFrame(r); keepQingUp();
  ambient(dt, r);
  says.update(dt, camera, r, intro.on);
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i]; w.t += dt; if (w.t < 0) continue;
    const k = Math.min(1, w.t / w.dur), e = backOut(k);
    if (w.axis.includes('x')) w.obj.scale.x = w.s0.x * e;
    if (w.axis.includes('y')) w.obj.scale.y = w.s0.y * e;
    if (w.axis.includes('z')) w.obj.scale.z = w.s0.z * e;
    if (k >= 1) { w.obj.scale.copy(w.s0); tweens.splice(i, 1); }
  }
  for (let i = envelopes.length - 1; i >= 0; i--) {
    const v = envelopes[i]; v.t += dt; if (v.t < 0) continue;
    v.e.visible = true;
    v.e.position.y = v.y0 + Math.min(1, v.t * 1.6) * 0.8 + Math.max(0, v.t - 1.4) * 0.6; v.e.rotation.y = v.t * 4;
    v.e.scale.setScalar(Math.min(1, v.t * 4) * (v.t > 2.6 ? Math.max(0, 1 - (v.t - 2.6) * 3) : 1));
    if (v.t > 3) { scene.remove(v.e); envelopes.splice(i, 1); }
  }
  if (myLotus && myLotus.g.visible) {
    myLotus.r = Math.min(shoreR + 18, myLotus.r + dt * 0.5);
    myLotus.g.position.set(DISC.x + Math.cos(shoreA) * myLotus.r, -2.55 + Math.sin(gameT * 1.4) * 0.05, DISC.z + Math.sin(shoreA) * myLotus.r);
    myLotus.g.rotation.y = gameT * 0.1;
  }
  if (game.shotT > 0) { game.shotT -= dt; if (game.shotT <= 0) game.wantShot = true; }
  if (game.endT > 0 && state.idx === 10) { game.endT -= dt; if (game.endT <= 0) { game.endT = -1; if (game.shot) showPostcard(); } }
}

// how to play, once the fly-in ends
const howtoEl = document.getElementById('howto');
let howtoOn = false;
const HOWTO = {
  zh: ['怎么玩', [['帮', '跟着阿嬷过一天。她身边冒出小标签时，点一下就去帮她'], ['点', '点街上的人和东西，听听他们说什么'], ['时', '一个时辰 30 秒，左下角的钟会走；也能点「十二时辰」跳着看'], ['看', '拖动转视角，滚轮或双指缩放']], '开始过年'],
  en: ['How to play', [['帮', 'Spend the day with Grandma. When a little tag pops up by her, tap it to help'], ['点', 'Tap people and things to hear what they say'], ['时', 'Each hour lasts 30s (the dial bottom left moves); or jump around with the hours'], ['看', 'Drag to look around; scroll or pinch to zoom']], "Let's go"],
};
function showHowto() {
  const [t, items, go] = HOWTO[LANG.en ? 'en' : 'zh'];
  howtoEl.querySelector('h3').textContent = t;
  howtoEl.querySelector('ul').innerHTML = items.map(([ic, tx]) => `<li><i>${ic}</i><span>${tx}</span></li>`).join('');
  howtoEl.querySelector('button').textContent = go;
  howtoOn = true; howtoEl.classList.add('show');
  state.auto = false; syncAuto();
}
howtoEl.querySelector('button').onclick = () => { howtoOn = false; howtoEl.classList.remove('show'); state.auto = true; syncAuto(); };

// the first-time guide: three small steps, one at a time
const coachEl = document.getElementById('coach'), ringEl = coachEl.querySelector('.ring'), bubEl = coachEl.querySelector('.bub');
let coach = 0, coachShown = '';
const COACH = {
  zh: [['随便点一个路人，听听他在说什么', ''], ['这是时辰钟，一个时辰 30 秒，指针会自己走。平时点它能跳到别的时辰，引导里先不能调', '知道了'], ['这是阿嬷要做的事。点一下，镜头就带你过去帮她', '']],
  en: [['Tap anyone on the street to hear what they say', ''], ['This is the hour dial: each hour lasts 30s and the hand moves by itself. Tap it to jump to another hour (not during the guide)', 'Got it'], ["This is what Grandma's up to. Tap it and the camera takes you there to help", '']],
};
function coachGo(n) {
  coach = n; howtoOn = n === 1 || n === 2; coachShown = '';
  coachEl.className = n ? `show s${n}` : ''; document.body.classList.toggle('coaching', !!n);
  if (n) { state.auto = false; syncAuto(); }
  if (n === 3) { hintState = 'show'; hintEl.className = 'show'; hintLeft = HINT_DUR; renderHint(); }
}
function coachTapped() { if (coach === 1) setTimeout(() => coach === 1 && coachGo(2), 1600); }
bubEl.querySelector('button').onclick = (e) => { e.stopPropagation(); if (coach === 2) coachGo(3); };
function coachFrame(r) {
  if (!coach) return;
  const key = coach + (LANG.en ? 'en' : 'zh');
  if (coachShown !== key) {
    coachShown = key;
    const [tx, btn] = COACH[LANG.en ? 'en' : 'zh'][coach - 1];
    bubEl.querySelector('.n').textContent = `${coach} / 3`; bubEl.querySelector('p').textContent = tx;
    const b = bubEl.querySelector('button'); b.textContent = btn; b.style.display = btn ? '' : 'none';
  }
  // 1: a small tip up top over the whole town; 2: the dial; 3: Grandma's task at the bottom
  let x = innerWidth / 2, y = 0;
  const b = (coach === 2 ? nowBtn : hintEl.querySelector('.tag')).getBoundingClientRect();
  if (coach !== 1) { x = b.left + b.width / 2; y = b.top + b.height / 2; }
  ringEl.style.left = `${x}px`; ringEl.style.top = `${y}px`;
  if (coach === 3) { ringEl.style.width = `${b.width + 16}px`; ringEl.style.height = `${b.height + 16}px`; ringEl.style.margin = `${-(b.height + 16) / 2}px 0 0 ${-(b.width + 16) / 2}px`; }
  else ringEl.style.width = ringEl.style.height = ringEl.style.margin = '';
  const w = bubEl.offsetWidth, h = bubEl.offsetHeight;
  const bx = THREE.MathUtils.clamp(x - w / 2, 12, innerWidth - w - 12);
  const by = coach === 1 ? 74 : THREE.MathUtils.clamp(y - 40 - h, 12, innerHeight - h - 12);
  bubEl.style.left = `${bx}px`; bubEl.style.top = `${by}px`;
}

// the postcard, after your firework at midnight
const pcEl = document.getElementById('postcard');
function showPostcard() {
  const T = gt();
  pcEl.querySelector('img').src = game.shot;
  pcEl.querySelector('h3').textContent = T.pcTitle;
  pcEl.querySelector('.sub').textContent = T.pcSub;
  pcEl.querySelector('ul').innerHTML = ORDER.map((id) => `<li class="${game.done[id] ? 'ok' : ''}"><i>${TASKS[Object.keys(TASKS).find((k) => TASKS[k].id === id)].ic}</i>${T[id][2]}</li>`).join('');
  pcEl.querySelector('.save').textContent = T.save; pcEl.querySelector('.again').textContent = T.again; pcEl.querySelector('.close').textContent = T.close;
  pcEl.classList.add('show');
  state.auto = false; syncAuto();
}
pcEl.querySelector('.close').onclick = () => { pcEl.classList.remove('show'); state.auto = true; syncAuto(); };
pcEl.querySelector('.again').onclick = () => {
  pcEl.classList.remove('show');
  game.done = {}; game.placed = [false, false];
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
  g.font = LANG.en ? 'italic 500 64px "Cormorant Garamond", serif' : '72px "Ma Shan Zheng", serif'; g.fillText(T.pcTitle, 210, 900);
  g.font = '30px "Noto Serif SC", serif'; g.fillStyle = 'rgba(43,36,34,.7)'; g.fillText(T.pcSub, 212, 960);
  ORDER.forEach((id, i) => {
    const x = 90 + (i % 3) * 360, y = 1090 + Math.floor(i / 3) * 110, ok = game.done[id];
    g.fillStyle = ok ? '#d63a2f' : 'rgba(43,36,34,.18)'; g.beginPath(); g.arc(x + 30, y, 30, 0, 7); g.fill();
    g.fillStyle = ok ? '#fbeee0' : 'rgba(43,36,34,.45)'; g.font = '36px "Ma Shan Zheng", serif'; g.textAlign = 'center';
    g.fillText(TASKS[Object.keys(TASKS).find((k) => TASKS[k].id === id)].ic, x + 30, y + 2);
    g.textAlign = 'left'; g.font = '32px "Noto Serif SC", serif'; g.fillStyle = ok ? '#2b2422' : 'rgba(43,36,34,.4)'; g.fillText(T[id][2], x + 76, y + 2);
  });
  g.font = '26px "Noto Serif SC", serif'; g.fillStyle = 'rgba(43,36,34,.5)'; g.textAlign = 'right'; g.fillText(LANG.en ? 'Chuxi Town' : '除夕小镇', 1130, 1440);
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = LANG.en ? 'my-new-years-eve.png' : '我的除夕.png'; a.click();
};
game.ready = true;
if (state.idx >= 0) gameEnter(state.idx);

setLang(LANG.en, false);
frame();
window.__town = { amb, ambLevels, music, navNodes, WALLS, coachGo, coachInfo: () => coach, lad, hintInfo: () => ({ hintState, hintT, playT: playing && playing.t, howtoOn }), startScene, showHowto, TASKS, vendors, mandStall0, gma, gmaInfo: () => ({ pos: gma.pos, mode: gma.mode, path: gma.path.length, arrived: gmaArrived, vis: gma.g.visible }), game, state, jumpTo, agents, town, camera, controls, intro, focus, fest, runners, parade };

// ---------- the trailer (?film): five shots, dawn to midnight, ~10 seconds ----------
// Rendered offline: the capture script calls __film.cut(i) then __film.step(t) once per frame and screenshots.
if (FILM) {
  document.body.classList.add('film');
  state.auto = false; syncAuto();
  const ov = document.createElement('div'); ov.id = 'film';
  ov.innerHTML = '<div class="big"><h1></h1><p></p></div><div class="cap"><b></b><span></span></div><div class="url"></div>';
  document.body.appendChild(ov);
  const $ = (q) => ov.querySelector(q);
  const ease = (x) => x * x * (3 - 2 * x), C = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
  const fade = (t, a, b, k = 0.35) => C(Math.min((t - a) / k, (b - t) / k), 0, 1); // in at a, out at b
  const setHour = (dp) => { state.dayPos = dp; };
  const cap = (t, zh, en, a, b) => { $('.cap b').textContent = zh; $('.cap span').textContent = en; $('.cap').style.opacity = fade(t, a, b); $('.cap').style.transform = `translateY(${(1 - fade(t, a, b)) * 8}px)`; };
  const big = (t, h, p, a, b) => { $('.big h1').textContent = h; $('.big p').textContent = p; const o = fade(t, a, b, 0.5); $('.big').style.opacity = o; $('.big').style.letterSpacing = `${(1 - o) * 0.2}em`; };
  const clear = () => { $('.cap').style.opacity = 0; $('.big').style.opacity = 0; $('.url').style.opacity = 0; };
  const lionAt = (s) => parade.at(s);
  const SHOTS = [ // 8 seconds: wide, wide, close, wide, wide
    { // dawn: down out of the sky over the mountains and the waking town
      dur: 1.9, idx: 1, pre: 5,
      at(t) { const u = ease(t / this.dur); setHour(1.15 + 0.3 * u);
        film.cam = () => placeCam(V(0, 0, lerp(-10, -5, u)), HOME.az + lerp(0.45, 0.22, u), lerp(1.0, 1.14, u), lerp(230, 140, u));
        clear(); big(t, '除夕小镇', '一个潮汕小镇的除夕', 0.15, 1.8); },
    },
    { // the flower market from above: the whole street of stalls, people coming and going
      dur: 1.4, idx: 3, pre: 8,
      at(t) { const u = ease(t / this.dur); setHour(3.35 + 0.04 * u);
        film.cam = () => placeCam(V(lerp(0, -7, u), 0.8, 12.5), lerp(0.42, 0.3, u), lerp(0.98, 1.02, u), lerp(30, 26, u)); /* from the meadow side: stalls in front, the hall and houses behind */
        clear(); cap(t, '巳时 · 花街', 'The flower market', 0.12, 1.3); },
    },
    { // the lion comes across the plaza, drums going: the one close shot
      dur: 1.3, idx: 5, pre: 1.5,
      setup() { parade.s = 9.5; parade.t = 3; },
      at(t) { setHour(5.35);
        film.cam = () => { const p = parade.lionPos; placeCam(V(p.x * 0.8 + 0.2, 1.1, p.z + 0.2), 0.12 - t * 0.08, 0.98 + t * 0.02, 10 - t * 0.9); };
        clear(); cap(t, '未时 · 醒狮', 'The lion dance', 0.12, 1.2); },
    },
    { // dusk over the west of town: lanterns coming on, the reunion dinner in its courtyard
      dur: 1.6, idx: 8, pre: 4,
      at(t) { const u = ease(t / this.dur); setHour(7.75 + 0.7 * u);
        film.cam = () => placeCam(V(-21.5, 0.5, -9), lerp(-0.45, -0.1, u), lerp(0.98, 1.04, u), lerp(48, 38, u));
        clear(); cap(t, '戌时 · 围炉', 'The reunion dinner', 0.15, 1.5); },
    },
    { // midnight: the whole town under fireworks, and the title (the sky is already going at the cut)
      dur: 1.8, idx: 10, pre: 1.5,
      setup() { this.fired = 0; this.k = 0; },
      at(t) { setHour(10.15 + 0.03 * t);
        const hues = [0xffd060, 0xff4a6a, 0xff9a3a, 0xffffff, 0xff7ad0, 0x5ad0ff];
        if (t === 0 && ++this.k > 12 && this.k % 3 === 0) sparks.rocket(-30 + Math.random() * 60, -30 + Math.random() * 36, 17 + Math.random() * 12, hues[this.k % hues.length]);
        while (this.fired < 24 && this.fired * 0.03 <= t) { sparks.rocket(-30 + Math.random() * 60, -30 + Math.random() * 36, 17 + Math.random() * 12, hues[this.fired % hues.length]); this.fired++; }
        if (!this.ring && t > 0.55) { this.ring = true; for (let k = 0; k < 8; k++) sparks.burst(-26 + k * 7.4, 22 + (k % 2) * 4, -12 + (k % 3) * 3, hues[k % hues.length], 240, 11); sparks.burst(2, 29, -10, 0xffd060, 380, 14); }
        film.cam = () => placeCam(V(2, 9, -4), HOME.az + 0.28 - t * 0.05, lerp(1.24, 1.2, t / 2), lerp(100, 90, t / 2));
        clear(); big(t, '除夕小镇', '帮阿嬷，过个年', 0.3, 9);
        $('.url').textContent = 'belendali.github.io/chuxi-town'; $('.url').style.opacity = fade(t, 0.6, 9, 0.4); },
    },
  ];
  let cur = null;
  window.__film = {
    shots: SHOTS.map((x) => x.dur),
    cut(i) { // set the hour behind the cut, let the town run a few seconds, then hold
      cur = SHOTS[i]; cur.ring = false; says.clear(); clouds.group.visible = i !== 0; /* the aerial flies through the cloud ring */ scene.traverse((o) => { if (o.userData.rabbit) o.visible = i !== 2; }); /* the lion heads straight at one */
      applyShichen(cur.idx, true); setHour(cur.idx + 0.5);
      if (cur.setup) cur.setup();
      filmSkipRender = true; for (let k = 0; k < cur.pre * 30; k++) { cur.at(0); frame(); } filmSkipRender = false;
      if (cur.setup) cur.setup();
    },
    step(t) { cur.at(t); frame(); },
  };
}
