import * as THREE from '../vendor/three.module.min.js';
import { FestiveAudio, TEMPO_MODES, SONG_LIST } from './audio.js';
import { getTexturePack, createTwilightEnvMap } from './textures.js';
import { CinematicPostFX, supportsHalfFloatFBO } from './postfx.js';
import { PlanarReflector } from './reflector.js';
import {
  applyPainterlySnowShader,
  createSkyDome,
  createAlpineHorizon,
  createSleighRig,
  createSleighRibbonTrail,
  createGiftMesh,
  createCottage,
  createGarlandArchway,
  createInstancedPineForest,
  createInstancedBoulders,
  createInstancedRoadFences,
  createInstancedSnowLanterns,
  mergeGroupByMaterial,
  createMarketStall,
  createFloatingBell,
  createSkyBoostHoop,
  createGremlinSnowball,
  createGrandTree,
  createCandyLamp,
  createSnowman,
  createAimVisualizer
} from './models.js';

// ---------------------------------------------------------------------------
// Constants & Mobile Portrait-First Rhythm Tuning
// ---------------------------------------------------------------------------
const RUN_DURATION = 50.0;
const ACT2_TIME = 15.0;
const ACT3_TIME = 35.0;
const SUPERNOVA_TIME = 44.0;
const GRAVITY = 34.0;
const THROW_COOLDOWN = 0.15;
const FEVER_THRESHOLD = 5;
const FEVER_DURATION = 7.0;
const PLAZA_CENTER = new THREE.Vector3(0, 0, -256);
const ORBIT_RADIUS = 25.5;
const BEST_SCORE_PREFIX = 'jingle_drop_best_v7_';
const BEST_GRADE_PREFIX = 'jingle_drop_grade_v7_';
const GRADE_ORDER = { 'S+': 5, S: 4, A: 3, B: 2, C: 1 };

function getValleyX(z) {
  if (z >= -8 || z <= -222) return 0;
  const u = THREE.MathUtils.clamp((-8 - z) / (222 - 8), 0, 1);
  const envelope = Math.sin(u * Math.PI);
  return Math.sin(u * Math.PI * 2.0) * 10.5 * envelope;
}

function getValleySlope(z) {
  const dz = 0.5;
  return (getValleyX(z - dz) - getValleyX(z + dz)) / (2 * dz);
}

function getTerrainHeight(x, z) {
  const centerX = getValleyX(z);
  const distFromRoad = Math.abs(x - centerX);
  let elev = 0;
  if (distFromRoad > 15.5) {
    const hill = Math.min((distFromRoad - 15.5) / 28.0, 2.2);
    elev = hill * hill * 8.4 + Math.sin(z * 0.06 + x * 0.09) * 1.9;
  } else {
    elev = Math.sin(x * 0.24 + z * 0.08) * 0.06;
  }

  const distPlaza = Math.hypot(x - PLAZA_CENTER.x, z - PLAZA_CENTER.z);
  if (distPlaza < 36) {
    elev *= THREE.MathUtils.clamp((distPlaza - 24) / 12, 0, 1);
  }
  return Math.max(0, elev);
}

// Mobile Hardware & Touch Capability Detection (iOS Safari, Android Chrome, WeChat WebView!)
const IS_MOBILE =
  /Mobi|Android|iPhone|iPad|iPod|MicroMessenger|Weixin/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && Math.min(window.innerWidth, window.innerHeight) <= 900);
const MAX_DPR = IS_MOBILE ? 1.35 : 1.5;

// ---------------------------------------------------------------------------
// DOM References (Scoped cleanly to #stage)
// ---------------------------------------------------------------------------
const stageEl = document.getElementById('stage');
const rotateOverlay = document.getElementById('rotate-overlay');
const rotateDismissBtn = document.getElementById('rotate-dismiss-btn');
const canvas = document.getElementById('game-canvas');
const scorePlaque = document.querySelector('.score-plaque');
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
const supernovaBanner = document.getElementById('supernova-banner');
const frostSplat = document.getElementById('frost-splat');
const camBtn = document.getElementById('cam-btn');
const camText = document.getElementById('cam-text');
const muteBtn = document.getElementById('mute-btn');
const muteSvgOn = document.getElementById('mute-svg-on');
const muteSvgOff = document.getElementById('mute-svg-off');
const muteText = document.getElementById('mute-text');
const tempoBtn = document.getElementById('tempo-btn');
const tempoText = document.getElementById('tempo-text');
const tempoGradeEl = document.getElementById('tempo-grade');
const songMasteryEl = document.getElementById('song-mastery');
const beatBar = document.getElementById('beat-bar');
const beatCenter = document.getElementById('beat-center');
const beatL1 = document.getElementById('beat-l1');
const beatL2 = document.getElementById('beat-l2');
const beatR1 = document.getElementById('beat-r1');
const beatR2 = document.getElementById('beat-r2');
const beatJudge = document.getElementById('beat-judge');
const popupLayer = document.getElementById('popup-layer');
const onboardingHint = document.getElementById('onboarding-hint');
const actToast = document.getElementById('act-toast');
const actToastTitle = document.getElementById('act-toast-title');
const actToastSub = document.getElementById('act-toast-sub');

const resultOverlay = document.getElementById('result-overlay');
const resultRibbon = document.getElementById('result-ribbon');
const resultGrade = document.getElementById('result-grade');
const resultBadges = document.getElementById('result-badges');
const resultRank = document.getElementById('result-rank');
const resultSubtitle = document.getElementById('result-subtitle');
const resultScore = document.getElementById('result-score');
const newBestTag = document.getElementById('new-best-tag');
const statPerfect = document.getElementById('stat-perfect');
const statGreat = document.getElementById('stat-great');
const statSync = document.getElementById('stat-sync');
const statCombo = document.getElementById('stat-combo');
const resultBest = document.getElementById('result-best');
const replayBtn = document.getElementById('replay-btn');
const nextTempoBtn = document.getElementById('next-tempo-btn');
const nextTempoLabel = document.getElementById('next-tempo-label');

function getStageRect() {
  const rect = stageEl.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.top,
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height))
  };
}

// ---------------------------------------------------------------------------
// Three.js Renderer, Mobile-Hardened PostFX, Planar Reflector & Twilight EnvMap
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance'
});
const initRect = getStageRect();
const initDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
renderer.setPixelRatio(initDpr);
renderer.setSize(initRect.width, initRect.height, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = IS_MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;

const canHalfFloat = supportsHalfFloatFBO(renderer);
const postfx = new CinematicPostFX(renderer, { isMobile: IS_MOBILE });
postfx.setSize(initRect.width, initRect.height, initDpr);

const reflector = new PlanarReflector(0.09, {
  isMobile: IS_MOBILE,
  useHalfFloat: !IS_MOBILE && canHalfFloat
});
reflector.setSize(initRect.width, initRect.height);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x121d38, 0.0052);
scene.environment = createTwilightEnvMap(renderer);

const camera = new THREE.PerspectiveCamera(61, initRect.width / initRect.height, 0.5, 680);

// Deepened Painterly Warm-vs-Cool Nordic Twilight Lighting (Velvety Indigo Shadows -> Radiant Golden Lanterns!)
const hemiLight = new THREE.HemisphereLight(0x6e90cc, 0x22203a, 0.74);
scene.add(hemiLight);

const moonDirLight = new THREE.DirectionalLight(0xc6deff, 1.18);
moonDirLight.position.set(34, 62, 28);
moonDirLight.castShadow = true;
const shadowRes = IS_MOBILE ? 512 : 1024;
moonDirLight.shadow.mapSize.set(shadowRes, shadowRes);
moonDirLight.shadow.camera.near = 10;
moonDirLight.shadow.camera.far = 140;
moonDirLight.shadow.camera.left = -36;
moonDirLight.shadow.camera.right = 36;
moonDirLight.shadow.camera.top = 36;
moonDirLight.shadow.camera.bottom = -36;
moonDirLight.shadow.bias = -0.0005;
scene.add(moonDirLight);
scene.add(moonDirLight.target);

const warmRimLight = new THREE.DirectionalLight(0xffb468, 0.40);
warmRimLight.position.set(-28, 22, -45);
scene.add(warmRimLight);

const WARM_POOL_SIZE = 3;
const warmLightPool = [];
for (let i = 0; i < WARM_POOL_SIZE; i++) {
  const pl = new THREE.PointLight(0xff9c38, 0, 26, 1.45);
  scene.add(pl);
  warmLightPool.push(pl);
}
const staticLightAnchors = [];

const impactLight = new THREE.PointLight(0xffbd4a, 0, 32);
scene.add(impactLight);

const sky = createSkyDome();
scene.add(sky.group);
scene.add(createAlpineHorizon(-135));

const audio = new FestiveAudio();
const texPack = getTexturePack();

// ---------------------------------------------------------------------------
// Sculpted Snow Valley, Damp Handcrafted Cobblestone Lane, Boulders & Volumetric Forest!
// ---------------------------------------------------------------------------
function buildTerrain() {
  const terrainGroup = new THREE.Group();

  // Painterly Vertex-Colored Snow Valley (creamy moonlit snow in village -> soft indigo twilight up outer slopes!)
  const groundGeo = new THREE.PlaneGeometry(290, 460, 46, 68);
  const pos = groundGeo.attributes.position;
  const gColors = new Float32Array(pos.count * 3);
  const cValleySnow = new THREE.Color(0xf0f4fc);
  const cMidSlope = new THREE.Color(0xc2d0eb);
  const cHighSlope = new THREE.Color(0x7488b4);
  const tmpGCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const gx = pos.getX(i);
    const gy = pos.getY(i);
    const worldZ = -135 - gy;
    const h = getTerrainHeight(gx, worldZ);
    pos.setZ(i, h);

    if (h < 3.5) {
      tmpGCol.lerpColors(cValleySnow, cMidSlope, THREE.MathUtils.clamp(h / 3.5, 0, 1));
    } else {
      tmpGCol.lerpColors(cMidSlope, cHighSlope, THREE.MathUtils.clamp((h - 3.5) / 14.0, 0, 1));
    }
    gColors[i * 3] = tmpGCol.r;
    gColors[i * 3 + 1] = tmpGCol.g;
    gColors[i * 3 + 2] = tmpGCol.b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(gColors, 3));
  groundGeo.computeVertexNormals();

  const groundMat = applyPainterlySnowShader(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: texPack.snow.map,
      normalMap: texPack.snow.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: texPack.snow.roughnessMap,
      roughness: 0.80,
      metalness: 0.03
    }),
    { glintStrength: 0.42, rimStrength: 0.20 }
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -135);
  ground.receiveShadow = true;
  terrainGroup.add(ground);

  const roadSegs = 128;
  const roadHalfW = 4.95;
  const roadVerts = [];
  const roadUvs = [];
  const roadIdx = [];
  const zStart = 20;
  const zEnd = PLAZA_CENTER.z + 23.5;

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
  roadMesh.renderOrder = 1;
  terrainGroup.add(roadMesh);
  reflector.registerMesh(roadMesh);

  const pondIceMat = reflector.createReflectiveIceMaterial({
    map: texPack.ice.map,
    normalMap: texPack.ice.normalMap,
    repeatScale: 2.2
  });

  const pondA = new THREE.Mesh(new THREE.CircleGeometry(13.5, 32), pondIceMat);
  pondA.rotation.x = -Math.PI / 2;
  pondA.scale.set(0.82, 1.7, 1);
  pondA.position.set(getValleyX(-138) - 16.5, 0.09, -138);
  terrainGroup.add(pondA);
  reflector.registerMesh(pondA);

  const pondB = new THREE.Mesh(new THREE.CircleGeometry(11.5, 32), pondIceMat);
  pondB.rotation.x = -Math.PI / 2;
  pondB.scale.set(0.78, 1.6, 1);
  pondB.position.set(getValleyX(-186) + 17.5, 0.09, -186);
  terrainGroup.add(pondB);
  reflector.registerMesh(pondB);

  const plazaIceMat = reflector.createReflectiveIceMaterial({
    map: texPack.ice.map,
    normalMap: texPack.ice.normalMap,
    repeatScale: 3.4
  });
  const plazaIceRing = new THREE.Mesh(new THREE.RingGeometry(10.5, 23.2, 52), plazaIceMat);
  plazaIceRing.rotation.x = -Math.PI / 2;
  plazaIceRing.position.set(PLAZA_CENTER.x, 0.09, PLAZA_CENTER.z);
  terrainGroup.add(plazaIceRing);
  reflector.registerMesh(plazaIceRing);

  const plazaRim = new THREE.Mesh(
    new THREE.RingGeometry(23.0, 25.0, 52),
    new THREE.MeshStandardMaterial({ color: 0xe6eefc, roughness: 0.78 })
  );
  plazaRim.rotation.x = -Math.PI / 2;
  plazaRim.position.set(PLAZA_CENTER.x, 0.1, PLAZA_CENTER.z);
  terrainGroup.add(plazaRim);

  const staticPropsGroup = new THREE.Group();
  const pineSpecs = [];
  const boulderSpecs = [];
  const fenceSpecs = [];
  const snowLanternSpecs = [];

  const archZs = [-18, -62, -102, -158, -222];
  archZs.forEach((az) => {
    const cx = getValleyX(az);
    const yaw = Math.atan(getValleySlope(az));
    const isGrandGateway = az === -102 || az === -222;
    const arch = createGarlandArchway(isGrandGateway ? 11.2 : 10.4, isGrandGateway ? 10.6 : 10.2, { isGrandGateway });
    arch.position.set(cx, 0, az);
    arch.rotation.y = yaw;
    staticPropsGroup.add(arch);
    staticLightAnchors.push({ pos: new THREE.Vector3(cx, 7.2, az), intensity: isGrandGateway ? 8.2 : 6.5 });
  });

  // Cozy Nordic "Lykta" snowball candle lanterns lining the lane margins & Frostbridge Market!
  for (let z = -10; z >= -220; z -= 15) {
    const cx = getValleyX(z);
    const side = Math.abs(z) % 30 < 15 ? -1 : 1;
    snowLanternSpecs.push({ x: cx + side * 5.35, y: 0.04, z, scale: 1.15 });
    if (z <= -100 && z >= -205) {
      snowLanternSpecs.push({ x: cx - side * 5.45, y: 0.04, z: z - 6.5, scale: 1.08 });
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    snowLanternSpecs.push({
      x: PLAZA_CENTER.x + Math.cos(a) * 24.0,
      y: 0.06,
      z: PLAZA_CENTER.z + Math.sin(a) * 24.0,
      scale: 1.28
    });
  }

  for (let z = 12; z >= -226; z -= 11) {
    const cx = getValleyX(z);
    const yaw = Math.atan(getValleySlope(z));

    if (z <= -4 && z >= -220 && Math.abs(z) % 22 < 11) {
      const lampL = createCandyLamp();
      lampL.position.set(cx - 5.1, 0, z);
      lampL.rotation.y = yaw;
      staticPropsGroup.add(lampL);
      staticLightAnchors.push({ pos: new THREE.Vector3(cx - 4.3, 4.1, z), intensity: 6.0 });

      const lampR = createCandyLamp();
      lampR.position.set(cx + 5.1, 0, z - 5.5);
      lampR.rotation.y = yaw + Math.PI;
      staticPropsGroup.add(lampR);
      staticLightAnchors.push({ pos: new THREE.Vector3(cx + 4.3, 4.1, z - 5.5), intensity: 6.0 });
    }

    if (z <= -8 && z >= -214 && Math.abs(z) % 22 >= 11) {
      [-1, 1].forEach((side) => {
        fenceSpecs.push({ x: cx + side * 4.85, y: 0, z, rotY: yaw });
      });
    }

    // Mobile-smart outer forest thinning: keeps 100% of visible foreground/mid pines, cuts off-frustum mobile tris by ~50%!
    const pineCols = IS_MOBILE ? 2 : 4;
    [-1, 1].forEach((side) => {
      for (let k = 0; k < pineCols; k++) {
        const px = cx + side * (13.8 + k * 7.2 + ((Math.abs(z * 13 + k * 7) % 10) * 0.52));
        const pz = z + ((k * 4.4 + side * 3.0) % 8);
        const pScale = 0.96 + ((Math.abs(z * 7 + k * 19) % 10) * 0.13);
        const decorated = k === 0 && (Math.abs(z) % 22 < 11);
        const ty = getTerrainHeight(px, pz);
        pineSpecs.push({ x: px, y: ty - 0.18, z: pz, scale: pScale, decorated });
      }

      if (Math.abs(z) % 22 < 11) {
        const bx = cx + side * (12.6 + ((Math.abs(z * 17) % 12) * 0.9));
        const bz = z - 3.2;
        const by = getTerrainHeight(bx, bz);
        boulderSpecs.push({
          x: bx,
          y: by + 0.15,
          z: bz,
          rotY: (z * 0.4 + side) % (Math.PI * 2),
          sx: 1.2 + (Math.abs(z) % 4) * 0.32,
          sy: 0.85 + (Math.abs(z) % 3) * 0.25,
          sz: 1.15 + (Math.abs(z + 5) % 4) * 0.28
        });
      }
    });
  }

  const stallSpecs = [
    { z: -99, side: 1 },
    { z: -130, side: -1 },
    { z: -162, side: 1 },
    { z: -194, side: -1 }
  ];
  stallSpecs.forEach((st, i) => {
    const stall = createMarketStall(i);
    const cx = getValleyX(st.z);
    stall.position.set(cx + st.side * 7.5, 0, st.z);
    stall.rotation.y = st.side > 0 ? -Math.PI * 0.52 : Math.PI * 0.52;
    staticPropsGroup.add(stall);
    staticLightAnchors.push({ pos: new THREE.Vector3(cx + st.side * 7.1, 2.7, st.z), intensity: 5.2 });
  });

  const plazaRings = IS_MOBILE ? 2 : 3;
  for (let ring = 0; ring < plazaRings; ring++) {
    const count = ring === 0 ? 20 : ring === 1 ? 26 : 34;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.14;
      const r = (ring === 0 ? 31 : ring === 1 ? 43 : 56) + (i % 3) * 3.8;
      const px = PLAZA_CENTER.x + Math.cos(a) * r;
      const pz = PLAZA_CENTER.z + Math.sin(a) * r;
      if (pz > PLAZA_CENTER.z + 20 && Math.abs(px) < 12) continue;
      const ty = getTerrainHeight(px, pz);
      pineSpecs.push({
        x: px,
        y: ty - 0.18,
        z: pz,
        scale: (ring === 0 ? 1.25 : ring === 1 ? 1.75 : 2.15) + (i % 3) * 0.22,
        decorated: ring === 0 && i % 3 === 0
      });
      if (ring === 0 && i % 3 === 1) {
        boulderSpecs.push({
          x: PLAZA_CENTER.x + Math.cos(a) * 26.8,
          y: 0.2,
          z: PLAZA_CENTER.z + Math.sin(a) * 26.8,
          rotY: a,
          sx: 1.4,
          sy: 0.95,
          sz: 1.2
        });
      }
    }
  }

  const snowmanSpots = [
    [-5.8, -14, 0.55],
    [5.8, -42, -0.6],
    [-5.9, -86, 0.45],
    [5.9, -142, -0.5],
    [-5.9, -188, 0.5],
    [-12.8, PLAZA_CENTER.z + 18, 0.4],
    [12.8, PLAZA_CENTER.z + 18, -0.4]
  ];
  snowmanSpots.forEach(([ox, sz, rot]) => {
    const sm = createSnowman(0.92);
    sm.group.position.set(getValleyX(sz) + ox, 0, sz);
    sm.group.rotation.y = rot;
    staticPropsGroup.add(sm.group);
  });

  mergeGroupByMaterial(staticPropsGroup);
  terrainGroup.add(staticPropsGroup);

  const pineForest = createInstancedPineForest(pineSpecs);
  terrainGroup.add(pineForest);
  reflector.registerHidden(pineForest);

  const boulders = createInstancedBoulders(boulderSpecs);
  terrainGroup.add(boulders);
  reflector.registerHidden(boulders);

  const roadFences = createInstancedRoadFences(fenceSpecs, 5.6);
  terrainGroup.add(roadFences);
  reflector.registerHidden(roadFences);

  const snowLanterns = createInstancedSnowLanterns(snowLanternSpecs);
  terrainGroup.add(snowLanterns);
  reflector.registerHidden(snowLanterns);

  scene.add(terrainGroup);
}
buildTerrain();

function createSnowLayer(count, size, speedBase, spread, spriteMap, opacity) {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = Math.random() * 38;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
    speeds[i] = speedBase + Math.random() * 2.4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0xf7f9ff,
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

const snowMid = createSnowLayer(IS_MOBILE ? 280 : 440, 0.56, 2.3, 86, texPack.snowSprite, 0.78);
const snowBokeh = createSnowLayer(IS_MOBILE ? 36 : 65, 2.0, 3.3, 46, texPack.bokehSnowSprite, 0.34);

const sleigh = createSleighRig();
scene.add(sleigh.root);

// Silky Continuous 3D Luminous Sleigh Runner Ribbon Wake Trails!
const ribbonLeft = createSleighRibbonTrail(IS_MOBILE ? 16 : 22);
const ribbonRight = createSleighRibbonTrail(IS_MOBILE ? 16 : 22);
scene.add(ribbonLeft.mesh, ribbonRight.mesh);

const aimViz = createAimVisualizer(20);
scene.add(aimViz.group);

// ---------------------------------------------------------------------------
// Dynamic World Entities & Rhythm Gameplay State
// ---------------------------------------------------------------------------
let worldGroup = new THREE.Group();
scene.add(worldGroup);

let cottages = [];
let floatingBells = [];
let skyHoops = [];
let activeSnowballs = [];
let grandTree = null;
let activeGifts = [];
let particles = [];
let shockwaves = [];

const state = {
  mode: 'READY', // 'READY' | 'PLAYING' | 'FINISHED'
  tempoKey: 'jingle', // 'jingle' | 'wish' | 'joy'
  elapsed: 0,
  runTime: 0,
  act: 1,
  score: 0,
  giftsDelivered: 0,
  giftsThrown: 0,
  housesLit: 0,
  perfectHits: 0,
  greatHits: 0,
  goodHits: 0,
  missedThrows: 0,
  combo: 0,
  bestCombo: 0,
  feverCharge: 0,
  feverTimer: 0,
  feverBlend: 0,
  flashIntensity: 0,
  shakeIntensity: 0,
  groovePunch: 0,
  turboBoost: 0,
  hitStop: 0,
  auroraPulse: 0,
  actBlend: 0,
  perfectStreak: 0,
  santaCheer: 0,
  isPointerDown: false,
  holdTime: 0,
  streamTimer: 0,
  streamStep: 0,
  snowballTimer: 3.6,
  supernovaActive: false,
  supernovaTaps: 0,
  hoopsCleared: 0,
  snowballsShattered: 0,
  camMode: 'action',
  throwCooldown: 0,
  throwAnim: 0,
  lastBeatIndex: -1,
  beatHitFlash: 0,
  sleighPos: new THREE.Vector3(0, 10.8, 6.5),
  sleighYaw: 0,
  sleighBank: 0,
  orbitAngle: Math.PI * 0.5,
  inOrbit: false,
  pointerNdc: new THREE.Vector2(0.18, -0.05),
  hasPointerMoved: false,
  lastInputWasTouch: IS_MOBILE,
  aimTargetPos: new THREE.Vector3(7.6, 6.6, -22),
  lockedTarget: null,
  hintHidden: false,
  paletteCounter: 0,
  trailTimer: 0
};

const tmpV1 = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpProj = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -4.5);

function getBestScore(tempoKey) {
  return Number(localStorage.getItem(BEST_SCORE_PREFIX + tempoKey) || 0);
}

function setBestScore(tempoKey, score) {
  localStorage.setItem(BEST_SCORE_PREFIX + tempoKey, String(score));
}

function getBestGrade(tempoKey) {
  return localStorage.getItem(BEST_GRADE_PREFIX + tempoKey) || '';
}

function saveBestGrade(tempoKey, grade) {
  const prev = getBestGrade(tempoKey);
  if ((GRADE_ORDER[grade] || 0) >= (GRADE_ORDER[prev] || 0)) {
    localStorage.setItem(BEST_GRADE_PREFIX + tempoKey, grade);
  }
}

// ---------------------------------------------------------------------------
// Choreographed 3-Act Rhythm Alpine Village
// ---------------------------------------------------------------------------
function buildVillage() {
  scene.remove(worldGroup);
  worldGroup = new THREE.Group();
  scene.add(worldGroup);

  cottages = [];
  floatingBells = [];
  skyHoops = [];
  activeSnowballs = [];
  activeGifts = [];
  particles = [];
  shockwaves = [];

  const curveLayout = [
    // Act 1: Pine Valley
    { type: 'standard', side: 1, offset: 7.7, z: -22 },
    { type: 'standard', side: -1, offset: 8.1, z: -36 },
    { type: 'standard', side: 1, offset: 8.2, z: -50 },
    { type: 'vip', side: -1, offset: 8.8, z: -63 },
    { type: 'standard', side: 1, offset: 8.1, z: -76 },
    { type: 'standard', side: -1, offset: 8.2, z: -90 },

    // Act 2: Frostbridge Market
    { type: 'gremlin', side: -1, offset: 8.2, z: -108 },
    { type: 'standard', side: 1, offset: 8.5, z: -115 },
    { type: 'vip', side: 1, offset: 8.9, z: -131 },
    { type: 'standard', side: -1, offset: 8.2, z: -140 },
    { type: 'gremlin', side: 1, offset: 8.3, z: -154 },
    { type: 'standard', side: -1, offset: 8.4, z: -162 },
    { type: 'vip', side: -1, offset: 8.8, z: -176 },
    { type: 'gremlin', side: 1, offset: 8.4, z: -183 },
    { type: 'standard', side: -1, offset: 8.2, z: -198 },
    { type: 'vip', side: 1, offset: 8.9, z: -206 },
    { type: 'gremlin', side: -1, offset: 8.4, z: -218 }
  ];

  curveLayout.forEach((cfg, idx) => {
    const cx = getValleyX(cfg.z);
    const roadYaw = Math.atan(getValleySlope(cfg.z));
    const cottage = createCottage({
      id: idx,
      type: cfg.type,
      x: cx + cfg.side * cfg.offset,
      z: cfg.z,
      rotY: roadYaw + (cfg.side > 0 ? -0.92 : 0.92),
      paletteIdx: idx
    });
    cottage.group.updateMatrixWorld(true);
    cottage.chimneyWorldPos.copy(cottage.chimneyTopLocal).applyMatrix4(cottage.group.matrixWorld);
    worldGroup.add(cottage.group);
    cottages.push(cottage);
  });

  const plazaChalets = [
    { x: -17.8, z: PLAZA_CENTER.z + 14.2, rotY: 0.68 },
    { x: 17.8, z: PLAZA_CENTER.z + 14.2, rotY: -0.68 },
    { x: 18.0, z: PLAZA_CENTER.z - 14.2, rotY: -2.45 },
    { x: -18.0, z: PLAZA_CENTER.z - 14.2, rotY: 2.45 }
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

  const bellSpecs = [
    [getValleyX(-44), 11.1, -44],
    [getValleyX(-76), 11.2, -76],
    [getValleyX(-124), 11.4, -124],
    [getValleyX(-166), 11.4, -166],
    [getValleyX(-200), 11.4, -200],
    [14.2, 13.6, PLAZA_CENTER.z],
    [-14.2, 13.6, PLAZA_CENTER.z]
  ];
  bellSpecs.forEach(([bx, by, bz], idx) => {
    const bell = createFloatingBell(idx, bx, by, bz);
    worldGroup.add(bell.group);
    floatingBells.push(bell);
  });

  // 8 Choreographed Golden Sky-Boost Hoops weaving left/center/right along the flight path!
  const hoopSpecs = [
    [-28, 3.0],
    [-54, -3.2],
    [-80, 0.2],
    [-108, 3.3],
    [-136, -3.2],
    [-164, 3.1],
    [-190, -2.9],
    [-212, 0.0]
  ];
  hoopSpecs.forEach(([hz, laneOff], idx) => {
    const cx = getValleyX(hz);
    const yaw = Math.atan(getValleySlope(hz));
    const hoop = createSkyBoostHoop(idx, cx + laneOff, 11.0, hz, yaw);
    worldGroup.add(hoop.group);
    skyHoops.push(hoop);
  });

  grandTree = createGrandTree(PLAZA_CENTER.x, PLAZA_CENTER.z);
  worldGroup.add(grandTree.group);
}

function updateWarmLightPool(beatPulse) {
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
        intensity: 8.0,
        d2: d2 * 0.72
      });
    }
  }

  candidates.sort((a, b) => a.d2 - b.d2);
  const beatBoost = 1.0 + beatPulse * 0.22;
  for (let i = 0; i < WARM_POOL_SIZE; i++) {
    const pl = warmLightPool[i];
    if (i < candidates.length) {
      pl.position.copy(candidates[i].pos);
      pl.intensity = candidates[i].intensity * beatBoost;
    } else {
      pl.intensity = 0;
    }
  }
}

// ---------------------------------------------------------------------------
// HUD, Rhythm Beat Pulse Strip & Floating Judgment Feedback
// ---------------------------------------------------------------------------
const recentPopupSlots = [];

function spawnWorldPopup(worldPos, text, kind = 'nice') {
  tmpProj.copy(worldPos).project(camera);
  if (tmpProj.z > 1) return;
  const rect = getStageRect();
  const sx = (tmpProj.x * 0.5 + 0.5) * rect.width;
  const sy = (-tmpProj.y * 0.5 + 0.5) * rect.height;

  const padX = Math.min(96, rect.width * 0.27);
  const clampedX = Math.max(padX, Math.min(rect.width - padX, sx));
  let clampedY = Math.max(106, Math.min(rect.height - 96, sy));

  // Smart anti-stacking stagger so simultaneous reward badges never overlap!
  const nowMs = performance.now();
  for (let i = recentPopupSlots.length - 1; i >= 0; i--) {
    if (nowMs - recentPopupSlots[i].t > 520) {
      recentPopupSlots.splice(i, 1);
    }
  }
  for (let pass = 0; pass < 3; pass++) {
    let collided = false;
    for (const slot of recentPopupSlots) {
      if (Math.abs(slot.x - clampedX) < 110 && Math.abs(slot.y - clampedY) < 34) {
        clampedY = Math.max(104, clampedY - 36);
        collided = true;
      }
    }
    if (!collided) break;
  }
  recentPopupSlots.push({ x: clampedX, y: clampedY, t: nowMs });

  // Cap simultaneous reward popups cleanly during Supernova rapid-tap bursts
  const existing = popupLayer.querySelectorAll('.world-popup');
  if (existing.length >= 5) {
    existing[0].remove();
  }

  const el = document.createElement('div');
  el.className = `world-popup ${kind}`;

  // Split "+500 PERFECT!" cleanly into bold tabular score + crisp uppercase tag
  const m = /^(\+\d[\d,]*)\s+(.+)$/.exec(text);
  if (m) {
    const ptsSpan = document.createElement('span');
    ptsSpan.className = 'wp-pts';
    ptsSpan.textContent = m[1];
    const tagSpan = document.createElement('span');
    tagSpan.className = 'wp-tag';
    tagSpan.textContent = m[2];
    el.append(ptsSpan, tagSpan);
  } else {
    el.textContent = text;
  }

  el.style.left = `${clampedX}px`;
  el.style.top = `${clampedY}px`;
  popupLayer.appendChild(el);
  window.setTimeout(() => el.remove(), 940);
}

function showBeatJudge(grade) {
  beatJudge.classList.remove('hidden', 'perfect', 'great', 'good', 'miss', 'pop');
  if (grade === 'PERFECT') {
    beatJudge.textContent = state.perfectStreak >= 2
      ? `✦ PERFECT ×${state.perfectStreak}! ×2.0`
      : '✦ PERFECT! ×2.0';
    beatJudge.classList.add('perfect');
  } else if (grade === 'GREAT') {
    beatJudge.textContent = '★ GREAT! ×1.4';
    beatJudge.classList.add('great');
  } else if (grade === 'MISS') {
    beatJudge.textContent = 'AIM CHIMNEY';
    beatJudge.classList.add('miss');
  } else {
    beatJudge.textContent = 'GOOD';
    beatJudge.classList.add('good');
  }
  void beatJudge.offsetWidth;
  beatJudge.classList.add('pop');
  window.clearTimeout(showBeatJudge._tid);
  showBeatJudge._tid = window.setTimeout(() => {
    beatJudge.classList.add('hidden');
  }, grade === 'PERFECT' ? 860 : 620);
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
  }, 1900);
}

function updateBeatBarUI(beat) {
  const showBar = state.mode !== 'FINISHED';
  beatBar.classList.toggle('hidden', !showBar);
  if (!showBar) return;

  // Two pairs of golden beat diamonds smoothly glide inward over 2 beats, colliding right at center on every beat!
  const trackHalf = 92; // px from center star to track edge
  const p1 = beat.beatPhase; // 0 -> 1 over current beat (starts halfway out -> center!)
  const d1 = (1.0 - p1) * (trackHalf * 0.54);
  const d2 = (1.0 - p1) * (trackHalf * 0.46) + trackHalf * 0.54;

  beatL1.style.transform = `translate3d(${-d1.toFixed(1)}px, 0, 0) rotate(45deg)`;
  beatR1.style.transform = `translate3d(${d1.toFixed(1)}px, 0, 0) rotate(45deg)`;
  beatL2.style.transform = `translate3d(${-d2.toFixed(1)}px, 0, 0) rotate(45deg)`;
  beatR2.style.transform = `translate3d(${d2.toFixed(1)}px, 0, 0) rotate(45deg)`;

  const fadeOuter = Math.max(0.18, p1 * 0.82);
  beatL2.style.opacity = fadeOuter.toFixed(2);
  beatR2.style.opacity = fadeOuter.toFixed(2);

  const hitScale = 1.0 + beat.beatPulse * 0.34 + state.beatHitFlash * 0.42;
  beatCenter.style.transform = `scale(${hitScale.toFixed(3)})`;
  beatBar.classList.toggle('in-window', beat.inPerfectWindow);
  beatBar.classList.toggle('perfect-hit', state.beatHitFlash > 0.48);
}

const hudCache = {
  score: -1,
  gifts: -1,
  combo: -1,
  sec: -1,
  urgent: null,
  fever: null,
  charge: -1,
  ready: null
};

function updateHud() {
  if (hudCache.score !== state.score) {
    const gained = state.score > hudCache.score && hudCache.score >= 0;
    hudCache.score = state.score;
    scoreEl.textContent = state.score.toLocaleString();
    if (gained && scorePlaque) {
      scorePlaque.classList.remove('bump');
      void scorePlaque.offsetWidth;
      scorePlaque.classList.add('bump');
      window.clearTimeout(updateHud._scoreTid);
      updateHud._scoreTid = window.setTimeout(() => scorePlaque.classList.remove('bump'), 150);
    }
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

  const isReady = state.mode === 'READY';
  if (hudCache.ready !== isReady) {
    hudCache.ready = isReady;
    tempoBtn.classList.toggle('hidden', !isReady);
  }

  const remaining = Math.max(0, RUN_DURATION - state.runTime);
  const sec = Math.ceil(remaining);
  if (hudCache.sec !== sec) {
    hudCache.sec = sec;
    timerText.textContent = `${sec}s`;
  }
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
    crystalRow.classList.toggle('hidden', isFever);
    feverTimerTrack.classList.toggle('hidden', !isFever);
  }
  const showFeverBanner = isFever && !state.supernovaActive;
  if (hudCache.showFeverBanner !== showFeverBanner) {
    hudCache.showFeverBanner = showFeverBanner;
    feverBanner.classList.toggle('hidden', !showFeverBanner);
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
// Zero-GC Pooled Luminous Particles, Shockwaves & Fireworks
// ---------------------------------------------------------------------------
const CONFETTI_COLORS = [0xff5e6e, 0xffdf76, 0x4ee8a2, 0x70c8ff, 0xf282d6, 0xfff8e6];
const particleMatCache = new Map();

function getCachedSpriteMat(sprite, color) {
  const key = `${sprite.uuid}_${color}`;
  let mat = particleMatCache.get(key);
  if (!mat) {
    mat = new THREE.SpriteMaterial({
      map: sprite,
      color,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    particleMatCache.set(key, mat);
  }
  return mat;
}

const MAX_PARTICLES = 170;

function spawnSpriteParticle(origin, vel, {
  color = 0xffe07a,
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

function spawnMusicNoteBurst(origin, count = 5) {
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const spd = 2.0 + Math.random() * 2.4;
    spawnSpriteParticle(
      origin.clone().add(new THREE.Vector3(0, 0.4, 0)),
      new THREE.Vector3(Math.cos(ang) * spd, 4.8 + Math.random() * 2.6, Math.sin(ang) * spd),
      {
        color: i % 2 === 0 ? 0xffe88c : 0x8ef5c8,
        scale: 1.05 + Math.random() * 0.35,
        life: 0.85 + Math.random() * 0.25,
        gravity: 2.2,
        sprite: texPack.musicNoteSprite
      }
    );
  }
}

function spawnConfettiBurst(origin, count = 18, speedScale = 1, goldOnly = false) {
  for (let i = 0; i < count; i++) {
    const col = goldOnly
      ? (i % 2 === 0 ? 0xffdc70 : 0xfff6d4)
      : CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const ang = Math.random() * Math.PI * 2;
    const spd = (3.6 + Math.random() * 6.4) * speedScale;
    spawnSpriteParticle(
      origin,
      new THREE.Vector3(
        Math.cos(ang) * spd,
        (5.6 + Math.random() * 7.2) * speedScale,
        Math.sin(ang) * spd
      ),
      {
        color: col,
        scale: (0.68 + Math.random() * 0.55) * speedScale,
        life: 0.7 + Math.random() * 0.4,
        gravity: 13.0,
        sprite: i % 3 === 0 ? texPack.warmGlowSprite : texPack.starSparkSprite
      }
    );
  }
}

function spawnSnowPuff(origin) {
  for (let i = 0; i < 9; i++) {
    const ang = Math.random() * Math.PI * 2;
    spawnSpriteParticle(
      origin,
      new THREE.Vector3(
        Math.cos(ang) * (2.0 + Math.random() * 2.8),
        2.5 + Math.random() * 3.0,
        Math.sin(ang) * (2.0 + Math.random() * 2.8)
      ),
      {
        color: 0xe6effc,
        scale: 1.05,
        life: 0.45 + Math.random() * 0.16,
        gravity: 9.2,
        sprite: texPack.bokehSnowSprite
      }
    );
  }
}

function spawnTrailSpark(origin, color = 0xffe07a, scale = 0.62, sprite = texPack.starSparkSprite) {
  spawnSpriteParticle(
    origin,
    new THREE.Vector3(
      (Math.random() - 0.5) * 0.9,
      0.28 + Math.random() * 0.78,
      (Math.random() - 0.5) * 0.9
    ),
    { color, scale, life: 0.36, gravity: 0.5, sprite }
  );
}

function spawnShockwave(origin, color = 0xffdc72, maxRadius = 6.2) {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.08, 32), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.copy(origin);
  mesh.position.y += 0.22;
  worldGroup.add(mesh);
  shockwaves.push({ mesh, mat, age: 0, duration: 0.52, maxRadius });
}

function triggerImpactFlash(worldPos, colorHex = 0xffbd52, intensity = 12, shake = 0.12) {
  impactLight.position.copy(worldPos);
  impactLight.position.y += 2.2;
  impactLight.color.setHex(colorHex);
  impactLight.intensity = intensity;
  state.shakeIntensity = Math.max(state.shakeIntensity, shake);
  if (intensity >= 14) {
    state.flashIntensity = Math.max(state.flashIntensity, 0.55);
  }
}

function spawnFirework(origin) {
  audio.playFirework();
  const baseCol = CONFETTI_COLORS[Math.floor(Math.random() * (CONFETTI_COLORS.length - 1))];
  spawnSpriteParticle(origin, new THREE.Vector3(0, 0.5, 0), {
    color: 0xfff8e6,
    scale: 5.2,
    life: 0.24,
    gravity: 0,
    sprite: texPack.warmGlowSprite
  });

  for (let i = 0; i < 28; i++) {
    const col = i % 3 === 0 ? 0xfff6d2 : baseCol;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const spd = 7.2 + Math.random() * 8.8;
    spawnSpriteParticle(
      origin,
      new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd + 2.0,
        Math.sin(phi) * Math.sin(theta) * spd
      ),
      {
        color: col,
        scale: 1.25 + Math.random() * 0.55,
        life: 0.92 + Math.random() * 0.5,
        gravity: 6.0,
        sprite: texPack.starSparkSprite
      }
    );
  }
}

// ---------------------------------------------------------------------------
// Thumb-Friendly Magnetic Aiming & Parabolic Ballistics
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

function updateAimTarget(beat) {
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
    updateAimVisualizerGeometry(beat);
    return;
  }

  let bestTarget = null;
  let bestScore = state.lastInputWasTouch ? 0.28 : 0.24;

  const considerTarget = (kind, obj, worldPos, radiusBonus = 0) => {
    const dist = worldPos.distanceTo(state.sleighPos);
    if (dist > 72 || dist < 4) return;
    tmpProj.copy(worldPos).project(camera);
    if (tmpProj.z < -1 || tmpProj.z > 1) return;
    const screenDist = Math.hypot(
      (tmpProj.x - state.pointerNdc.x) * 0.72,
      tmpProj.y - state.pointerNdc.y
    );
    const effective = screenDist - radiusBonus;
    if (effective < bestScore) {
      bestScore = effective;
      bestTarget = { kind, obj, pos: worldPos.clone() };
    }
  };

  for (const sb of activeSnowballs) {
    if (!sb.resolved) {
      considerTarget('snowball', sb, sb.pos, 0.16);
    }
  }
  for (const c of cottages) {
    if (!c.delivered) {
      considerTarget('cottage', c, c.chimneyWorldPos, 0.028);
    }
  }
  for (const b of floatingBells) {
    if (!b.hit) {
      considerTarget('bell', b, b.group.position, 0.04);
    }
  }
  if (grandTree && (state.act === 3 || state.sleighPos.z < -200)) {
    considerTarget('tree', grandTree, grandTree.starWorldPos, 0.08);
    const treeCrown = new THREE.Vector3(PLAZA_CENTER.x, 14.0, PLAZA_CENTER.z);
    tmpProj.copy(treeCrown).project(camera);
    if (tmpProj.z >= -1 && tmpProj.z <= 1) {
      const crownDist = Math.hypot(
        (tmpProj.x - state.pointerNdc.x) * 0.72,
        tmpProj.y - state.pointerNdc.y
      );
      if (crownDist - 0.065 < bestScore) {
        bestScore = crownDist - 0.065;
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
    if (hit && hit.distanceTo(state.sleighPos) < 68) {
      state.aimTargetPos.copy(hit);
    } else {
      raycaster.ray.at(30, state.aimTargetPos);
      state.aimTargetPos.y = Math.max(2.5, Math.min(18, state.aimTargetPos.y));
    }
  }

  updateAimVisualizerGeometry(beat);
}

function updateAimVisualizerGeometry(beat) {
  const start = getSantaThrowOrigin(tmpV1);
  const end = state.aimTargetPos;
  const dist = start.distanceTo(end);
  const flightTime = THREE.MathUtils.clamp(dist / 46, 0.28, 0.52);
  const vel = solveBallisticVelocity(start, end, flightTime, tmpV2);

  let arcColor = beat.inPerfectWindow ? 0xfff3a6 : 0xffd878;
  let reticleScale = 1.0 + beat.beatPulse * 0.14;
  if (state.lockedTarget) {
    if (state.lockedTarget.kind === 'snowball') {
      arcColor = 0x76f4ff; // Urgent icy-cyan COUNTER-SHATTER lock!
      reticleScale = 1.45 + beat.beatPulse * 0.22;
    } else if (state.lockedTarget.kind === 'cottage' && !state.lockedTarget.obj.isOpen) {
      arcColor = 0xff6670;
      reticleScale = 1.08;
    } else if (beat.inPerfectWindow) {
      arcColor = 0xfff49c; // Radiant gold flash right on the beat!
      reticleScale = 1.32 + beat.beatPulse * 0.16;
    } else if (state.lockedTarget.kind === 'bell' || state.lockedTarget.kind === 'tree') {
      arcColor = 0xffe880;
      reticleScale = 1.28;
    } else {
      arcColor = 0x72f0b8;
      reticleScale = 1.2;
    }
  }

  const count = aimViz.dots.length;
  const flowPhase = (beat.beatFloat * 1.0) % 1;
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
    const sz = (0.54 + Math.sin(u * Math.PI) * 0.42) * (1.0 + beat.beatPulse * 0.16);
    dot.scale.set(sz, sz, 1);
  }

  aimViz.reticle.position.copy(end);
  aimViz.reticle.position.y += 0.16;
  aimViz.reticle.rotation.y = state.elapsed * 2.4;
  aimViz.reticle.scale.setScalar(reticleScale);
  aimViz.outerMat.color.setHex(arcColor);
}

// ---------------------------------------------------------------------------
// Beat-Timed Gift Launching & Rhythm Scoring
// ---------------------------------------------------------------------------
function launchSingleGift(startPos, targetPos, intendedTarget, { isBonus = false, timing = null } = {}) {
  const isFever = state.feverTimer > 0;
  const dist = startPos.distanceTo(targetPos);
  const baseFlight = THREE.MathUtils.clamp(dist / 46, 0.28, 0.52);
  // Snap gift landing time cleanly onto the next musical beat/half-beat for tap-1 -> boom-2 rhythm magic!
  const flightTime = audio.getBeatSyncedFlightTime(baseFlight);
  const vel = solveBallisticVelocity(startPos, targetPos, flightTime, new THREE.Vector3());

  const isPerfectGlow = timing && timing.grade === 'PERFECT';
  const mesh = createGiftMesh(state.paletteCounter++, isFever || isBonus || isPerfectGlow);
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
    timing: timing || { grade: 'GOOD', mult: 1.0, feverGain: 1, barIndex: 0 },
    bounced: false,
    spin: new THREE.Vector3(5 + Math.random() * 4, 6 + Math.random() * 4, 3 + Math.random() * 3)
  });
}

function triggerFrostSplat() {
  audio.playSnowballHit();
  state.shakeIntensity = Math.max(state.shakeIntensity, 0.44);
  state.turboBoost = 0;
  if (frostSplat) {
    frostSplat.classList.add('active');
    window.clearTimeout(triggerFrostSplat._tid);
    triggerFrostSplat._tid = window.setTimeout(() => {
      frostSplat.classList.remove('active');
    }, 260);
  }
  spawnSnowPuff(state.sleighPos.clone().add(new THREE.Vector3(0, 0.6, -1.6)));
  spawnWorldPopup(state.sleighPos.clone().add(new THREE.Vector3(0, 1.4, -2.0)), '❄️ SNOWBALL HIT!', 'miss');
  resetCombo();
}

function spawnGremlinSnowballAttack() {
  if (state.mode !== 'PLAYING' || state.inOrbit || state.act === 3) return;
  if (activeSnowballs.length >= 2) return;

  // Pick the closest upcoming cottage (18..48 units ahead) to hurl a glowing frostball toward Santa!
  let source = null;
  let bestDz = 999;
  for (const c of cottages) {
    const dz = state.sleighPos.z - c.chimneyWorldPos.z;
    if (dz > 18 && dz < 48 && dz < bestDz) {
      bestDz = dz;
      source = c;
    }
  }
  if (!source) return;

  const startPos = source.chimneyWorldPos.clone().add(new THREE.Vector3(0, 1.6, 0));
  const leadZ = state.sleighPos.z - 8.5;
  const targetX = THREE.MathUtils.clamp(state.sleighPos.x, getValleyX(leadZ) - 4.0, getValleyX(leadZ) + 4.0);
  const targetPos = new THREE.Vector3(targetX, state.sleighPos.y + 0.3, leadZ);
  const sbMesh = createGremlinSnowball(startPos);
  worldGroup.add(sbMesh.group);

  audio.playSnowballWarning();
  spawnWorldPopup(startPos, '❄️ SMASH IT!', 'counter');

  activeSnowballs.push({
    ...sbMesh,
    sourceCottage: source,
    startPos,
    targetPos,
    pos: startPos.clone(),
    age: 0,
    duration: 1.55,
    resolved: false
  });
}

function shatterSnowball(sb, timing = null) {
  if (!sb || sb.resolved) return;
  sb.resolved = true;
  worldGroup.remove(sb.group);

  const tInfo = timing || { grade: 'GREAT', mult: 1.4, feverGain: 1 };
  const tempoCfg = audio.getTempoConfig();
  const pts = Math.round(500 * tInfo.mult * tempoCfg.scoreMult * (state.feverTimer > 0 ? 1.5 : 1));
  state.score += pts;
  state.snowballsShattered++;
  state.hitStop = 0.036; // Crisp AAA smash hit-stop punch!
  state.turboBoost = Math.max(state.turboBoost, 0.92);
  state.auroraPulse = 1.0;
  state.santaCheer = 1.0;
  hideOnboardingHint();
  recordTimingHit(tInfo, false);
  awardComboAndFever(true, tInfo);

  audio.playIceShatter();
  triggerImpactFlash(sb.pos, 0x80f4ff, 18, 0.24);
  spawnConfettiBurst(sb.pos, 26, 1.25, true);
  spawnShockwave(sb.pos, 0x84f6ff, 9.5);
  spawnWorldPopup(sb.pos, `+${pts} ❄️ COUNTER!`, 'counter');

  // RICOCHET a blazing golden mega-gift right back into the source cottage (or nearest unlit chimney)!
  let counterTarget = null;
  if (sb.sourceCottage && !sb.sourceCottage.delivered) {
    counterTarget = { kind: 'cottage', obj: sb.sourceCottage, pos: sb.sourceCottage.chimneyWorldPos.clone() };
  } else {
    const near = findNearestUnlitTargets(sb.pos, null, 1, 56);
    if (near.length > 0) counterTarget = near[0];
  }
  if (counterTarget) {
    launchSingleGift(sb.pos.clone(), counterTarget.pos, counterTarget, { isBonus: true, timing: tInfo });
  }
}

function triggerSupernova() {
  if (state.supernovaActive || state.mode !== 'PLAYING') return;
  state.supernovaActive = true;
  state.auroraPulse = 1.0;
  state.turboBoost = 1.0;
  if (supernovaBanner) supernovaBanner.classList.remove('hidden');
  audio.playFeverStart();
  audio.setModes({ fever: true, finale: true, combo: Math.max(state.combo, 10) });
  showActToast('★ CHRISTMAS SUPERNOVA! ★', 'TAP FAST — UNLEASH THE GOLDEN METEOR SHOWER!');
  if (grandTree) {
    spawnShockwave(grandTree.starWorldPos, 0xffe878, 22.0);
    spawnShockwave(new THREE.Vector3(PLAZA_CENTER.x, 1.8, PLAZA_CENTER.z), 0xffdc72, 28.0);
    for (let i = 0; i < 3; i++) {
      spawnFirework(
        grandTree.starWorldPos.clone().add(new THREE.Vector3((i - 1) * 10, 6 + i * 2, (Math.random() - 0.5) * 10))
      );
    }
  }
}

function triggerThrow({ isStream = false } = {}) {
  if (state.mode === 'FINISHED') return;

  const isOpeningLaunch = state.mode === 'READY';
  if (isOpeningLaunch) {
    state.mode = 'PLAYING';
    audio.startMusic();
  } else {
    audio.unlock();
  }

  if (state.throwCooldown > 0) return;

  // When holding finger to steer across open road, only fire HOLD-stream gifts when locked onto an active target (or in Overdrive/Supernova)!
  if (isStream && !state.supernovaActive && state.feverTimer <= 0 && !state.lockedTarget) {
    return;
  }

  // CHRISTMAS SUPERNOVA RAPID-TAP CLIMAX: every tap blasts a 3-gift golden meteor volley & firework!
  if (state.supernovaActive && grandTree) {
    state.throwCooldown = 0.095;
    state.throwAnim = 1.0;
    state.santaCheer = 1.0;
    state.giftsThrown++;
    state.giftsDelivered++;
    state.beatHitFlash = 1.0;
    state.groovePunch = 0.85;
    state.supernovaTaps++;

    const tempoCfg = audio.getTempoConfig();
    const pts = Math.round(320 * tempoCfg.scoreMult);
    state.score += pts;
    state.combo++;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    pulseComboBadge();
    audio.playSupernovaBurst(state.supernovaTaps);

    const startPos = getSantaThrowOrigin(new THREE.Vector3());
    for (let k = -1; k <= 1; k++) {
      const targetPos = grandTree.starWorldPos.clone().add(new THREE.Vector3(k * 2.2, (k === 0 ? 0.5 : -1.2), k * 1.4));
      launchSingleGift(startPos, targetPos, { kind: 'tree', obj: grandTree, pos: grandTree.starWorldPos.clone() }, {
        isBonus: true,
        timing: { grade: 'PERFECT', mult: 2.0, feverGain: 0, barIndex: 0 }
      });
    }
    if (state.supernovaTaps % 2 === 1) {
      spawnFirework(
        grandTree.starWorldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 18, 4 + Math.random() * 9, (Math.random() - 0.5) * 16))
      );
    }
    spawnWorldPopup(grandTree.starWorldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5, 1.5, 0)), `+${pts} ★ SUPERNOVA!`, 'bell');
    return;
  }

  // Evaluate player tap timing right against the live Web Audio rhythm grid!
  const timing = isOpeningLaunch
    ? { grade: 'PERFECT', mult: 2.0, feverGain: 2, offsetSec: 0, barIndex: 0 }
    : isStream
      ? { grade: 'GREAT', mult: 1.35, feverGain: 1, offsetSec: 0, barIndex: audio.getBeatState().barIndex }
      : audio.evaluateTapTiming();

  const isFever = state.feverTimer > 0;
  state.throwCooldown = isFever ? THROW_COOLDOWN * 0.72 : THROW_COOLDOWN;
  state.throwAnim = 1.0;
  state.giftsThrown++;
  state.beatHitFlash = timing.grade === 'PERFECT' ? 1.0 : timing.grade === 'GREAT' ? 0.65 : 0.25;

  // Immediate Hero Counter-Shatter if tapping an incoming Gremlin Snowball!
  if (state.lockedTarget && state.lockedTarget.kind === 'snowball' && !state.lockedTarget.obj.resolved) {
    const sb = state.lockedTarget.obj;
    if (sb.pos.distanceTo(state.sleighPos) < 28) {
      shatterSnowball(sb, timing);
      return;
    }
  }

  // Immediate rhythmic audio + HUD confirmation on tap or HOLD stream!
  if (isStream) {
    audio.playStreamTick(state.streamStep++);
  } else {
    audio.playToss(isFever, timing.grade, timing.barIndex);
    if (state.lockedTarget) {
      showBeatJudge(timing.grade);
    }
  }

  const startPos = getSantaThrowOrigin(new THREE.Vector3());
  const aimPos = state.aimTargetPos.clone();
  const locked = state.lockedTarget ? { ...state.lockedTarget } : null;

  launchSingleGift(startPos, aimPos, locked, { isBonus: isStream, timing });

  if (isFever) {
    const candidates = findNearestUnlitTargets(aimPos, locked ? locked.obj : null, 2, 48);
    candidates.forEach((cand) => {
      launchSingleGift(startPos, cand.pos, cand, { isBonus: true, timing });
    });
    for (let k = candidates.length; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const fanPos = aimPos.clone().add(new THREE.Vector3(side * 4.2, 0, -2.5));
      launchSingleGift(startPos, fanPos, null, { isBonus: true, timing });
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

function recordTimingHit(timing, isBonus = false) {
  if (isBonus) return;
  if (timing.grade === 'PERFECT') {
    state.perfectHits++;
    state.perfectStreak++;
  } else if (timing.grade === 'GREAT') {
    state.greatHits++;
    state.perfectStreak = 0;
  } else {
    state.goodHits++;
    state.perfectStreak = 0;
  }
}

function awardComboAndFever(isSpecial = false, timing = null) {
  state.combo++;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  pulseComboBadge();

  // Exciting rhythm streak milestones, celebratory fanfare & Northern Lights sky swells!
  if (state.combo === 5) {
    state.auroraPulse = 1.0;
    audio.playComboMilestone(5);
    showActToast('5× GROOVE!', 'Harmony chords unlocked — keep the beat!');
  } else if (state.combo === 10) {
    state.auroraPulse = 1.0;
    audio.playComboMilestone(10);
    showActToast('10× SYMPHONY!', 'Full Christmas orchestra blazing!');
  } else if (state.combo === 15) {
    state.auroraPulse = 1.0;
    audio.playComboMilestone(15);
    showActToast('15× MAESTRO!', 'Unstoppable holiday rhythm legend!');
  }

  if (timing && timing.grade === 'PERFECT') {
    state.groovePunch = Math.max(state.groovePunch, 1.0);
    state.auroraPulse = Math.max(state.auroraPulse, 0.72);
    state.santaCheer = 1.0;
  }

  audio.setModes({
    fever: state.feverTimer > 0,
    finale: state.act === 3,
    combo: state.combo
  });

  if (state.feverTimer <= 0) {
    const baseGain = timing && timing.grade === 'PERFECT' ? 2 : 1;
    const bonusGain = isSpecial ? 1 : 0;
    state.feverCharge = Math.min(FEVER_THRESHOLD, state.feverCharge + baseGain + bonusGain);
    if (state.feverCharge >= FEVER_THRESHOLD) {
      state.feverCharge = 0;
      state.feverTimer = FEVER_DURATION;
      state.auroraPulse = 1.0;
      state.santaCheer = 1.0;
      audio.playFeverStart();
      audio.setModes({ fever: true, finale: state.act === 3, combo: state.combo });
      triggerImpactFlash(state.sleighPos, 0xffd466, 16, 0.2);
      spawnConfettiBurst(state.sleighPos.clone().add(new THREE.Vector3(0, 1, -2)), 24, 1.2, true);
    }
  }
}

function resetCombo() {
  state.combo = 0;
  state.perfectStreak = 0;
  state.missedThrows++;
  showBeatJudge('MISS');
  audio.setModes({ fever: state.feverTimer > 0, finale: state.act === 3, combo: 0 });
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

function deliverToCottage(cottage, { isBonus = false, timing = null } = {}) {
  if (cottage.delivered) return false;
  if (cottage.type === 'gremlin' && !cottage.isOpen && !isBonus) return false;

  const tInfo = timing || { grade: 'GOOD', mult: 1.0, feverGain: 1 };
  const tempoCfg = audio.getTempoConfig();

  cottage.delivered = true;
  cottage.bounceTime = 1.0;
  cottage.beaconGroup.visible = false;

  cottage.windowMat.map = texPack.windows.lit;
  cottage.windowMat.emissiveMap = texPack.windows.lit;
  cottage.windowMat.emissive.setHex(0xffbe48);
  cottage.windowMat.emissiveIntensity = 2.65;
  cottage.porchGlow.material.opacity = 0.74;
  if (cottage.hearthSplash) {
    cottage.hearthSplash.visible = true;
    cottage.hearthSplashMat.opacity = 0.68;
  }
  cottage.fairyLitGroup.visible = true;
  cottage.snowman.group.visible = true;

  state.housesLit++;
  state.giftsDelivered++;
  hideOnboardingHint();
  recordTimingHit(tInfo, isBonus);

  const isVip = cottage.type === 'vip';
  const isGremlin = cottage.type === 'gremlin';
  awardComboAndFever(isVip, tInfo);

  const basePts = isVip ? 300 : isGremlin ? 200 : 100;
  const comboMult = 1 + Math.min(state.combo - 1, 10) * 0.20;
  const feverMult = state.feverTimer > 0 ? 1.5 : 1.0;
  const pts = Math.round(basePts * tInfo.mult * tempoCfg.scoreMult * comboMult * feverMult);
  state.score += pts;

  audio.playHit(state.combo, isVip, tInfo.grade);
  const isPerfect = tInfo.grade === 'PERFECT';
  triggerImpactFlash(
    cottage.chimneyWorldPos,
    isPerfect || isVip ? 0xffdf72 : 0xffb347,
    isPerfect || isVip ? 16 : 11,
    isPerfect || isVip ? 0.17 : 0.09
  );
  spawnConfettiBurst(
    cottage.chimneyWorldPos,
    isPerfect || isVip ? 24 : 16,
    isPerfect || isVip ? 1.18 : 0.95,
    isVip || isPerfect
  );
  spawnShockwave(
    cottage.chimneyWorldPos,
    isPerfect ? 0xfff08a : isVip ? 0xffe072 : 0x68f0b4,
    isPerfect || isVip ? 8.2 : 5.4
  );
  if (isPerfect) {
    spawnMusicNoteBurst(cottage.chimneyWorldPos, 5);
  }

  const tag = isPerfect ? 'PERFECT!' : tInfo.grade === 'GREAT' ? 'GREAT!' : isVip ? 'MANOR!' : 'NICE!';
  spawnWorldPopup(
    cottage.chimneyWorldPos,
    `+${pts} ${tag}`,
    isPerfect || isVip ? 'gold' : 'nice'
  );
  return true;
}

function hitFloatingBell(bell, timing = null) {
  if (bell.hit) return;
  const tInfo = timing || { grade: 'GOOD', mult: 1.0, feverGain: 1 };
  const tempoCfg = audio.getTempoConfig();

  bell.hit = true;
  bell.group.visible = false;
  state.giftsDelivered++;
  hideOnboardingHint();
  recordTimingHit(tInfo, false);
  awardComboAndFever(true, tInfo);

  const pts = Math.round(350 * tInfo.mult * tempoCfg.scoreMult * (state.feverTimer > 0 ? 1.5 : 1));
  state.score += pts;

  audio.playBellShockwave();
  triggerImpactFlash(bell.group.position, 0xffe678, 16, 0.22);
  spawnConfettiBurst(bell.group.position, 28, 1.25, true);
  spawnShockwave(bell.group.position, 0xffee88, 13.5);
  spawnWorldPopup(
    bell.group.position,
    `+${pts} ${tInfo.grade === 'PERFECT' ? 'PERFECT BELL!' : 'JINGLE BLAST!'}`,
    'bell'
  );

  const nearby = findNearestUnlitTargets(bell.group.position, null, 3, 56);
  nearby.forEach((cand) => {
    launchSingleGift(bell.group.position.clone(), cand.pos, cand, { isBonus: true, timing: tInfo });
  });
}

function hitGrandTreeStar(timing = null) {
  if (!grandTree || grandTree.hitCooldown > 0) return;
  const tInfo = timing || { grade: 'GOOD', mult: 1.0, feverGain: 1 };
  const tempoCfg = audio.getTempoConfig();
  grandTree.hitCooldown = 0.36; // Fast enough to tap ON EVERY BEAT during the Starlight Finale!

  state.giftsDelivered++;
  hideOnboardingHint();
  recordTimingHit(tInfo, false);
  awardComboAndFever(true, tInfo);

  if (grandTree.litTierCount < grandTree.tiers.length) {
    const tier = grandTree.tiers[grandTree.litTierCount];
    tier.lit = true;
    tier.mats.forEach((mat) => {
      mat.emissiveIntensity = 2.6;
    });
    grandTree.litTierCount++;
    grandTree.treeLight.intensity = 4.2 + grandTree.litTierCount * 1.2;
  }

  const allLit = grandTree.litTierCount >= grandTree.tiers.length;
  if (allLit && !state.supernovaActive && state.mode === 'PLAYING') {
    triggerSupernova();
  }
  const pts = Math.round((allLit ? 450 : 250) * tInfo.mult * tempoCfg.scoreMult * (state.feverTimer > 0 ? 1.5 : 1));
  state.score += pts;

  audio.playGrandTreeHit(grandTree.litTierCount);
  state.auroraPulse = 1.0;
  triggerImpactFlash(grandTree.starWorldPos, 0xffe06e, 18, 0.22);
  spawnConfettiBurst(grandTree.starWorldPos, 28, 1.25, true);
  spawnShockwave(grandTree.starWorldPos, 0xffe878, 15.0);
  spawnShockwave(new THREE.Vector3(PLAZA_CENTER.x, 1.8, PLAZA_CENTER.z), 0xffdc72, 23.0);

  for (let i = 0; i < 2; i++) {
    const fwPos = grandTree.starWorldPos.clone().add(
      new THREE.Vector3((Math.random() - 0.5) * 16, 6 + Math.random() * 10, (Math.random() - 0.5) * 16)
    );
    spawnFirework(fwPos);
  }

  const text = allLit
    ? `+${pts} ENCORE STAR!`
    : `+${pts} ${tInfo.grade === 'PERFECT' ? 'PERFECT ' : ''}TIER ${grandTree.litTierCount}/7!`;
  spawnWorldPopup(grandTree.starWorldPos, text, 'bell');
}

// ---------------------------------------------------------------------------
// Update Gift Projectiles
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

    if (Math.random() < 0.72) {
      spawnTrailSpark(
        g.pos,
        g.isFever ? CONFETTI_COLORS[i % CONFETTI_COLORS.length] : 0xffdf7e,
        g.isFever ? 0.88 : 0.60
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

    for (const sb of activeSnowballs) {
      if (!sb.resolved && g.pos.distanceTo(sb.pos) <= 2.6) {
        shatterSnowball(sb, g.timing);
        resolved = true;
        break;
      }
    }

    if (!resolved) {
      for (const b of floatingBells) {
        if (!b.hit && g.pos.distanceTo(b.group.position) <= b.hitRadius) {
          hitFloatingBell(b, g.timing);
          resolved = true;
          break;
        }
      }
    }

    if (!resolved && grandTree && g.pos.distanceTo(grandTree.starWorldPos) <= 4.5) {
      hitGrandTreeStar(g.timing);
      resolved = true;
    }

    if (!resolved) {
      for (const c of cottages) {
        if (c.delivered) continue;
        const horiz = Math.hypot(g.pos.x - c.chimneyWorldPos.x, g.pos.z - c.chimneyWorldPos.z);
        const dy = g.pos.y - c.chimneyWorldPos.y;
        if (horiz <= c.hitRadius && dy <= 2.2 && dy >= -1.8) {
          if (c.type === 'gremlin' && !c.isOpen && !g.isBonus) {
            g.bounced = true;
            g.vel.set((Math.random() - 0.5) * 8, 10.5, 6);
            audio.playBounce();
            spawnSnowPuff(g.pos);
            spawnWorldPopup(c.chimneyWorldPos, 'LID CLOSED!', 'miss');
            resetCombo();
            break;
          } else {
            deliverToCottage(c, { isBonus: g.isBonus, timing: g.timing });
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
// Beat-Synced World Entities, Reindeer Gallop & Portrait Cinema Camera!
// ---------------------------------------------------------------------------
function updateWorldEntities(dt, beat, isNewBeat) {
  // Smooth 3D approach ring scale: glides from 2.35x -> 1.0x flush on EVERY musical beat!
  const approachScale = 1.0 + (1.0 - beat.beatPhase) * 1.35;
  const ringOpacity = beat.inPerfectWindow ? 0.96 : 0.30 + beat.beatPhase * 0.56;
  const ringColor = beat.inPerfectWindow ? 0xfff5a8 : 0xffd57c;

  for (const c of cottages) {
    const dz = c.group.position.z - state.sleighPos.z;
    const inViewBand = state.act === 3 ? (c.group.position.z < -180) : (dz < 18 && dz > -118);
    c.group.visible = inViewBand;
    if (!inViewBand) continue;

    c.smokePuffs.forEach((sp) => {
      sp.phase = (sp.phase + dt * 0.42) % 1;
      const p = sp.phase;
      sp.mesh.position.set(
        c.chimneyTopLocal.x + Math.sin(p * 5 + c.id) * 0.35,
        c.chimneyTopLocal.y + p * 3.1,
        c.chimneyTopLocal.z + Math.cos(p * 4 + c.id) * 0.25
      );
      sp.mesh.scale.setScalar((1 - p) * 1.3 + 0.2);
    });

    if (c.type === 'gremlin' && !c.delivered && c.lidPivot && c.gremlinHead) {
      // Gremlin hatches dance predictably on a 4-beat musical bar cycle!
      const barWave = Math.sin(beat.beatFloat * (Math.PI / 2) + c.lidPhase);
      c.isOpen = barWave > -0.22;
      c.lidPivot.rotation.z = THREE.MathUtils.lerp(c.lidPivot.rotation.z, c.isOpen ? 1.85 : 0.0, dt * 11);
      const targetGY = c.chimneyTopLocal.y + (c.isOpen ? -0.58 : 0.48);
      c.gremlinHead.position.y = THREE.MathUtils.lerp(c.gremlinHead.position.y, targetGY, dt * 10);
      c.gremlinHead.visible = !c.isOpen || c.gremlinHead.position.y > c.chimneyTopLocal.y - 0.3;

      c.ringMat.color.setHex(c.isOpen ? 0x62f2aa : 0xff646e);
      c.pillarMat.color.setHex(c.isOpen ? 0x7ef0ba : 0xff646e);
    }

    if (!c.delivered) {
      c.floatingIcon.rotation.y += dt * 2.2;
      c.floatingIcon.position.y = (c.type === 'vip' ? 2.45 : 1.95) + beat.beatPulse * 0.34;
      const pulse = 1 + beat.beatPulse * 0.14;
      c.beaconGroup.scale.set(pulse, 1, pulse);

      if (c.beatRing && c.beatRingMat) {
        c.beatRing.scale.setScalar(approachScale);
        c.beatRingMat.opacity = ringOpacity;
        c.beatRingMat.color.setHex(
          c.type === 'gremlin' && !c.isOpen ? 0xff6b72 : ringColor
        );
      }
    } else {
      if (c.bounceTime > 0) {
        c.bounceTime = Math.max(0, c.bounceTime - dt * 2.4);
        const s = Math.sin(c.bounceTime * Math.PI * 3) * c.bounceTime * 0.22;
        c.bodyGroup.scale.set(1 - s * 0.65, 1 + s, 1 - s * 0.65);
      } else {
        c.bodyGroup.scale.set(1, 1, 1);
      }

      // Eave fairy lights & warm hearth snow-yard splash pulse gently to the live beat!
      c.fairyLights.forEach((fl) => {
        fl.mat.emissiveIntensity = 1.55 + beat.beatPulse * 1.15 + 0.35 * Math.sin(state.elapsed * 5 + fl.phase);
      });
      if (c.hearthSplashMat) {
        c.hearthSplashMat.opacity = 0.48 + beat.beatPulse * 0.14;
      }

      // Awakened yard snowmen hop joyfully IN SYNC with every musical beat!
      const sm = c.snowman;
      sm.group.scale.setScalar(THREE.MathUtils.lerp(sm.group.scale.x, 0.8, dt * 6));
      sm.group.position.y = Math.abs(Math.sin(beat.beatFloat * Math.PI + c.id * 0.4)) * 0.44;
      sm.leftArmPivot.rotation.z = Math.sin(beat.beatFloat * Math.PI * 2 + c.id) * 0.42;
      sm.rightArmPivot.rotation.z = -Math.sin(beat.beatFloat * Math.PI * 2 + c.id) * 0.42;
    }
  }

  for (const b of floatingBells) {
    if (b.hit) continue;
    b.group.position.y = b.basePos.y + Math.sin(beat.beatFloat * Math.PI * 0.5 + b.phase) * 0.72;
    if (b.basePos.z === PLAZA_CENTER.z) {
      const ang = state.elapsed * 0.52 + b.phase;
      b.group.position.x = PLAZA_CENTER.x + Math.cos(ang) * 14.2;
      b.group.position.z = PLAZA_CENTER.z + Math.sin(ang) * 14.2;
    } else {
      b.group.position.x = b.basePos.x + Math.sin(state.elapsed * 1.3 + b.phase) * 1.6;
    }
    b.group.rotation.y += dt * 1.1;
    b.aura.rotation.x = state.elapsed * 1.6;
    b.aura.rotation.y = state.elapsed * 1.2;

    if (b.beatRing && b.beatRingMat) {
      b.beatRing.scale.setScalar(1.0 + (1.0 - beat.beatPhase) * 1.05);
      b.beatRingMat.opacity = ringOpacity;
      b.beatRingMat.color.setHex(ringColor);
      b.beatRing.lookAt(camera.position);
    }

    const distCam = b.group.position.distanceTo(camera.position);
    const passedSleigh = !state.inOrbit && b.group.position.z > state.sleighPos.z - 4.0;
    b.group.visible = !passedSleigh && distCam > 17.5;
  }

  // Update 8 Golden Sky-Boost Hoops (Steer Santa's sleigh through for Turbo Boost + Points!)
  for (const h of skyHoops) {
    if (h.passed) continue;
    const dz = h.basePos.z - state.sleighPos.z;
    const inFront = !state.inOrbit && dz < 3.5 && dz > -112;
    h.group.visible = inFront;
    if (!inFront) continue;

    h.group.position.y = h.basePos.y + Math.sin(beat.beatFloat * Math.PI * 0.5 + h.phase) * 0.35;
    h.spinner.rotation.z += dt * (1.8 + beat.beatPulse * 2.0);
    h.portalMat.opacity = 0.36 + beat.beatPulse * 0.38;

    // Check Santa flying cleanly through the hoop!
    if (state.mode === 'PLAYING' && Math.abs(state.sleighPos.z - h.basePos.z) < 3.0) {
      const distXY = Math.hypot(state.sleighPos.x - h.basePos.x, state.sleighPos.y - h.group.position.y);
      if (distXY <= h.radius + 1.15) {
        h.passed = true;
        h.group.visible = false;
        state.hoopsCleared++;
        state.turboBoost = 1.0;
        state.auroraPulse = Math.max(state.auroraPulse, 0.85);
        state.santaCheer = 1.0;
        hideOnboardingHint();
        const tempoCfg = audio.getTempoConfig();
        const pts = Math.round(400 * tempoCfg.scoreMult * (state.feverTimer > 0 ? 1.5 : 1));
        state.score += pts;
        awardComboAndFever(false, { grade: 'GREAT', mult: 1.4, feverGain: 1 });
        audio.playBoostRing(state.combo);
        triggerImpactFlash(state.sleighPos, 0xffe478, 15, 0.16);
        spawnConfettiBurst(h.group.position, 22, 1.2, true);
        spawnShockwave(h.group.position, 0xffe880, 10.5);
        spawnWorldPopup(h.group.position, `+${pts} ⚡ SKY BOOST!`, 'gold');
      }
    }
  }

  // Periodic Mischievous Rooftop Snowball Attacks (Active Counter-Shatter or Swerve Dodge!)
  if (state.mode === 'PLAYING' && !state.inOrbit && state.runTime >= 3.2 && state.runTime < ACT3_TIME - 2.2) {
    state.snowballTimer -= dt;
    if (state.snowballTimer <= 0) {
      spawnGremlinSnowballAttack();
      state.snowballTimer = state.act === 2 ? 2.75 : 3.65;
    }
  }

  for (let i = activeSnowballs.length - 1; i >= 0; i--) {
    const sb = activeSnowballs[i];
    if (sb.resolved) {
      activeSnowballs.splice(i, 1);
      continue;
    }
    sb.age += dt;
    const u = sb.age / sb.duration;
    // Track sleigh Z smoothly so the snowball meets Santa right at flight plane, while locking X for fair swerve-dodging!
    sb.pos.x = THREE.MathUtils.lerp(sb.startPos.x, sb.targetPos.x, Math.min(u, 1.2));
    sb.pos.z = THREE.MathUtils.lerp(sb.startPos.z, state.sleighPos.z + 2.0, Math.min(u, 1.2));
    sb.pos.y = THREE.MathUtils.lerp(sb.startPos.y, state.sleighPos.y + 0.4, Math.min(u, 1.0)) + Math.sin(Math.min(u, 1.0) * Math.PI) * 3.8;
    sb.group.position.copy(sb.pos);
    sb.core.rotation.x += dt * 4.5;
    sb.core.rotation.y += dt * 5.2;
    sb.targetRing.lookAt(camera.position);
    sb.pulseRing.lookAt(camera.position);
    sb.pulseRing.scale.setScalar(1.0 + (1.0 - beat.beatPhase) * 0.55);

    if (Math.random() < 0.65) {
      spawnTrailSpark(sb.pos, 0x7eeeff, 0.72, texPack.bokehSnowSprite);
    }

    // Check Santa collision vs heroic Close Swerve Dodge!
    if (u >= 0.86 && u <= 1.04) {
      const dx = Math.abs(sb.pos.x - state.sleighPos.x);
      if (dx < 2.25) {
        sb.resolved = true;
        worldGroup.remove(sb.group);
        activeSnowballs.splice(i, 1);
        triggerFrostSplat();
        continue;
      }
    }
    if (u > 1.08) {
      sb.resolved = true;
      worldGroup.remove(sb.group);
      activeSnowballs.splice(i, 1);
      // Player swerved cleanly past the incoming snowball -> reward CLOSE DODGE!
      const pts = 250;
      state.score += pts;
      state.turboBoost = Math.max(state.turboBoost, 0.7);
      audio.playBoostRing(state.combo);
      spawnWorldPopup(state.sleighPos.clone().add(new THREE.Vector3(0, 1.4, -2.5)), `+${pts} ⚡ DODGE!`, 'counter');
    }
  }

  if (grandTree) {
    if (grandTree.hitCooldown > 0) grandTree.hitCooldown = Math.max(0, grandTree.hitCooldown - dt);
    grandTree.star.rotation.y += dt * 1.4;
    grandTree.starRing.rotation.y -= dt * 1.1;
    grandTree.starRing.rotation.x = Math.sin(state.elapsed * 1.9) * 0.32;
    grandTree.star.scale.setScalar(1.0 + beat.beatPulse * 0.20);

    if (grandTree.starBeatRing && grandTree.starBeatMat) {
      grandTree.starBeatRing.scale.setScalar(1.0 + (1.0 - beat.beatPhase) * 1.1);
      grandTree.starBeatMat.opacity = ringOpacity;
      grandTree.starBeatMat.color.setHex(ringColor);
      grandTree.starBeatRing.lookAt(camera.position);
    }
  }

  // Beat-synced Starlight Finale fireworks burst right on every 2nd beat!
  if (isNewBeat && (state.act === 3 || state.mode === 'FINISHED') && beat.beatIndex % 2 === 0) {
    spawnFirework(
      new THREE.Vector3(
        PLAZA_CENTER.x + (Math.random() - 0.5) * 26,
        23 + Math.random() * 10,
        PLAZA_CENTER.z + (Math.random() - 0.5) * 24
      )
    );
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
    sw.mat.opacity = (1 - u) * 0.85;
  }

  impactLight.intensity = THREE.MathUtils.lerp(impactLight.intensity, 0, dt * 7.5);
  state.flashIntensity = Math.max(0, state.flashIntensity - dt * 2.8);
  state.shakeIntensity = Math.max(0, state.shakeIntensity - dt * 1.4);
  state.beatHitFlash = Math.max(0, state.beatHitFlash - dt * 4.5);
  state.groovePunch = Math.max(0, state.groovePunch - dt * 6.0);
  state.turboBoost = Math.max(0, state.turboBoost - dt * 0.65);
  state.auroraPulse = Math.max(0, state.auroraPulse - dt * 1.4);
  state.santaCheer = Math.max(0, state.santaCheer - dt * 2.6);
}

function updateSleighAndCamera(dt, beat, isNewBeat) {
  const isFever = state.feverTimer > 0;
  // Sleigh glides & bobs rhythmically in time with the Christmas groove!
  const hoverBob = Math.sin(beat.beatFloat * Math.PI) * 0.24;
  const isWideCam = state.camMode === 'wide';

  const curRect = getStageRect();
  const isShort = curRect.height < 680 || curRect.width > curRect.height;
  const baseFov = isWideCam ? 68 : isShort ? 64 : 61;
  const desiredFov =
    baseFov +
    state.feverBlend * 6.8 +
    state.turboBoost * 6.4 +
    (state.supernovaActive ? 5.2 : 0) +
    beat.beatPulse * 0.8 +
    state.groovePunch * 1.6;
  if (Math.abs(camera.fov - desiredFov) > 0.04) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, dt * 6.5);
    camera.updateProjectionMatrix();
  }

  if (state.mode === 'READY') {
    state.sleighPos.set(Math.sin(state.elapsed * 0.72) * 0.55, 10.8 + hoverBob, 6.5);
    state.sleighYaw = Math.sin(state.elapsed * 0.72) * 0.035;
    state.sleighBank = THREE.MathUtils.lerp(state.sleighBank, -state.pointerNdc.x * 0.16, dt * 5);

    sleigh.root.position.copy(state.sleighPos);
    sleigh.root.rotation.set(0.03, state.sleighYaw, state.sleighBank);

    camera.position.set(
      state.sleighPos.x * 0.45 - 1.35,
      state.sleighPos.y + (isWideCam ? 7.8 : 5.6),
      state.sleighPos.z + (isWideCam ? 15.2 : 12.2)
    );
    camera.lookAt(state.sleighPos.x * 0.35 + 0.6, 8.2, state.sleighPos.z - 32);
  } else if (state.mode === 'PLAYING') {
    state.runTime += dt;

    if (state.act === 1 && state.runTime >= ACT2_TIME) {
      state.act = 2;
      state.auroraPulse = 1.0;
      audio.playActFanfare(2);
      phaseBanner.textContent = 'FROSTBRIDGE MARKET';
      showActToast('FROSTBRIDGE MARKET!', 'Weave Hoops · Hold to Stream · Smash Snowballs!');
    } else if (state.act === 2 && state.runTime >= ACT3_TIME) {
      state.act = 3;
      state.auroraPulse = 1.0;
      audio.playActFanfare(3);
      phaseBanner.textContent = 'STARLIGHT FINALE';
      audio.setModes({ fever: isFever, finale: true, combo: state.combo });
      showActToast('STARLIGHT FINALE!', 'Light all 7 Tree Tiers — HOLD or TAP ON BEAT!');
      state.orbitAngle = Math.atan2(
        state.sleighPos.z - PLAZA_CENTER.z,
        state.sleighPos.x - PLAZA_CENTER.x
      );
      state.inOrbit = true;
    }

    if (state.act === 3 && !state.supernovaActive && state.runTime >= SUPERNOVA_TIME) {
      triggerSupernova();
    }

    if (state.runTime >= RUN_DURATION) {
      finishRun();
      return;
    }

    if (!state.inOrbit) {
      const progress = Math.min(state.runTime / ACT3_TIME, 1);
      const targetZ = THREE.MathUtils.lerp(6.5, PLAZA_CENTER.z + ORBIT_RADIUS, progress);
      const curveX = getValleyX(targetZ);
      const slope = getValleySlope(targetZ);
      const roadYaw = Math.atan(slope);

      // Direct responsive sleigh carving across full lane width to weave through Sky-Boost Hoops & dodge snowballs!
      const swayX = THREE.MathUtils.clamp(state.pointerNdc.x * 5.2, -4.6, 4.6);
      state.sleighPos.x = THREE.MathUtils.lerp(state.sleighPos.x, curveX + swayX, dt * 6.4);
      state.sleighPos.y = THREE.MathUtils.lerp(state.sleighPos.y, 11.0 + hoverBob + state.turboBoost * 0.45, dt * 4.5);
      state.sleighPos.z = targetZ;

      const lateralVel = (curveX + swayX) - state.sleighPos.x;
      const targetBank = THREE.MathUtils.clamp(-lateralVel * 0.14 - slope * 0.46, -0.38, 0.38);
      state.sleighBank = THREE.MathUtils.lerp(state.sleighBank, targetBank, dt * 7.5);
      state.sleighYaw = THREE.MathUtils.lerp(state.sleighYaw, roadYaw - state.pointerNdc.x * 0.16, dt * 6.0);

      sleigh.root.position.copy(state.sleighPos);
      sleigh.root.rotation.set(0.03 + state.turboBoost * 0.04, state.sleighYaw, state.sleighBank);

      const camBack = isWideCam ? 15.4 : 12.6;
      const camHeight = isWideCam ? 8.2 : 5.8;
      const behindX = getValleyX(targetZ + camBack) + (state.sleighPos.x - curveX) * 0.52;
      const lookZ = targetZ - 32;
      const lookX = getValleyX(lookZ) * 0.68 + state.sleighPos.x * 0.32;

      camera.position.lerp(tmpV1.set(behindX, state.sleighPos.y + camHeight, targetZ + camBack), dt * 6.5);
      camera.lookAt(lookX, 7.6, lookZ);
    } else {
      const tierBoost = grandTree ? grandTree.litTierCount * 0.03 : 0;
      const orbitSpd = 0.42 + tierBoost + (state.supernovaActive ? 0.16 : 0);
      state.orbitAngle -= dt * orbitSpd;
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
      sleigh.root.rotation.set(0.03, desiredYaw, 0.14);

      const camR = ORBIT_RADIUS + (isWideCam ? 23.0 : 19.5);
      const camAng = state.orbitAngle + 0.26;
      const cx = PLAZA_CENTER.x + Math.cos(camAng) * camR;
      const cz = PLAZA_CENTER.z + Math.sin(camAng) * camR;
      camera.position.lerp(tmpV1.set(cx, isWideCam ? 22.8 : 20.2, cz), dt * 4.2);
      camera.lookAt(PLAZA_CENTER.x, 11.4, PLAZA_CENTER.z);
    }
  } else if (state.mode === 'FINISHED') {
    state.orbitAngle -= dt * 0.34;
    const r = ORBIT_RADIUS + 3;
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
        PLAZA_CENTER.x + Math.cos(camAng) * (r + 17),
        21.5,
        PLAZA_CENTER.z + Math.sin(camAng) * (r + 17)
      ),
      dt * 3
    );
    camera.lookAt(PLAZA_CENTER.x, 11.5, PLAZA_CENTER.z);
  }

  if (state.shakeIntensity > 0.005) {
    camera.position.x += (Math.random() - 0.5) * state.shakeIntensity;
    camera.position.y += (Math.random() - 0.5) * state.shakeIntensity;
  }

  moonDirLight.position.set(state.sleighPos.x + 34, 62, state.sleighPos.z + 28);
  moonDirLight.target.position.set(state.sleighPos.x, 0, state.sleighPos.z - 18);

  // Articulated 4-Reindeer Team Gallops IN EXACT SYNC with the live musical beat!
  const beatRad = beat.beatFloat * Math.PI * (isFever ? 2.0 : 1.0);
  sleigh.reindeer.forEach((deer, idx) => {
    const rankPhase = idx < 2 ? 0 : Math.PI * 0.5;
    const stride = beatRad + rankPhase + idx * 0.4;
    deer.group.position.y = (idx < 2 ? 0.54 : 0.36) + Math.sin(stride) * 0.20;
    deer.group.rotation.x = Math.cos(stride) * 0.09;
    deer.legs.forEach((leg) => {
      const lp = beatRad + leg.phase + rankPhase;
      const swing = Math.sin(lp);
      leg.pivot.rotation.x = swing * 0.65;
      if (leg.knee) {
        leg.knee.rotation.x = leg.isFront
          ? Math.max(0, -swing) * 0.72 + 0.12
          : -Math.max(0, swing) * 0.55 - 0.08;
      }
    });
  });

  sleigh.scarfSegments.forEach((seg, idx) => {
    seg.rotation.y = Math.sin(beat.beatFloat * Math.PI * 2 - idx * 0.85) * 0.22 - state.sleighBank * 0.35;
    seg.rotation.x = Math.cos(beat.beatFloat * Math.PI * 1.5 - idx * 0.6) * 0.11;
  });
  // Expressive Santa merry beat-groove bounce & triumphant cheer lift on PERFECT / Overdrive!
  sleigh.santa.position.y = 0.58 + beat.beatPulse * 0.08 + state.santaCheer * 0.14;
  sleigh.santa.rotation.z = Math.sin(beat.beatFloat * Math.PI) * 0.045;
  sleigh.hatPivot.rotation.z = Math.sin(beat.beatFloat * Math.PI) * 0.09 - state.sleighBank * 0.25;

  // Rudolph's ruby nose & sleigh runners pulse gently on every beat!
  sleigh.rudolph.noseMat.emissiveIntensity = (isFever ? 3.8 : 2.3) + beat.beatPulse * 1.4;
  sleigh.rudolph.noseLight.intensity = (isFever ? 5.6 : 3.5) + beat.beatPulse * 1.2;

  sleigh.runnerThrusterMats.forEach((tm) => {
    tm.emissive.setHex(isFever ? 0xffe280 : 0xffb336);
    tm.emissiveIntensity = (isFever ? 1.9 : 0.65) + beat.beatPulse * 0.85;
  });

  if (state.throwAnim > 0) {
    state.throwAnim = Math.max(0, state.throwAnim - dt * 5.2);
    sleigh.throwArmPivot.rotation.x = -Math.sin(state.throwAnim * Math.PI) * 1.65;
  } else if (state.santaCheer > 0.15) {
    sleigh.throwArmPivot.rotation.x = THREE.MathUtils.lerp(sleigh.throwArmPivot.rotation.x, -0.85, dt * 10);
  } else {
    sleigh.throwArmPivot.rotation.x = THREE.MathUtils.lerp(sleigh.throwArmPivot.rotation.x, 0, dt * 10);
  }

  // Update silky continuous 3D sleigh runner ribbon trails + delicate frosty reindeer breath puffs!
  sleigh.root.updateMatrixWorld(true);
  const leftTip = tmpV1.set(-0.96, -0.22, 1.84).applyMatrix4(sleigh.root.matrixWorld);
  const rightTip = tmpV2.set(0.96, -0.22, 1.84).applyMatrix4(sleigh.root.matrixWorld);
  ribbonLeft.update(leftTip, state.feverBlend, beat.beatPulse);
  ribbonRight.update(rightTip, state.feverBlend, beat.beatPulse);

  if (isNewBeat && beat.beatIndex % 2 === 0) {
    [-1.18, 1.18].forEach((dx) => {
      const muzzleWorld = new THREE.Vector3(dx, 1.32, -8.25).applyMatrix4(sleigh.root.matrixWorld);
      spawnSpriteParticle(
        muzzleWorld,
        new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.85, 1.4),
        { color: 0xe6f0ff, scale: 0.68, life: 0.48, gravity: -0.6, sprite: texPack.bokehSnowSprite }
      );
    });
  }

  state.trailTimer -= dt;
  if (state.trailTimer <= 0 || isNewBeat) {
    state.trailTimer = isFever ? 0.044 : 0.085;
    [-0.96, 0.96].forEach((rx) => {
      const wakeWorld = new THREE.Vector3(rx, -0.22, 1.84).applyMatrix4(sleigh.root.matrixWorld);
      const col = isNewBeat
        ? 0xfff0a0
        : isFever
          ? (Math.random() > 0.45 ? 0xffe07a : 0x74e8c0)
          : (Math.random() > 0.45 ? 0xffdc84 : 0xc0dcff);
      spawnTrailSpark(wakeWorld, col, isNewBeat ? 0.72 : isFever ? 0.68 : 0.42, texPack.starSparkSprite);
    });
  }
}

function updateSnowLayer(layer, dt, cx, cz) {
  const posAttr = layer.geo.attributes.position;
  const half = layer.spread * 0.5;
  for (let i = 0; i < layer.count; i++) {
    let x = posAttr.getX(i) + Math.sin(state.elapsed * 0.9 + i) * dt * 0.8;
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
// Rhythm Grade Report Card & Instant Replay / Next Tempo Progression!
// ---------------------------------------------------------------------------
function finishRun() {
  state.mode = 'FINISHED';
  state.feverTimer = 0;
  audio.setModes({ fever: false, finale: false, combo: 0 });
  audio.stopMusic();
  audio.playVictory();
  aimViz.group.visible = false;
  feverBanner.classList.add('hidden');
  if (supernovaBanner) supernovaBanner.classList.add('hidden');
  beatBar.classList.add('hidden');
  beatJudge.classList.add('hidden');
  state.isPointerDown = false;
  state.supernovaActive = false;
  hideOnboardingHint();

  for (let i = 0; i < 4; i++) {
    spawnFirework(
      new THREE.Vector3(
        PLAZA_CENTER.x + (i - 1.5) * 9,
        25 + (i % 2) * 5,
        PLAZA_CENTER.z + (Math.random() - 0.5) * 12
      )
    );
  }

  const totalJudged = Math.max(1, state.perfectHits + state.greatHits + state.goodHits + state.missedThrows);
  const syncScore = Math.round(
    ((state.perfectHits * 1.0 + state.greatHits * 0.75 + state.goodHits * 0.45) / totalJudged) * 100
  );
  const isFullCombo = state.missedThrows === 0 && state.giftsDelivered >= 8;
  const isRhythmMaster = state.perfectHits >= 6 && state.perfectHits / Math.max(1, state.perfectHits + state.greatHits + state.goodHits) >= 0.65;

  let grade = 'B';
  let rank = 'MERRY ELF';
  let sub = 'Tap right as the golden rings snap to boost your Rhythm Sync!';
  if (state.score >= 9500 || (syncScore >= 86 && state.giftsDelivered >= 14)) {
    grade = 'S+';
    rank = 'MAESTRO OF CHRISTMAS';
    sub = 'Flawless rhythm! Every rooftop sang in harmony!';
  } else if (state.score >= 6000 || (syncScore >= 72 && state.giftsDelivered >= 10)) {
    grade = 'S';
    rank = "SANTA'S VIRTUOSO";
    sub = 'Sparkling beat sync across the entire alpine valley!';
  } else if (state.score >= 3200 || state.giftsDelivered >= 7) {
    grade = 'A';
    rank = 'HOLIDAY GROOVER';
    sub = 'Great flow — push for S+ or step up to a faster tempo!';
  } else if (state.giftsDelivered < 3) {
    grade = 'C';
    rank = 'SNOWY WARM-UP';
    sub = 'Follow the glowing beat bar to chain ×2 PERFECT drops!';
  }

  const prevBest = getBestScore(state.tempoKey);
  const isNewBest = state.score > prevBest && state.score > 0;
  if (isNewBest) {
    setBestScore(state.tempoKey, state.score);
  }
  const bestScore = Math.max(prevBest, state.score);
  saveBestGrade(state.tempoKey, grade);

  const tempoCfg = TEMPO_MODES[state.tempoKey];
  const nextCfg = TEMPO_MODES[tempoCfg.next];

  resultRibbon.textContent = `♪ ${tempoCfg.label} (${tempoCfg.bpm} BPM) • COMPLETE`;
  resultGrade.textContent = grade;
  resultGrade.dataset.grade = grade;
  resultGrade.classList.remove('stamp');
  void resultGrade.offsetWidth;
  resultGrade.classList.add('stamp');
  resultRank.textContent = rank;
  resultSubtitle.textContent = sub;
  newBestTag.classList.toggle('hidden', !isNewBest);

  // Smooth celebratory score roll-up on the end-of-run card!
  const finalScoreVal = state.score;
  const rollStart = performance.now();
  const rollDur = 620;
  const stepRoll = (nowTs) => {
    if (state.mode !== 'FINISHED') return;
    const p = Math.min(1, (nowTs - rollStart) / rollDur);
    const eased = 1 - Math.pow(1 - p, 3);
    resultScore.textContent = Math.round(finalScoreVal * eased).toLocaleString();
    if (p < 1) requestAnimationFrame(stepRoll);
  };
  resultScore.textContent = finalScoreVal > 0 ? '0' : '0';
  if (finalScoreVal > 0) requestAnimationFrame(stepRoll);

  const tags = [];
  if (isFullCombo) tags.push('<span class="mastery-tag fc">★ FULL COMBO</span>');
  if (isRhythmMaster) tags.push('<span class="mastery-tag rm">✦ RHYTHM MASTER</span>');
  if (state.hoopsCleared >= 2) tags.push(`<span class="mastery-tag hoop">⚡ ${state.hoopsCleared} SKY HOOPS</span>`);
  if (state.snowballsShattered >= 1) tags.push(`<span class="mastery-tag counter">❄️ ${state.snowballsShattered} COUNTERS</span>`);
  resultBadges.innerHTML = tags.join('');
  resultBadges.classList.toggle('hidden', tags.length === 0);

  // Render 3-Song Mastery Tracker so players immediately chase S+ on all 3 Christmas songs!
  if (songMasteryEl) {
    songMasteryEl.innerHTML = SONG_LIST.map((key) => {
      const cfg = TEMPO_MODES[key];
      const g = getBestGrade(key) || '—';
      const activeCls = key === state.tempoKey ? ' current' : '';
      return `<span class="song-chip${activeCls}"><span>${cfg.shortLabel}</span><strong>${g}</strong></span>`;
    }).join('');
  }

  statPerfect.textContent = String(state.perfectHits);
  statGreat.textContent = String(state.greatHits);
  statSync.textContent = `${syncScore}%`;
  statCombo.textContent = `x${state.bestCombo}`;
  resultBest.textContent = `${bestScore.toLocaleString()} (${tempoCfg.shortLabel})`;
  nextTempoLabel.textContent = `Next Song: ${nextCfg.label} (${nextCfg.bpm} BPM) →`;

  updateHud();
  resultOverlay.classList.remove('hidden');
}

function applyTempoSelection(tempoKey, playFeedback = false) {
  const cfg = TEMPO_MODES[tempoKey] || TEMPO_MODES.jingle;
  state.tempoKey = cfg.id;
  audio.setTempoMode(cfg.id);
  tempoText.textContent = `${cfg.label} · ${cfg.bpm} BPM`;
  if (tempoGradeEl) {
    const bestG = getBestGrade(cfg.id);
    tempoGradeEl.textContent = bestG;
    tempoGradeEl.classList.toggle('hidden', !bestG);
  }
  if (playFeedback) {
    audio.playSongPreview(cfg.id);
  }
}

function resetGame(autoStart = false) {
  resultOverlay.classList.add('hidden');
  actToast.classList.add('hidden');
  beatJudge.classList.add('hidden');
  if (supernovaBanner) supernovaBanner.classList.add('hidden');
  if (frostSplat) frostSplat.classList.remove('active');
  popupLayer.innerHTML = '';

  state.mode = autoStart ? 'PLAYING' : 'READY';
  state.runTime = 0;
  state.act = 1;
  state.score = 0;
  state.giftsDelivered = 0;
  state.giftsThrown = 0;
  state.housesLit = 0;
  state.perfectHits = 0;
  state.greatHits = 0;
  state.goodHits = 0;
  state.missedThrows = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.feverCharge = 0;
  state.feverTimer = 0;
  state.feverBlend = 0;
  state.flashIntensity = 0;
  state.shakeIntensity = 0;
  state.throwCooldown = 0;
  state.throwAnim = 0;
  state.beatHitFlash = 0;
  state.inOrbit = false;
  state.sleighPos.set(0, 10.8, 6.5);
  state.sleighYaw = 0;
  state.sleighBank = 0;
  state.groovePunch = 0;
  state.turboBoost = 0;
  state.hitStop = 0;
  state.auroraPulse = 0;
  state.actBlend = 0;
  state.perfectStreak = 0;
  state.santaCheer = 0;
  state.isPointerDown = false;
  state.holdTime = 0;
  state.streamTimer = 0;
  state.streamStep = 0;
  state.snowballTimer = 3.4;
  state.supernovaActive = false;
  state.supernovaTaps = 0;
  state.hoopsCleared = 0;
  state.snowballsShattered = 0;
  state.paletteCounter = 0;
  phaseBanner.textContent = 'PINE VALLEY';

  sleigh.root.position.copy(state.sleighPos);
  sleigh.root.rotation.set(0.03, 0, 0);
  sleigh.root.updateMatrixWorld(true);
  ribbonLeft.reset(tmpV1.set(-0.96, -0.22, 1.84).applyMatrix4(sleigh.root.matrixWorld));
  ribbonRight.reset(tmpV2.set(0.96, -0.22, 1.84).applyMatrix4(sleigh.root.matrixWorld));

  applyTempoSelection(state.tempoKey, false);
  buildVillage();
  updateHud();

  if (autoStart) {
    audio.setModes({ fever: false, finale: false, combo: 0 });
    audio.startMusic();
  }
}

// ---------------------------------------------------------------------------
// Stage-Scoped Mobile Touch & Desktop Pointer Input Handlers (iOS/Android/WeChat Hardened!)
// ---------------------------------------------------------------------------
function spawnTouchRipple(clientX, clientY) {
  const rect = getStageRect();
  const rx = clientX - rect.left;
  const ry = clientY - rect.top;
  if (rx < 0 || ry < 0 || rx > rect.width || ry > rect.height) return;
  const el = document.createElement('div');
  el.className = 'touch-ripple';
  el.style.left = `${rx}px`;
  el.style.top = `${ry}px`;
  popupLayer.appendChild(el);
  window.setTimeout(() => el.remove(), 440);
}

function setPointerFromClient(clientX, clientY, isTouch = false) {
  const rect = getStageRect();
  state.pointerNdc.x = THREE.MathUtils.clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
  state.pointerNdc.y = THREE.MathUtils.clamp(-((clientY - rect.top) / rect.height) * 2 + 1, -1, 1);
  state.hasPointerMoved = true;
  state.lastInputWasTouch = isTouch;
}

canvas.addEventListener('pointermove', (e) => {
  setPointerFromClient(e.clientX, e.clientY, e.pointerType === 'touch');
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
  const isTouch = e.pointerType === 'touch';
  audio.unlock();
  state.isPointerDown = true;
  state.holdTime = 0;
  state.streamTimer = 0;
  state.streamStep = 0;
  setPointerFromClient(e.clientX, e.clientY, isTouch);
  spawnTouchRipple(e.clientX, e.clientY);
  updateAimTarget(audio.getBeatState());
  triggerThrow({ isStream: false });
});

const releasePointer = () => {
  state.isPointerDown = false;
  state.holdTime = 0;
};
window.addEventListener('pointerup', releasePointer);
window.addEventListener('pointercancel', releasePointer);
canvas.addEventListener('pointerleave', (e) => {
  if (e.pointerType !== 'touch') releasePointer();
});

// Prevent iOS Safari / Android Chrome / WeChat pull-to-refresh, rubber-band scroll & pinch zoom!
canvas.addEventListener(
  'touchstart',
  (e) => {
    audio.unlock();
    if (e.cancelable) e.preventDefault();
  },
  { passive: false }
);
canvas.addEventListener(
  'touchmove',
  (e) => {
    if (e.cancelable) e.preventDefault();
  },
  { passive: false }
);
canvas.addEventListener('touchend', () => audio.unlock(), { passive: true });
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Pause timer & WebAudio cleanly when switching phone apps or locking screen!
let isPageHidden = false;
document.addEventListener('visibilitychange', () => {
  isPageHidden = document.hidden;
  if (isPageHidden) {
    audio.suspendForBackground();
  } else {
    lastTime = performance.now();
    audio.resumeFromBackground();
  }
});

if (rotateDismissBtn && rotateOverlay) {
  rotateDismissBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    rotateOverlay.classList.add('dismissed');
  });
}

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
    if (!e.repeat) {
      keysDown.add('Space');
      state.holdTime = 0;
      state.streamTimer = 0;
      state.streamStep = 0;
      updateAimTarget(audio.getBeatState());
      triggerThrow({ isStream: false });
    }
    return;
  }
  keysDown.add(e.code);
});
window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
  if (e.code === 'Space') state.holdTime = 0;
});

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
  audio.playUiClick();
  toggleCameraMode();
});

muteBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleMuteUI();
  if (!audio.muted) audio.playUiClick();
});

tempoBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const nextKey = TEMPO_MODES[state.tempoKey].next;
  applyTempoSelection(nextKey, true);
});

replayBtn.addEventListener('click', () => {
  audio.playUiClick();
  resetGame(true);
});

nextTempoBtn.addEventListener('click', () => {
  audio.playUiClick();
  const nextKey = TEMPO_MODES[state.tempoKey].next;
  applyTempoSelection(nextKey, false);
  resetGame(true);
});

let adaptiveReduced = false;

function handleResize() {
  const rect = getStageRect();
  const curDpr = Math.min(window.devicePixelRatio || 1, adaptiveReduced ? 1 : MAX_DPR);
  camera.aspect = rect.width / rect.height;
  // Slightly wider FOV on compact/short screens or rotated landscape so both village sides always stay in view!
  const isShort = rect.height < 680 || rect.width > rect.height;
  camera.fov = state.camMode === 'wide' ? 68 : isShort ? 64 : 61;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(curDpr);
  renderer.setSize(rect.width, rect.height, false);
  postfx.setSize(rect.width, rect.height, curDpr);
  reflector.setSize(rect.width, rect.height);
}
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => window.setTimeout(handleResize, 150));
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', handleResize);
}
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(handleResize).observe(stageEl);
}
handleResize();

// ---------------------------------------------------------------------------
// Main Animation Loop (Beat-Synced World + 30Hz Reflection + Painterly HDR Bloom!)
// ---------------------------------------------------------------------------
let lastTime = performance.now();
let perfFrames = 0;
let perfAccum = 0;
let lastRenderStats = { calls: 0, triangles: 0 };
window.__JINGLE_PERF__ = { fps: 60, drawCalls: 0, triangles: 0 };

let mobileShadowFrame = 0;

function animate(now) {
  requestAnimationFrame(animate);
  if (isPageHidden) {
    lastTime = now;
    return;
  }
  const rawDt = (now - lastTime) / 1000;
  const clampedDt = Math.min(rawDt, 0.05);
  lastTime = now;

  // Crisp AAA micro hit-stop slow-mo crunch on Counter-Shatters!
  let dt = clampedDt;
  if (state.hitStop > 0) {
    state.hitStop = Math.max(0, state.hitStop - clampedDt);
    dt = clampedDt * 0.16;
  }

  // On mobile GPUs, update directional shadow map every 2nd frame -> halves shadow pass GPU cost!
  if (IS_MOBILE) {
    mobileShadowFrame++;
    renderer.shadowMap.autoUpdate = mobileShadowFrame % 2 === 0;
  }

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
    if (!adaptiveReduced && fps < (IS_MOBILE ? 42 : 36) && state.elapsed > 2.2) {
      adaptiveReduced = true;
      const r = getStageRect();
      renderer.setPixelRatio(1);
      postfx.setSize(r.width, r.height, 1);
      reflector.setSize(r.width * 0.7, r.height * 0.7);
    }
    perfFrames = 0;
    perfAccum = 0;
  }

  state.elapsed += dt;
  if (state.throwCooldown > 0) state.throwCooldown = Math.max(0, state.throwCooldown - dt);

  if (state.feverTimer > 0) {
    state.feverTimer = Math.max(0, state.feverTimer - dt);
    audio.setModes({ fever: state.feverTimer > 0, finale: state.act === 3, combo: state.combo });
  }
  state.feverBlend = THREE.MathUtils.lerp(state.feverBlend, state.feverTimer > 0 ? 1.0 : 0.0, dt * 4.5);

  // Sample exact live musical beat state for 100% synchronized visuals & gameplay!
  const beat = audio.getBeatState();
  const isNewBeat = beat.beatIndex !== state.lastBeatIndex;
  if (isNewBeat) state.lastBeatIndex = beat.beatIndex;

  sky.uniforms.uTime.value = state.elapsed;
  const targetActBlend = state.act === 3 ? 2.0 : state.act === 2 ? 1.0 : 0.0;
  state.actBlend = THREE.MathUtils.lerp(state.actBlend, targetActBlend, dt * 0.9);
  sky.uniforms.uActBlend.value = state.actBlend;
  sky.uniforms.uBeatPulse.value = beat.beatPulse * 0.65 + state.auroraPulse * 0.85;
  const targetAur = state.feverTimer > 0 ? 1.0 : state.act === 3 ? 0.62 : state.auroraPulse * 0.55;
  sky.uniforms.uFever.value = THREE.MathUtils.lerp(sky.uniforms.uFever.value, targetAur, dt * 2.5);
  warmRimLight.intensity = 0.40 + state.actBlend * 0.08 + state.feverBlend * 0.14;
  sky.group.position.copy(state.sleighPos);

  // HOLD-to-Stream Rapid-Fire Starlight Gift Fountain!
  if (state.mode === 'PLAYING' && (state.isPointerDown || keysDown.has('Space'))) {
    state.holdTime += dt;
    if (state.holdTime >= 0.22) {
      state.streamTimer -= dt;
      if (state.streamTimer <= 0) {
        updateAimTarget(beat);
        triggerThrow({ isStream: true });
        state.streamTimer = state.supernovaActive
          ? 0.105
          : Math.max(0.16, beat.secPerBeat * 0.46);
      }
    }
  }

  applyKeyboardAim(dt);
  updateSleighAndCamera(dt, beat, isNewBeat);
  updateWarmLightPool(beat.beatPulse);
  updateWorldEntities(dt, beat, isNewBeat);
  updateAimTarget(beat);
  updateGifts(dt);

  const snowCx = state.sleighPos.x;
  const snowCz = state.sleighPos.z - 14;
  updateSnowLayer(snowMid, dt, snowCx, snowCz);
  updateSnowLayer(snowBokeh, dt, snowCx, state.sleighPos.z - 4);
  updateBeatBarUI(beat);
  updateHud();

  const prevAimVis = aimViz.group.visible;
  aimViz.group.visible = false;
  snowBokeh.points.visible = false;
  snowMid.points.visible = false;
  reflector.renderReflection(renderer, scene, camera);
  aimViz.group.visible = prevAimVis;
  snowBokeh.points.visible = true;
  snowMid.points.visible = true;

  lastRenderStats = postfx.render(scene, camera, {
    time: state.elapsed,
    fever: state.feverBlend,
    flash: state.flashIntensity
  });
}

resetGame(false);
requestAnimationFrame(animate);
