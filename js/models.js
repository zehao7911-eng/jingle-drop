import * as THREE from '../vendor/three.module.min.js';
import { getTexturePack } from './textures.js';

// Shared textured PBR material cache
let MATS = null;

function getMats() {
  if (MATS) return MATS;
  const tex = getTexturePack();

  MATS = {
    snow: new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      map: tex.snow.map,
      bumpMap: tex.snow.bumpMap,
      bumpScale: 0.08,
      roughness: 0.72,
      metalness: 0.04
    }),
    snowSmooth: new THREE.MeshStandardMaterial({
      color: 0xf6faff,
      roughness: 0.65,
      metalness: 0.06
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xffd55e,
      emissive: 0x7a4c00,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.88
    }),
    redLacquer: new THREE.MeshStandardMaterial({
      color: 0xd91f34,
      roughness: 0.26,
      metalness: 0.28
    }),
    woodDark: new THREE.MeshStandardMaterial({
      color: 0x4f2c1a,
      roughness: 0.84,
      metalness: 0.04
    }),
    stone: new THREE.MeshStandardMaterial({
      color: 0x67728c,
      roughness: 0.88,
      metalness: 0.06
    }),
    iceCrystal: new THREE.MeshStandardMaterial({
      color: 0x9be6ff,
      emissive: 0x35a8ff,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.3,
      transparent: true,
      opacity: 0.88
    }),
    pineA: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.pineMap,
      roughness: 0.82,
      metalness: 0.02
    }),
    pineB: new THREE.MeshStandardMaterial({
      color: 0xdcf5e8,
      map: tex.pineMap,
      roughness: 0.8,
      metalness: 0.02
    }),
    chimneyBrick: new THREE.MeshStandardMaterial({
      map: tex.chimneyBrick,
      roughness: 0.86
    }),
    vipBrick: new THREE.MeshStandardMaterial({
      map: tex.vipBrick,
      roughness: 0.52,
      metalness: 0.28
    }),
    walls: tex.walls.map(
      (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0.04 })
    ),
    vipWall: new THREE.MeshStandardMaterial({
      map: tex.vipWall,
      roughness: 0.72,
      metalness: 0.08
    }),
    roofs: tex.roofs.map(
      (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0.06 })
    ),
    vipRoof: new THREE.MeshStandardMaterial({
      map: tex.vipRoof,
      roughness: 0.62,
      metalness: 0.14
    }),
    giftWraps: tex.giftWraps.map(
      (map, idx) =>
        new THREE.MeshStandardMaterial({
          map,
          emissive: [0x6e121a, 0x0e4f2f, 0x132f6e, 0x7a4100, 0x451a75][idx % 5],
          emissiveIntensity: 0.24,
          roughness: 0.34,
          metalness: 0.18
        })
    ),
    giftRibbons: [0xffd866, 0xfff5d6, 0xe8f3ff, 0xe63946, 0xffe484].map(
      (col) =>
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.32,
          roughness: 0.22,
          metalness: 0.62
        })
    ),
    warmLantern: new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffb845,
      emissiveIntensity: 2.8,
      roughness: 0.15
    })
  };
  return MATS;
}

export function createGlowSprite(kind = 'warm', scale = 2.6, opacity = 0.75) {
  const tex = getTexturePack();
  const map =
    kind === 'cyan'
      ? tex.cyanGlowSprite
      : kind === 'star'
        ? tex.starSparkSprite
        : tex.warmGlowSprite;
  const mat = new THREE.SpriteMaterial({
    map,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(scale, scale, 1);
  return s;
}

// ---------------------------------------------------------------------------
// 1. Aurora Borealis & Starry Nordic Sky Dome + Fog-Free Radiant Winter Moon
// ---------------------------------------------------------------------------
export function createSkyDome() {
  const skyUniforms = {
    uTime: { value: 0 },
    uFever: { value: 0 }
  };

  const skyGeo = new THREE.SphereGeometry(480, 40, 28);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFever;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        // True linear HDR deep velvety Christmas Eve twilight palette!
        vec3 horizon = vec3(0.036, 0.078, 0.185);
        vec3 midSky = vec3(0.011, 0.032, 0.105);
        vec3 zenith = vec3(0.004, 0.011, 0.042);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.26, h));
        col = mix(col, zenith, smoothstep(0.22, 0.82, h));

        // Delicate crisp horizon glow separating snow peaks from the night sky
        float mistGlow = exp(-pow((dir.y - 0.015) * 16.0, 2.0));
        col += vec3(0.08, 0.15, 0.28) * mistGlow * 0.75;

        // Luminous emerald-teal & aurora-violet Northern Lights curtains!
        float ribbonA = sin(dir.x * 5.2 + uTime * 0.48 + sin(dir.z * 3.4 + uTime * 0.3));
        float ribbonB = cos(dir.x * 8.6 - uTime * 0.65 + dir.z * 4.8);
        float verticalStreaks = pow(0.5 + 0.5 * sin(dir.x * 38.0 + ribbonA * 3.2 + uTime * 1.0), 2.4);

        float curtainA = exp(-pow((dir.y - 0.17 - 0.045 * ribbonA) * 10.5, 2.0));
        float curtainB = exp(-pow((dir.y - 0.26 + 0.035 * ribbonB) * 12.5, 2.0));

        vec3 aurGreen = mix(vec3(0.04, 0.72, 0.46), vec3(0.08, 0.52, 0.85), 0.5 + 0.5 * ribbonA);
        vec3 aurViolet = vec3(0.75, 0.18, 0.62);
        vec3 aurCol = mix(aurGreen, aurViolet, 0.2 + 0.48 * uFever);

        float aurMask = (curtainA * (0.4 + 0.85 * verticalStreaks) + curtainB * 0.45)
                        * smoothstep(0.04, 0.12, dir.y);
        col += aurCol * aurMask * (0.72 + 0.55 * uFever);

        // Crisp pinpoint twinkling winter stars
        vec2 starUv = dir.xz / max(dir.y + 0.42, 0.24) * 40.0;
        vec2 starCell = floor(starUv);
        vec2 starFrac = fract(starUv) - 0.5;
        float sVal = hash(starCell);
        if (sVal > 0.915 && dir.y > 0.04) {
          float dStar = length(starFrac);
          float dotGlow = smoothstep(0.2, 0.015, dStar);
          float twinkle = 0.55 + 0.45 * sin(uTime * 3.6 + sVal * 95.0);
          col += vec3(1.4, 1.32, 1.15) * dotGlow * twinkle * smoothstep(0.04, 0.14, dir.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const dome = new THREE.Mesh(skyGeo, skyMat);
  const group = new THREE.Group();
  group.add(dome);

  // Radiant Fog-Free Winter Moon with soft halo
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(10.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff9e2, fog: false })
  );
  const haloMesh = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      fog: false
    })
  );
  moonGroup.add(moonMesh, haloMesh);
  moonGroup.position.set(72, 54, -290);
  group.add(moonGroup);

  return { group, uniforms: skyUniforms, moonGroup };
}

// ---------------------------------------------------------------------------
// 2. Sculpted Snow-Draped Alpine Mountain Range & Glowing Crystal Ice Spires
// ---------------------------------------------------------------------------
function createSculptedPeak(radius, height, seed) {
  const geo = new THREE.ConeGeometry(radius, height, 16, 6);
  const pos = geo.attributes.position;
  const colors = [];
  const baseCol = new THREE.Color(0x16284c);
  const midCol = new THREE.Color(0x2d4875);
  const snowCol = new THREE.Color(0xcce2ff);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const normY = (y + height * 0.5) / height; // 0 at base, 1 at summit
    const ang = Math.atan2(z, x);

    // Craggy natural mountain ridge flutes & asymmetric alpine shoulders
    const ridge =
      Math.sin(ang * 3.0 + seed) * 0.2 +
      Math.cos(ang * 5.0 - seed * 1.7) * 0.11 +
      Math.sin(normY * 6.0 + seed) * 0.06;
    const taper = 1.0 - normY * 0.85;
    x *= 1.0 + ridge * taper;
    z *= 1.0 + ridge * taper;
    // Slight natural summit lean
    x += Math.sin(seed) * normY * radius * 0.14;
    pos.setXYZ(i, x, y, z);

    // Snowline blends organically up the ridges!
    const snowLine = 0.48 + Math.sin(ang * 4.0 + seed) * 0.12;
    if (normY < snowLine) {
      tmpC.lerpColors(baseCol, midCol, normY / snowLine);
    } else {
      const s = THREE.MathUtils.clamp((normY - snowLine) / 0.24, 0, 1);
      tmpC.lerpColors(midCol, snowCol, s);
    }
    colors.push(tmpC.r, tmpC.g, tmpC.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true
  });
  return new THREE.Mesh(geo, mat);
}

export function createAlpineHorizon(centerZ = -135) {
  const m = getMats();
  const group = new THREE.Group();

  // Layered Nordic Alpine mountain range surrounding the valley!
  const peakCount = 30;
  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2;
    const distX = 122 + (i % 3) * 28;
    const distZ = 192 + (i % 4) * 24;
    const px = Math.cos(angle) * distX;
    const pz = centerZ + Math.sin(angle) * distZ;
    const h = 44 + (i % 5) * 15;
    const r = 34 + (i % 3) * 12;

    const peak = createSculptedPeak(r, h, i * 2.13);
    peak.position.set(px, h * 0.42 - 4, pz);
    group.add(peak);
  }

  // Towering Glowing Crystal Ice Spires around the Grand Plaza horizon
  const spireSpots = [
    [-46, -284, 34],
    [48, -288, 42],
    [-66, -222, 28],
    [64, -212, 31],
    [0, -318, 48]
  ];
  spireSpots.forEach(([sx, sz, sh], idx) => {
    const spireGroup = new THREE.Group();
    spireGroup.position.set(sx, 0, sz);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 4.8, sh, 6), m.iceCrystal);
    core.position.y = sh * 0.5;
    spireGroup.add(core);

    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + idx;
      const subH = sh * (0.45 + k * 0.1);
      const sub = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.6, subH, 6), m.iceCrystal);
      sub.position.set(Math.cos(a) * 3.2, subH * 0.5, Math.sin(a) * 3.2);
      spireGroup.add(sub);
    }

    const tipGlow = createGlowSprite('cyan', 12, 0.52);
    tipGlow.position.y = sh * 0.85;
    spireGroup.add(tipGlow);

    group.add(spireGroup);
  });

  return group;
}

// ---------------------------------------------------------------------------
// 3. Hero-Grade Sculpted Santa Sleigh + Animated Scarf + 4-Reindeer Team!
// ---------------------------------------------------------------------------
function createReindeer(isRudolph = false) {
  const m = getMats();
  const deer = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    color: isRudolph ? 0x935828 : 0x7d4b23,
    roughness: 0.78
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe3c3a0, roughness: 0.85 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe3cfa9, roughness: 0.62 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.84, 8, 12), furMat);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  deer.add(body);

  // Festive red velvet harness + blooming golden jingle bell
  const harness = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.058, 8, 16), m.redLacquer);
  harness.position.set(0, 0.02, -0.24);
  deer.add(harness);

  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffe478,
      emissive: 0xffaa1d,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.85
    })
  );
  bell.position.set(0, -0.35, -0.28);
  deer.add(bell);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.58, 10), furMat);
  neck.position.set(0, 0.35, -0.48);
  neck.rotation.x = 0.38;
  neck.castShadow = true;
  deer.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.48), furMat);
  head.position.set(0, 0.64, -0.72);
  head.castShadow = true;
  deer.add(head);

  const noseMat = isRudolph
    ? new THREE.MeshStandardMaterial({
        color: 0xff4252,
        emissive: 0xff2238,
        emissiveIntensity: 3.4,
        roughness: 0.15
      })
    : new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.55 });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(isRudolph ? 0.125 : 0.075, 12, 12), noseMat);
  nose.position.set(0, 0.63, -0.99);
  deer.add(nose);

  let noseLight = null;
  if (isRudolph) {
    noseLight = new THREE.PointLight(0xff3348, 4.5, 14);
    noseLight.position.set(0, 0.64, -1.16);
    deer.add(noseLight);

    const noseHalo = createGlowSprite('warm', 1.4, 0.72);
    noseHalo.material.color.setHex(0xff4455);
    noseHalo.position.set(0, 0.63, -1.04);
    deer.add(noseHalo);
  }

  // Ears & multi-tine antlers
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), furMat);
    ear.position.set(side * 0.2, 0.8, -0.58);
    ear.rotation.z = -side * 0.55;
    deer.add(ear);

    const antlerRoot = new THREE.Group();
    antlerRoot.position.set(side * 0.12, 0.8, -0.62);
    const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.58, 6), antlerMat);
    mainStem.position.set(side * 0.15, 0.24, 0);
    mainStem.rotation.z = -side * 0.48;
    const tineA = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.28, 6), antlerMat);
    tineA.position.set(side * 0.22, 0.36, -0.08);
    tineA.rotation.x = 0.45;
    tineA.rotation.z = -side * 0.2;
    const tineB = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.22, 6), antlerMat);
    tineB.position.set(side * 0.12, 0.42, 0.06);
    tineB.rotation.x = -0.35;
    antlerRoot.add(mainStem, tineA, tineB);
    deer.add(antlerRoot);
  });

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bellyMat);
  tail.position.set(0, 0.18, 0.58);
  deer.add(tail);

  const legs = [];
  const legPositions = [
    [-0.2, -0.22, -0.36, 0],
    [0.2, -0.22, -0.36, 0.45],
    [-0.2, -0.22, 0.35, Math.PI],
    [0.2, -0.22, 0.35, Math.PI + 0.45]
  ];
  legPositions.forEach(([lx, ly, lz, phase]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.048, 0.56, 8), furMat);
    upper.position.y = -0.26;
    const hoof = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x201712, roughness: 0.6 })
    );
    hoof.position.y = -0.54;
    pivot.add(upper, hoof);
    deer.add(pivot);
    legs.push({ pivot, phase });
  });

  return { group: deer, legs, noseMat, noseLight };
}

export function createSleighRig() {
  const m = getMats();
  const root = new THREE.Group();
  const sleighGroup = new THREE.Group();
  root.add(sleighGroup);

  // Sculpted swooping curved side walls using ExtrudeGeometry!
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-1.35, 0.05);
  sideShape.quadraticCurveTo(-1.55, 0.68, -1.12, 1.05);
  sideShape.lineTo(-0.55, 0.85);
  sideShape.quadraticCurveTo(0.1, 0.62, 0.85, 0.88);
  sideShape.quadraticCurveTo(1.38, 1.18, 1.48, 1.48);
  sideShape.lineTo(1.32, 0.12);
  sideShape.closePath();

  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2
  });

  [-0.95, 0.81].forEach((sx) => {
    const panel = new THREE.Mesh(sideGeo, m.redLacquer);
    panel.rotation.y = -Math.PI / 2;
    panel.position.set(sx + 0.14, 0.05, 0);
    panel.castShadow = true;
    sleighGroup.add(panel);
  });

  // Floorboard, sculpted front prow & curved royal backrest
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.28, 2.65), m.redLacquer);
  floor.position.set(0, 0.2, 0);
  floor.castShadow = true;
  sleighGroup.add(floor);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.92, 0.22), m.redLacquer);
  backrest.position.set(0, 0.92, 1.24);
  backrest.rotation.x = 0.26;
  backrest.castShadow = true;
  sleighGroup.add(backrest);

  const goldBackCrest = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.14, 0.28), m.gold);
  goldBackCrest.position.set(0, 1.38, 1.34);
  sleighGroup.add(goldBackCrest);

  const prow = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 0.2), m.redLacquer);
  prow.position.set(0, 0.58, -1.24);
  prow.rotation.x = -0.36;
  sleighGroup.add(prow);

  // Ornate Brushed Gold Runners + Glowing Overdrive Magic Thruster Strips!
  const runnerThrusterMats = [];
  [-0.96, 0.96].forEach((sideX) => {
    const trimRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 2.75), m.gold);
    trimRail.position.set(sideX, 0.82, 0.02);
    sleighGroup.add(trimRail);

    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 3.55), m.gold);
    runner.position.set(sideX * 0.92, -0.2, -0.08);
    sleighGroup.add(runner);

    const frontCurl = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 18, Math.PI * 1.2), m.gold);
    frontCurl.position.set(sideX * 0.92, 0.16, -1.84);
    frontCurl.rotation.y = Math.PI / 2;
    frontCurl.rotation.z = -0.4;
    sleighGroup.add(frontCurl);

    [-0.85, 0.85].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.54, 8), m.gold);
      strut.position.set(sideX * 0.92, 0.06, sz);
      sleighGroup.add(strut);
    });

    // Blooming magic cyan-gold thruster strip under each runner!
    const thrusterMat = new THREE.MeshStandardMaterial({
      color: 0xffe484,
      emissive: 0xffb833,
      emissiveIntensity: 1.3,
      roughness: 0.2
    });
    const thruster = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.72), thrusterMat);
    thruster.position.set(sideX * 0.92, -0.18, 1.48);
    sleighGroup.add(thruster);
    runnerThrusterMats.push(thrusterMat);

    // Twin warm glowing brass carriage tail lanterns!
    const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), m.gold);
    lanternPost.position.set(sideX * 1.02, 1.24, 1.28);
    const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), m.warmLantern);
    lanternBulb.position.set(sideX * 1.02, 1.44, 1.28);
    const lanternHalo = createGlowSprite('warm', 1.9, 0.72);
    lanternHalo.position.set(sideX * 1.02, 1.44, 1.28);
    sleighGroup.add(lanternPost, lanternBulb, lanternHalo);
  });

  // Bow lantern + warm sleigh light illuminating snow & gifts
  const bowBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), m.warmLantern);
  bowBulb.position.set(0, 0.96, -1.46);
  const bowHalo = createGlowSprite('warm', 2.4, 0.78);
  bowHalo.position.set(0, 0.96, -1.46);
  sleighGroup.add(bowBulb, bowHalo);

  const sleighLight = new THREE.PointLight(0xffcb66, 5.2, 22);
  sleighLight.position.set(0, 1.8, -0.5);
  sleighGroup.add(sleighLight);

  // Woven burlap gift sack overflowing with patterned gifts
  const sack = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.68, 1),
    new THREE.MeshStandardMaterial({ color: 0xa46234, roughness: 0.9 })
  );
  sack.scale.set(0.96, 0.76, 0.82);
  sack.position.set(-0.3, 0.92, 0.66);
  sack.castShadow = true;
  sleighGroup.add(sack);

  for (let i = 0; i < 4; i++) {
    const miniGift = createGiftMesh(i, false);
    miniGift.scale.setScalar(0.42);
    miniGift.position.set(-0.48 + i * 0.27, 1.34 + (i % 2) * 0.1, 0.54 + (i % 2) * 0.22);
    miniGift.rotation.set(0.2 * i, 0.65 * i, 0.14 * i);
    sleighGroup.add(miniGift);
  }

  // Santa Claus with animated fluttering holiday scarf!
  const santa = new THREE.Group();
  santa.position.set(0.18, 0.76, -0.18);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xd92136, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd2ad, roughness: 0.65 });

  const santaBody = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 0.95, 14), coatMat);
  santaBody.position.y = 0.45;
  santaBody.castShadow = true;
  santa.add(santaBody);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.47, 0.15, 14),
    new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.45 })
  );
  belt.position.y = 0.32;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 0.1), m.gold);
  buckle.position.set(0, 0.32, -0.45);
  santa.add(belt, buckle);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.095, 8, 16), m.snowSmooth);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.92;
  santa.add(collar);

  // Multi-segment animated fluttering scarf trailing behind Santa!
  const scarfSegments = [];
  const scarfMatA = new THREE.MeshStandardMaterial({ color: 0x2ec27e, roughness: 0.65 });
  const scarfMatB = new THREE.MeshStandardMaterial({ color: 0xffd466, roughness: 0.6 });
  let parentNode = santa;
  for (let s = 0; s < 4; s++) {
    const segPivot = new THREE.Group();
    if (s === 0) segPivot.position.set(-0.22, 0.92, 0.24);
    else segPivot.position.set(0, -0.02, 0.26);
    const segMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.055, 0.28),
      s % 2 === 0 ? scarfMatA : scarfMatB
    );
    segMesh.position.z = 0.13;
    segPivot.add(segMesh);
    parentNode.add(segPivot);
    scarfSegments.push(segPivot);
    parentNode = segPivot;
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 14), skinMat);
  head.position.y = 1.18;
  head.castShadow = true;
  santa.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.44, 12), m.snowSmooth);
  beard.position.set(0, 0.98, -0.18);
  beard.rotation.x = Math.PI + 0.25;
  santa.add(beard);

  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.088, 8, 16), m.snowSmooth);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 1.38;
  const hatPivot = new THREE.Group();
  hatPivot.position.set(0, 1.4, 0);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.64, 12), coatMat);
  hatCone.position.set(0.08, 0.26, 0.14);
  hatCone.rotation.z = -0.35;
  hatCone.rotation.x = -0.4;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), m.snowSmooth);
  pom.position.set(0.26, 0.5, 0.34);
  hatPivot.add(hatCone, pom);
  santa.add(hatBrim, hatPivot);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.45, 6, 8), coatMat);
  leftArm.position.set(-0.42, 0.72, -0.3);
  leftArm.rotation.x = 1.1;
  santa.add(leftArm);

  const throwArmPivot = new THREE.Group();
  throwArmPivot.position.set(0.45, 0.85, -0.05);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.46, 6, 8), coatMat);
  rightArm.position.set(0, 0.22, -0.12);
  rightArm.rotation.x = 0.5;
  const glove = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e2c44, roughness: 0.55 })
  );
  glove.position.set(0, 0.48, -0.25);
  throwArmPivot.add(rightArm, glove);
  santa.add(throwArmPivot);

  sleighGroup.add(santa);

  // 4-Reindeer Harness Team (Rudolph leads front-left!)
  const rudolph = createReindeer(true);
  rudolph.group.position.set(-1.12, 0.48, -6.55);
  const dasher = createReindeer(false);
  dasher.group.position.set(1.12, 0.48, -6.35);
  const prancer = createReindeer(false);
  prancer.group.position.set(-1.05, 0.32, -3.95);
  const vixen = createReindeer(false);
  vixen.group.position.set(1.05, 0.32, -3.75);
  root.add(rudolph.group, dasher.group, prancer.group, vixen.group);

  // Luminous golden stardust reins spanning both ranks
  const reinMat = new THREE.MeshBasicMaterial({ color: 0xffe282 });
  [-1.08, 1.08].forEach((rx) => {
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 5.4, 6), reinMat);
    rein.rotation.x = Math.PI / 2;
    rein.position.set(rx * 0.88, 0.54, -3.95);
    root.add(rein);
  });

  return {
    root,
    sleighGroup,
    santa,
    hatPivot,
    scarfSegments,
    throwArmPivot,
    glove,
    reindeer: [rudolph, dasher, prancer, vixen],
    rudolph,
    sleighLight,
    runnerThrusterMats
  };
}

// ---------------------------------------------------------------------------
// 4. Patterned 3D Wrapped Gift Projectile
// ---------------------------------------------------------------------------
export function createGiftMesh(paletteIdx = 0, isFever = false) {
  const m = getMats();
  const group = new THREE.Group();

  const boxMat = isFever
    ? new THREE.MeshStandardMaterial({
        color: 0xffe066,
        emissive: 0xff8a24,
        emissiveIntensity: 1.4,
        roughness: 0.22,
        metalness: 0.55
      })
    : m.giftWraps[paletteIdx % m.giftWraps.length];

  const ribbonMat = isFever
    ? new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffe999,
        emissiveIntensity: 1.8,
        roughness: 0.18,
        metalness: 0.6
      })
    : m.giftRibbons[paletteIdx % m.giftRibbons.length];

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.78, 0.88), boxMat);
  box.castShadow = true;
  group.add(box);

  const bandA = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.81, 0.19), ribbonMat);
  const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.81, 0.92), ribbonMat);
  group.add(bandA, bandB);

  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 14), ribbonMat);
    loop.position.set(side * 0.15, 0.49, 0);
    loop.rotation.y = side * 0.35;
    loop.rotation.z = side * 0.28;
    group.add(loop);
  });

  return group;
}

// ---------------------------------------------------------------------------
// 5. Stylized Cheering 3D Snowman
// ---------------------------------------------------------------------------
export function createSnowman(scale = 1) {
  const m = getMats();
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 12), m.snowSmooth);
  b1.position.y = 0.48;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), m.snowSmooth);
  b2.position.y = 1.15;
  b2.castShadow = true;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 12), m.snowSmooth);
  b3.position.y = 1.66;
  b3.castShadow = true;
  group.add(b1, b2, b3);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 14), m.redLacquer);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.44;
  group.add(scarf);

  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0xff7b24, roughness: 0.55 })
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 1.66, 0.34);
  group.add(carrot);

  const hatMat = new THREE.MeshStandardMaterial({ color: 0x1d2436, roughness: 0.65 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 12), hatMat);
  brim.position.y = 1.88;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.245, 0.07, 12), m.redLacquer);
  band.position.y = 1.94;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.34, 12), hatMat);
  top.position.y = 2.08;
  group.add(brim, band, top);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 1.22, 0);
  const leftTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.56, 6), m.woodDark);
  leftTwig.position.set(-0.22, 0.14, 0);
  leftTwig.rotation.z = 1.05;
  leftArmPivot.add(leftTwig);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 1.22, 0);
  const rightTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.56, 6), m.woodDark);
  rightTwig.position.set(0.22, 0.14, 0);
  rightTwig.rotation.z = -1.05;
  rightArmPivot.add(rightTwig);

  group.add(leftArmPivot, rightArmPivot);

  return { group, leftArmPivot, rightArmPivot };
}

// ---------------------------------------------------------------------------
// 6. Handcrafted PBR Alpine Cottages, VIP Chalets & Sneaky Gremlin Bakeries
// ---------------------------------------------------------------------------
export function createCottage({
  id,
  type = 'standard',
  x = 0,
  z = 0,
  rotY = 0,
  paletteIdx = 0
}) {
  const m = getMats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const isVip = type === 'vip';
  const isGremlin = type === 'gremlin';

  const w = isVip ? 5.9 : 5.0;
  const h = isVip ? 4.6 : 3.65;
  const d = isVip ? 5.4 : 4.7;

  const wallMat = isVip ? m.vipWall : m.walls[paletteIdx % m.walls.length];
  const roofMat = isVip ? m.vipRoof : m.roofs[paletteIdx % m.roofs.length];
  const trimMat = isVip ? m.gold : m.woodDark;

  // Stone cellar foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.62, d + 0.36), m.stone);
  base.position.y = 0.31;
  base.receiveShadow = true;
  bodyGroup.add(base);

  // Textured cottage walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  walls.position.y = 0.62 + h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  bodyGroup.add(walls);

  // Heavy corner beams & eaves trim
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.26, h + 0.08, 0.26), trimMat);
    beam.position.set(sx * (w / 2), 0.62 + h / 2, sz * (d / 2));
    bodyGroup.add(beam);
  });

  // Shingled pitched roof + sculpted thick overhanging snow cap + crystal icicles!
  const roofH = isVip ? 3.25 : 2.75;
  const roofPrism = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, roofH, 4), roofMat);
  roofPrism.rotation.y = Math.PI / 4;
  roofPrism.position.y = 0.62 + h + roofH / 2 - 0.14;
  roofPrism.castShadow = true;
  roofPrism.receiveShadow = true;
  bodyGroup.add(roofPrism);

  const snowCap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.81, roofH * 0.9, 4), m.snowSmooth);
  snowCap.rotation.y = Math.PI / 4;
  snowCap.position.y = 0.62 + h + roofH / 2 + 0.08;
  snowCap.receiveShadow = true;
  bodyGroup.add(snowCap);

  // Delicate glistening icicles along front eave
  const eaveY = 0.62 + h - 0.08;
  for (let ic = -2; ic <= 2; ic++) {
    const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.42 + (Math.abs(ic) % 2) * 0.14, 5), m.iceCrystal);
    icicle.rotation.x = Math.PI;
    icicle.position.set(ic * (w * 0.2), eaveY - 0.2, d / 2 + 0.26);
    bodyGroup.add(icicle);
  }

  // Carved wood front door, stone doorstep & holly wreath
  const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.65), m.stone);
  step.position.set(0, 0.12, d / 2 + 0.35);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.88, 0.18), m.woodDark);
  door.position.set(0, 1.54, d / 2 + 0.05);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.095, 8, 14), m.pineB);
  wreath.position.set(0, 1.84, d / 2 + 0.17);
  const wreathBow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), m.redLacquer);
  wreathBow.position.set(0, 1.56, d / 2 + 0.2);
  bodyGroup.add(step, door, wreath, wreathBow);

  // Mullioned multi-pane windows (bloom warm amber-gold when woken up!)
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x38547d,
    emissive: 0x1d3866,
    emissiveIntensity: 0.42,
    roughness: 0.22
  });

  const addWindow = (wx, wy, wz, ry = 0) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(wx, wy, wz);
    winGroup.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.14), trimMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.18), windowMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.12, 0.28), m.snowSmooth);
    sill.position.set(0, -0.58, 0.08);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.21), trimMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.21), trimMat);
    winGroup.add(frame, pane, sill, crossH, crossV);
    bodyGroup.add(winGroup);
  };

  addWindow(-w * 0.3, 2.28, d / 2 + 0.04, 0);
  addWindow(w * 0.3, 2.28, d / 2 + 0.04, 0);
  addWindow(w / 2 + 0.04, 2.28, 0, Math.PI / 2);
  addWindow(-w / 2 - 0.04, 2.28, 0, -Math.PI / 2);
  addWindow(0, 2.28, -d / 2 - 0.04, Math.PI);
  if (isVip) {
    addWindow(0, 4.05, d / 2 + 0.04, 0);
  }

  // Twinkling HDR Eave Fairy Lights (bloom brilliantly after delivery!)
  const fairyLights = [];
  const bulbColors = [0xff4d5e, 0xffd866, 0x3ef0a0, 0x62ceff];
  const countPerSide = 5;
  for (let i = 0; i < countPerSide; i++) {
    const t = -0.44 + (i / (countPerSide - 1)) * 0.88;
    const bMat = new THREE.MeshStandardMaterial({
      color: 0x26324d,
      emissive: bulbColors[i % bulbColors.length],
      emissiveIntensity: 0.08,
      roughness: 0.25
    });
    const bulbF = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bMat);
    bulbF.position.set(t * w, eaveY, d / 2 + 0.26);
    const bulbS = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bMat);
    bulbS.position.set(w / 2 + 0.26, eaveY, t * d);
    const bulbS2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bMat);
    bulbS2.position.set(-w / 2 - 0.26, eaveY, t * d);
    bodyGroup.add(bulbF, bulbS, bulbS2);
    fairyLights.push({ mat: bMat, color: bulbColors[i % bulbColors.length], phase: i * 1.15 });
  }

  // Warm hearth glow sprite on front porch (reveals smoothly on delivery!)
  const porchGlow = createGlowSprite('warm', 6.4, 0.0);
  porchGlow.position.set(0, 2.4, d / 2 + 1.1);
  bodyGroup.add(porchGlow);

  // Textured Brick Chimney with Snow Collar
  const chimX = w * 0.22;
  const chimZ = -d * 0.1;
  const chimBaseY = 0.62 + h + 0.38;
  const chimH = isVip ? 2.95 : 2.45;
  const chimW = isVip ? 1.62 : 1.5;

  const chimneyShaft = new THREE.Mesh(
    new THREE.BoxGeometry(chimW, chimH, chimW),
    isVip ? m.vipBrick : m.chimneyBrick
  );
  chimneyShaft.position.set(chimX, chimBaseY + chimH / 2, chimZ);
  chimneyShaft.castShadow = true;
  bodyGroup.add(chimneyShaft);

  const chimneyRim = new THREE.Mesh(
    new THREE.BoxGeometry(chimW + 0.36, 0.3, chimW + 0.36),
    isVip ? m.gold : m.snowSmooth
  );
  chimneyRim.position.set(chimX, chimBaseY + chimH + 0.12, chimZ);
  bodyGroup.add(chimneyRim);

  const flueHole = new THREE.Mesh(
    new THREE.BoxGeometry(chimW * 0.72, 0.16, chimW * 0.72),
    new THREE.MeshBasicMaterial({ color: 0x0b0a14 })
  );
  flueHole.position.set(chimX, chimBaseY + chimH + 0.24, chimZ);
  bodyGroup.add(flueHole);

  const chimneyTopLocal = new THREE.Vector3(chimX, chimBaseY + chimH + 0.34, chimZ);

  // Sneaky Hinged Lid + Grump-Elf for 'gremlin' chimneys
  let lidPivot = null;
  let gremlinHead = null;
  if (isGremlin) {
    lidPivot = new THREE.Group();
    lidPivot.position.set(chimX - chimW * 0.62, chimBaseY + chimH + 0.28, chimZ);

    const lidPanel = new THREE.Mesh(new THREE.BoxGeometry(chimW + 0.38, 0.22, chimW + 0.38), m.redLacquer);
    lidPanel.position.set((chimW + 0.38) * 0.45, 0.08, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(chimW + 0.4, 0.24, 0.36), m.snowSmooth);
    stripe.position.set((chimW + 0.4) * 0.45, 0.08, 0);
    lidPivot.add(lidPanel, stripe);
    bodyGroup.add(lidPivot);

    gremlinHead = new THREE.Group();
    gremlinHead.position.set(chimX, chimBaseY + chimH + 0.48, chimZ);
    const gFace = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x56cc48, roughness: 0.55 })
    );
    const gHat = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.76, 10),
      new THREE.MeshStandardMaterial({ color: 0x8d2de8, roughness: 0.55 })
    );
    gHat.position.y = 0.56;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff566 });
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
    const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
    e1.position.set(-0.16, 0.08, 0.42);
    e2.position.set(0.16, 0.08, 0.42);
    gremlinHead.add(gFace, gHat, e1, e2);
    bodyGroup.add(gremlinHead);
  }

  // Luminous Blooming 3D Target Beacon above Chimney
  const beaconGroup = new THREE.Group();
  beaconGroup.position.copy(chimneyTopLocal);
  beaconGroup.position.y += 0.36;

  const ringColor = isVip ? 0xffe066 : isGremlin ? 0x45ffaa : 0xff6b7a;
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide
  });
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.34, 32), ringMat);
  targetRing.rotation.x = -Math.PI / 2;
  beaconGroup.add(targetRing);

  const pillarMat = new THREE.MeshBasicMaterial({
    color: isVip ? 0xffe27a : 0x8ce8ff,
    transparent: true,
    opacity: isVip ? 0.34 : 0.2,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.98, isVip ? 4.8 : 3.5, 16, 1, true),
    pillarMat
  );
  pillar.position.y = isVip ? 2.4 : 1.75;
  beaconGroup.add(pillar);

  let floatingIcon;
  if (isVip) {
    floatingIcon = createStarMesh(0.78);
    floatingIcon.position.y = 2.8;
    const vipGlow = createGlowSprite('warm', 3.4, 0.65);
    vipGlow.position.y = 2.8;
    beaconGroup.add(vipGlow);
  } else {
    floatingIcon = createGiftMesh(paletteIdx, false);
    floatingIcon.scale.setScalar(0.64);
    floatingIcon.position.y = 2.25;
  }
  beaconGroup.add(floatingIcon);
  bodyGroup.add(beaconGroup);

  // Cheering Yard Snowman (pops out excitedly upon gift delivery!)
  const snowman = createSnowman(0.8);
  snowman.group.position.set(-w * 0.56, -0.3, d * 0.58);
  snowman.group.scale.setScalar(0.01);
  group.add(snowman.group);

  // Soft curling chimney smoke puffs
  const smokePuffs = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xe6f0ff, transparent: true, opacity: 0.35 })
    );
    puff.position.copy(chimneyTopLocal);
    group.add(puff);
    smokePuffs.push({ mesh: puff, phase: i * 0.25 });
  }

  return {
    id,
    type,
    group,
    bodyGroup,
    chimneyTopLocal,
    chimneyWorldPos: new THREE.Vector3(),
    beaconGroup,
    ringMat,
    pillarMat,
    floatingIcon,
    windowMat,
    fairyLights,
    porchGlow,
    snowman,
    lidPivot,
    gremlinHead,
    smokePuffs,
    delivered: false,
    bounceTime: 0,
    isOpen: true,
    lidPhase: Math.random() * Math.PI * 2,
    hitRadius: isVip ? 2.3 : 2.35
  };
}

// ---------------------------------------------------------------------------
// 7. Five-Pointed Blooming 3D Golden Star
// ---------------------------------------------------------------------------
export function createStarMesh(radius = 1) {
  const shape = new THREE.Shape();
  const points = 5;
  const inner = radius * 0.44;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: radius * 0.28,
    bevelEnabled: true,
    bevelThickness: radius * 0.08,
    bevelSize: radius * 0.06,
    bevelSegments: 2
  });
  geo.center();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffef8c,
    emissive: 0xffb324,
    emissiveIntensity: 1.9,
    roughness: 0.18,
    metalness: 0.78
  });
  return new THREE.Mesh(geo, mat);
}

// ---------------------------------------------------------------------------
// 8. Overhead Festive Garland Archway with Blooming String Lights! (NEW!)
// ---------------------------------------------------------------------------
export function createGarlandArchway(spanWidth = 11.4, archHeight = 10.6) {
  const m = getMats();
  const group = new THREE.Group();

  // Twin snow-capped timber archway posts with warm glowing lanterns
  [-1, 1].forEach((side) => {
    const px = side * (spanWidth * 0.5);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, archHeight, 8), m.woodDark);
    post.position.set(px, archHeight * 0.5, 0);
    post.castShadow = true;

    const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 0.9, 8), m.stone);
    stoneBase.position.set(px, 0.45, 0);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.65, 8), m.snowSmooth);
    cap.position.set(px, archHeight + 0.32, 0);

    // Side bracket lantern
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.14), m.woodDark);
    bracket.position.set(px - side * 0.55, archHeight * 0.66, 0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), m.warmLantern);
    lamp.position.set(px - side * 0.92, archHeight * 0.63, 0);
    const glow = createGlowSprite('warm', 3.4, 0.68);
    glow.position.copy(lamp.position);

    group.add(post, stoneBase, cap, bracket, lamp, glow);
  });

  // Overhead draped pine garland catenary with blooming warm & colored lights!
  const pts = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = THREE.MathUtils.lerp(-spanWidth * 0.5, spanWidth * 0.5, u);
    const sag = Math.sin(u * Math.PI) * 1.65;
    pts.push(new THREE.Vector3(x, archHeight - 0.5 - sag, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const garland = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.24, 7, false), m.pineB);
  group.add(garland);

  const bulbPalette = [0xffe066, 0xff5263, 0x45f5a5, 0x66d2ff];
  for (let i = 1; i < segs; i++) {
    const p = pts[i];
    const col = bulbPalette[i % bulbPalette.length];
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 2.6,
        roughness: 0.2
      })
    );
    bulb.position.set(p.x, p.y - 0.22, 0);
    group.add(bulb);
  }

  // Centerpiece glowing holly wreath + crimson bow
  const centerP = pts[Math.floor(segs / 2)];
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.22, 8, 18), m.pineA);
  wreath.position.set(centerP.x, centerP.y - 0.55, 0);
  const starCenter = createStarMesh(0.48);
  starCenter.position.set(centerP.x, centerP.y - 0.55, 0.14);
  const centerGlow = createGlowSprite('warm', 3.6, 0.52);
  centerGlow.position.set(centerP.x, centerP.y - 0.55, 0);
  group.add(wreath, starCenter, centerGlow);

  return group;
}

// ---------------------------------------------------------------------------
// 9. Cozy Christmas Market Stall Prop (NEW!)
// ---------------------------------------------------------------------------
export function createMarketStall(paletteIdx = 0) {
  const m = getMats();
  const g = new THREE.Group();

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.6), m.walls[0]);
  counter.position.y = 0.55;
  counter.castShadow = true;
  g.add(counter);

  [-1.4, 1.4].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6), m.woodDark);
    post.position.set(px, 1.3, 0);
    g.add(post);
  });

  // Festive awning roof with snow top
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.24, 2.1),
    paletteIdx % 2 === 0 ? m.redLacquer : m.pineB
  );
  awning.position.set(0, 2.55, 0.05);
  awning.rotation.x = 0.18;
  const snowTop = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.14, 2.0), m.snowSmooth);
  snowTop.position.set(0, 2.68, 0.02);
  snowTop.rotation.x = 0.18;
  g.add(awning, snowTop);

  // Warm hanging stall bulb & glow
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), m.warmLantern);
  bulb.position.set(0, 2.25, 0.45);
  const halo = createGlowSprite('warm', 2.8, 0.62);
  halo.position.copy(bulb.position);
  g.add(bulb, halo);

  // Tiny gifts displayed on counter
  for (let i = 0; i < 3; i++) {
    const mini = createGiftMesh(paletteIdx + i, false);
    mini.scale.setScalar(0.42);
    mini.position.set(-0.9 + i * 0.9, 1.28, 0.1);
    mini.rotation.y = i * 0.5;
    g.add(mini);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 10. Floating Golden Ornament Bell (Chain-Reaction Bonus Target!)
// ---------------------------------------------------------------------------
export function createFloatingBell(id, x, y, z) {
  const m = getMats();
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const balloon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 18, 14), m.redLacquer);
  balloon.scale.set(1, 1.15, 1);
  balloon.position.y = 2.05;
  group.add(balloon);

  const stripeRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.18, 8, 22), m.snowSmooth);
  stripeRing.rotation.x = Math.PI / 2;
  stripeRing.position.y = 2.05;
  group.add(stripeRing);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), m.gold);
  cord.position.y = 0.65;
  group.add(cord);

  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xffeb7a,
    emissive: 0xffad1a,
    emissiveIntensity: 1.6,
    roughness: 0.16,
    metalness: 0.88
  });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.98, 16, 14), bellMat);
  bell.position.y = -0.2;
  group.add(bell);

  const bellLip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.13, 8, 20), m.gold);
  bellLip.rotation.x = Math.PI / 2;
  bellLip.position.y = -0.25;
  group.add(bellLip);

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.12, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.92 })
  );
  aura.position.y = -0.15;
  group.add(aura);

  const glow = createGlowSprite('warm', 5.2, 0.65);
  glow.position.y = -0.15;
  group.add(glow);

  return {
    id,
    group,
    aura,
    basePos: new THREE.Vector3(x, y, z),
    hit: false,
    phase: Math.random() * Math.PI * 2,
    hitRadius: 2.8
  };
}

// ---------------------------------------------------------------------------
// 11. Cathedral-Scale 6-Tier Grand Christmas Tree (Act 3 Finale Centerpiece!)
// ---------------------------------------------------------------------------
export function createGrandTree(x, z) {
  const m = getMats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Octagonal stone plaza dais + glowing frosty trim ring
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(10.0, 11.2, 1.2, 24), m.stone);
  dais.position.y = 0.6;
  dais.receiveShadow = true;
  const snowDais = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.9, 0.28, 24), m.snow);
  snowDais.position.y = 1.25;
  snowDais.receiveShadow = true;
  group.add(dais, snowDais);

  // 4 Glowing Crystal Ice Obelisks standing guard around the plaza dais
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ox = Math.cos(a) * 10.6;
    const oz = Math.sin(a) * 10.6;
    const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 5.2, 6), m.iceCrystal);
    obelisk.position.set(ox, 2.6, oz);
    const glow = createGlowSprite('cyan', 4.2, 0.62);
    glow.position.set(ox, 4.9, oz);
    group.add(obelisk, glow);
  }

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.65, 3.4, 12), m.woodDark);
  trunk.position.y = 2.7;
  trunk.castShadow = true;
  group.add(trunk);

  // 6 Lush Textured Snowy Pine Tiers with Progressive Blooming Baubles & Garlands!
  const tiers = [];
  const ornamentColors = [0xff4d5e, 0xffdc66, 0x3ef0a5, 0x62ceff, 0xf472b6];

  for (let t = 0; t < 6; t++) {
    const tierY = 4.2 + t * 2.75;
    const radius = 6.6 - t * 0.96;
    const height = 4.4 - t * 0.3;

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 14),
      t % 2 === 0 ? m.pineA : m.pineB
    );
    cone.position.y = tierY + height * 0.34;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    const snowRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, 0.26, 8, 22), m.snowSmooth);
    snowRing.rotation.x = Math.PI / 2;
    snowRing.position.y = tierY - 0.1;
    group.add(snowRing);

    const tierMats = [];
    const baubleCount = 14 - t * 2;
    for (let b = 0; b < baubleCount; b++) {
      const a = (b / baubleCount) * Math.PI * 2 + t * 0.42;
      const col = ornamentColors[(b + t) % ornamentColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.25,
        roughness: 0.18,
        metalness: 0.72
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), mat);
      orb.position.set(
        Math.cos(a) * (radius * 0.86),
        tierY + 0.24,
        Math.sin(a) * (radius * 0.86)
      );
      group.add(orb);
      tierMats.push(mat);
    }
    tiers.push({ mats: tierMats, lit: false });
  }

  // Monumental Blooming Golden Star Topper
  const starY = 21.8;
  const star = createStarMesh(2.35);
  star.position.y = starY;
  const starGlow = createGlowSprite('warm', 10.5, 0.82);
  starGlow.position.y = starY;
  group.add(star, starGlow);

  const starRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.18, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffef85, transparent: true, opacity: 0.92 })
  );
  starRing.position.y = starY;
  group.add(starRing);

  const treeLight = new THREE.PointLight(0xffd266, 3.0, 56);
  treeLight.position.set(0, starY, 0);
  group.add(treeLight);

  // Oversized patterned gifts stacked around dais
  for (let g = 0; g < 10; g++) {
    const ang = (g / 10) * Math.PI * 2;
    const dist = 4.8 + (g % 2) * 1.7;
    const gift = createGiftMesh(g, false);
    gift.scale.setScalar(1.35 + (g % 3) * 0.25);
    gift.position.set(Math.cos(ang) * dist, 1.9, Math.sin(ang) * dist);
    gift.rotation.y = ang + 0.4;
    group.add(gift);
  }

  return {
    group,
    tiers,
    litTierCount: 0,
    star,
    starRing,
    starGlow,
    treeLight,
    starWorldPos: new THREE.Vector3(x, starY, z),
    hitCooldown: 0
  };
}

// ---------------------------------------------------------------------------
// 12. Textured Snowy Pines & Volumetric Halo Candy-Cane Streetlamps
// ---------------------------------------------------------------------------
export function createPineTree(scale = 1) {
  const m = getMats();
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.5, 7), m.woodDark);
  trunk.position.y = 0.75;
  g.add(trunk);

  const layers = [
    { y: 2.0, r: 1.85, h: 2.4 },
    { y: 3.45, r: 1.42, h: 2.2 },
    { y: 4.75, r: 0.98, h: 1.9 }
  ];
  layers.forEach((l, i) => {
    const c = new THREE.Mesh(
      new THREE.ConeGeometry(l.r, l.h, 9),
      i % 2 === 0 ? m.pineA : m.pineB
    );
    c.position.y = l.y;
    c.rotation.y = i * 0.6;
    c.castShadow = true;
    g.add(c);
  });

  return g;
}

export function createCandyLamp() {
  const m = getMats();
  const g = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.45, 8), m.stone);
  base.position.y = 0.22;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.3, 8), m.snowSmooth);
  pole.position.y = 2.3;
  g.add(base, pole);

  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.36, 8), m.redLacquer);
    stripe.position.y = 0.9 + i * 0.95;
    g.add(stripe);
  }

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.09, 8, 12, Math.PI), m.redLacquer);
  hook.position.set(0.44, 4.38, 0);
  g.add(hook);

  // Hexagonal warm glowing lantern + blooming halo sprite (replaces old flat circle decal!)
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 6), m.woodDark);
  cap.position.set(0.88, 4.24, 0);
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.46, 6), m.warmLantern);
  bulb.position.set(0.88, 3.92, 0);
  const halo = createGlowSprite('warm', 3.5, 0.78);
  halo.position.set(0.88, 3.92, 0);
  g.add(cap, bulb, halo);

  // Soft warm additive snow glow directly under the lamp
  const snowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({
      map: getTexturePack().warmGlowSprite,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  snowGlow.rotation.x = -Math.PI / 2;
  snowGlow.position.set(0.75, 0.09, 0);
  g.add(snowGlow);

  return g;
}

// ---------------------------------------------------------------------------
// 13. Luminous Glowing Aiming Arc + Holographic Target Rune Reticle
// ---------------------------------------------------------------------------
export function createAimVisualizer(dotCount = 20) {
  const group = new THREE.Group();
  const dots = [];
  const tex = getTexturePack();

  for (let i = 0; i < dotCount; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex.starSparkSprite,
      color: 0xffe478,
      transparent: true,
      opacity: 0.92 - (i / dotCount) * 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const dot = new THREE.Sprite(mat);
    group.add(dot);
    dots.push(dot);
  }

  // Concentric glowing holographic landing reticle
  const reticle = new THREE.Group();
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0xffe478,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const outer = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.38, 32), outerMat);
  outer.rotation.x = -Math.PI / 2;

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const inner = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.56, 24), innerMat);
  inner.rotation.x = -Math.PI / 2;

  reticle.add(outer, inner);
  group.add(reticle);

  return { group, dots, reticle, outerMat, innerMat };
}
