import * as THREE from '../vendor/three.module.min.js';

// Shared geometry / material helpers for crisp 60fps performance
const SNOW_MAT = new THREE.MeshStandardMaterial({
  color: 0xf4f9ff,
  roughness: 0.72,
  metalness: 0.04
});

const GOLD_MAT = new THREE.MeshStandardMaterial({
  color: 0xffcf54,
  emissive: 0x6b4500,
  emissiveIntensity: 0.35,
  roughness: 0.28,
  metalness: 0.72
});

const RED_LACQUER_MAT = new THREE.MeshStandardMaterial({
  color: 0xd92638,
  roughness: 0.32,
  metalness: 0.18
});

const WOOD_DARK_MAT = new THREE.MeshStandardMaterial({
  color: 0x5c3621,
  roughness: 0.85,
  metalness: 0.05
});

const PINE_MAT_A = new THREE.MeshStandardMaterial({
  color: 0x165e3e,
  roughness: 0.82
});

const PINE_MAT_B = new THREE.MeshStandardMaterial({
  color: 0x1f7a4f,
  roughness: 0.8
});

const STONE_MAT = new THREE.MeshStandardMaterial({
  color: 0x6b7285,
  roughness: 0.92
});

const GIFT_PALETTES = [
  { box: 0xe63946, ribbon: 0xffd466 },
  { box: 0x2ec27e, ribbon: 0xfff3d1 },
  { box: 0x3b82f6, ribbon: 0xe2e8f0 },
  { box: 0xf59e0b, ribbon: 0xd92638 },
  { box: 0xa855f7, ribbon: 0xffdf73 }
];

// ---------------------------------------------------------------------------
// 1. Aurora Twilight Sky Dome + Winter Moon
// ---------------------------------------------------------------------------
export function createSkyDome() {
  const skyUniforms = {
    uTime: { value: 0 },
    uFever: { value: 0 }
  };

  const skyGeo = new THREE.SphereGeometry(460, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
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

        vec3 horizon = vec3(0.11, 0.19, 0.36);
        vec3 midSky = vec3(0.05, 0.11, 0.24);
        vec3 zenith = vec3(0.02, 0.04, 0.12);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.32, h));
        col = mix(col, zenith, smoothstep(0.28, 0.85, h));

        // Subtle warm festive horizon mist
        float warmBand = exp(-pow((dir.y - 0.03) * 11.0, 2.0));
        col += vec3(0.18, 0.11, 0.24) * warmBand * (0.75 + 0.55 * uFever);

        // Luminous Aurora Borealis curtains positioned right in the visible twilight horizon!
        float wave1 = sin(dir.x * 5.8 + uTime * 0.55 + sin(dir.z * 3.2 + uTime * 0.35));
        float wave2 = cos(dir.x * 9.5 - uTime * 0.7 + dir.z * 4.5);
        float bandA = exp(-pow((dir.y - 0.14 - 0.045 * wave1) * 10.5, 2.0));
        float bandB = exp(-pow((dir.y - 0.22 + 0.035 * wave2) * 12.0, 2.0));
        float shimmer = smoothstep(-0.35, 0.9, wave2);
        vec3 auroraA = mix(vec3(0.14, 0.96, 0.66), vec3(0.28, 0.74, 1.0), 0.5 + 0.5 * wave1);
        vec3 auroraB = vec3(0.95, 0.38, 0.78);
        vec3 auroraCol = mix(auroraA, auroraB, 0.26 + 0.44 * uFever);
        float auroraMask = (bandA * (0.55 + 0.65 * shimmer) + bandB * 0.48) * smoothstep(0.015, 0.09, dir.y);
        col += auroraCol * auroraMask * (0.58 + 0.48 * uFever);

        // Soft pinpoint twinkling stars (round, never blocky)
        vec2 starUv = dir.xz / max(dir.y + 0.42, 0.25) * 34.0;
        vec2 starCell = floor(starUv);
        vec2 starFrac = fract(starUv) - 0.5;
        float sVal = hash(starCell);
        if (sVal > 0.935 && dir.y > 0.03) {
          float dStar = length(starFrac);
          float dotGlow = smoothstep(0.22, 0.02, dStar);
          float twinkle = 0.62 + 0.38 * sin(uTime * 3.4 + sVal * 95.0);
          col += vec3(1.0, 0.97, 0.88) * dotGlow * twinkle * smoothstep(0.03, 0.14, dir.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const dome = new THREE.Mesh(skyGeo, skyMat);
  const group = new THREE.Group();
  group.add(dome);

  // Glowing Winter Moon clearly visible in upper-right twilight sky (fog: false so it glows radiantly!)
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(9.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false })
  );
  const haloMesh = new THREE.Mesh(
    new THREE.SphereGeometry(17.5, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffdf99,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      fog: false
    })
  );
  moonGroup.add(moonMesh, haloMesh);
  moonGroup.position.set(66, 48, -270);
  group.add(moonGroup);

  return { group, uniforms: skyUniforms, moonGroup };
}

// ---------------------------------------------------------------------------
// 2. Santa's Sleigh + Animated Reindeer Team (Rudolph leading!)
// ---------------------------------------------------------------------------
function createReindeer(isRudolph = false) {
  const deer = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    color: isRudolph ? 0x8d5524 : 0x7b4a21,
    roughness: 0.82
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd9b38c, roughness: 0.85 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd8c39e, roughness: 0.7 });
  const harnessMat = new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.45 });

  // Torso
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.82, 8, 12), furMat);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  deer.add(body);

  // Chest harness with tiny golden bells
  const harness = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 16), harnessMat);
  harness.position.set(0, 0.02, -0.24);
  deer.add(harness);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), GOLD_MAT);
  bell.position.set(0, -0.34, -0.28);
  deer.add(bell);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.58, 10), furMat);
  neck.position.set(0, 0.34, -0.48);
  neck.rotation.x = 0.38;
  neck.castShadow = true;
  deer.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.48), furMat);
  head.position.set(0, 0.62, -0.72);
  head.castShadow = true;
  deer.add(head);

  // Snout & Nose
  const noseMat = isRudolph
    ? new THREE.MeshStandardMaterial({
        color: 0xff2a3c,
        emissive: 0xff1e2d,
        emissiveIntensity: 2.2,
        roughness: 0.2
      })
    : new THREE.MeshStandardMaterial({ color: 0x2b1d17, roughness: 0.6 });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(isRudolph ? 0.11 : 0.075, 12, 12), noseMat);
  nose.position.set(0, 0.61, -0.98);
  deer.add(nose);

  let noseLight = null;
  if (isRudolph) {
    noseLight = new THREE.PointLight(0xff3344, 3.2, 11);
    noseLight.position.set(0, 0.62, -1.12);
    deer.add(noseLight);
  }

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), furMat);
    ear.position.set(side * 0.2, 0.78, -0.58);
    ear.rotation.z = -side * 0.55;
    deer.add(ear);

    // Branching Antlers
    const antlerRoot = new THREE.Group();
    antlerRoot.position.set(side * 0.12, 0.78, -0.62);
    const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.52, 6), antlerMat);
    mainStem.position.set(side * 0.14, 0.22, 0);
    mainStem.rotation.z = -side * 0.48;
    const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.26, 6), antlerMat);
    tine.position.set(side * 0.2, 0.34, -0.08);
    tine.rotation.x = 0.45;
    tine.rotation.z = -side * 0.2;
    antlerRoot.add(mainStem, tine);
    deer.add(antlerRoot);
  });

  // Fluffy white tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bellyMat);
  tail.position.set(0, 0.18, 0.58);
  deer.add(tail);

  // 4 Articulated Legs
  const legs = [];
  const legPositions = [
    [-0.2, -0.22, -0.35, 0],
    [0.2, -0.22, -0.35, 0.4],
    [-0.2, -0.22, 0.34, Math.PI],
    [0.2, -0.22, 0.34, Math.PI + 0.4]
  ];
  legPositions.forEach(([lx, ly, lz, phase]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.56, 8), furMat);
    upper.position.y = -0.26;
    const hoof = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x221914, roughness: 0.7 })
    );
    hoof.position.y = -0.54;
    pivot.add(upper, hoof);
    deer.add(pivot);
    legs.push({ pivot, phase });
  });

  return { group: deer, legs, noseMat, noseLight };
}

export function createSleighRig() {
  const root = new THREE.Group();
  const sleighGroup = new THREE.Group();
  root.add(sleighGroup);

  // Main curved red sleigh hull
  const baseHull = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 2.55), RED_LACQUER_MAT);
  baseHull.position.set(0, 0.42, 0);
  baseHull.castShadow = true;
  sleighGroup.add(baseHull);

  // Swept backrest & cozy front dash
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.85, 0.26), RED_LACQUER_MAT);
  backrest.position.set(0, 0.92, 1.18);
  backrest.rotation.x = 0.22;
  backrest.castShadow = true;
  sleighGroup.add(backrest);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.45, 0.22), RED_LACQUER_MAT);
  dash.position.set(0, 0.78, -1.24);
  dash.rotation.x = -0.28;
  sleighGroup.add(dash);

  // Gold side trim rails & curled runners
  [-0.96, 0.96].forEach((sideX) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.68), GOLD_MAT);
    rail.position.set(sideX, 0.76, 0);
    sleighGroup.add(rail);

    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 3.3), GOLD_MAT);
    runner.position.set(sideX * 0.92, -0.18, -0.1);
    sleighGroup.add(runner);

    // Front runner curl
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 16, Math.PI * 1.15), GOLD_MAT);
    curl.position.set(sideX * 0.92, 0.14, -1.72);
    curl.rotation.y = Math.PI / 2;
    curl.rotation.z = -0.4;
    sleighGroup.add(curl);

    // Runner struts
    [-0.8, 0.8].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 8), GOLD_MAT);
      strut.position.set(sideX * 0.92, 0.08, sz);
      sleighGroup.add(strut);
    });
  });

  // Glowing front brass lantern
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff5c0,
      emissive: 0xffc852,
      emissiveIntensity: 2.2
    })
  );
  lanternBulb.position.set(0, 0.96, -1.42);
  sleighGroup.add(lanternBulb);

  const sleighLight = new THREE.PointLight(0xffcf70, 3.6, 16);
  sleighLight.position.set(0, 1.2, -1.6);
  sleighGroup.add(sleighLight);

  // Overflowing Gift Sack in the back of the sleigh (proportioned cleanly so reindeer shine!)
  const sack = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.68, 1),
    new THREE.MeshStandardMaterial({ color: 0x9c5a2d, roughness: 0.9 })
  );
  sack.scale.set(0.96, 0.78, 0.82);
  sack.position.set(-0.28, 0.95, 0.68);
  sack.castShadow = true;
  sleighGroup.add(sack);

  // Peek-out colorful presents in the sack
  for (let i = 0; i < 4; i++) {
    const miniGift = createGiftMesh(i, false);
    miniGift.scale.setScalar(0.4);
    miniGift.position.set(
      -0.46 + i * 0.26,
      1.36 + (i % 2) * 0.1,
      0.52 + (i % 2) * 0.2
    );
    miniGift.rotation.set(0.2 * i, 0.6 * i, 0.15 * i);
    sleighGroup.add(miniGift);
  }

  // Santa Claus!
  const santa = new THREE.Group();
  santa.position.set(0.18, 0.8, -0.2);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.62 });
  const trimMat = SNOW_MAT;
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcfa8, roughness: 0.65 });

  const santaBody = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 0.95, 14), coatMat);
  santaBody.position.y = 0.45;
  santaBody.castShadow = true;
  santa.add(santaBody);

  // Belt & gold buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.47, 0.15, 14),
    new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.5 })
  );
  belt.position.y = 0.32;
  santa.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.1), GOLD_MAT);
  buckle.position.set(0, 0.32, -0.45);
  santa.add(buckle);

  // Fluffy collar & head
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 16), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.92;
  santa.add(collar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 14), skinMat);
  head.position.y = 1.18;
  head.castShadow = true;
  santa.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.44, 12), trimMat);
  beard.position.set(0, 0.98, -0.18);
  beard.rotation.x = Math.PI + 0.25;
  santa.add(beard);

  // Santa hat + white pom-pom
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.085, 8, 16), trimMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 1.38;
  santa.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 12), coatMat);
  hatCone.position.set(0.08, 1.66, 0.12);
  hatCone.rotation.z = -0.35;
  hatCone.rotation.x = -0.35;
  santa.add(hatCone);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), trimMat);
  pom.position.set(0.26, 1.9, 0.3);
  santa.add(pom);

  // Left arm holding reins
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.45, 6, 8), coatMat);
  leftArm.position.set(-0.42, 0.72, -0.3);
  leftArm.rotation.x = 1.1;
  santa.add(leftArm);

  // Right animated throwing arm pivot!
  const throwArmPivot = new THREE.Group();
  throwArmPivot.position.set(0.45, 0.85, -0.05);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.46, 6, 8), coatMat);
  rightArm.position.set(0, 0.22, -0.12);
  rightArm.rotation.x = 0.5;
  const glove = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x223047, roughness: 0.6 })
  );
  glove.position.set(0, 0.48, -0.25);
  throwArmPivot.add(rightArm, glove);
  santa.add(throwArmPivot);

  sleighGroup.add(santa);

  // Reindeer Team spaced cleanly so both silhouettes & Rudolph's glowing red nose are unmistakable!
  const rudolph = createReindeer(true);
  rudolph.group.position.set(-1.12, 0.36, -4.55);
  const dasher = createReindeer(false);
  dasher.group.position.set(1.12, 0.36, -4.35);
  root.add(rudolph.group, dasher.group);

  // Golden Reins connecting sleigh to reindeer
  const reinMat = new THREE.MeshBasicMaterial({ color: 0xffd773 });
  [-1.12, 1.12].forEach((rx) => {
    const reinGeo = new THREE.CylinderGeometry(0.024, 0.024, 3.2, 6);
    const rein = new THREE.Mesh(reinGeo, reinMat);
    rein.rotation.x = Math.PI / 2;
    rein.rotation.z = rx > 0 ? -0.11 : 0.11;
    rein.position.set(rx * 0.72, 0.56, -2.78);
    root.add(rein);
  });

  return {
    root,
    sleighGroup,
    santa,
    throwArmPivot,
    glove,
    reindeer: [rudolph, dasher],
    rudolph,
    sleighLight
  };
}

// ---------------------------------------------------------------------------
// 3. Wrapped 3D Present Projectile
// ---------------------------------------------------------------------------
export function createGiftMesh(paletteIdx = 0, isFever = false) {
  const group = new THREE.Group();
  const pal = GIFT_PALETTES[paletteIdx % GIFT_PALETTES.length];

  const boxMat = new THREE.MeshStandardMaterial({
    color: isFever ? 0xffd466 : pal.box,
    emissive: isFever ? 0xff7b36 : pal.box,
    emissiveIntensity: isFever ? 0.55 : 0.16,
    roughness: 0.34,
    metalness: isFever ? 0.45 : 0.1
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: isFever ? 0xffffff : pal.ribbon,
    emissive: isFever ? 0xffe48f : pal.ribbon,
    emissiveIntensity: isFever ? 0.65 : 0.18,
    roughness: 0.25,
    metalness: 0.45
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.76, 0.86), boxMat);
  box.castShadow = true;
  group.add(box);

  const bandA = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.79, 0.19), ribbonMat);
  const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.79, 0.9), ribbonMat);
  group.add(bandA, bandB);

  // Double festive bow loops on top
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.048, 8, 14), ribbonMat);
    loop.position.set(side * 0.15, 0.48, 0);
    loop.rotation.y = side * 0.35;
    loop.rotation.z = side * 0.28;
    group.add(loop);
  });

  return group;
}

// ---------------------------------------------------------------------------
// 4. Stylized 3D Snowman (Yard cheerleader & scenery prop)
// ---------------------------------------------------------------------------
export function createSnowman(scale = 1) {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 12), SNOW_MAT);
  b1.position.y = 0.48;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), SNOW_MAT);
  b2.position.y = 1.15;
  b2.castShadow = true;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 12), SNOW_MAT);
  b3.position.y = 1.66;
  b3.castShadow = true;
  group.add(b1, b2, b3);

  // Red scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 8, 14), RED_LACQUER_MAT);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.44;
  group.add(scarf);

  // Carrot nose
  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0xff7b24, roughness: 0.6 })
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 1.66, 0.34);
  group.add(carrot);

  // Top hat
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e2538, roughness: 0.7 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 12), hatMat);
  brim.position.y = 1.88;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.34, 12), hatMat);
  top.position.y = 2.06;
  group.add(brim, top);

  // Articulated twig arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 1.22, 0);
  const leftTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.56, 6), WOOD_DARK_MAT);
  leftTwig.position.set(-0.22, 0.14, 0);
  leftTwig.rotation.z = 1.05;
  leftArmPivot.add(leftTwig);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 1.22, 0);
  const rightTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.56, 6), WOOD_DARK_MAT);
  rightTwig.position.set(0.22, 0.14, 0);
  rightTwig.rotation.z = -1.05;
  rightArmPivot.add(rightTwig);

  group.add(leftArmPivot, rightArmPivot);

  return { group, leftArmPivot, rightArmPivot };
}

// ---------------------------------------------------------------------------
// 5. Living 3D Christmas Cottage (Standard, Golden VIP, or Sneaky Gremlin Lid)
// ---------------------------------------------------------------------------
const WALL_COLORS = [0x9e5d3b, 0xe8d9c5, 0xb85c5c, 0x3b6e78, 0xc79256];
const ROOF_COLORS = [0x8b2430, 0x1d5440, 0x45325e, 0x993d2b];

export function createCottage({
  id,
  type = 'standard', // 'standard' | 'vip' | 'gremlin'
  x = 0,
  z = 0,
  rotY = 0,
  paletteIdx = 0
}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const isVip = type === 'vip';
  const isGremlin = type === 'gremlin';

  const w = isVip ? 5.6 : 4.8;
  const h = isVip ? 4.4 : 3.5;
  const d = isVip ? 5.2 : 4.5;

  const wallColor = isVip ? 0xf2e4c9 : WALL_COLORS[paletteIdx % WALL_COLORS.length];
  const roofColor = isVip ? 0xa31c31 : ROOF_COLORS[paletteIdx % ROOF_COLORS.length];

  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 });

  // Stone foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.55, d + 0.3), STONE_MAT);
  base.position.y = 0.275;
  base.receiveShadow = true;
  bodyGroup.add(base);

  // Main cottage walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  walls.position.y = 0.55 + h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  bodyGroup.add(walls);

  // Corner timber trim (gold trim for VIP!)
  const trimMat = isVip ? GOLD_MAT : WOOD_DARK_MAT;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 0.05, 0.24), trimMat);
    beam.position.set(sx * (w / 2), 0.55 + h / 2, sz * (d / 2));
    bodyGroup.add(beam);
  });

  // Steep pitched gable roof + thick snow cap
  const roofH = isVip ? 3.1 : 2.6;
  const roofPrism = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, roofH, 4), roofMat);
  roofPrism.rotation.y = Math.PI / 4;
  roofPrism.position.y = 0.55 + h + roofH / 2 - 0.1;
  roofPrism.castShadow = true;
  roofPrism.receiveShadow = true;
  bodyGroup.add(roofPrism);

  const snowCap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.79, roofH * 0.92, 4), SNOW_MAT);
  snowCap.rotation.y = Math.PI / 4;
  snowCap.position.y = 0.55 + h + roofH / 2 + 0.08;
  snowCap.receiveShadow = true;
  bodyGroup.add(snowCap);

  // Front wooden door & holly wreath
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.8, 0.16), WOOD_DARK_MAT);
  door.position.set(0, 1.45, d / 2 + 0.04);
  bodyGroup.add(door);

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 8, 14), PINE_MAT_B);
  wreath.position.set(0, 1.78, d / 2 + 0.15);
  bodyGroup.add(wreath);
  const wreathBow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), RED_LACQUER_MAT);
  wreathBow.position.set(0, 1.52, d / 2 + 0.18);
  bodyGroup.add(wreathBow);

  // Multi-side glowing windows (start cool sleepy twilight -> blaze warm golden on delivery!)
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x355078,
    emissive: 0x1b335c,
    emissiveIntensity: 0.45,
    roughness: 0.25
  });

  const addWindow = (wx, wy, wz, ry = 0) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(wx, wy, wz);
    winGroup.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.14, 0.14), trimMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.88, 0.18), windowMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.21), trimMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.21), trimMat);
    winGroup.add(frame, pane, crossH, crossV);
    bodyGroup.add(winGroup);
  };

  addWindow(-w * 0.3, 2.2, d / 2 + 0.04, 0);
  addWindow(w * 0.3, 2.2, d / 2 + 0.04, 0);
  addWindow(w / 2 + 0.04, 2.2, 0, Math.PI / 2);
  addWindow(-w / 2 - 0.04, 2.2, 0, -Math.PI / 2);
  addWindow(0, 2.2, -d / 2 - 0.04, Math.PI);
  if (isVip) {
    addWindow(0, 3.85, d / 2 + 0.04, 0);
  }

  // Eave Fairy Lights (snap ON brightly after gift delivery!)
  const fairyLights = [];
  const bulbColors = [0xff4d5e, 0xffd466, 0x3ee89e, 0x60c5ff];
  const eaveY = 0.55 + h - 0.06;
  const countPerSide = 5;
  for (let i = 0; i < countPerSide; i++) {
    const t = -0.44 + (i / (countPerSide - 1)) * 0.88;
    const bMat = new THREE.MeshStandardMaterial({
      color: 0x26324d,
      emissive: bulbColors[i % bulbColors.length],
      emissiveIntensity: 0.05,
      roughness: 0.3
    });
    const bulbF = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bMat);
    bulbF.position.set(t * w, eaveY, d / 2 + 0.25);
    const bulbS = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bMat);
    bulbS.position.set(w / 2 + 0.25, eaveY, t * d);
    const bulbS2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bMat);
    bulbS2.position.set(-w / 2 - 0.25, eaveY, t * d);
    bodyGroup.add(bulbF, bulbS, bulbS2);
    fairyLights.push({ mat: bMat, color: bulbColors[i % bulbColors.length], phase: i * 1.1 });
  }

  // Warm point light inside house (activates on delivery!)
  const glowLight = new THREE.PointLight(0xffb84d, 0, 14);
  glowLight.position.set(0, 2.6, d / 2 + 1.6);
  bodyGroup.add(glowLight);

  // Prominent Cobblestone Chimney (easy to spot and aim!)
  const chimX = w * 0.22;
  const chimZ = -d * 0.1;
  const chimBaseY = 0.55 + h + 0.4;
  const chimH = isVip ? 2.85 : 2.35;
  const chimW = isVip ? 1.55 : 1.45;

  const chimneyMat = isVip
    ? new THREE.MeshStandardMaterial({ color: 0xb88b4a, roughness: 0.55, metalness: 0.28 })
    : new THREE.MeshStandardMaterial({ color: 0x8f3f38, roughness: 0.88 });

  const chimneyShaft = new THREE.Mesh(new THREE.BoxGeometry(chimW, chimH, chimW), chimneyMat);
  chimneyShaft.position.set(chimX, chimBaseY + chimH / 2, chimZ);
  chimneyShaft.castShadow = true;
  bodyGroup.add(chimneyShaft);

  const chimneyRim = new THREE.Mesh(
    new THREE.BoxGeometry(chimW + 0.34, 0.28, chimW + 0.34),
    isVip ? GOLD_MAT : SNOW_MAT
  );
  chimneyRim.position.set(chimX, chimBaseY + chimH + 0.1, chimZ);
  bodyGroup.add(chimneyRim);

  const flueHole = new THREE.Mesh(
    new THREE.BoxGeometry(chimW * 0.72, 0.16, chimW * 0.72),
    new THREE.MeshBasicMaterial({ color: 0x0b0a14 })
  );
  flueHole.position.set(chimX, chimBaseY + chimH + 0.22, chimZ);
  bodyGroup.add(flueHole);

  const chimneyTopLocal = new THREE.Vector3(chimX, chimBaseY + chimH + 0.32, chimZ);

  // Sneaky Hinged Lid + Grump-Elf for 'gremlin' chimneys!
  let lidPivot = null;
  let gremlinHead = null;
  if (isGremlin) {
    lidPivot = new THREE.Group();
    lidPivot.position.set(chimX - chimW * 0.62, chimBaseY + chimH + 0.26, chimZ);

    const lidPanel = new THREE.Mesh(
      new THREE.BoxGeometry(chimW + 0.36, 0.22, chimW + 0.36),
      new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45 })
    );
    lidPanel.position.set((chimW + 0.36) * 0.45, 0.08, 0);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(chimW + 0.38, 0.24, 0.36),
      SNOW_MAT
    );
    stripe.position.set((chimW + 0.36) * 0.45, 0.08, 0);
    lidPivot.add(lidPanel, stripe);
    bodyGroup.add(lidPivot);

    // Cheeky green Grump-Elf peeking out when closed
    gremlinHead = new THREE.Group();
    gremlinHead.position.set(chimX, chimBaseY + chimH + 0.45, chimZ);
    const gFace = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x52c445, roughness: 0.6 })
    );
    const gHat = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0x8a2be2, roughness: 0.6 })
    );
    gHat.position.y = 0.56;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff066 });
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
    const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
    e1.position.set(-0.16, 0.08, 0.42);
    e2.position.set(0.16, 0.08, 0.42);
    gremlinHead.add(gFace, gHat, e1, e2);
    bodyGroup.add(gremlinHead);
  }

  // Clear Floating 3D Target Beacon above Chimney (makes aiming effortless!)
  const beaconGroup = new THREE.Group();
  beaconGroup.position.copy(chimneyTopLocal);
  beaconGroup.position.y += 0.35;

  const ringColor = isVip ? 0xffd466 : isGremlin ? 0x3ee89e : 0xff6b6b;
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide
  });
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.28, 28), ringMat);
  targetRing.rotation.x = -Math.PI / 2;
  beaconGroup.add(targetRing);

  // Subtle vertical glowing wish pillar
  const pillarMat = new THREE.MeshBasicMaterial({
    color: isVip ? 0xffe07d : 0x99e6ff,
    transparent: true,
    opacity: isVip ? 0.28 : 0.16,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.92, isVip ? 4.4 : 3.2, 16, 1, true), pillarMat);
  pillar.position.y = isVip ? 2.2 : 1.6;
  beaconGroup.add(pillar);

  // Floating 3D Icon (Golden Star for VIP, Mini Gift Hologram for Standard/Gremlin)
  let floatingIcon;
  if (isVip) {
    floatingIcon = createStarMesh(0.72);
    floatingIcon.position.y = 2.6;
  } else {
    floatingIcon = createGiftMesh(paletteIdx, false);
    floatingIcon.scale.setScalar(0.62);
    floatingIcon.position.y = 2.15;
  }
  beaconGroup.add(floatingIcon);
  bodyGroup.add(beaconGroup);

  // Cheering Yard Snowman (hidden slightly in snowdrift until gift arrives, then pops up!)
  const snowman = createSnowman(0.76);
  snowman.group.position.set(-w * 0.56, -0.3, d * 0.55);
  snowman.group.scale.setScalar(0.01);
  group.add(snowman.group);

  // Gentle curling chimney smoke puffs
  const smokePuffs = [];
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xdce9ff,
    transparent: true,
    opacity: 0.42
  });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), smokeMat.clone());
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
    glowLight,
    snowman,
    lidPivot,
    gremlinHead,
    smokePuffs,
    delivered: false,
    bounceTime: 0,
    isOpen: true,
    lidPhase: Math.random() * Math.PI * 2,
    hitRadius: isVip ? 2.15 : 2.25
  };
}

// ---------------------------------------------------------------------------
// 6. Five-Pointed 3D Golden Star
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
    color: 0xffe473,
    emissive: 0xffaa1d,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.72
  });
  return new THREE.Mesh(geo, mat);
}

// ---------------------------------------------------------------------------
// 7. Floating Golden Ornament Bell (Chain-Reaction Bonus Target!)
// ---------------------------------------------------------------------------
export function createFloatingBell(id, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // Candy-striped festive balloon
  const balloon = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 16, 14),
    new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0x550c14,
      emissiveIntensity: 0.35,
      roughness: 0.32
    })
  );
  balloon.scale.set(1, 1.15, 1);
  balloon.position.y = 2.0;
  group.add(balloon);

  const stripeRing = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.18, 8, 22), SNOW_MAT);
  stripeRing.rotation.x = Math.PI / 2;
  stripeRing.position.y = 2.0;
  group.add(stripeRing);

  // String
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), GOLD_MAT);
  cord.position.y = 0.65;
  group.add(cord);

  // Gleaming Golden Jingle Bell
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xffa812,
    emissiveIntensity: 0.75,
    roughness: 0.18,
    metalness: 0.82
  });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 14), bellMat);
  bell.position.y = -0.2;
  group.add(bell);

  const bellLip = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.12, 8, 20), GOLD_MAT);
  bellLip.rotation.x = Math.PI / 2;
  bellLip.position.y = -0.25;
  group.add(bellLip);

  // Bright target halo ring
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(1.72, 0.11, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe875, transparent: true, opacity: 0.85 })
  );
  aura.position.y = -0.15;
  group.add(aura);

  return {
    id,
    group,
    aura,
    basePos: new THREE.Vector3(x, y, z),
    hit: false,
    phase: Math.random() * Math.PI * 2,
    hitRadius: 2.65
  };
}

// ---------------------------------------------------------------------------
// 8. Monumental Grand Town Square Christmas Tree (Act 3 Finale!)
// ---------------------------------------------------------------------------
export function createGrandTree(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Snowy stone plaza dais
  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(9.6, 10.6, 1.1, 24),
    STONE_MAT
  );
  dais.position.y = 0.55;
  dais.receiveShadow = true;
  group.add(dais);

  const snowDais = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 9.5, 0.25, 24),
    SNOW_MAT
  );
  snowDais.position.y = 1.15;
  snowDais.receiveShadow = true;
  group.add(snowDais);

  // Sturdy Trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 3.2, 12), WOOD_DARK_MAT);
  trunk.position.y = 2.6;
  trunk.castShadow = true;
  group.add(trunk);

  // 5 Lush Pine Tiers with progressive lighting groups
  const tiers = [];
  const ornamentColors = [0xff4d5e, 0xffd466, 0x3ee89e, 0x5cc8ff, 0xf472b6];

  for (let t = 0; t < 5; t++) {
    const tierY = 4.2 + t * 3.1;
    const radius = 6.2 - t * 1.05;
    const height = 4.6 - t * 0.35;

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 14),
      t % 2 === 0 ? PINE_MAT_A : PINE_MAT_B
    );
    cone.position.y = tierY + height * 0.35;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    // Snow edge trim
    const snowRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.88, 0.26, 8, 22),
      SNOW_MAT
    );
    snowRing.rotation.x = Math.PI / 2;
    snowRing.position.y = tierY - 0.12;
    group.add(snowRing);

    // Baubles around this tier
    const tierMats = [];
    const baubleCount = 12 - t * 2;
    for (let b = 0; b < baubleCount; b++) {
      const a = (b / baubleCount) * Math.PI * 2 + t * 0.4;
      const col = ornamentColors[(b + t) % ornamentColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.14,
        roughness: 0.22,
        metalness: 0.55
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), mat);
      orb.position.set(
        Math.cos(a) * (radius * 0.85),
        tierY + 0.25,
        Math.sin(a) * (radius * 0.85)
      );
      group.add(orb);
      tierMats.push(mat);
    }

    tiers.push({ mats: tierMats, lit: false });
  }

  // Giant Golden Star Topper (Repeatable Finale Target!)
  const starY = 20.6;
  const star = createStarMesh(2.2);
  star.position.y = starY;
  group.add(star);

  const starRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.16, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe473, transparent: true, opacity: 0.9 })
  );
  starRing.position.y = starY;
  group.add(starRing);

  const treeLight = new THREE.PointLight(0xffd266, 1.5, 48);
  treeLight.position.set(0, starY, 0);
  group.add(treeLight);

  // Oversized wrapped gifts stacked around base
  for (let g = 0; g < 8; g++) {
    const ang = (g / 8) * Math.PI * 2;
    const dist = 4.6 + (g % 2) * 1.4;
    const gift = createGiftMesh(g, false);
    gift.scale.setScalar(1.3 + (g % 3) * 0.25);
    gift.position.set(Math.cos(ang) * dist, 1.8, Math.sin(ang) * dist);
    gift.rotation.y = ang + 0.4;
    group.add(gift);
  }

  return {
    group,
    tiers,
    litTierCount: 0,
    star,
    starRing,
    treeLight,
    starWorldPos: new THREE.Vector3(x, starY, z),
    hitCooldown: 0
  };
}

// ---------------------------------------------------------------------------
// 9. Scenic Winter Props (Snowy Pines, Candy-Cane Streetlamps)
// ---------------------------------------------------------------------------
export function createPineTree(scale = 1) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.4, 7), WOOD_DARK_MAT);
  trunk.position.y = 0.7;
  g.add(trunk);

  const layers = [
    { y: 2.0, r: 1.75, h: 2.3 },
    { y: 3.4, r: 1.35, h: 2.1 },
    { y: 4.6, r: 0.92, h: 1.8 }
  ];
  layers.forEach((l, i) => {
    const c = new THREE.Mesh(
      new THREE.ConeGeometry(l.r, l.h, 8),
      i % 2 === 0 ? PINE_MAT_A : PINE_MAT_B
    );
    c.position.y = l.y;
    c.castShadow = true;
    g.add(c);

    const snow = new THREE.Mesh(new THREE.ConeGeometry(l.r * 0.78, l.h * 0.48, 8), SNOW_MAT);
    snow.position.y = l.y + l.h * 0.27;
    g.add(snow);
  });

  return g;
}

export function createCandyLamp() {
  const g = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 4.2, 8),
    SNOW_MAT
  );
  pole.position.y = 2.1;
  g.add(pole);

  // Red festive candy bands
  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.135, 0.36, 8),
      RED_LACQUER_MAT
    );
    stripe.position.y = 0.8 + i * 0.95;
    g.add(stripe);
  }

  const hook = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.09, 8, 12, Math.PI),
    RED_LACQUER_MAT
  );
  hook.position.set(0.42, 4.18, 0);
  g.add(hook);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffc65c,
      emissiveIntensity: 1.9
    })
  );
  bulb.position.set(0.84, 3.92, 0);
  g.add(bulb);

  // Soft warm golden light pool on the snow beneath each candy-cane lamp
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(2.3, 18),
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0.65, 0.09, 0);
  g.add(pool);

  return g;
}

// ---------------------------------------------------------------------------
// 10. Live 3D Parabolic Aiming Arc + Magnetic Target Reticle
// ---------------------------------------------------------------------------
export function createAimVisualizer(dotCount = 18) {
  const group = new THREE.Group();
  const dots = [];
  const dotGeo = new THREE.SphereGeometry(0.18, 8, 8);

  for (let i = 0; i < dotCount; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffdf73,
      transparent: true,
      opacity: 0.9 - (i / dotCount) * 0.35
    });
    const dot = new THREE.Mesh(dotGeo, mat);
    group.add(dot);
    dots.push(dot);
  }

  // Landing reticle ring
  const reticle = new THREE.Group();
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0xffdf73,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide
  });
  const outer = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.32, 28), outerMat);
  outer.rotation.x = -Math.PI / 2;

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide
  });
  const inner = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.48, 20), innerMat);
  inner.rotation.x = -Math.PI / 2;

  reticle.add(outer, inner);
  group.add(reticle);

  return { group, dots, reticle, outerMat, innerMat };
}
