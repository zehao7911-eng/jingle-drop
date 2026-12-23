import * as THREE from '../vendor/three.module.min.js';
import { FestiveAudio } from './audio.js';
import { getTexturePack, createTwilightEnvMap } from './textures.js';
import { CinematicPostFX } from './postfx.js';
import { PlanarReflector } from './reflector.js';
import {
  createSkyDome,
  createAlpineHorizon,
  createSleighRig,
  createGiftMesh,
  createCottage,
  createGarlandArchway,
  createInstancedPineForest,
  createInstancedRoadFences,
  mergeGroupByMaterial,
  createMarketStall,
  createFloatingBell,
  createGrandTree,
  createCandyLamp,
  createSnowman,
  createAimVisualizer
} from './models.js';

// ---------------------------------------------------------------------------
// Constants & Tuning
// ---------------------------------------------------------------------------
const RUN_DURATION = 50.0;
const ACT2_TIME = 16.0;
const ACT3_TIME = 37.0;
const GRAVITY = 34.0;
const THROW_COOLDOWN = 0.18;
const FEVER_THRESHOLD = 5;
const FEVER_DURATION = 7.0;
const PLAZA_CENTER = new THREE.Vector3(0, 0, -256);
const ORBIT_RADIUS = 26.5;
const BEST_SCORE_KEY = 'jingle_drop_best_score_v3';

// Winding S-Curve Alpine Valley Centerline
function getValleyX(z) {
  if (z >= -8 || z <= -222) return 0;
  const u = THREE.MathUtils.clamp((-8 - z) / (222 - 8), 0, 1);
  const envelope = Math.sin(u * Math.PI);
  return Math.sin(u * Math.PI * 2.0) * 14.5 * envelope;
}

function getValleySlope(z) {
  const dz = 0.5;
  return (getValleyX(z - dz) - getValleyX(z + dz)) / (2 * dz);
}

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
const crystalSegs = Array.from(document.querySelectorAll('.crystal-seg'));
const crystalRow = document.querySelector('.crystal-row');
const feverTimerTrack = document.getElementById('fever-timer-track');
const feverFill = document.getElementById('fever-fill');
const feverBanner = document.getElementById('fever-banner');
const camBtn = document.getElementById('cam-btn');
const camText = document.getElementById('cam-text');
const muteBtn = document.getElementById('mute-btn');
const muteSvgOn = document.getElementById('mute-svg-on');
const muteSvgOff = document.getElementById('mute-svg-off');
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
// Three.js Renderer, HDR Bloom, Real-Time Planar Reflector & Twilight EnvMap
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false, // MSAA handled inside CinematicPostFX HDR scene target!
  powerPreference: 'high-performance'
});
const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(dpr);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;

const postfx = new CinematicPostFX(renderer);
postfx.setSize(window.innerWidth, window.innerHeight, dpr);

const reflector = new PlanarReflector(0.09);
reflector.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x081329, 0.0058);
scene.environment = createTwilightEnvMap(renderer);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.5,
  680
);

// Rich High-Contrast Nordic Twilight Lighting (deep cobalt shadows -> warm amber lanterns POP!)
const hemiLight = new THREE.HemisphereLight(0x4b74b8, 0x101c38, 0.65);
scene.add(hemiLight);

const moonDirLight = new THREE.DirectionalLight(0xaad0ff, 1.25);
moonDirLight.position.set(34, 60, 28);
moonDirLight.castShadow = true;
const shadowRes = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 512 : 1024;
moonDirLight.shadow.mapSize.set(shadowRes, shadowRes);
moonDirLight.shadow.camera.near = 10;
moonDirLight.shadow.camera.far = 145;
moonDirLight.shadow.camera.left = -38;
moonDirLight.shadow.camera.right = 38;
moonDirLight.shadow.camera.top = 38;
moonDirLight.shadow.camera.bottom = -38;
moonDirLight.shadow.bias = -0.0005;
scene.add(moonDirLight);
scene.add(moonDirLight.target);

// Pooled Real Warm Amber PointLights (3 fast physical warm lights nearest Santa!)
const WARM_POOL_SIZE = 3;
const warmLightPool = [];
for (let i = 0; i < WARM_POOL_SIZE; i++) {
  const pl = new THREE.PointLight(0xff9e3d, 0, 25, 1.5);
  scene.add(pl);
  warmLightPool.push(pl);
}
const staticLightAnchors = []; // { pos: Vector3, intensity: number }

// Dynamic Golden Impact Flash Light (lights up the entire snow yard on chimney hits!)
const impactLight = new THREE.PointLight(0xffbd4a, 0, 34);
scene.add(impactLight);

// Sky Dome + Continuous Heightfield Alpine Mountain Panorama + Crystal Spires
const sky = createSkyDome();
scene.add(sky.group);
scene.add(createAlpineHorizon(-135));

const audio = new FestiveAudio();
const texPack = getTexturePack();

// ---------------------------------------------------------------------------
// Curved Normal-Mapped Snow Valley, Mirror-Reflective Cobblestone Road & Glacial Ice!
// ---------------------------------------------------------------------------
function buildTerrain() {
  const terrainGroup = new THREE.Group();

  // 1. Sculpted Rolling Sparkling Snow Valley (lightweight crisp terrain!)
  const groundGeo = new THREE.PlaneGeometry(310, 460, 44, 68);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const gx = pos.getX(i);
    const gy = pos.getY(i);
    const worldZ = -135 - gy;
    const centerX = getValleyX(worldZ);
    const distFromRoad = Math.abs(gx - centerX);

    let elev = 0;
    if (distFromRoad > 18) {
      const hill = Math.min((distFromRoad - 18) / 30, 2.2);
      elev = hill * hill * 8.6 + Math.sin(worldZ * 0.06 + gx * 0.09) * 2.1;
    } else {
      elev = Math.sin(gx * 0.24 + worldZ * 0.08) * 0.08;
    }

    const distPlaza = Math.hypot(gx - PLAZA_CENTER.x, worldZ - PLAZA_CENTER.z);
    if (distPlaza < 36) {
      elev *= THREE.MathUtils.clamp((distPlaza - 24) / 12, 0, 1);
    }
    pos.setZ(i, elev);
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xdce8fa,
    map: texPack.snow.map,
    normalMap: texPack.snow.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: texPack.snow.roughnessMap,
    roughness: 0.76,
    metalness: 0.06
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -135);
  ground.receiveShadow = true;
  terrainGroup.add(ground);

  // 2. Real-Time Mirror-Reflective Frosted Cobblestone Boulevard Ribbon!
  const roadSegs = 128;
  const roadHalfW = 5.15;
  const roadVerts = [];
  const roadUvs = [];
  const roadIdx = [];
  const zStart = 18;
  const zEnd = PLAZA_CENTER.z + 24.2;

  for (let i = 0; i <= roadSegs; i++) {
    const u = i / roadSegs;
    const z = THREE.MathUtils.lerp(zStart, zEnd, u);
    const cx = getValleyX(z);
    const slope = getValleySlope(z);
    const len = Math.hypot(1, slope);
    const nx = 1 / len;
    const nz = slope / len;

    roadVerts.push(cx - nx * roadHalfW, 0.09, z - nz * roadHalfW);
    roadVerts.push(cx + nx * roadHalfW, 0.09, z + nz * roadHalfW);
    roadUvs.push(0, u, 1, u);

    if (i < roadSegs) {
      const base = i * 2;
      roadIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIdx);
  roadGeo.computeVertexNormals();

  const roadMat = reflector.createReflectiveRoadMaterial(texPack.road);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  terrainGroup.add(roadMesh);
  reflector.registerMesh(roadMesh);

  // 3. Real-Time Mirror-Reflective Cracked Glacial Ice Ponds & Grand Starlight Square Lake!
  const pondIceMat = reflector.createReflectiveIceMaterial({
    map: texPack.ice.map,
    normalMap: texPack.ice.normalMap,
    repeatScale: 2.2
  });

  const pondA = new THREE.Mesh(new THREE.CircleGeometry(14.5, 36), pondIceMat);
  pondA.rotation.x = -Math.PI / 2;
  pondA.scale.set(0.85, 1.75, 1);
  pondA.position.set(getValleyX(-138) - 18.5, 0.09, -138);
  terrainGroup.add(pondA);
  reflector.registerMesh(pondA);

  const pondB = new THREE.Mesh(new THREE.CircleGeometry(12.5, 36), pondIceMat);
  pondB.rotation.x = -Math.PI / 2;
  pondB.scale.set(0.8, 1.65, 1);
  pondB.position.set(getValleyX(-186) + 19.5, 0.09, -186);
  terrainGroup.add(pondB);
  reflector.registerMesh(pondB);

  const plazaIceMat = reflector.createReflectiveIceMaterial({
    map: texPack.ice.map,
    normalMap: texPack.ice.normalMap,
    repeatScale: 3.4
  });
  const plazaIceRing = new THREE.Mesh(new THREE.RingGeometry(10.8, 24.0, 56), plazaIceMat);
  plazaIceRing.rotation.x = -Math.PI / 2;
  plazaIceRing.position.set(PLAZA_CENTER.x, 0.09, PLAZA_CENTER.z);
  terrainGroup.add(plazaIceRing);
  reflector.registerMesh(plazaIceRing);

  const plazaRim = new THREE.Mesh(
    new THREE.RingGeometry(23.8, 25.8, 56),
    new THREE.MeshStandardMaterial({ color: 0xecf4ff, roughness: 0.72 })
  );
  plazaRim.rotation.x = -Math.PI / 2;
  plazaRim.position.set(PLAZA_CENTER.x, 0.1, PLAZA_CENTER.z);
  terrainGroup.add(plazaRim);

  // Static village props group (merged cleanly by material into ~12 draw calls!)
  const staticPropsGroup = new THREE.Group();
  const pineSpecs = [];
  const fenceSpecs = [];

  // 4. Overhead Glowing Garland Archways with Real Warm Light Anchors!
  const archZs = [-16, -68, -118, -170, -220];
  archZs.forEach((az) => {
    const cx = getValleyX(az);
    const yaw = Math.atan(getValleySlope(az));
    const arch = createGarlandArchway(12.2, 10.8);
    arch.position.set(cx, 0, az);
    arch.rotation.y = yaw;
    staticPropsGroup.add(arch);
    staticLightAnchors.push({ pos: new THREE.Vector3(cx, 7.6, az), intensity: 7.5 });
  });

  // 5. Dense Forested Valley (InstancedMesh!), Candy Lampposts, Snow-Capped Wooden Railings & Market Stalls!
  for (let z = 12; z >= -226; z -= 11) {
    const cx = getValleyX(z);
    const yaw = Math.atan(getValleySlope(z));

    if (z <= -4 && z >= -220 && Math.abs(z) % 22 < 11) {
      const lampL = createCandyLamp();
      lampL.position.set(cx - 5.9, 0, z);
      lampL.rotation.y = yaw;
      staticPropsGroup.add(lampL);
      staticLightAnchors.push({ pos: new THREE.Vector3(cx - 5.0, 4.2, z), intensity: 6.5 });

      const lampR = createCandyLamp();
      lampR.position.set(cx + 5.9, 0, z - 5.5);
      lampR.rotation.y = yaw + Math.PI;
      staticPropsGroup.add(lampR);
      staticLightAnchors.push({ pos: new THREE.Vector3(cx + 5.0, 4.2, z - 5.5), intensity: 6.5 });
    }

    if (z <= -8 && z >= -214 && Math.abs(z) % 22 >= 11) {
      [-1, 1].forEach((side) => {
        fenceSpecs.push({ x: cx + side * 5.6, z, rotY: yaw });
      });
    }

    [-1, 1].forEach((side) => {
      for (let k = 0; k < 4; k++) {
        const px = cx + side * (16.5 + k * 7.8 + ((Math.abs(z * 13 + k * 7) % 10) * 0.55));
        const pz = z + ((k * 4.5 + side * 3.2) % 8);
        const pScale = 1.0 + ((Math.abs(z * 7 + k * 19) % 10) * 0.14);
        const decorated = k === 0 && (Math.abs(z) % 22 < 11);
        const dist = Math.abs(px - cx);
        const hillY = dist > 18 ? Math.pow(Math.min((dist - 18) / 30, 2.2), 2) * 8.2 : 0;
        pineSpecs.push({ x: px, y: Math.max(0, hillY - 0.35), z: pz, scale: pScale, decorated });
      }
    });
  }

  // Cozy Market Stalls nestled in Frostbridge Market (Act 2)
  const stallSpecs = [
    { z: -100, side: 1 },
    { z: -130, side: -1 },
    { z: -162, side: 1 },
    { z: -194, side: -1 }
  ];
  stallSpecs.forEach((st, i) => {
    const stall = createMarketStall(i);
    const cx = getValleyX(st.z);
    stall.position.set(cx + st.side * 8.6, 0, st.z);
    stall.rotation.y = st.side > 0 ? -Math.PI * 0.52 : Math.PI * 0.52;
    staticPropsGroup.add(stall);
    staticLightAnchors.push({ pos: new THREE.Vector3(cx + st.side * 8.2, 2.8, st.z), intensity: 5.5 });
  });

  // Lush triple pine forest amphitheater framing the Grand Starlight Square & hillside!
  for (let ring = 0; ring < 3; ring++) {
    const count = ring === 0 ? 24 : ring === 1 ? 34 : 40;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.14;
      const r = (ring === 0 ? 32 : ring === 1 ? 45 : 60) + (i % 3) * 4.2;
      const px = PLAZA_CENTER.x + Math.cos(a) * r;
      const pz = PLAZA_CENTER.z + Math.sin(a) * r;
      if (pz > PLAZA_CENTER.z + 21 && Math.abs(px) < 14) continue;
      const distFromCenter = Math.hypot(px - PLAZA_CENTER.x, pz - PLAZA_CENTER.z);
      const slopeLift = distFromCenter > 36 ? Math.min((distFromCenter - 36) * 0.22, 7.5) : 0;
      pineSpecs.push({
        x: px,
        y: slopeLift,
        z: pz,
        scale: (ring === 0 ? 1.35 : ring === 1 ? 1.9 : 2.3) + (i % 3) * 0.25,
        decorated: ring === 0 && i % 3 === 0
      });
    }
  }

  // Cheerful roadside snowmen
  const snowmanSpots = [
    [-6.6, -14, 0.5],
    [6.6, -42, -0.6],
    [-6.7, -86, 0.4],
    [6.7, -142, -0.45],
    [-6.7, -188, 0.5],
    [-13.5, PLAZA_CENTER.z + 18, 0.4],
    [13.5, PLAZA_CENTER.z + 18, -0.4]
  ];
  snowmanSpots.forEach(([ox, sz, rot]) => {
    const sm = createSnowman(0.95);
    sm.group.position.set(getValleyX(sz) + ox, 0, sz);
    sm.group.rotation.y = rot;
    staticPropsGroup.add(sm.group);
  });

  // Batch ALL lamps, archways, market stalls & roadside snowmen into ~12 draw calls!
  mergeGroupByMaterial(staticPropsGroup);
  terrainGroup.add(staticPropsGroup);

  // Build ALL 270+ sculpted branch-frond pine trees in just 4 InstancedMesh draw calls!
  const pineForest = createInstancedPineForest(pineSpecs);
  terrainGroup.add(pineForest);
  reflector.registerHidden(pineForest);

  // Build ALL roadside snow-capped railings in just 2 InstancedMesh draw calls!
  const roadFences = createInstancedRoadFences(fenceSpecs, 6.4);
  terrainGroup.add(roadFences);
  reflector.registerHidden(roadFences);

  scene.add(terrainGroup);
}
buildTerrain();

// ---------------------------------------------------------------------------
// 3-Depth Cinematic Bokeh Snowfall System
// ---------------------------------------------------------------------------
function createSnowLayer(count, size, speedBase, spread, spriteMap, opacity) {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = Math.random() * 38;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
    speeds[i] = speedBase + Math.random() * 2.8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0xffffff,
      map: spriteMap,
      size,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  scene.add(points);
  return { points, geo, speeds, count, spread };
}

const snowMid = createSnowLayer(520, 0.62, 2.5, 92, texPack.snowSprite, 0.85);
const snowBokeh = createSnowLayer(85, 2.35, 3.6, 52, texPack.bokehSnowSprite, 0.4);

// ---------------------------------------------------------------------------
// Sleigh Rig & Luminous Aim Visualizer
// ---------------------------------------------------------------------------
const sleigh = createSleighRig();
scene.add(sleigh.root);

const aimViz = createAimVisualizer(20);
scene.add(aimViz.group);

// ---------------------------------------------------------------------------
// Dynamic World Entities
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
  feverBlend: 0,
  flashIntensity: 0,
  shakeIntensity: 0,
  camMode: 'action', // 'action' | 'wide'
  throwCooldown: 0,
  throwAnim: 0,
  sleighPos: new THREE.Vector3(0, 11.2, 6.2),
  sleighYaw: 0,
  sleighBank: 0,
  orbitAngle: Math.PI * 0.5,
  inOrbit: false,
  pointerNdc: new THREE.Vector2(0.15, -0.06),
  hasPointerMoved: false,
  aimTargetPos: new THREE.Vector3(8.5, 6.6, -22),
  lockedTarget: null,
  hintHidden: false,
  paletteCounter: 0,
  fireworkTimer: 0,
  trailTimer: 0,
  bestScore: Number(localStorage.getItem(BEST_SCORE_KEY) || 0)
};

const tmpV1 = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpProj = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -4.5);

// ---------------------------------------------------------------------------
// Build Choreographed 3-Act Curved Alpine Village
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

  const curveLayout = [
    // Act 1: Pine Valley
    { type: 'standard', side: 1, offset: 9.2, z: -22 },
    { type: 'standard', side: -1, offset: 9.8, z: -36 },
    { type: 'standard', side: 1, offset: 10.0, z: -50 },
    { type: 'vip', side: -1, offset: 10.6, z: -63 },
    { type: 'standard', side: 1, offset: 9.8, z: -76 },
    { type: 'standard', side: -1, offset: 10.0, z: -90 },

    // Act 2: Frostbridge Market
    { type: 'gremlin', side: -1, offset: 10.0, z: -108 },
    { type: 'standard', side: 1, offset: 10.4, z: -115 },
    { type: 'vip', side: 1, offset: 10.6, z: -131 },
    { type: 'standard', side: -1, offset: 10.0, z: -140 },
    { type: 'gremlin', side: 1, offset: 10.0, z: -154 },
    { type: 'standard', side: -1, offset: 10.2, z: -162 },
    { type: 'vip', side: -1, offset: 10.6, z: -176 },
    { type: 'gremlin', side: 1, offset: 10.2, z: -183 },
    { type: 'standard', side: -1, offset: 10.0, z: -198 },
    { type: 'vip', side: 1, offset: 10.6, z: -206 },
    { type: 'gremlin', side: -1, offset: 10.2, z: -218 }
  ];

  curveLayout.forEach((cfg, idx) => {
    const cx = getValleyX(cfg.z);
    const roadYaw = Math.atan(getValleySlope(cfg.z));
    const cottage = createCottage({
      id: idx,
      type: cfg.type,
      x: cx + cfg.side * cfg.offset,
      z: cfg.z,
      rotY: roadYaw + (cfg.side > 0 ? -0.88 : 0.88),
      paletteIdx: idx
    });
    cottage.group.updateMatrixWorld(true);
    cottage.chimneyWorldPos.copy(cottage.chimneyTopLocal).applyMatrix4(cottage.group.matrixWorld);
    worldGroup.add(cottage.group);
    cottages.push(cottage);
  });

  // Act 3: 4 Grand Plaza VIP Clocktower Chalets ringing the Frozen Lake & Cathedral Tree!
  const plazaChalets = [
    { x: -18.5, z: PLAZA_CENTER.z + 14.5, rotY: 0.68 },
    { x: 18.5, z: PLAZA_CENTER.z + 14.5, rotY: -0.68 },
    { x: 18.8, z: PLAZA_CENTER.z - 14.5, rotY: -2.45 },
    { x: -18.8, z: PLAZA_CENTER.z - 14.5, rotY: 2.45 }
  ];
  plazaChalets.forEach((p, k) => {
    const idx = curveLayout.length + k;
    const cottage = createCottage({
      id: idx,
      type: 'vip',
      x: p.x,
      z: p.z,
      rotY: p.rotY,
      paletteIdx: idx
    });
    cottage.group.updateMatrixWorld(true);
    cottage.chimneyWorldPos.copy(cottage.chimneyTopLocal).applyMatrix4(cottage.group.matrixWorld);
    worldGroup.add(cottage.group);
    cottages.push(cottage);
  });

  // Floating Golden Jingle Bells
  const bellSpecs = [
    [getValleyX(-72), 11.4, -72],
    [getValleyX(-146), 11.6, -146],
    [getValleyX(-192), 11.6, -192],
    [14.6, 13.8, PLAZA_CENTER.z],
    [-14.6, 13.8, PLAZA_CENTER.z]
  ];
  bellSpecs.forEach(([bx, by, bz], idx) => {
    const bell = createFloatingBell(idx, bx, by, bz);
    worldGroup.add(bell.group);
    floatingBells.push(bell);
  });

  grandTree = createGrandTree(PLAZA_CENTER.x, PLAZA_CENTER.z);
  worldGroup.add(grandTree.group);
}

// Assign the 6 physical warm amber PointLights to the nearest lamps & awakened cottages around Santa!
function updateWarmLightPool() {
  const sx = state.sleighPos.x;
  const sz = state.sleighPos.z - 10;
  const candidates = [];

  for (let i = 0; i < staticLightAnchors.length; i++) {
    const a = staticLightAnchors[i];
    const d2 = (a.pos.x - sx) * (a.pos.x - sx) + (a.pos.z - sz) * (a.pos.z - sz);
    if (d2 < 2400) candidates.push({ pos: a.pos, intensity: a.intensity, d2 });
  }
  for (let i = 0; i < cottages.length; i++) {
    const c = cottages[i];
    if (!c.delivered) continue;
    const p = c.group.position;
    const d2 = (p.x - sx) * (p.x - sx) + (p.z - sz) * (p.z - sz);
    if (d2 < 2200) {
      candidates.push({
        pos: tmpV2.set(p.x, 3.5, p.z).clone(),
        intensity: 8.5,
        d2: d2 * 0.72 // Prioritize lit cottages so awakened houses bathe snow in warm hearth glow!
      });
    }
  }

  candidates.sort((a, b) => a.d2 - b.d2);
  for (let i = 0; i < WARM_POOL_SIZE; i++) {
    const pl = warmLightPool[i];
    if (i < candidates.length) {
      pl.position.copy(candidates[i].pos);
      pl.intensity = candidates[i].intensity;
    } else {
      pl.intensity = 0;
    }
  }
}

// ---------------------------------------------------------------------------
// HUD & World Popup Helpers
// ---------------------------------------------------------------------------
function spawnWorldPopup(worldPos, text, kind = 'nice') {
  tmpProj.copy(worldPos).project(camera);
  if (tmpProj.z > 1) return;
  const sx = (tmpProj.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-tmpProj.y * 0.5 + 0.5) * window.innerHeight;

  const el = document.createElement('div');
  el.className = `world-popup ${kind}`;
  el.textContent = text;
  el.style.left = `${Math.max(54, Math.min(window.innerWidth - 54, sx))}px`;
  el.style.top = `${Math.max(72, Math.min(window.innerHeight - 54, sy))}px`;
  popupLayer.appendChild(el);
  window.setTimeout(() => el.remove(), 980);
}

function showActToast(title, subtitle) {
  actToastTitle.textContent = title;
  actToastSub.textContent = subtitle;
  actToast.classList.remove('hidden');
  actToast.style.animation = 'none';
  void actToast.offsetWidth;
  actToast.style.animation = '';
  window.clearTimeout(showActToast._tid);
  showActToast._tid = window.setTimeout(() => {
    actToast.classList.add('hidden');
  }, 2450);
}

const hudCache = {
  score: -1,
  gifts: -1,
  combo: -1,
  sec: -1,
  urgent: null,
  fever: null,
  charge: -1
};

function updateHud() {
  if (hudCache.score !== state.score) {
    hudCache.score = state.score;
    scoreEl.textContent = state.score.toLocaleString();
  }
  if (hudCache.gifts !== state.giftsDelivered) {
    hudCache.gifts = state.giftsDelivered;
    giftsEl.textContent = String(state.giftsDelivered);
  }
  if (hudCache.combo !== state.combo) {
    hudCache.combo = state.combo;
    if (state.combo >= 2) {
      comboBadge.classList.remove('hidden');
      comboValueEl.textContent = `x${state.combo}`;
    } else {
      comboBadge.classList.add('hidden');
    }
  }

  const remaining = Math.max(0, RUN_DURATION - state.runTime);
  const sec = Math.ceil(remaining);
  if (hudCache.sec !== sec) {
    hudCache.sec = sec;
    timerText.textContent = `${sec}s`;
  }
  // GPU-composited transform (zero layout reflow!)
  timerFill.style.transform = `scaleX(${(remaining / RUN_DURATION).toFixed(4)})`;
  const urgent = remaining <= 10 && state.mode === 'PLAYING';
  if (hudCache.urgent !== urgent) {
    hudCache.urgent = urgent;
    timerFill.classList.toggle('urgent', urgent);
  }

  const isFever = state.feverTimer > 0;
  if (hudCache.fever !== isFever) {
    hudCache.fever = isFever;
    feverShell.classList.toggle('active', isFever);
    feverBanner.classList.toggle('hidden', !isFever);
    crystalRow.classList.toggle('hidden', isFever);
    feverTimerTrack.classList.toggle('hidden', !isFever);
  }

  if (isFever) {
    feverFill.style.transform = `scaleX(${(state.feverTimer / FEVER_DURATION).toFixed(4)})`;
  } else if (hudCache.charge !== state.feverCharge) {
    hudCache.charge = state.feverCharge;
    crystalSegs.forEach((seg, i) => {
      seg.classList.toggle('filled', i < state.feverCharge);
    });
  }
}

function pulseComboBadge() {
  comboBadge.classList.add('pop');
  window.setTimeout(() => comboBadge.classList.remove('pop'), 150);
}

// ---------------------------------------------------------------------------
// Zero-GC Pooled Luminous Sprite Particles, Hearth Bursts, Shockwaves & 3D Fireworks
// ---------------------------------------------------------------------------
const CONFETTI_COLORS = [0xff4d64, 0xffdf66, 0x3ef5a8, 0x66d4ff, 0xf472ff, 0xffffff];
const particleMatCache = new Map();

function getCachedSpriteMat(sprite, color) {
  const key = `${sprite.uuid}_${color}`;
  let mat = particleMatCache.get(key);
  if (!mat) {
    mat = new THREE.SpriteMaterial({
      map: sprite,
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    particleMatCache.set(key, mat);
  }
  return mat;
}

const MAX_PARTICLES = 180;

function spawnSpriteParticle(origin, vel, {
  color = 0xffe478,
  scale = 1.0,
  life = 0.65,
  gravity = 9.0,
  sprite = texPack.starSparkSprite
} = {}) {
  if (particles.length >= MAX_PARTICLES) return;
  const mat = getCachedSpriteMat(sprite, color);
  const s = new THREE.Sprite(mat);
  s.position.copy(origin);
  s.scale.set(scale, scale, 1);
  worldGroup.add(s);
  particles.push({ mesh: s, vel, life, maxLife: life, baseScale: scale, gravity });
}

function spawnConfettiBurst(origin, count = 20, speedScale = 1, goldOnly = false) {
  for (let i = 0; i < count; i++) {
    const col = goldOnly
      ? (i % 2 === 0 ? 0xffdc66 : 0xfff8cc)
      : CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const ang = Math.random() * Math.PI * 2;
    const spd = (3.8 + Math.random() * 6.8) * speedScale;
    spawnSpriteParticle(
      origin,
      new THREE.Vector3(
        Math.cos(ang) * spd,
        (6.0 + Math.random() * 7.8) * speedScale,
        Math.sin(ang) * spd
      ),
      {
        color: col,
        scale: (0.72 + Math.random() * 0.6) * speedScale,
        life: 0.72 + Math.random() * 0.42,
        gravity: 13.5,
        sprite: i % 3 === 0 ? texPack.warmGlowSprite : texPack.starSparkSprite
      }
    );
  }
}

function spawnSnowPuff(origin) {
  for (let i = 0; i < 10; i++) {
    const ang = Math.random() * Math.PI * 2;
    spawnSpriteParticle(
      origin,
      new THREE.Vector3(
        Math.cos(ang) * (2.2 + Math.random() * 3.0),
        2.6 + Math.random() * 3.2,
        Math.sin(ang) * (2.2 + Math.random() * 3.0)
      ),
      {
        color: 0xe6f4ff,
        scale: 1.15,
        life: 0.48 + Math.random() * 0.18,
        gravity: 9.5,
        sprite: texPack.bokehSnowSprite
      }
    );
  }
}

function spawnTrailSpark(origin, color = 0xffe478, scale = 0.72, sprite = texPack.starSparkSprite) {
  spawnSpriteParticle(
    origin,
    new THREE.Vector3(
      (Math.random() - 0.5) * 1.0,
      0.32 + Math.random() * 0.85,
      (Math.random() - 0.5) * 1.0
    ),
    { color, scale, life: 0.38, gravity: 0.6, sprite }
  );
}

function spawnShockwave(origin, color = 0xffe066, maxRadius = 6.8) {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.15, 36), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.copy(origin);
  mesh.position.y += 0.22;
  worldGroup.add(mesh);
  shockwaves.push({ mesh, mat, age: 0, duration: 0.54, maxRadius });
}

function triggerImpactFlash(worldPos, colorHex = 0xffbe4d, intensity = 14, shake = 0.14) {
  impactLight.position.copy(worldPos);
  impactLight.position.y += 2.2;
  impactLight.color.setHex(colorHex);
  impactLight.intensity = intensity;
  state.shakeIntensity = Math.max(state.shakeIntensity, shake);
  if (intensity >= 16) {
    state.flashIntensity = Math.max(state.flashIntensity, 0.65);
  }
}

function spawnFirework(origin) {
  audio.playFirework();
  const baseCol = CONFETTI_COLORS[Math.floor(Math.random() * (CONFETTI_COLORS.length - 1))];
  spawnSpriteParticle(origin, new THREE.Vector3(0, 0.5, 0), {
    color: 0xffffff,
    scale: 6.2,
    life: 0.26,
    gravity: 0,
    sprite: texPack.warmGlowSprite
  });

  for (let i = 0; i < 30; i++) {
    const col = i % 3 === 0 ? 0xfff8cc : baseCol;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const spd = 7.5 + Math.random() * 9.5;
    spawnSpriteParticle(
      origin,
      new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd + 2.2,
        Math.sin(phi) * Math.sin(theta) * spd
      ),
      {
        color: col,
        scale: 1.35 + Math.random() * 0.6,
        life: 0.95 + Math.random() * 0.55,
        gravity: 6.2,
        sprite: texPack.starSparkSprite
      }
    );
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
  let bestScore = 0.175;

  const considerTarget = (kind, obj, worldPos, radiusBonus = 0) => {
    const dist = worldPos.distanceTo(state.sleighPos);
    if (dist > 68 || dist < 4) return;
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
      considerTarget('cottage', c, c.chimneyWorldPos, 0.018);
    }
  }
  for (const b of floatingBells) {
    if (!b.hit) {
      considerTarget('bell', b, b.group.position, 0.028);
    }
  }
  if (grandTree && (state.act === 3 || state.sleighPos.z < -200)) {
    considerTarget('tree', grandTree, grandTree.starWorldPos, 0.065);
    const treeCrown = new THREE.Vector3(PLAZA_CENTER.x, 14.0, PLAZA_CENTER.z);
    tmpProj.copy(treeCrown).project(camera);
    if (tmpProj.z >= -1 && tmpProj.z <= 1) {
      const crownDist = Math.hypot(
        tmpProj.x - state.pointerNdc.x,
        (tmpProj.y - state.pointerNdc.y) * 0.72
      );
      if (crownDist - 0.055 < bestScore) {
        bestScore = crownDist - 0.055;
        bestTarget = { kind: 'tree', obj: grandTree, pos: grandTree.starWorldPos.clone() };
      }
    }
  }

  state.lockedTarget = bestTarget;

  if (bestTarget) {
    state.aimTargetPos.copy(bestTarget.pos);
  } else {
    raycaster.setFromCamera(state.pointerNdc, camera);
    const hit = raycaster.ray.intersectPlane(groundPlane, tmpV1);
    if (hit && hit.distanceTo(state.sleighPos) < 66) {
      state.aimTargetPos.copy(hit);
    } else {
      raycaster.ray.at(30, state.aimTargetPos);
      state.aimTargetPos.y = Math.max(2.5, Math.min(18, state.aimTargetPos.y));
    }
  }

  updateAimVisualizerGeometry();
}

function updateAimVisualizerGeometry() {
  const start = getSantaThrowOrigin(tmpV1);
  const end = state.aimTargetPos;
  const dist = start.distanceTo(end);
  const flightTime = THREE.MathUtils.clamp(dist / 45, 0.3, 0.56);
  const vel = solveBallisticVelocity(start, end, flightTime, tmpV2);

  let arcColor = 0xffe478;
  let reticleScale = 1.0;
  if (state.lockedTarget) {
    if (state.lockedTarget.kind === 'cottage' && !state.lockedTarget.obj.isOpen) {
      arcColor = 0xff5a66;
      reticleScale = 1.08;
    } else if (state.lockedTarget.kind === 'bell' || state.lockedTarget.kind === 'tree') {
      arcColor = 0xfff580;
      reticleScale = 1.38;
    } else {
      arcColor = 0x52ffbc;
      reticleScale = 1.24 + Math.sin(state.elapsed * 10) * 0.08;
    }
  }

  const count = aimViz.dots.length;
  const flowPhase = (state.elapsed * 2.2) % 1;
  for (let i = 0; i < count; i++) {
    const u = (i + flowPhase) / count;
    const t = u * flightTime;
    const dot = aimViz.dots[i];
    dot.position.set(
      start.x + vel.x * t,
      start.y + vel.y * t - 0.5 * GRAVITY * t * t,
      start.z + vel.z * t
    );
    dot.material.color.setHex(arcColor);
    const sz = 0.62 + Math.sin(u * Math.PI) * 0.5;
    dot.scale.set(sz, sz, 1);
  }

  aimViz.reticle.position.copy(end);
  aimViz.reticle.position.y += 0.16;
  aimViz.reticle.rotation.y = state.elapsed * 2.6;
  aimViz.reticle.scale.setScalar(reticleScale);
  aimViz.outerMat.color.setHex(arcColor);
}

// ---------------------------------------------------------------------------
// Gift Launching & Chain-Reaction Deliveries
// ---------------------------------------------------------------------------
function launchSingleGift(startPos, targetPos, intendedTarget, isBonus = false) {
  const isFever = state.feverTimer > 0;
  const dist = startPos.distanceTo(targetPos);
  const flightTime = THREE.MathUtils.clamp(dist / 45, 0.3, 0.56);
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
    spin: new THREE.Vector3(5 + Math.random() * 4, 6 + Math.random() * 4, 3 + Math.random() * 3)
  });
}

function triggerThrow() {
  if (state.mode === 'FINISHED') return;

  if (state.mode === 'READY') {
    state.mode = 'PLAYING';
    audio.startMusic();
  } else {
    audio.unlock();
  }

  if (state.throwCooldown > 0) return;

  const isFever = state.feverTimer > 0;
  state.throwCooldown = isFever ? THROW_COOLDOWN * 0.8 : THROW_COOLDOWN;
  state.throwAnim = 1.0;
  state.giftsThrown++;

  audio.playToss(isFever);

  const startPos = getSantaThrowOrigin(new THREE.Vector3());
  const aimPos = state.aimTargetPos.clone();
  const locked = state.lockedTarget ? { ...state.lockedTarget } : null;

  launchSingleGift(startPos, aimPos, locked, false);

  if (isFever) {
    const candidates = findNearestUnlitTargets(aimPos, locked ? locked.obj : null, 2, 48);
    candidates.forEach((cand) => {
      launchSingleGift(startPos, cand.pos, cand, true);
    });
    for (let k = candidates.length; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const fanPos = aimPos.clone().add(new THREE.Vector3(side * 4.5, 0, -2.5));
      launchSingleGift(startPos, fanPos, null, true);
    }
  }
}

function findNearestUnlitTargets(fromPos, excludeObj, limit = 2, maxDist = 46) {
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

function awardComboAndFever(isSpecial = false) {
  state.combo++;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  pulseComboBadge();

  if (state.feverTimer <= 0) {
    state.feverCharge = Math.min(FEVER_THRESHOLD, state.feverCharge + (isSpecial ? 2 : 1));
    if (state.feverCharge >= FEVER_THRESHOLD) {
      state.feverCharge = 0;
      state.feverTimer = FEVER_DURATION;
      audio.playFeverStart();
      triggerImpactFlash(state.sleighPos, 0xffd466, 18, 0.24);
      spawnConfettiBurst(state.sleighPos.clone().add(new THREE.Vector3(0, 1, -2)), 26, 1.25, true);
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
  if (cottage.delivered) return false;
  if (cottage.type === 'gremlin' && !cottage.isOpen && !isBonus) return false;

  cottage.delivered = true;
  cottage.bounceTime = 1.0;
  cottage.beaconGroup.visible = false;

  // Snap cottage windows into illustrated warm hearth interiors (NO needsUpdate -> zero shader stall!)
  cottage.windowMat.map = texPack.windows.lit;
  cottage.windowMat.emissiveMap = texPack.windows.lit;
  cottage.windowMat.emissive.setHex(0xffb844);
  cottage.windowMat.emissiveIntensity = 2.6;
  cottage.porchGlow.material.opacity = 0.72;
  cottage.fairyLitGroup.visible = true;
  cottage.snowman.group.visible = true;

  state.housesLit++;
  state.giftsDelivered++;
  hideOnboardingHint();

  const isVip = cottage.type === 'vip';
  const isGremlin = cottage.type === 'gremlin';
  awardComboAndFever(isVip);

  const basePts = isVip ? 300 : isGremlin ? 200 : 100;
  const comboMult = 1 + Math.min(state.combo - 1, 8) * 0.22;
  const feverMult = state.feverTimer > 0 ? 1.5 : 1.0;
  const pts = Math.round(basePts * comboMult * feverMult);
  state.score += pts;

  audio.playHit(state.combo, isVip);
  triggerImpactFlash(cottage.chimneyWorldPos, isVip ? 0xffd466 : 0xffb347, isVip ? 16 : 12, isVip ? 0.2 : 0.11);
  spawnConfettiBurst(cottage.chimneyWorldPos, isVip ? 26 : 18, isVip ? 1.2 : 1.0, isVip);
  spawnShockwave(cottage.chimneyWorldPos, isVip ? 0xffe066 : 0x52ffbc, isVip ? 8.6 : 5.8);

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
  triggerImpactFlash(bell.group.position, 0xffe875, 18, 0.25);
  spawnConfettiBurst(bell.group.position, 32, 1.3, true);
  spawnShockwave(bell.group.position, 0xfff085, 14.5);
  spawnWorldPopup(bell.group.position, `+${pts} JINGLE BLAST!`, 'bell');

  const nearby = findNearestUnlitTargets(bell.group.position, null, 3, 58);
  nearby.forEach((cand) => {
    launchSingleGift(bell.group.position.clone(), cand.pos, cand, true);
  });
}

function hitGrandTreeStar() {
  if (!grandTree || grandTree.hitCooldown > 0) return;
  grandTree.hitCooldown = 0.5;

  state.giftsDelivered++;
  hideOnboardingHint();
  awardComboAndFever(true);

  if (grandTree.litTierCount < grandTree.tiers.length) {
    const tier = grandTree.tiers[grandTree.litTierCount];
    tier.lit = true;
    tier.mats.forEach((m) => {
      m.emissiveIntensity = 3.2;
    });
    grandTree.litTierCount++;
    grandTree.treeLight.intensity = 4.5 + grandTree.litTierCount * 1.4;
  }

  const allLit = grandTree.litTierCount >= grandTree.tiers.length;
  const pts = Math.round((allLit ? 450 : 250) * (state.feverTimer > 0 ? 1.5 : 1));
  state.score += pts;

  audio.playGrandTreeHit(grandTree.litTierCount);
  triggerImpactFlash(grandTree.starWorldPos, 0xffe066, 20, 0.25);
  spawnConfettiBurst(grandTree.starWorldPos, 30, 1.3, true);
  spawnShockwave(grandTree.starWorldPos, 0xffe875, 12.5);

  for (let i = 0; i < 2; i++) {
    const fwPos = grandTree.starWorldPos.clone().add(
      new THREE.Vector3((Math.random() - 0.5) * 18, 6 + Math.random() * 10, (Math.random() - 0.5) * 18)
    );
    spawnFirework(fwPos);
  }

  const text = allLit
    ? `+${pts} MERRY CHRISTMAS!`
    : `+${pts} TREE TIER ${grandTree.litTierCount}/6!`;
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

    if (Math.random() < 0.78) {
      spawnTrailSpark(
        g.pos,
        g.isFever ? CONFETTI_COLORS[i % CONFETTI_COLORS.length] : 0xffe478,
        g.isFever ? 0.98 : 0.68
      );
    }

    if (g.bounced) {
      if (g.pos.y < -1 || g.age > 1.3) {
        worldGroup.remove(g.mesh);
        activeGifts.splice(i, 1);
      }
      continue;
    }

    let resolved = false;

    for (const b of floatingBells) {
      if (!b.hit && g.pos.distanceTo(b.group.position) <= b.hitRadius) {
        hitFloatingBell(b);
        resolved = true;
        break;
      }
    }

    if (!resolved && grandTree && g.pos.distanceTo(grandTree.starWorldPos) <= 4.3) {
      hitGrandTreeStar();
      resolved = true;
    }

    if (!resolved) {
      for (const c of cottages) {
        if (c.delivered) continue;
        const horiz = Math.hypot(g.pos.x - c.chimneyWorldPos.x, g.pos.z - c.chimneyWorldPos.z);
        const dy = g.pos.y - c.chimneyWorldPos.y;
        if (horiz <= c.hitRadius && dy <= 2.1 && dy >= -1.8) {
          if (c.type === 'gremlin' && !c.isOpen && !g.isBonus) {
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
// World Entities, Curved Sleigh Flight, Dynamic Camera & Bokeh Snow
// ---------------------------------------------------------------------------
function updateWorldEntities(dt) {
  for (const c of cottages) {
    const dz = c.group.position.z - state.sleighPos.z;
    const inViewBand = state.act === 3 ? (c.group.position.z < -180) : (dz < 18 && dz > -115);
    c.group.visible = inViewBand;
    if (!inViewBand) continue;

    c.smokePuffs.forEach((sp) => {
      sp.phase = (sp.phase + dt * 0.45) % 1;
      const p = sp.phase;
      sp.mesh.position.set(
        c.chimneyTopLocal.x + Math.sin(p * 5 + c.id) * 0.35,
        c.chimneyTopLocal.y + p * 3.2,
        c.chimneyTopLocal.z + Math.cos(p * 4 + c.id) * 0.25
      );
      sp.mesh.scale.setScalar((1 - p) * 1.35 + 0.2);
    });

    if (c.type === 'gremlin' && !c.delivered && c.lidPivot && c.gremlinHead) {
      const wave = Math.sin(state.elapsed * 2.1 + c.lidPhase);
      c.isOpen = wave > -0.25;
      c.lidPivot.rotation.z = THREE.MathUtils.lerp(c.lidPivot.rotation.z, c.isOpen ? 1.85 : 0.0, dt * 11);
      const targetGY = c.chimneyTopLocal.y + (c.isOpen ? -0.55 : 0.5);
      c.gremlinHead.position.y = THREE.MathUtils.lerp(c.gremlinHead.position.y, targetGY, dt * 10);
      c.gremlinHead.visible = !c.isOpen || c.gremlinHead.position.y > c.chimneyTopLocal.y - 0.3;

      c.ringMat.color.setHex(c.isOpen ? 0x45ffaa : 0xff5964);
      c.pillarMat.color.setHex(c.isOpen ? 0x7dffbe : 0xff5964);
    }

    if (!c.delivered) {
      c.floatingIcon.rotation.y += dt * 2.3;
      c.floatingIcon.position.y = (c.type === 'vip' ? 2.8 : 2.25) + Math.sin(state.elapsed * 3.6 + c.id) * 0.28;
      const pulse = 1 + Math.sin(state.elapsed * 5.2 + c.id) * 0.1;
      c.beaconGroup.scale.set(pulse, 1, pulse);
    } else {
      if (c.bounceTime > 0) {
        c.bounceTime = Math.max(0, c.bounceTime - dt * 2.4);
        const s = Math.sin(c.bounceTime * Math.PI * 3) * c.bounceTime * 0.24;
        c.bodyGroup.scale.set(1 - s * 0.65, 1 + s, 1 - s * 0.65);
      } else {
        c.bodyGroup.scale.set(1, 1, 1);
      }

      c.fairyLights.forEach((fl) => {
        fl.mat.emissiveIntensity = 1.9 + 1.1 * Math.sin(state.elapsed * 6.8 + fl.phase);
      });

      const sm = c.snowman;
      sm.group.scale.setScalar(THREE.MathUtils.lerp(sm.group.scale.x, 0.82, dt * 6));
      sm.group.position.y = Math.abs(Math.sin(state.elapsed * 6.2 + c.id)) * 0.48;
      sm.leftArmPivot.rotation.z = Math.sin(state.elapsed * 9.5 + c.id) * 0.45;
      sm.rightArmPivot.rotation.z = -Math.sin(state.elapsed * 9.5 + c.id) * 0.45;
    }
  }

  for (const b of floatingBells) {
    if (b.hit) continue;
    b.group.position.y = b.basePos.y + Math.sin(state.elapsed * 2.2 + b.phase) * 0.85;
    if (b.basePos.z === PLAZA_CENTER.z) {
      const ang = state.elapsed * 0.55 + b.phase;
      b.group.position.x = PLAZA_CENTER.x + Math.cos(ang) * 14.6;
      b.group.position.z = PLAZA_CENTER.z + Math.sin(ang) * 14.6;
    } else {
      b.group.position.x = b.basePos.x + Math.sin(state.elapsed * 1.4 + b.phase) * 2.2;
    }
    b.group.rotation.y += dt * 1.2;
    b.aura.rotation.x = state.elapsed * 1.8;
    b.aura.rotation.y = state.elapsed * 1.3;
    b.group.visible = b.group.position.distanceTo(camera.position) > 9.5;
  }

  if (grandTree) {
    if (grandTree.hitCooldown > 0) grandTree.hitCooldown = Math.max(0, grandTree.hitCooldown - dt);
    grandTree.star.rotation.y += dt * 1.5;
    grandTree.starRing.rotation.y -= dt * 1.2;
    grandTree.starRing.rotation.x = Math.sin(state.elapsed * 2) * 0.35;
    grandTree.star.scale.setScalar(1 + Math.sin(state.elapsed * 4.5) * 0.08);
  }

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
    const ratio = p.life / p.maxLife;
    const sc = p.baseScale * (ratio * 1.15);
    p.mesh.scale.set(sc, sc, 1);
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.age += dt;
    const u = sw.age / sw.duration;
    if (u >= 1) {
      worldGroup.remove(sw.mesh);
      shockwaves.splice(i, 1);
      continue;
    }
    sw.mesh.scale.setScalar(1 + u * sw.maxRadius);
    sw.mat.opacity = (1 - u) * 0.9;
  }

  impactLight.intensity = THREE.MathUtils.lerp(impactLight.intensity, 0, dt * 7.5);
  state.flashIntensity = Math.max(0, state.flashIntensity - dt * 2.8);
  state.shakeIntensity = Math.max(0, state.shakeIntensity - dt * 1.4);
}

function updateSleighAndCamera(dt) {
  const isFever = state.feverTimer > 0;
  const hoverBob = Math.sin(state.elapsed * 3.1) * 0.28;
  const isWideCam = state.camMode === 'wide';

  const isPortrait = window.innerWidth < window.innerHeight;
  const baseFov = isPortrait ? 64 : isWideCam ? 58 : 52;
  const desiredFov = baseFov + state.feverBlend * 8.5;
  if (Math.abs(camera.fov - desiredFov) > 0.05) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, dt * 5);
    camera.updateProjectionMatrix();
  }

  if (state.mode === 'READY') {
    state.sleighPos.set(Math.sin(state.elapsed * 0.75) * 0.7, 11.2 + hoverBob, 6.2);
    state.sleighYaw = Math.sin(state.elapsed * 0.75) * 0.04;
    state.sleighBank = THREE.MathUtils.lerp(state.sleighBank, -state.pointerNdc.x * 0.16, dt * 5);

    sleigh.root.position.copy(state.sleighPos);
    sleigh.root.rotation.set(0.04, state.sleighYaw, state.sleighBank);

    // Lower cinematic angle showcases reflections across the glossy wet cobblestone street!
    camera.position.set(
      state.sleighPos.x * 0.5 - 1.5,
      state.sleighPos.y + (isWideCam ? 7.2 : 4.8),
      state.sleighPos.z + (isWideCam ? 13.6 : 10.8)
    );
    camera.lookAt(state.sleighPos.x * 0.35 + 1.2, 6.0, state.sleighPos.z - 29);
  } else if (state.mode === 'PLAYING') {
    state.runTime += dt;

    if (state.act === 1 && state.runTime >= ACT2_TIME) {
      state.act = 2;
      phaseBanner.textContent = 'FROSTBRIDGE MARKET';
      showActToast('FROSTBRIDGE MARKET!', 'Watch for Golden Chalets & Sneaky Chimney Lids!');
    } else if (state.act === 2 && state.runTime >= ACT3_TIME) {
      state.act = 3;
      phaseBanner.textContent = 'STARLIGHT FINALE';
      audio.setModes({ fever: isFever, finale: true });
      showActToast('STARLIGHT FINALE!', 'Light up the Grand Tree & Plaza Chimneys!');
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
      const progress = Math.min(state.runTime / ACT3_TIME, 1);
      const targetZ = THREE.MathUtils.lerp(6.2, PLAZA_CENTER.z + ORBIT_RADIUS, progress);
      const curveX = getValleyX(targetZ);
      const slope = getValleySlope(targetZ);
      const roadYaw = Math.atan(slope);

      const swayX = THREE.MathUtils.clamp(state.pointerNdc.x * 3.4, -3.2, 3.2);
      state.sleighPos.x = THREE.MathUtils.lerp(state.sleighPos.x, curveX + swayX, dt * 3.6);
      state.sleighPos.y = THREE.MathUtils.lerp(state.sleighPos.y, 11.4 + hoverBob, dt * 4);
      state.sleighPos.z = targetZ;

      const targetBank = -state.pointerNdc.x * 0.22 - slope * 0.55;
      state.sleighBank = THREE.MathUtils.lerp(state.sleighBank, targetBank, dt * 5);
      state.sleighYaw = THREE.MathUtils.lerp(state.sleighYaw, roadYaw - state.pointerNdc.x * 0.14, dt * 4.5);

      sleigh.root.position.copy(state.sleighPos);
      sleigh.root.rotation.set(0.03, state.sleighYaw, state.sleighBank);

      const camBack = isWideCam ? 13.8 : 11.0;
      const camHeight = isWideCam ? 7.5 : 5.0;
      const behindX = getValleyX(targetZ + camBack) + (state.sleighPos.x - curveX) * 0.45;
      const lookZ = targetZ - 29;
      const lookX = getValleyX(lookZ) * 0.72 + state.sleighPos.x * 0.28;

      camera.position.lerp(tmpV1.set(behindX, state.sleighPos.y + camHeight, targetZ + camBack), dt * 6);
      camera.lookAt(lookX, 6.0, lookZ);
    } else {
      state.orbitAngle -= dt * 0.42;
      const tx = PLAZA_CENTER.x + Math.cos(state.orbitAngle) * ORBIT_RADIUS;
      const tz = PLAZA_CENTER.z + Math.sin(state.orbitAngle) * ORBIT_RADIUS;
      state.sleighPos.x = THREE.MathUtils.lerp(state.sleighPos.x, tx, dt * 4.5);
      state.sleighPos.z = THREE.MathUtils.lerp(state.sleighPos.z, tz, dt * 4.5);
      state.sleighPos.y = THREE.MathUtils.lerp(state.sleighPos.y, 14.5 + hoverBob, dt * 3.5);

      const tangentX = Math.sin(state.orbitAngle);
      const tangentZ = -Math.cos(state.orbitAngle);
      const desiredYaw = Math.atan2(-tangentX, -tangentZ);
      state.sleighYaw = desiredYaw;
      sleigh.root.position.copy(state.sleighPos);
      sleigh.root.rotation.set(0.03, desiredYaw, 0.16);

      const camR = ORBIT_RADIUS + (isWideCam ? 20.0 : 17.0);
      const camAng = state.orbitAngle + 0.25;
      const cx = PLAZA_CENTER.x + Math.cos(camAng) * camR;
      const cz = PLAZA_CENTER.z + Math.sin(camAng) * camR;
      camera.position.lerp(tmpV1.set(cx, isWideCam ? 22.0 : 19.6, cz), dt * 4.2);
      camera.lookAt(PLAZA_CENTER.x, 10.6, PLAZA_CENTER.z);
    }

    if (state.act === 3) {
      state.fireworkTimer -= dt;
      if (state.fireworkTimer <= 0) {
        state.fireworkTimer = 0.95;
        spawnFirework(
          new THREE.Vector3(
            PLAZA_CENTER.x + (Math.random() - 0.5) * 32,
            23 + Math.random() * 10,
            PLAZA_CENTER.z + (Math.random() - 0.5) * 26
          )
        );
      }
    }
  } else if (state.mode === 'FINISHED') {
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

    const camAng = state.orbitAngle + 0.4;
    camera.position.lerp(
      tmpV1.set(
        PLAZA_CENTER.x + Math.cos(camAng) * (r + 14),
        21.0,
        PLAZA_CENTER.z + Math.sin(camAng) * (r + 14)
      ),
      dt * 3
    );
    camera.lookAt(PLAZA_CENTER.x, 10.8, PLAZA_CENTER.z);

    state.fireworkTimer -= dt;
    if (state.fireworkTimer <= 0) {
      state.fireworkTimer = 1.1;
      spawnFirework(
        new THREE.Vector3(
          PLAZA_CENTER.x + (Math.random() - 0.5) * 34,
          23 + Math.random() * 12,
          PLAZA_CENTER.z + (Math.random() - 0.5) * 30
        )
      );
    }
  }

  if (state.shakeIntensity > 0.005) {
    camera.position.x += (Math.random() - 0.5) * state.shakeIntensity;
    camera.position.y += (Math.random() - 0.5) * state.shakeIntensity;
  }

  moonDirLight.position.set(state.sleighPos.x + 34, 60, state.sleighPos.z + 28);
  moonDirLight.target.position.set(state.sleighPos.x, 0, state.sleighPos.z - 18);

  const gallopSpeed = isFever ? 15 : 10;
  sleigh.reindeer.forEach((deer, idx) => {
    const rankPhase = idx < 2 ? 0 : 1.4;
    deer.group.position.y = (idx < 2 ? 0.5 : 0.34) + Math.sin(state.elapsed * gallopSpeed + rankPhase + idx * 0.7) * 0.18;
    deer.legs.forEach((leg) => {
      leg.pivot.rotation.x = Math.sin(state.elapsed * gallopSpeed + leg.phase + rankPhase) * 0.68;
    });
  });

  sleigh.scarfSegments.forEach((seg, idx) => {
    seg.rotation.y = Math.sin(state.elapsed * (isFever ? 18 : 11) - idx * 0.85) * 0.24 - state.sleighBank * 0.35;
    seg.rotation.x = Math.cos(state.elapsed * (isFever ? 14 : 8) - idx * 0.6) * 0.12;
  });
  sleigh.hatPivot.rotation.z = Math.sin(state.elapsed * 6) * 0.08 - state.sleighBank * 0.28;

  sleigh.rudolph.noseMat.emissiveIntensity = isFever
    ? 5.2 + Math.sin(state.elapsed * 18) * 1.4
    : 3.4 + Math.sin(state.elapsed * 5) * 0.6;
  sleigh.rudolph.noseLight.intensity = isFever ? 7.8 : 5.0;

  sleigh.runnerThrusterMats.forEach((tm) => {
    tm.emissive.setHex(isFever ? 0x5ce6ff : 0xffb833);
    tm.emissiveIntensity = isFever ? 2.4 : 0.85;
  });

  if (state.throwAnim > 0) {
    state.throwAnim = Math.max(0, state.throwAnim - dt * 5.2);
    sleigh.throwArmPivot.rotation.x = -Math.sin(state.throwAnim * Math.PI) * 1.65;
  } else {
    sleigh.throwArmPivot.rotation.x = THREE.MathUtils.lerp(sleigh.throwArmPivot.rotation.x, 0, dt * 10);
  }

  state.trailTimer -= dt;
  if (state.trailTimer <= 0) {
    state.trailTimer = isFever ? 0.042 : 0.075;
    [-0.92, 0.92].forEach((rx) => {
      const wakeWorld = new THREE.Vector3(rx, -0.2, 1.78).applyMatrix4(sleigh.root.matrixWorld);
      const col = isFever
        ? (Math.random() > 0.45 ? 0x5ce2ff : 0xffdc66)
        : (Math.random() > 0.45 ? 0xffdc80 : 0x9edbff);
      spawnTrailSpark(wakeWorld, col, isFever ? 0.82 : 0.48, texPack.starSparkSprite);
    });
  }
}

function updateSnowLayer(layer, dt, cx, cz) {
  const posAttr = layer.geo.attributes.position;
  const half = layer.spread * 0.5;
  for (let i = 0; i < layer.count; i++) {
    let x = posAttr.getX(i) + Math.sin(state.elapsed * 0.9 + i) * dt * 0.85;
    let y = posAttr.getY(i) - layer.speeds[i] * dt;
    let z = posAttr.getZ(i);

    if (y < 0) y += 38;
    if (x - cx > half) x -= layer.spread;
    else if (x - cx < -half) x += layer.spread;
    if (z - cz > half) z -= layer.spread;
    else if (z - cz < -half) z += layer.spread;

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

  for (let i = 0; i < 4; i++) {
    spawnFirework(
      new THREE.Vector3(
        PLAZA_CENTER.x + (i - 1.5) * 10,
        25 + (i % 2) * 5,
        PLAZA_CENTER.z + (Math.random() - 0.5) * 12
      )
    );
  }

  let stars = '★☆☆';
  let rank = 'MERRY ELF';
  let sub = 'Warm lights are twinkling across Pine Valley!';
  if (state.score >= 4200) {
    stars = '★★★';
    rank = "SANTA'S LEGEND";
    sub = 'Every rooftop glows with Christmas Day magic!';
  } else if (state.score >= 2200) {
    stars = '★★☆';
    rank = 'HOLIDAY HERO';
    sub = 'The whole alpine village is cheering for your sleigh!';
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
  state.feverBlend = 0;
  state.flashIntensity = 0;
  state.shakeIntensity = 0;
  state.throwCooldown = 0;
  state.throwAnim = 0;
  state.inOrbit = false;
  state.sleighPos.set(0, 11.2, 6.2);
  state.sleighYaw = 0;
  state.sleighBank = 0;
  state.fireworkTimer = 0.5;
  state.paletteCounter = 0;
  phaseBanner.textContent = 'PINE VALLEY';

  buildVillage();
  updateHud();

  if (autoStart) {
    audio.setModes({ fever: false, finale: false });
    audio.startMusic();
  }
}

// ---------------------------------------------------------------------------
// Input Handlers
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
  updateAimTarget();
  triggerThrow();
});

canvas.addEventListener(
  'touchstart',
  (e) => {
    audio.unlock();
    if (e.cancelable) e.preventDefault();
  },
  { passive: false }
);

const keysDown = new Set();
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    toggleMuteUI();
    return;
  }
  if (e.code === 'KeyC') {
    toggleCameraMode();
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

function toggleCameraMode() {
  state.camMode = state.camMode === 'action' ? 'wide' : 'action';
  camText.textContent = state.camMode === 'wide' ? 'WIDE' : 'CAM';
}

function toggleMuteUI() {
  audio.unlock();
  const isMuted = audio.toggleMute();
  muteBtn.classList.toggle('muted', isMuted);
  muteSvgOn.classList.toggle('hidden', isMuted);
  muteSvgOff.classList.toggle('hidden', !isMuted);
  muteText.textContent = isMuted ? 'OFF' : 'SFX';
}

camBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleCameraMode();
});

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
  const curDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  camera.aspect = w / h;
  camera.fov = w < h ? 64 : state.camMode === 'wide' ? 58 : 52;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(curDpr);
  renderer.setSize(w, h);
  postfx.setSize(w, h, curDpr);
  reflector.setSize(w, h);
}
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => window.setTimeout(handleResize, 120));
handleResize();

// ---------------------------------------------------------------------------
// Main Animation Loop (Planar Reflection Pass + HDR Bloom Post-Processing!)
// ---------------------------------------------------------------------------
let lastTime = performance.now();
let perfFrames = 0;
let perfAccum = 0;
let lastRenderStats = { calls: 0, triangles: 0 };
let adaptiveReduced = false;
window.__JINGLE_PERF__ = { fps: 60, drawCalls: 0, triangles: 0 };

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = (now - lastTime) / 1000;
  const dt = Math.min(rawDt, 0.05);
  lastTime = now;

  perfFrames++;
  perfAccum += rawDt;
  if (perfAccum >= 0.6) {
    const fps = Math.round(perfFrames / perfAccum);
    window.__JINGLE_PERF__ = {
      fps,
      drawCalls: lastRenderStats.calls,
      triangles: lastRenderStats.triangles
    };
    canvas.dataset.perf = `${fps}fps|${lastRenderStats.calls}calls|${lastRenderStats.triangles}tris`;
    // Automatic smooth resolution guard for low-powered GPUs (< 36 fps -> drop DPR to 1.0)
    if (!adaptiveReduced && fps < 36 && state.elapsed > 2.2) {
      adaptiveReduced = true;
      renderer.setPixelRatio(1);
      postfx.setSize(window.innerWidth, window.innerHeight, 1);
      reflector.setSize(window.innerWidth * 0.75, window.innerHeight * 0.75);
    }
    perfFrames = 0;
    perfAccum = 0;
  }

  state.elapsed += dt;
  if (state.throwCooldown > 0) state.throwCooldown = Math.max(0, state.throwCooldown - dt);

  if (state.feverTimer > 0) {
    state.feverTimer = Math.max(0, state.feverTimer - dt);
    audio.setModes({ fever: state.feverTimer > 0, finale: state.act === 3 });
  }
  state.feverBlend = THREE.MathUtils.lerp(state.feverBlend, state.feverTimer > 0 ? 1.0 : 0.0, dt * 4.5);

  sky.uniforms.uTime.value = state.elapsed;
  const targetAur = state.feverTimer > 0 ? 1.0 : state.act === 3 ? 0.62 : 0.0;
  sky.uniforms.uFever.value = THREE.MathUtils.lerp(sky.uniforms.uFever.value, targetAur, dt * 2.5);
  sky.group.position.copy(state.sleighPos);

  applyKeyboardAim(dt);
  updateSleighAndCamera(dt);
  updateWarmLightPool();
  updateWorldEntities(dt);
  updateAimTarget();
  updateGifts(dt);

  const snowCx = state.sleighPos.x;
  const snowCz = state.sleighPos.z - 14;
  updateSnowLayer(snowMid, dt, snowCx, snowCz);
  updateSnowLayer(snowBokeh, dt, snowCx, state.sleighPos.z - 4);
  updateHud();

  // 1. Capture crisp 30Hz planar reflection across wet cobblestone road & frozen glacial ice!
  const prevAimVis = aimViz.group.visible;
  aimViz.group.visible = false;
  snowBokeh.points.visible = false;
  snowMid.points.visible = false;
  reflector.renderReflection(renderer, scene, camera);
  aimViz.group.visible = prevAimVis;
  snowBokeh.points.visible = true;
  snowMid.points.visible = true;

  // 2. Render full HDR scene + Dual-Scale Cinematic Bloom + Filmic Tone Mapping!
  lastRenderStats = postfx.render(scene, camera, {
    time: state.elapsed,
    fever: state.feverBlend,
    flash: state.flashIntensity
  });
}

resetGame(false);
requestAnimationFrame(animate);
