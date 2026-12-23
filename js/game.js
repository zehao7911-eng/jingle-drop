import * as THREE from '../vendor/three.module.min.js';
import { FestiveAudio } from './audio.js';
import {
  createSkyDome,
  createSleighRig,
  createGiftMesh,
  createCottage,
  createFloatingBell,
  createGrandTree,
  createPineTree,
  createCandyLamp,
  createSnowman,
  createAimVisualizer
} from './models.js';

// ---------------------------------------------------------------------------
// Constants & Tuning
// ---------------------------------------------------------------------------
const RUN_DURATION = 45.0;
const ACT2_TIME = 14.0;
const ACT3_TIME = 33.0;
const GRAVITY = 34.0;
const THROW_COOLDOWN = 0.19;
const FEVER_THRESHOLD = 5;
const FEVER_DURATION = 6.5;
const PLAZA_CENTER = new THREE.Vector3(0, 0, -248);
const ORBIT_RADIUS = 25.5;
const BEST_SCORE_KEY = 'jingle_drop_best_score_v1';

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const scoreEl = document.getElementById('score-value');
const giftsEl = document.getElementById('gifts-value');
const comboBadge = document.getElementById('combo-badge');
const comboValueEl = document.getElementById('combo-value');
const phaseBanner = document.getElementById('phase-banner');
const timerFill = document.getElementById('timer-fill');
const timerText = document.getElementById('timer-text');
const feverShell = document.getElementById('fever-shell');
const feverFill = document.getElementById('fever-fill');
const feverBanner = document.getElementById('fever-banner');
const muteBtn = document.getElementById('mute-btn');
const muteIcon = document.getElementById('mute-icon');
const muteText = document.getElementById('mute-text');
const popupLayer = document.getElementById('popup-layer');
const onboardingHint = document.getElementById('onboarding-hint');
const actToast = document.getElementById('act-toast');
const actToastTitle = document.getElementById('act-toast-title');
const actToastSub = document.getElementById('act-toast-sub');

const resultOverlay = document.getElementById('result-overlay');
const resultStars = document.getElementById('result-stars');
const resultRank = document.getElementById('result-rank');
const resultSubtitle = document.getElementById('result-subtitle');
const resultScore = document.getElementById('result-score');
const newBestTag = document.getElementById('new-best-tag');
const statDelivered = document.getElementById('stat-delivered');
const statHouses = document.getElementById('stat-houses');
const statCombo = document.getElementById('stat-combo');
const statAccuracy = document.getElementById('stat-accuracy');
const resultBest = document.getElementById('result-best');
const replayBtn = document.getElementById('replay-btn');

// ---------------------------------------------------------------------------
// Three.js Renderer, Scene & Lighting
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x10203d, 0.0082);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.5,
  600
);

// Lights
const hemiLight = new THREE.HemisphereLight(0x8bb8ff, 0x263554, 1.05);
scene.add(hemiLight);

const moonDirLight = new THREE.DirectionalLight(0xddeeff, 1.35);
moonDirLight.position.set(28, 52, 24);
moonDirLight.castShadow = true;
moonDirLight.shadow.mapSize.set(1024, 1024);
moonDirLight.shadow.camera.near = 10;
moonDirLight.shadow.camera.far = 150;
moonDirLight.shadow.camera.left = -40;
moonDirLight.shadow.camera.right = 40;
moonDirLight.shadow.camera.top = 40;
moonDirLight.shadow.camera.bottom = -40;
moonDirLight.shadow.bias = -0.0005;
scene.add(moonDirLight);
scene.add(moonDirLight.target);

// Sky & Aurora Dome
const sky = createSkyDome();
scene.add(sky.group);

// Audio
const audio = new FestiveAudio();

// ---------------------------------------------------------------------------
// Static Snowy Terrain & Festive Road
// ---------------------------------------------------------------------------
function buildTerrain() {
  const terrainGroup = new THREE.Group();

  // Wide rolling snowy ground
  const groundGeo = new THREE.PlaneGeometry(240, 420, 40, 60);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const gx = pos.getX(i);
    const gy = pos.getY(i); // maps to -Z after rotateX
    const absX = Math.abs(gx);
    // Keep road & cottage strips flat, gently rise into snowy alpine hills on outer sides
    let elev = 0;
    if (absX > 18) {
      const hillFactor = Math.min((absX - 18) / 36, 1.5);
      elev = hillFactor * hillFactor * 7.5 + Math.sin(gy * 0.06 + gx * 0.08) * 1.4;
    } else {
      elev = Math.sin(gx * 0.25) * 0.08;
    }
    // Flatten around Grand Plaza
    const worldZ = -130 - gy;
    const distPlaza = Math.hypot(gx, worldZ - PLAZA_CENTER.z);
    if (distPlaza < 28) {
      elev *= Math.max(0, (distPlaza - 18) / 10);
    }
    pos.setZ(i, elev);
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xdce8fa,
    roughness: 0.88,
    metalness: 0.02
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -130);
  ground.receiveShadow = true;
  terrainGroup.add(ground);

  // Procedural Cobblestone & Snow-Trimmed Road Texture
  function makeCobbleTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4e5d78';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle cobblestone masonry grid
    for (let row = 0; row < 16; row++) {
      const y = row * 16;
      const offset = (row % 2) * 16;
      for (let col = -1; col < 9; col++) {
        const x = col * 32 + offset;
        const shade = 78 + ((row * 17 + col * 31) & 15);
        ctx.fillStyle = `rgb(${shade}, ${shade + 14}, ${shade + 36})`;
        ctx.fillRect(x + 2, y + 2, 28, 12);
      }
    }

    // Soft snow-drifted road shoulders on left & right edges
    const gradL = ctx.createLinearGradient(0, 0, 38, 0);
    gradL.addColorStop(0, 'rgba(232, 242, 255, 0.95)');
    gradL.addColorStop(1, 'rgba(232, 242, 255, 0)');
    ctx.fillStyle = gradL;
    ctx.fillRect(0, 0, 38, 256);

    const gradR = ctx.createLinearGradient(256, 0, 218, 0);
    gradR.addColorStop(0, 'rgba(232, 242, 255, 0.95)');
    gradR.addColorStop(1, 'rgba(232, 242, 255, 0)');
    ctx.fillStyle = gradR;
    ctx.fillRect(218, 0, 38, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 24);
    return tex;
  }

  // Cozy snowy cobblestone boulevard
  const roadMat = new THREE.MeshStandardMaterial({
    map: makeCobbleTexture(),
    roughness: 0.88
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 250), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.06, -112);
  road.receiveShadow = true;
  terrainGroup.add(road);

  // Circular plaza paving around Grand Tree with snowy border
  const plazaOuter = new THREE.Mesh(
    new THREE.RingGeometry(20.6, 22.4, 40),
    new THREE.MeshStandardMaterial({ color: 0xeaf2ff, roughness: 0.8 })
  );
  plazaOuter.rotation.x = -Math.PI / 2;
  plazaOuter.position.set(PLAZA_CENTER.x, 0.08, PLAZA_CENTER.z);
  terrainGroup.add(plazaOuter);

  const plazaRing = new THREE.Mesh(
    new THREE.CircleGeometry(21, 36),
    new THREE.MeshStandardMaterial({ color: 0x5c6d8e, roughness: 0.88 })
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(PLAZA_CENTER.x, 0.07, PLAZA_CENTER.z);
  plazaRing.receiveShadow = true;
  terrainGroup.add(plazaRing);

  // Scenic Pine Forests & Candy-Cane Streetlamps along the boulevard
  for (let z = 12; z >= -222; z -= 11) {
    // Candy-cane lamps alternating road edges
    if (z <= -6 && z >= -218 && Math.abs(z) % 22 < 11) {
      const lampL = createCandyLamp();
      lampL.position.set(-5.2, 0, z);
      terrainGroup.add(lampL);

      const lampR = createCandyLamp();
      lampR.position.set(5.2, 0, z - 5);
      lampR.rotation.y = Math.PI;
      terrainGroup.add(lampR);
    }

    // Layered winter pine forests on outer snowy hills
    [-1, 1].forEach((side) => {
      for (let k = 0; k < 2; k++) {
        const px = side * (17.5 + k * 9.5 + ((Math.abs(z * 13 + k * 7) % 10) * 0.55));
        const pz = z + ((k * 5 + side * 3) % 7);
        const pScale = 0.95 + ((Math.abs(z * 7 + k * 19) % 10) * 0.11);
        const pine = createPineTree(pScale);
        pine.position.set(px, 0, pz);
        terrainGroup.add(pine);
      }
    });
  }

  // Lush double pine forest ring framing the Grand Plaza horizon
  for (let ring = 0; ring < 2; ring++) {
    const count = ring === 0 ? 22 : 28;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.14;
      const r = (ring === 0 ? 31 : 44) + (i % 3) * 4.2;
      const px = PLAZA_CENTER.x + Math.cos(a) * r;
      const pz = PLAZA_CENTER.z + Math.sin(a) * r;
      if (pz > PLAZA_CENTER.z + 20 && Math.abs(px) < 13) continue; // Keep road entrance clear
      const pine = createPineTree((ring === 0 ? 1.3 : 1.75) + (i % 3) * 0.25);
      pine.position.set(px, 0, pz);
      terrainGroup.add(pine);
    }
  }

  // Cheerful roadside snowmen
  const snowmanSpots = [
    [-6.2, -16, 0.5],
    [6.4, -40, -0.6],
    [-6.5, -82, 0.4],
    [6.5, -135, -0.45],
    [-6.3, -182, 0.5],
    [-12, -234, 0.4],
    [12, -234, -0.4]
  ];
  snowmanSpots.forEach(([sx, sz, rot]) => {
    const sm = createSnowman(0.92);
    sm.group.position.set(sx, 0, sz);
    sm.group.rotation.y = rot;
    terrainGroup.add(sm.group);
  });

  scene.add(terrainGroup);
}
buildTerrain();

// ---------------------------------------------------------------------------
// Ambient Snowfall System (soft circular glowing snowflakes)
// ---------------------------------------------------------------------------
function makeSnowflakeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(235, 246, 255, 0.85)');
  grad.addColorStop(1, 'rgba(235, 246, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const SNOW_COUNT = 680;
const snowPositions = new Float32Array(SNOW_COUNT * 3);
const snowSpeeds = new Float32Array(SNOW_COUNT);
for (let i = 0; i < SNOW_COUNT; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 90;
  snowPositions[i * 3 + 1] = Math.random() * 38;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  snowSpeeds[i] = 2.6 + Math.random() * 3.4;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snowPoints = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({
    color: 0xffffff,
    map: makeSnowflakeTexture(),
    size: 0.62,
    transparent: true,
    opacity: 0.9,
    alphaTest: 0.02,
    depthWrite: false
  })
);
scene.add(snowPoints);

// ---------------------------------------------------------------------------
// Sleigh Rig & Aim Visualizer
// ---------------------------------------------------------------------------
const sleigh = createSleighRig();
scene.add(sleigh.root);

const aimViz = createAimVisualizer(18);
scene.add(aimViz.group);

// ---------------------------------------------------------------------------
// Dynamic World Entities Container (rebuilt cleanly on replay!)
// ---------------------------------------------------------------------------
let worldGroup = new THREE.Group();
scene.add(worldGroup);

let cottages = [];
let floatingBells = [];
let grandTree = null;
let activeGifts = [];
let particles = [];
let shockwaves = [];

// ---------------------------------------------------------------------------
// Game State
// ---------------------------------------------------------------------------
const state = {
  mode: 'READY', // 'READY' | 'PLAYING' | 'FINISHED'
  elapsed: 0,
  runTime: 0,
  act: 1,
  score: 0,
  giftsDelivered: 0,
  giftsThrown: 0,
  housesLit: 0,
  combo: 0,
  bestCombo: 0,
  feverCharge: 0,
  feverTimer: 0,
  throwCooldown: 0,
  throwAnim: 0,
  sleighPos: new THREE.Vector3(0, 12.2, 6),
  sleighVel: new THREE.Vector3(0, 0, 0),
  sleighYaw: 0,
  sleighBank: 0,
  orbitAngle: Math.PI * 0.5,
  inOrbit: false,
  pointerNdc: new THREE.Vector2(0.14, -0.08),
  hasPointerMoved: false,
  aimTargetPos: new THREE.Vector3(6.5, 6.2, -21),
  lockedTarget: null, // { kind: 'cottage'|'bell'|'tree', obj, pos }
  hintHidden: false,
  paletteCounter: 0,
  fireworkTimer: 0,
  trailTimer: 0,
  bestScore: Number(localStorage.getItem(BEST_SCORE_KEY) || 0)
};

// Reusable scratch vectors
const tmpV1 = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpProj = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -4.2);

// ---------------------------------------------------------------------------
// Build Choreographed 3-Act Village
// ---------------------------------------------------------------------------
function buildVillage() {
  scene.remove(worldGroup);
  worldGroup = new THREE.Group();
  scene.add(worldGroup);

  cottages = [];
  floatingBells = [];
  activeGifts = [];
  particles = [];
  shockwaves = [];

  // Act 1: Cozy Pine Lane (easy rhythm, instant confidence, welcome cottage up front!)
  const layout = [
    // Act 1 (z = -20 to -95)
    { type: 'standard', x: 7.4, z: -20, rotY: -0.58 }, // Welcome target!
    { type: 'standard', x: -9.2, z: -34, rotY: 0.72 },
    { type: 'standard', x: 9.8, z: -46, rotY: -0.78 },
    { type: 'vip', x: -9.8, z: -59, rotY: 0.85 },
    { type: 'standard', x: 9.6, z: -72, rotY: -0.82 },
    { type: 'standard', x: -9.4, z: -85, rotY: 0.76 },
    { type: 'standard', x: 9.5, z: -96, rotY: -0.82 },

    // Act 2: Candy Cane Market (paired cottages, Golden VIPs, Sneaky Gremlin Lids!)
    { type: 'gremlin', x: -9.5, z: -110, rotY: 0.82 },
    { type: 'standard', x: 10.2, z: -114, rotY: -0.88 },
    { type: 'vip', x: 9.8, z: -129, rotY: -0.82 },
    { type: 'standard', x: -9.8, z: -135, rotY: 0.85 },
    { type: 'gremlin', x: 9.6, z: -148, rotY: -0.82 },
    { type: 'standard', x: -9.6, z: -155, rotY: 0.84 },
    { type: 'vip', x: -10.2, z: -169, rotY: 0.9 },
    { type: 'gremlin', x: 9.8, z: -176, rotY: -0.84 },
    { type: 'standard', x: -9.6, z: -190, rotY: 0.85 },
    { type: 'vip', x: 10.0, z: -197, rotY: -0.86 },
    { type: 'gremlin', x: -9.8, z: -210, rotY: 0.88 },

    // Act 3: Grand Plaza Ring (4 festive VIP chalets facing the Grand Tree!)
    { type: 'vip', x: -16.5, z: PLAZA_CENTER.z + 12.5, rotY: 0.65 },
    { type: 'vip', x: 16.5, z: PLAZA_CENTER.z + 12.5, rotY: -0.65 },
    { type: 'vip', x: 16.8, z: PLAZA_CENTER.z - 12.5, rotY: -2.45 },
    { type: 'vip', x: -16.8, z: PLAZA_CENTER.z - 12.5, rotY: 2.45 }
  ];

  layout.forEach((cfg, idx) => {
    const cottage = createCottage({
      id: idx,
      type: cfg.type,
      x: cfg.x,
      z: cfg.z,
      rotY: cfg.rotY,
      paletteIdx: idx
    });
    // Ensure world matrix & chimney world position are accurate immediately
    cottage.group.updateMatrixWorld(true);
    cottage.chimneyWorldPos.copy(cottage.chimneyTopLocal).applyMatrix4(cottage.group.matrixWorld);
    worldGroup.add(cottage.group);
    cottages.push(cottage);
  });

  // Floating Golden Ornament Bells (Chain-Reaction Bonus Targets!)
  const bellSpecs = [
    [0, 10.6, -68],
    [0.8, 11.0, -140],
    [-0.8, 11.2, -186],
    [13.5, 13.0, PLAZA_CENTER.z],
    [-13.5, 13.0, PLAZA_CENTER.z]
  ];
  bellSpecs.forEach(([bx, by, bz], idx) => {
    const bell = createFloatingBell(idx, bx, by, bz);
    worldGroup.add(bell.group);
    floatingBells.push(bell);
  });

  // Monumental Grand Christmas Tree at Grand Plaza!
  grandTree = createGrandTree(PLAZA_CENTER.x, PLAZA_CENTER.z);
  worldGroup.add(grandTree.group);
}

// ---------------------------------------------------------------------------
// HUD Helpers & Floating Screen Popups
// ---------------------------------------------------------------------------
function spawnWorldPopup(worldPos, text, kind = 'nice') {
  tmpProj.copy(worldPos).project(camera);
  if (tmpProj.z > 1) return;
  const sx = (tmpProj.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-tmpProj.y * 0.5 + 0.5) * window.innerHeight;

  const el = document.createElement('div');
  el.className = `world-popup ${kind}`;
  el.textContent = text;
  el.style.left = `${Math.max(48, Math.min(window.innerWidth - 48, sx))}px`;
  el.style.top = `${Math.max(64, Math.min(window.innerHeight - 48, sy))}px`;
  popupLayer.appendChild(el);
  window.setTimeout(() => el.remove(), 950);
}

function showActToast(title, subtitle) {
  actToastTitle.textContent = title;
  actToastSub.textContent = subtitle;
  actToast.classList.remove('hidden');
  // Restart CSS animation
  actToast.style.animation = 'none';
  void actToast.offsetWidth;
  actToast.style.animation = '';
  window.clearTimeout(showActToast._tid);
  showActToast._tid = window.setTimeout(() => {
    actToast.classList.add('hidden');
  }, 2450);
}

function updateHud() {
  scoreEl.textContent = state.score.toLocaleString();
  giftsEl.textContent = String(state.giftsDelivered);

  if (state.combo >= 2) {
    comboBadge.classList.remove('hidden');
    comboValueEl.textContent = `x${state.combo}`;
  } else {
    comboBadge.classList.add('hidden');
  }

  const remaining = Math.max(0, RUN_DURATION - state.runTime);
  timerText.textContent = `${Math.ceil(remaining)}s`;
  timerFill.style.width = `${(remaining / RUN_DURATION) * 100}%`;
  timerFill.classList.toggle('urgent', remaining <= 10 && state.mode === 'PLAYING');

  const isFever = state.feverTimer > 0;
  feverShell.classList.toggle('active', isFever);
  feverBanner.classList.toggle('hidden', !isFever);
  if (isFever) {
    feverFill.style.width = `${(state.feverTimer / FEVER_DURATION) * 100}%`;
  } else {
    feverFill.style.width = `${(state.feverCharge / FEVER_THRESHOLD) * 100}%`;
  }
}

function pulseComboBadge() {
  comboBadge.classList.add('pop');
  window.setTimeout(() => comboBadge.classList.remove('pop'), 140);
}

// ---------------------------------------------------------------------------
// Particles, Confetti, Shockwaves & 3D Christmas Fireworks
// ---------------------------------------------------------------------------
const SPARK_GEO = new THREE.BoxGeometry(0.24, 0.24, 0.24);
const CONFETTI_COLORS = [0xff4d5e, 0xffd466, 0x3ee89e, 0x5cc8ff, 0xf472b6, 0xffffff];

function spawnConfettiBurst(origin, count = 18, speedScale = 1, goldOnly = false) {
  for (let i = 0; i < count; i++) {
    const col = goldOnly
      ? (i % 2 === 0 ? 0xffd466 : 0xfff5c0)
      : CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const mesh = new THREE.Mesh(
      SPARK_GEO,
      new THREE.MeshBasicMaterial({ color: col })
    );
    mesh.position.copy(origin);
    const ang = Math.random() * Math.PI * 2;
    const spd = (3.5 + Math.random() * 6.5) * speedScale;
    const vel = new THREE.Vector3(
      Math.cos(ang) * spd,
      (5.5 + Math.random() * 7.5) * speedScale,
      Math.sin(ang) * spd
    );
    worldGroup.add(mesh);
    particles.push({
      mesh,
      vel,
      life: 0.75 + Math.random() * 0.45,
      maxLife: 1.2,
      gravity: 15,
      spin: 8
    });
  }
}

function spawnSnowPuff(origin) {
  for (let i = 0; i < 10; i++) {
    const mesh = new THREE.Mesh(
      SPARK_GEO,
      new THREE.MeshBasicMaterial({ color: 0xf4f9ff })
    );
    mesh.scale.setScalar(1.1);
    mesh.position.copy(origin);
    const ang = Math.random() * Math.PI * 2;
    const vel = new THREE.Vector3(
      Math.cos(ang) * (2 + Math.random() * 3),
      2.5 + Math.random() * 3.5,
      Math.sin(ang) * (2 + Math.random() * 3)
    );
    worldGroup.add(mesh);
    particles.push({
      mesh,
      vel,
      life: 0.45 + Math.random() * 0.2,
      maxLife: 0.65,
      gravity: 12,
      spin: 4
    });
  }
}

function spawnTrailSpark(origin, color = 0xffdf73, scale = 0.6) {
  const mesh = new THREE.Mesh(
    SPARK_GEO,
    new THREE.MeshBasicMaterial({ color })
  );
  mesh.scale.setScalar(scale);
  mesh.position.copy(origin);
  worldGroup.add(mesh);
  particles.push({
    mesh,
    vel: new THREE.Vector3(
      (Math.random() - 0.5) * 0.9,
      0.4 + Math.random() * 0.8,
      (Math.random() - 0.5) * 0.9
    ),
    life: 0.36,
    maxLife: 0.36,
    gravity: 0.5,
    spin: 6
  });
}

function spawnShockwave(origin, color = 0xffd466, maxRadius = 6.5) {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.05, 32), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.copy(origin);
  mesh.position.y += 0.2;
  worldGroup.add(mesh);
  shockwaves.push({ mesh, mat, age: 0, duration: 0.52, maxRadius });
}

function spawnFirework(origin) {
  audio.playFirework();
  const baseCol = CONFETTI_COLORS[Math.floor(Math.random() * (CONFETTI_COLORS.length - 1))];
  for (let i = 0; i < 28; i++) {
    const col = i % 3 === 0 ? 0xfff6c2 : baseCol;
    const mesh = new THREE.Mesh(
      SPARK_GEO,
      new THREE.MeshBasicMaterial({ color: col })
    );
    mesh.scale.setScalar(1.35);
    mesh.position.copy(origin);

    // Spherical firework burst
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const spd = 7 + Math.random() * 8.5;
    const vel = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta) * spd,
      Math.cos(phi) * spd + 2.0,
      Math.sin(phi) * Math.sin(theta) * spd
    );
    worldGroup.add(mesh);
    particles.push({
      mesh,
      vel,
      life: 0.95 + Math.random() * 0.55,
      maxLife: 1.5,
      gravity: 6.5,
      spin: 10
    });
  }
}

// ---------------------------------------------------------------------------
// Smart Aiming & Parabolic Ballistics
// ---------------------------------------------------------------------------
function getSantaThrowOrigin(out) {
  sleigh.glove.getWorldPosition(out);
  return out;
}

function solveBallisticVelocity(start, end, flightTime, out) {
  out.set(
    (end.x - start.x) / flightTime,
    (end.y - start.y + 0.5 * GRAVITY * flightTime * flightTime) / flightTime,
    (end.z - start.z) / flightTime
  );
  return out;
}

function updateAimTarget() {
  if (state.mode === 'FINISHED') {
    aimViz.group.visible = false;
    return;
  }
  aimViz.group.visible = true;

  // Before the player has moved the pointer in READY mode, keep aiming straight at the Welcome Chimney!
  if (state.mode === 'READY' && !state.hasPointerMoved && cottages[0]) {
    state.lockedTarget = {
      kind: 'cottage',
      obj: cottages[0],
      pos: cottages[0].chimneyWorldPos.clone()
    };
    state.aimTargetPos.copy(cottages[0].chimneyWorldPos);
    updateAimVisualizerGeometry();
    return;
  }

  let bestTarget = null;
  let bestScore = 0.165; // Generous screen-space magnetic lock radius

  const considerTarget = (kind, obj, worldPos, radiusBonus = 0) => {
    const dist = worldPos.distanceTo(state.sleighPos);
    if (dist > 64 || dist < 4) return;
    tmpProj.copy(worldPos).project(camera);
    if (tmpProj.z < -1 || tmpProj.z > 1) return;
    const screenDist = Math.hypot(
      tmpProj.x - state.pointerNdc.x,
      (tmpProj.y - state.pointerNdc.y) * 0.85
    );
    const effective = screenDist - radiusBonus;
    if (effective < bestScore) {
      bestScore = effective;
      bestTarget = { kind, obj, pos: worldPos.clone() };
    }
  };

  for (const c of cottages) {
    if (!c.delivered) {
      considerTarget('cottage', c, c.chimneyWorldPos, 0.015);
    }
  }
  for (const b of floatingBells) {
    if (!b.hit) {
      considerTarget('bell', b, b.group.position, 0.025);
    }
  }
  if (grandTree && (state.act === 3 || state.sleighPos.z < -195)) {
    // Allow locking onto the Grand Tree by hovering/clicking either its Golden Star OR upper pine crown!
    considerTarget('tree', grandTree, grandTree.starWorldPos, 0.06);
    const treeCrown = new THREE.Vector3(PLAZA_CENTER.x, 13.5, PLAZA_CENTER.z);
    tmpProj.copy(treeCrown).project(camera);
    if (tmpProj.z >= -1 && tmpProj.z <= 1) {
      const crownDist = Math.hypot(
        tmpProj.x - state.pointerNdc.x,
        (tmpProj.y - state.pointerNdc.y) * 0.72
      );
      if (crownDist - 0.05 < bestScore) {
        bestScore = crownDist - 0.05;
        bestTarget = { kind: 'tree', obj: grandTree, pos: grandTree.starWorldPos.clone() };
      }
    }
  }

  state.lockedTarget = bestTarget;

  if (bestTarget) {
    state.aimTargetPos.copy(bestTarget.pos);
  } else {
    // Raycast onto rooftop height plane ahead of sleigh
    raycaster.setFromCamera(state.pointerNdc, camera);
    const hit = raycaster.ray.intersectPlane(groundPlane, tmpV1);
    if (hit && hit.distanceTo(state.sleighPos) < 65) {
      state.aimTargetPos.copy(hit);
    } else {
      // Clamp forward point in view direction
      raycaster.ray.at(28, state.aimTargetPos);
      state.aimTargetPos.y = Math.max(2.5, Math.min(18, state.aimTargetPos.y));
    }
  }

  updateAimVisualizerGeometry();
}

function updateAimVisualizerGeometry() {
  const start = getSantaThrowOrigin(tmpV1);
  const end = state.aimTargetPos;
  const dist = start.distanceTo(end);
  const flightTime = THREE.MathUtils.clamp(dist / 44, 0.3, 0.55);
  const vel = solveBallisticVelocity(start, end, flightTime, tmpV2);

  // Color feedback: bright emerald-gold when locked on an open target, orange-red if locked on a closed gremlin lid!
  let arcColor = 0xffdf73;
  let reticleScale = 1.0;
  if (state.lockedTarget) {
    if (state.lockedTarget.kind === 'cottage' && !state.lockedTarget.obj.isOpen) {
      arcColor = 0xff5a5f;
      reticleScale = 1.05;
    } else if (state.lockedTarget.kind === 'bell' || state.lockedTarget.kind === 'tree') {
      arcColor = 0xfff078;
      reticleScale = 1.35;
    } else {
      arcColor = 0x4dffaa;
      reticleScale = 1.2 + Math.sin(state.elapsed * 10) * 0.08;
    }
  }

  const count = aimViz.dots.length;
  for (let i = 0; i < count; i++) {
    const u = (i + 1) / (count + 1);
    const t = u * flightTime;
    const dot = aimViz.dots[i];
    dot.position.set(
      start.x + vel.x * t,
      start.y + vel.y * t - 0.5 * GRAVITY * t * t,
      start.z + vel.z * t
    );
    dot.material.color.setHex(arcColor);
    const s = 0.72 + Math.sin(u * Math.PI) * 0.45;
    dot.scale.setScalar(s);
  }

  aimViz.reticle.position.copy(end);
  aimViz.reticle.position.y += 0.14;
  aimViz.reticle.rotation.y = state.elapsed * 2.4;
  aimViz.reticle.scale.setScalar(reticleScale);
  aimViz.outerMat.color.setHex(arcColor);
}

// ---------------------------------------------------------------------------
// Launching Gifts & Handling Hits / Chain Reactions
// ---------------------------------------------------------------------------
function launchSingleGift(startPos, targetPos, intendedTarget, isBonus = false) {
  const isFever = state.feverTimer > 0;
  const dist = startPos.distanceTo(targetPos);
  const flightTime = THREE.MathUtils.clamp(dist / 44, 0.3, 0.56);
  const vel = solveBallisticVelocity(startPos, targetPos, flightTime, new THREE.Vector3());

  const mesh = createGiftMesh(state.paletteCounter++, isFever || isBonus);
  mesh.position.copy(startPos);
  worldGroup.add(mesh);

  activeGifts.push({
    mesh,
    pos: startPos.clone(),
    vel,
    age: 0,
    flightTime,
    intendedTarget,
    isBonus,
    isFever,
    bounced: false,
    spin: new THREE.Vector3(
      5 + Math.random() * 4,
      6 + Math.random() * 4,
      3 + Math.random() * 3
    )
  });
}

function triggerThrow() {
  if (state.mode === 'FINISHED') return;

  // First click / tap starts the game & unlocks Web Audio immediately!
  if (state.mode === 'READY') {
    state.mode = 'PLAYING';
    audio.startMusic();
  } else {
    audio.unlock();
  }

  if (state.throwCooldown > 0) return;

  const isFever = state.feverTimer > 0;
  state.throwCooldown = isFever ? THROW_COOLDOWN * 0.82 : THROW_COOLDOWN;
  state.throwAnim = 1.0;
  state.giftsThrown++;

  audio.playToss(isFever);

  const startPos = getSantaThrowOrigin(new THREE.Vector3());
  const aimPos = state.aimTargetPos.clone();
  const locked = state.lockedTarget ? { ...state.lockedTarget } : null;

  launchSingleGift(startPos, aimPos, locked, false);

  // SANTA OVERDRIVE (Fever Mode): launch 2 extra bonus auto-homing flank gifts!
  if (isFever) {
    const candidates = findNearestUnlitTargets(aimPos, locked ? locked.obj : null, 2, 46);
    candidates.forEach((cand) => {
      launchSingleGift(startPos, cand.pos, cand, true);
    });
    // If fewer than 2 nearby unlit targets, fan out celebratory sparkle gifts
    for (let k = candidates.length; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const fanPos = aimPos.clone().add(new THREE.Vector3(side * 4.5, 0, -2.5));
      launchSingleGift(startPos, fanPos, null, true);
    }
  }
}

function findNearestUnlitTargets(fromPos, excludeObj, limit = 2, maxDist = 42) {
  const list = [];
  for (const c of cottages) {
    if (!c.delivered && c !== excludeObj && c.isOpen) {
      const d = c.chimneyWorldPos.distanceTo(fromPos);
      if (d <= maxDist) {
        list.push({ kind: 'cottage', obj: c, pos: c.chimneyWorldPos.clone(), dist: d });
      }
    }
  }
  if (grandTree && grandTree !== excludeObj && state.act === 3) {
    const d = grandTree.starWorldPos.distanceTo(fromPos);
    if (d <= maxDist) {
      list.push({ kind: 'tree', obj: grandTree, pos: grandTree.starWorldPos.clone(), dist: d });
    }
  }
  list.sort((a, b) => a.dist - b.dist);
  return list.slice(0, limit);
}

function awardComboAndFever(isVipOrSpecial = false) {
  state.combo++;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  pulseComboBadge();

  if (state.feverTimer <= 0) {
    state.feverCharge += isVipOrSpecial ? 2 : 1;
    if (state.feverCharge >= FEVER_THRESHOLD) {
      state.feverCharge = 0;
      state.feverTimer = FEVER_DURATION;
      audio.playFeverStart();
      spawnConfettiBurst(state.sleighPos.clone().add(new THREE.Vector3(0, 1, -2)), 26, 1.2, true);
    }
  }
}

function resetCombo() {
  state.combo = 0;
  if (state.feverTimer <= 0) {
    state.feverCharge = Math.max(0, state.feverCharge - 1);
  }
}

function hideOnboardingHint() {
  if (!state.hintHidden) {
    state.hintHidden = true;
    onboardingHint.classList.add('fade-out');
  }
}

function deliverToCottage(cottage, isBonus = false) {
  if (cottage.delivered) return;

  // Check sneaky gremlin lid!
  if (cottage.type === 'gremlin' && !cottage.isOpen && !isBonus) {
    return false;
  }

  cottage.delivered = true;
  cottage.bounceTime = 1.0;
  cottage.beaconGroup.visible = false;

  // Wake up the cottage! Warm glowing amber windows + sparkling fairy lights + warm glow!
  cottage.windowMat.color.setHex(0xffe194);
  cottage.windowMat.emissive.setHex(0xffae34);
  cottage.windowMat.emissiveIntensity = 1.95;
  cottage.glowLight.intensity = 3.2;

  cottage.fairyLights.forEach((fl) => {
    fl.mat.color.setHex(fl.color);
    fl.mat.emissiveIntensity = 2.0;
  });

  state.housesLit++;
  state.giftsDelivered++;
  hideOnboardingHint();

  const isVip = cottage.type === 'vip';
  const isGremlin = cottage.type === 'gremlin';
  awardComboAndFever(isVip);

  const basePts = isVip ? 300 : isGremlin ? 200 : 100;
  const comboMult = 1 + Math.min(state.combo - 1, 8) * 0.2;
  const feverMult = state.feverTimer > 0 ? 1.5 : 1.0;
  const pts = Math.round(basePts * comboMult * feverMult);
  state.score += pts;

  audio.playHit(state.combo, isVip);
  spawnConfettiBurst(cottage.chimneyWorldPos, isVip ? 28 : 18, isVip ? 1.25 : 1.0, isVip);
  spawnShockwave(cottage.chimneyWorldPos, isVip ? 0xffd466 : 0x4dffaa, isVip ? 8.2 : 5.6);

  const label = isVip
    ? `+${pts} GOLDEN VIP!`
    : isGremlin
      ? `+${pts} SNEAKY DROP!`
      : state.combo >= 4
        ? `+${pts} HO HO HO!`
        : `+${pts} NICE!`;
  spawnWorldPopup(cottage.chimneyWorldPos, label, isVip ? 'gold' : 'nice');
  return true;
}

function hitFloatingBell(bell) {
  if (bell.hit) return;
  bell.hit = true;
  bell.group.visible = false;
  state.giftsDelivered++;
  hideOnboardingHint();
  awardComboAndFever(true);

  const pts = Math.round(350 * (state.feverTimer > 0 ? 1.5 : 1));
  state.score += pts;

  audio.playBellShockwave();
  spawnConfettiBurst(bell.group.position, 32, 1.35, true);
  spawnShockwave(bell.group.position, 0xffe875, 13.5);
  spawnWorldPopup(bell.group.position, `+${pts} JINGLE BLAST!`, 'bell');

  // Spectacular chain reaction: shower homing bonus gifts into up to 3 nearby unlit cottages!
  const nearby = findNearestUnlitTargets(bell.group.position, null, 3, 55);
  nearby.forEach((cand) => {
    launchSingleGift(bell.group.position.clone(), cand.pos, cand, true);
  });
}

function hitGrandTreeStar() {
  if (!grandTree) return;
  if (grandTree.hitCooldown > 0) return;
  grandTree.hitCooldown = 0.55;

  state.giftsDelivered++;
  hideOnboardingHint();
  awardComboAndFever(true);

  // Light up next tier of the Grand Christmas Tree!
  if (grandTree.litTierCount < grandTree.tiers.length) {
    const tier = grandTree.tiers[grandTree.litTierCount];
    tier.lit = true;
    tier.mats.forEach((m) => {
      m.emissiveIntensity = 2.4;
    });
    grandTree.litTierCount++;
    grandTree.treeLight.intensity = 2.2 + grandTree.litTierCount * 1.1;
  }

  const allLit = grandTree.litTierCount >= grandTree.tiers.length;
  const pts = Math.round((allLit ? 400 : 250) * (state.feverTimer > 0 ? 1.5 : 1));
  state.score += pts;

  audio.playGrandTreeHit(grandTree.litTierCount);
  spawnConfettiBurst(grandTree.starWorldPos, 30, 1.3, true);
  spawnShockwave(grandTree.starWorldPos, 0xffe473, 11.5);

  // Launch 2 sky-high 3D Christmas Fireworks!
  for (let i = 0; i < 2; i++) {
    const fwPos = grandTree.starWorldPos.clone().add(
      new THREE.Vector3((Math.random() - 0.5) * 18, 6 + Math.random() * 9, (Math.random() - 0.5) * 18)
    );
    spawnFirework(fwPos);
  }

  const text = allLit
    ? `+${pts} MERRY CHRISTMAS!`
    : `+${pts} TREE TIER ${grandTree.litTierCount}/5!`;
  spawnWorldPopup(grandTree.starWorldPos, text, 'bell');
}

// ---------------------------------------------------------------------------
// Update Active Gift Projectiles
// ---------------------------------------------------------------------------
function updateGifts(dt) {
  for (let i = activeGifts.length - 1; i >= 0; i--) {
    const g = activeGifts[i];
    g.age += dt;
    g.vel.y -= GRAVITY * dt;
    g.pos.addScaledVector(g.vel, dt);
    g.mesh.position.copy(g.pos);
    g.mesh.rotation.x += g.spin.x * dt;
    g.mesh.rotation.y += g.spin.y * dt;
    g.mesh.rotation.z += g.spin.z * dt;

    // Trail sparkles
    if (Math.random() < 0.65) {
      spawnTrailSpark(g.pos, g.isFever ? 0xff7be5 : 0xffdf73, g.isFever ? 0.8 : 0.55);
    }

    if (g.bounced) {
      if (g.pos.y < -1 || g.age > 1.3) {
        worldGroup.remove(g.mesh);
        activeGifts.splice(i, 1);
      }
      continue;
    }

    let resolved = false;

    // 1. Check Floating Bells
    for (const b of floatingBells) {
      if (!b.hit && g.pos.distanceTo(b.group.position) <= b.hitRadius) {
        hitFloatingBell(b);
        resolved = true;
        break;
      }
    }

    // 2. Check Grand Tree Star
    if (!resolved && grandTree && g.pos.distanceTo(grandTree.starWorldPos) <= 4.0) {
      hitGrandTreeStar();
      resolved = true;
    }

    // 3. Check Cottage Chimneys
    if (!resolved) {
      for (const c of cottages) {
        if (c.delivered) continue;
        const dx = g.pos.x - c.chimneyWorldPos.x;
        const dz = g.pos.z - c.chimneyWorldPos.z;
        const dy = g.pos.y - c.chimneyWorldPos.y;
        const horiz = Math.hypot(dx, dz);
        if (horiz <= c.hitRadius && dy <= 1.9 && dy >= -1.8) {
          if (c.type === 'gremlin' && !c.isOpen && !g.isBonus) {
            // Comic bounce off the closed sneaky lid!
            g.bounced = true;
            g.vel.set((Math.random() - 0.5) * 8, 10.5, 6);
            audio.playBounce();
            spawnSnowPuff(g.pos);
            spawnWorldPopup(c.chimneyWorldPos, 'LID CLOSED!', 'miss');
            resetCombo();
            break;
          } else {
            deliverToCottage(c, g.isBonus);
            resolved = true;
            break;
          }
        }
      }
    }

    // 4. Hit snow / ground miss
    if (!resolved && !g.bounced && (g.pos.y <= 0.6 || g.age > g.flightTime + 0.45)) {
      spawnSnowPuff(g.pos);
      if (!g.isBonus) {
        audio.playSnowPoof();
        resetCombo();
      }
      resolved = true;
    }

    if (resolved) {
      worldGroup.remove(g.mesh);
      activeGifts.splice(i, 1);
    }
  }
}

// ---------------------------------------------------------------------------
// Update Cottages, Bells, Grand Tree, Particles & Sleigh Motion
// ---------------------------------------------------------------------------
function updateWorldEntities(dt) {
  // Cottages animation (smoke, beacon spin, gremlin lid rhythm, bounce & cheering snowman)
  for (const c of cottages) {
    // Chimney smoke puffs
    c.smokePuffs.forEach((sp) => {
      sp.phase = (sp.phase + dt * 0.48) % 1;
      const p = sp.phase;
      sp.mesh.position.set(
        c.chimneyTopLocal.x + Math.sin(p * 5 + c.id) * 0.35,
        c.chimneyTopLocal.y + p * 3.2,
        c.chimneyTopLocal.z + Math.cos(p * 4 + c.id) * 0.25
      );
      const sc = 0.55 + p * 1.45;
      sp.mesh.scale.setScalar(sc);
      sp.mesh.material.opacity = (1 - p) * (c.delivered ? 0.52 : 0.34);
    });

    // Sneaky Gremlin lid opens & shuts cleanly in readable ~2.6s rhythm
    if (c.type === 'gremlin' && !c.delivered && c.lidPivot && c.gremlinHead) {
      const wave = Math.sin(state.elapsed * 2.1 + c.lidPhase);
      // Open ~62% of the time so timing feels fair and snappy!
      c.isOpen = wave > -0.25;
      const targetAngle = c.isOpen ? 1.85 : 0.0;
      c.lidPivot.rotation.z = THREE.MathUtils.lerp(c.lidPivot.rotation.z, targetAngle, dt * 11);

      // Peek Grump-Elf out when closed!
      const targetGremlinY = c.chimneyTopLocal.y + (c.isOpen ? -0.55 : 0.48);
      c.gremlinHead.position.y = THREE.MathUtils.lerp(c.gremlinHead.position.y, targetGremlinY, dt * 10);
      c.gremlinHead.visible = !c.isOpen || c.gremlinHead.position.y > c.chimneyTopLocal.y - 0.3;

      c.ringMat.color.setHex(c.isOpen ? 0x3ee89e : 0xff5964);
      c.pillarMat.color.setHex(c.isOpen ? 0x7dffbe : 0xff5964);
    }

    // Target beacon gentle bob & spin
    if (!c.delivered) {
      c.floatingIcon.rotation.y += dt * 2.2;
      c.floatingIcon.position.y = (c.type === 'vip' ? 2.6 : 2.15) + Math.sin(state.elapsed * 3.5 + c.id) * 0.28;
      const pulse = 1 + Math.sin(state.elapsed * 5 + c.id) * 0.1;
      c.beaconGroup.scale.set(pulse, 1, pulse);
    } else {
      // Elastic squash-and-stretch celebration bounce!
      if (c.bounceTime > 0) {
        c.bounceTime = Math.max(0, c.bounceTime - dt * 2.4);
        const s = Math.sin(c.bounceTime * Math.PI * 3) * c.bounceTime * 0.24;
        c.bodyGroup.scale.set(1 - s * 0.65, 1 + s, 1 - s * 0.65);
      } else {
        c.bodyGroup.scale.set(1, 1, 1);
      }

      // Twinkle eave fairy lights
      c.fairyLights.forEach((fl) => {
        fl.mat.emissiveIntensity = 1.45 + 0.75 * Math.sin(state.elapsed * 6.5 + fl.phase);
      });

      // Pop up & cheer yard snowman!
      const sm = c.snowman;
      const curScale = sm.group.scale.x;
      const nextScale = THREE.MathUtils.lerp(curScale, 0.78, dt * 6);
      sm.group.scale.setScalar(nextScale);
      sm.group.position.y = Math.abs(Math.sin(state.elapsed * 6.2 + c.id)) * 0.45;
      sm.leftArmPivot.rotation.z = Math.sin(state.elapsed * 9 + c.id) * 0.45;
      sm.rightArmPivot.rotation.z = -Math.sin(state.elapsed * 9 + c.id) * 0.45;
    }
  }

  // Floating Golden Bells bobbing & orbiting in Act 3
  for (const b of floatingBells) {
    if (b.hit) continue;
    b.group.position.y = b.basePos.y + Math.sin(state.elapsed * 2.2 + b.phase) * 0.85;
    if (b.basePos.z === PLAZA_CENTER.z) {
      const ang = state.elapsed * 0.55 + b.phase;
      b.group.position.x = PLAZA_CENTER.x + Math.cos(ang) * 13.5;
      b.group.position.z = PLAZA_CENTER.z + Math.sin(ang) * 13.5;
    } else {
      b.group.position.x = b.basePos.x + Math.sin(state.elapsed * 1.4 + b.phase) * 2.4;
    }
    b.group.rotation.y += dt * 1.1;
    b.aura.rotation.x = state.elapsed * 1.8;
    b.aura.rotation.y = state.elapsed * 1.3;
  }

  // Grand Christmas Tree Star animation
  if (grandTree) {
    if (grandTree.hitCooldown > 0) grandTree.hitCooldown = Math.max(0, grandTree.hitCooldown - dt);
    grandTree.star.rotation.y += dt * 1.5;
    grandTree.starRing.rotation.y -= dt * 1.2;
    grandTree.starRing.rotation.x = Math.sin(state.elapsed * 2) * 0.35;
    const starScale = 1 + Math.sin(state.elapsed * 4.5) * 0.08;
    grandTree.star.scale.setScalar(starScale);
  }

  // Update Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      worldGroup.remove(p.mesh);
      particles.splice(i, 1);
      continue;
    }
    p.vel.y -= p.gravity * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.rotation.x += p.spin * dt;
    p.mesh.rotation.y += p.spin * 0.8 * dt;
    const ratio = p.life / p.maxLife;
    p.mesh.scale.setScalar(Math.max(0.01, ratio * 1.1));
  }

  // Update Shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.age += dt;
    const u = sw.age / sw.duration;
    if (u >= 1) {
      worldGroup.remove(sw.mesh);
      shockwaves.splice(i, 1);
      continue;
    }
    const r = 1 + u * sw.maxRadius;
    sw.mesh.scale.setScalar(r);
    sw.mat.opacity = (1 - u) * 0.85;
  }
}

function updateSleighAndCamera(dt) {
  const isFever = state.feverTimer > 0;
  const hoverBob = Math.sin(state.elapsed * 3.1) * 0.32;

  if (state.mode === 'READY') {
    // Inviting live showcase hover right at Pine Lane entrance (reindeer clearly framed!)
    state.sleighPos.set(Math.sin(state.elapsed * 0.7) * 0.75, 11.4 + hoverBob, 5.5);
    state.sleighYaw = Math.sin(state.elapsed * 0.7) * 0.05;
    state.sleighBank = THREE.MathUtils.lerp(state.sleighBank, -state.pointerNdc.x * 0.16, dt * 5);

    sleigh.root.position.copy(state.sleighPos);
    sleigh.root.rotation.set(0.05, state.sleighYaw, state.sleighBank);

    camera.position.set(state.sleighPos.x * 0.55 - 1.4, state.sleighPos.y + 6.1, state.sleighPos.z + 11.2);
    camera.lookAt(state.sleighPos.x * 0.35 + 1.2, 6.2, state.sleighPos.z - 26);
  } else if (state.mode === 'PLAYING') {
    state.runTime += dt;

    // Check Act Transitions
    if (state.act === 1 && state.runTime >= ACT2_TIME) {
      state.act = 2;
      phaseBanner.textContent = 'CANDY CANE MARKET';
      showActToast('CANDY CANE MARKET!', 'Watch for Golden Chalets & Sneaky Chimney Lids!');
    } else if (state.act === 2 && state.runTime >= ACT3_TIME) {
      state.act = 3;
      phaseBanner.textContent = 'STARLIGHT FINALE';
      audio.setModes({ fever: isFever, finale: true });
      showActToast('STARLIGHT FINALE!', 'Light up the Grand Tree & Plaza Chimneys!');
      // Compute seamless entry orbit angle from current position relative to Plaza Center
      state.orbitAngle = Math.atan2(
        state.sleighPos.z - PLAZA_CENTER.z,
        state.sleighPos.x - PLAZA_CENTER.x
      );
      state.inOrbit = true;
    }

    if (state.runTime >= RUN_DURATION) {
      finishRun();
      return;
    }

    if (!state.inOrbit) {
      // Smooth glide down snowy village lane from z=5.5 to z=-222
      const progress = Math.min(state.runTime / ACT3_TIME, 1);
      const targetZ = THREE.MathUtils.lerp(5.5, PLAZA_CENTER.z + ORBIT_RADIUS, progress);
      const swayX = THREE.MathUtils.clamp(state.pointerNdc.x * 3.8, -3.6, 3.6);
      state.sleighPos.x = THREE.MathUtils.lerp(state.sleighPos.x, swayX, dt * 3.2);
      state.sleighPos.y = THREE.MathUtils.lerp(state.sleighPos.y, 11.8 + hoverBob, dt * 4);
      state.sleighPos.z = targetZ;

      const targetBank = -state.pointerNdc.x * 0.22;
      state.sleighBank = THREE.MathUtils.lerp(state.sleighBank, targetBank, dt * 5);
      state.sleighYaw = THREE.MathUtils.lerp(state.sleighYaw, -state.pointerNdc.x * 0.14, dt * 4);

      sleigh.root.position.copy(state.sleighPos);
      sleigh.root.rotation.set(0.03, state.sleighYaw, state.sleighBank);

      // Elevated chase camera showcasing both galloping reindeer & the glowing Aurora horizon!
      const camTargetX = state.sleighPos.x * 0.55;
      const camTargetY = state.sleighPos.y + 6.2;
      const camTargetZ = state.sleighPos.z + 11.4;
      camera.position.lerp(tmpV1.set(camTargetX, camTargetY, camTargetZ), dt * 6);
      camera.lookAt(state.sleighPos.x * 0.45, 6.2, state.sleighPos.z - 26);
    } else {
      // Act 3: Majestic wide circular orbit keeping sleigh & Grand Tree Star cleanly inside frame!
      state.orbitAngle -= dt * 0.42;
      const tx = PLAZA_CENTER.x + Math.cos(state.orbitAngle) * ORBIT_RADIUS;
      const tz = PLAZA_CENTER.z + Math.sin(state.orbitAngle) * ORBIT_RADIUS;
      state.sleighPos.x = THREE.MathUtils.lerp(state.sleighPos.x, tx, dt * 4.5);
      state.sleighPos.z = THREE.MathUtils.lerp(state.sleighPos.z, tz, dt * 4.5);
      state.sleighPos.y = THREE.MathUtils.lerp(state.sleighPos.y, 14.5 + hoverBob, dt * 3.5);

      // Face tangent direction along the orbit
      const tangentX = Math.sin(state.orbitAngle);
      const tangentZ = -Math.cos(state.orbitAngle);
      const desiredYaw = Math.atan2(-tangentX, -tangentZ);
      state.sleighYaw = desiredYaw;
      sleigh.root.position.copy(state.sleighPos);
      sleigh.root.rotation.set(0.03, desiredYaw, 0.15);

      // Wide balanced camera so sleigh + reindeer + Grand Tree Star all breathe cleanly below HUD!
      const camR = ORBIT_RADIUS + 16.8;
      const camAng = state.orbitAngle + 0.24;
      const cx = PLAZA_CENTER.x + Math.cos(camAng) * camR;
      const cz = PLAZA_CENTER.z + Math.sin(camAng) * camR;
      camera.position.lerp(tmpV1.set(cx, 20.8, cz), dt * 4.2);
      camera.lookAt(PLAZA_CENTER.x, 11.2, PLAZA_CENTER.z);
    }

    // Periodic celebratory sky fireworks in Finale!
    if (state.act === 3) {
      state.fireworkTimer -= dt;
      if (state.fireworkTimer <= 0) {
        state.fireworkTimer = 1.65;
        spawnFirework(
          new THREE.Vector3(
            PLAZA_CENTER.x + (Math.random() - 0.5) * 34,
            23 + Math.random() * 10,
            PLAZA_CENTER.z + (Math.random() - 0.5) * 28
          )
        );
      }
    }
  } else if (state.mode === 'FINISHED') {
    // Celebratory high orbit around the illuminated Grand Square with continuous fireworks!
    state.orbitAngle -= dt * 0.34;
    const r = ORBIT_RADIUS + 2;
    state.sleighPos.set(
      PLAZA_CENTER.x + Math.cos(state.orbitAngle) * r,
      17.2 + hoverBob,
      PLAZA_CENTER.z + Math.sin(state.orbitAngle) * r
    );
    const tangentX = Math.sin(state.orbitAngle);
    const tangentZ = -Math.cos(state.orbitAngle);
    sleigh.root.position.copy(state.sleighPos);
    sleigh.root.rotation.set(0.02, Math.atan2(-tangentX, -tangentZ), 0.12);

    const camAng = state.orbitAngle + 0.42;
    camera.position.lerp(
      tmpV1.set(
        PLAZA_CENTER.x + Math.cos(camAng) * (r + 12),
        21.5,
        PLAZA_CENTER.z + Math.sin(camAng) * (r + 12)
      ),
      dt * 3
    );
    camera.lookAt(PLAZA_CENTER.x, 10.5, PLAZA_CENTER.z);

    state.fireworkTimer -= dt;
    if (state.fireworkTimer <= 0) {
      state.fireworkTimer = 1.15;
      spawnFirework(
        new THREE.Vector3(
          PLAZA_CENTER.x + (Math.random() - 0.5) * 34,
          22 + Math.random() * 12,
          PLAZA_CENTER.z + (Math.random() - 0.5) * 30
        )
      );
    }
  }

  // Keep moonlight shadow frustum centered near sleigh
  moonDirLight.position.set(state.sleighPos.x + 28, 54, state.sleighPos.z + 24);
  moonDirLight.target.position.set(state.sleighPos.x, 0, state.sleighPos.z - 16);

  // Animate Reindeer galloping legs & Rudolph's glowing nose!
  const gallopSpeed = isFever ? 14 : 9.5;
  sleigh.reindeer.forEach((deer, idx) => {
    deer.group.position.y = 0.32 + Math.sin(state.elapsed * gallopSpeed + idx * 1.2) * 0.16;
    deer.legs.forEach((leg) => {
      leg.pivot.rotation.x = Math.sin(state.elapsed * gallopSpeed + leg.phase + idx) * 0.62;
    });
  });
  sleigh.rudolph.noseMat.emissiveIntensity = isFever
    ? 4.2 + Math.sin(state.elapsed * 16) * 1.2
    : 2.2 + Math.sin(state.elapsed * 5) * 0.45;
  sleigh.rudolph.noseLight.intensity = isFever ? 6.5 : 3.2;

  // Animate Santa's throwing arm!
  if (state.throwAnim > 0) {
    state.throwAnim = Math.max(0, state.throwAnim - dt * 5.2);
    sleigh.throwArmPivot.rotation.x = -Math.sin(state.throwAnim * Math.PI) * 1.65;
  } else {
    sleigh.throwArmPivot.rotation.x = THREE.MathUtils.lerp(sleigh.throwArmPivot.rotation.x, 0, dt * 10);
  }

  // Emit glowing Stardust Trail behind sleigh runners!
  state.trailTimer -= dt;
  if (state.trailTimer <= 0) {
    state.trailTimer = isFever ? 0.035 : 0.07;
    const backWorld = new THREE.Vector3((Math.random() - 0.5) * 1.5, -0.1, 1.55).applyMatrix4(
      sleigh.root.matrixWorld
    );
    const trailCol = isFever
      ? CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]
      : 0xffdf73;
    spawnTrailSpark(backWorld, trailCol, isFever ? 0.85 : 0.52);
  }
}

function updateSnowfall(dt) {
  const posAttr = snowGeo.attributes.position;
  const cx = state.sleighPos.x;
  const cz = state.sleighPos.z - 16;

  for (let i = 0; i < SNOW_COUNT; i++) {
    let x = posAttr.getX(i) + Math.sin(state.elapsed * 0.8 + i) * dt * 0.7;
    let y = posAttr.getY(i) - snowSpeeds[i] * dt;
    let z = posAttr.getZ(i);

    if (y < 0) y += 38;
    if (x - cx > 45) x -= 90;
    else if (x - cx < -45) x += 90;
    if (z - cz > 45) z -= 90;
    else if (z - cz < -45) z += 90;

    posAttr.setXYZ(i, x, y, z);
  }
  posAttr.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Finish & Instant Replay
// ---------------------------------------------------------------------------
function finishRun() {
  state.mode = 'FINISHED';
  state.feverTimer = 0;
  audio.setModes({ fever: false, finale: false });
  audio.stopMusic();
  audio.playVictory();
  aimViz.group.visible = false;
  feverBanner.classList.add('hidden');
  hideOnboardingHint();

  // Launch immediate victory fireworks burst!
  for (let i = 0; i < 4; i++) {
    spawnFirework(
      new THREE.Vector3(
        PLAZA_CENTER.x + (i - 1.5) * 10,
        24 + (i % 2) * 5,
        PLAZA_CENTER.z + (Math.random() - 0.5) * 12
      )
    );
  }

  // Compute rank & stars
  let stars = '★☆☆';
  let rank = 'MERRY ELF';
  let sub = 'Warm lights are twinkling across Pine Lane!';
  if (state.score >= 3800) {
    stars = '★★★';
    rank = "SANTA'S LEGEND";
    sub = 'Every rooftop glows with Christmas Day magic!';
  } else if (state.score >= 2000) {
    stars = '★★☆';
    rank = 'HOLIDAY HERO';
    sub = 'The whole village is cheering for your sleigh!';
  }

  const isNewBest = state.score > state.bestScore && state.score > 0;
  if (isNewBest) {
    state.bestScore = state.score;
    localStorage.setItem(BEST_SCORE_KEY, String(state.bestScore));
  }

  const accuracy =
    state.giftsThrown > 0
      ? Math.min(100, Math.round((state.giftsDelivered / state.giftsThrown) * 100))
      : 0;

  resultStars.textContent = stars;
  resultRank.textContent = rank;
  resultSubtitle.textContent = sub;
  resultScore.textContent = state.score.toLocaleString();
  newBestTag.classList.toggle('hidden', !isNewBest);
  statDelivered.textContent = String(state.giftsDelivered);
  statHouses.textContent = `${state.housesLit}/${cottages.length}`;
  statCombo.textContent = `x${state.bestCombo}`;
  statAccuracy.textContent = `${accuracy}%`;
  resultBest.textContent = state.bestScore.toLocaleString();

  updateHud();
  resultOverlay.classList.remove('hidden');
}

function resetGame(autoStart = false) {
  resultOverlay.classList.add('hidden');
  actToast.classList.add('hidden');
  popupLayer.innerHTML = '';

  state.mode = autoStart ? 'PLAYING' : 'READY';
  state.runTime = 0;
  state.act = 1;
  state.score = 0;
  state.giftsDelivered = 0;
  state.giftsThrown = 0;
  state.housesLit = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.feverCharge = 0;
  state.feverTimer = 0;
  state.throwCooldown = 0;
  state.throwAnim = 0;
  state.inOrbit = false;
  state.sleighPos.set(0, 12.2, 5.5);
  state.sleighYaw = 0;
  state.sleighBank = 0;
  state.fireworkTimer = 0.5;
  state.paletteCounter = 0;
  phaseBanner.textContent = 'PINE LANE';

  buildVillage();
  updateHud();

  if (autoStart) {
    audio.setModes({ fever: false, finale: false });
    audio.startMusic();
  }
}

// ---------------------------------------------------------------------------
// Input Handlers (Mouse, Touch, Keyboard — Zero Friction!)
// ---------------------------------------------------------------------------
function setPointerFromClient(clientX, clientY) {
  state.pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
  state.pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
  state.hasPointerMoved = true;
}

canvas.addEventListener('pointermove', (e) => {
  setPointerFromClient(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
  audio.unlock();
  setPointerFromClient(e.clientX, e.clientY);
  // Immediately update aim lock to where the user tapped/clicked before firing!
  updateAimTarget();
  triggerThrow();
});

// Ensure iOS Safari / mobile browsers unlock Web Audio reliably on touchstart and never scroll-bounce
canvas.addEventListener(
  'touchstart',
  (e) => {
    audio.unlock();
    if (e.cancelable) e.preventDefault();
  },
  { passive: false }
);

// Keyboard support (Arrows/WASD aim, Space toss, M mute, R replay)
const keysDown = new Set();
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    toggleMuteUI();
    return;
  }
  if (state.mode === 'FINISHED' && (e.code === 'Space' || e.code === 'KeyR' || e.code === 'Enter')) {
    e.preventDefault();
    resetGame(true);
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    updateAimTarget();
    triggerThrow();
    return;
  }
  keysDown.add(e.code);
});
window.addEventListener('keyup', (e) => keysDown.delete(e.code));

function applyKeyboardAim(dt) {
  let dx = 0;
  let dy = 0;
  if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) dx -= 1;
  if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) dx += 1;
  if (keysDown.has('ArrowUp') || keysDown.has('KeyW')) dy += 1;
  if (keysDown.has('ArrowDown') || keysDown.has('KeyS')) dy -= 1;
  if (dx !== 0 || dy !== 0) {
    state.hasPointerMoved = true;
    state.pointerNdc.x = THREE.MathUtils.clamp(state.pointerNdc.x + dx * dt * 1.45, -0.92, 0.92);
    state.pointerNdc.y = THREE.MathUtils.clamp(state.pointerNdc.y + dy * dt * 1.35, -0.82, 0.82);
  }
}

function toggleMuteUI() {
  audio.unlock();
  const isMuted = audio.toggleMute();
  muteBtn.classList.toggle('muted', isMuted);
  muteIcon.textContent = isMuted ? '🔇' : '🔊';
  muteText.textContent = isMuted ? 'MUTED' : 'SOUND';
}

muteBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleMuteUI();
});

replayBtn.addEventListener('click', () => {
  resetGame(true);
});

function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  // Slightly widen FOV on narrow portrait mobile screens so both sides of Pine Lane remain visible!
  camera.fov = w < h ? 62 : 52;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => window.setTimeout(handleResize, 120));
handleResize();

// ---------------------------------------------------------------------------
// Main Animation Loop
// ---------------------------------------------------------------------------
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  state.elapsed += dt;
  if (state.throwCooldown > 0) state.throwCooldown = Math.max(0, state.throwCooldown - dt);

  // Fever timer countdown
  if (state.feverTimer > 0) {
    state.feverTimer = Math.max(0, state.feverTimer - dt);
    audio.setModes({ fever: state.feverTimer > 0, finale: state.act === 3 });
  }

  // Update sky Aurora shader
  sky.uniforms.uTime.value = state.elapsed;
  const targetFeverGlow = state.feverTimer > 0 ? 1.0 : state.act === 3 ? 0.55 : 0.0;
  sky.uniforms.uFever.value = THREE.MathUtils.lerp(sky.uniforms.uFever.value, targetFeverGlow, dt * 2.5);
  sky.group.position.copy(state.sleighPos);

  applyKeyboardAim(dt);
  updateSleighAndCamera(dt);
  updateWorldEntities(dt);
  updateAimTarget();
  updateGifts(dt);
  updateSnowfall(dt);
  updateHud();

  renderer.render(scene, camera);
}

// Boot immediately into the live interactive 3D Christmas scene!
resetGame(false);
requestAnimationFrame(animate);
