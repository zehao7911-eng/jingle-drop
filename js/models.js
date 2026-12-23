import * as THREE from '../vendor/three.module.min.js';
import { getTexturePack } from './textures.js';

// Studio-Grade Stylized Christmas Village 3D Models
// Zero bare primitives: gabled overhanging timber roofs, alpha-cutout branch-frond firs,
// illustrated warm hearth windows, sculpted 4-reindeer sleigh, and heightfield alpine ridges.

let MATS = null;
let SHARED_GEOS = null;

function getMats() {
  if (MATS) return MATS;
  const tex = getTexturePack();

  MATS = {
    snow: new THREE.MeshStandardMaterial({
      color: 0xeef5ff,
      map: tex.snow.map,
      normalMap: tex.snow.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: tex.snow.roughnessMap,
      roughness: 0.72,
      metalness: 0.05
    }),
    snowSoft: new THREE.MeshStandardMaterial({
      color: 0xf2f7ff,
      roughness: 0.68,
      metalness: 0.04
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xffd662,
      emissive: 0x6e4300,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.5
    }),
    redLacquer: new THREE.MeshStandardMaterial({
      color: 0xc81d32,
      roughness: 0.26,
      metalness: 0.26,
      envMapIntensity: 1.25
    }),
    emeraldVelvet: new THREE.MeshStandardMaterial({
      color: 0x13543a,
      roughness: 0.78,
      metalness: 0.06
    }),
    woodOak: new THREE.MeshStandardMaterial({
      color: 0x4b2a17,
      roughness: 0.84,
      metalness: 0.04
    }),
    ironDark: new THREE.MeshStandardMaterial({
      color: 0x1c2230,
      roughness: 0.42,
      metalness: 0.78
    }),
    stone: new THREE.MeshStandardMaterial({
      map: tex.stoneWall.map,
      normalMap: tex.stoneWall.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.88,
      metalness: 0.06
    }),
    iceCrystal: new THREE.MeshStandardMaterial({
      color: 0x8be4ff,
      emissive: 0x2696f2,
      emissiveIntensity: 1.05,
      roughness: 0.12,
      metalness: 0.32,
      transparent: true,
      opacity: 0.88
    }),
    pineFrond: new THREE.MeshStandardMaterial({
      map: tex.pineBough,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.02
    }),
    pineFrondRich: new THREE.MeshStandardMaterial({
      color: 0xd9f5e6,
      map: tex.pineBough,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.8,
      metalness: 0.02
    }),
    chimneyBrick: new THREE.MeshStandardMaterial({
      map: tex.chimneyBrick.map,
      normalMap: tex.chimneyBrick.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.86
    }),
    vipBrick: new THREE.MeshStandardMaterial({
      map: tex.vipBrick.map,
      normalMap: tex.vipBrick.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.48,
      metalness: 0.32
    }),
    walls: tex.walls.map(
      (p) =>
        new THREE.MeshStandardMaterial({
          map: p.map,
          normalMap: p.normalMap,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughness: 0.82,
          metalness: 0.04
        })
    ),
    vipWall: new THREE.MeshStandardMaterial({
      map: tex.vipWall.map,
      normalMap: tex.vipWall.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.72,
      metalness: 0.08
    }),
    roofs: tex.roofs.map(
      (p) =>
        new THREE.MeshStandardMaterial({
          map: p.map,
          normalMap: p.normalMap,
          normalScale: new THREE.Vector2(0.9, 0.9),
          roughness: 0.74,
          metalness: 0.08
        })
    ),
    vipRoof: new THREE.MeshStandardMaterial({
      map: tex.vipRoof.map,
      normalMap: tex.vipRoof.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.58,
      metalness: 0.18
    }),
    clockface: new THREE.MeshStandardMaterial({
      map: tex.clockface,
      emissive: 0xffc864,
      emissiveMap: tex.clockface,
      emissiveIntensity: 1.35,
      roughness: 0.3
    }),
    giftWraps: tex.giftWraps.map(
      (map, idx) =>
        new THREE.MeshStandardMaterial({
          map,
          emissive: [0x5e1018, 0x0d4628, 0x102860, 0x6e3a00, 0x3b1566][idx % 5],
          emissiveIntensity: 0.2,
          roughness: 0.32,
          metalness: 0.2
        })
    ),
    giftRibbons: [0xffd866, 0xfff5d6, 0xe8f3ff, 0xe63946, 0xffe484].map(
      (col) =>
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.28,
          roughness: 0.2,
          metalness: 0.68
        })
    ),
    warmLantern: new THREE.MeshStandardMaterial({
      color: 0xfff9e0,
      emissive: 0xffa933,
      emissiveIntensity: 3.1,
      roughness: 0.12
    }),
    volumetricCone: new THREE.MeshBasicMaterial({
      color: 0xffcb74,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  };
  return MATS;
}

function getSharedGeos() {
  if (SHARED_GEOS) return SHARED_GEOS;

  // Lightweight sculpted drooping spruce bough (4 tris instead of 30 tris -> 7.5x vertex speedup!)
  const boughGeo = new THREE.PlaneGeometry(1.56, 1.96, 1, 2);
  const pos = boughGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const u = (0.98 - y) / 1.96;
    const archZ = Math.sin(u * Math.PI) * 0.22 - u * u * 0.26;
    pos.setZ(i, archZ);
  }
  boughGeo.translate(0, -0.9, 0);
  boughGeo.computeVertexNormals();

  SHARED_GEOS = { boughGeo };
  return SHARED_GEOS;
}

// Pure-Three.js Static Geometry Batcher: merges static meshes sharing a material into 1 draw call!
export function mergeGroupByMaterial(rootGroup) {
  rootGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
  const buckets = new Map();
  const toRemove = [];

  rootGroup.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.userData.noMerge) return;
    if (Array.isArray(obj.material)) return;
    let list = buckets.get(obj.material);
    if (!list) {
      list = [];
      buckets.set(obj.material, list);
    }
    const localMat = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
    list.push({ mesh: obj, localMat });
  });

  buckets.forEach((items, material) => {
    if (items.length < 2) return;
    let totalVerts = 0;
    let anyCast = false;
    let anyRecv = false;
    const prepared = [];

    for (const { mesh, localMat } of items) {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      g.applyMatrix4(localMat);
      if (!g.attributes.normal) g.computeVertexNormals();
      const count = g.attributes.position.count;
      totalVerts += count;
      if (mesh.castShadow) anyCast = true;
      if (mesh.receiveShadow) anyRecv = true;
      prepared.push({ g, count });
      toRemove.push(mesh);
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    let offset = 0;

    for (const { g, count } of prepared) {
      posArr.set(g.attributes.position.array, offset * 3);
      normArr.set(g.attributes.normal.array, offset * 3);
      if (g.attributes.uv) {
        uvArr.set(g.attributes.uv.array, offset * 2);
      }
      offset += count;
      g.dispose();
    }

    const mergedGeo = new THREE.BufferGeometry();
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    mergedGeo.computeBoundingSphere();

    const mergedMesh = new THREE.Mesh(mergedGeo, material);
    mergedMesh.castShadow = anyCast;
    mergedMesh.receiveShadow = anyRecv;
    rootGroup.add(mergedMesh);
  });

  for (const mesh of toRemove) {
    if (mesh.parent) mesh.parent.remove(mesh);
  }
}

export function createGlowSprite(kind = 'warm', scale = 2.6, opacity = 0.72) {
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
// 1. Deep Velvet Nordic Twilight Sky + Dancing Aurora Borealis + Radiant Moon
// ---------------------------------------------------------------------------
export function createSkyDome() {
  const skyUniforms = {
    uTime: { value: 0 },
    uFever: { value: 0 }
  };

  const skyGeo = new THREE.SphereGeometry(520, 40, 28);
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

        // Rich deep linear midnight sky — crisp contrast for golden village & aurora!
        vec3 horizon = vec3(0.028, 0.062, 0.148);
        vec3 midSky = vec3(0.009, 0.024, 0.082);
        vec3 zenith = vec3(0.003, 0.008, 0.032);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.25, h));
        col = mix(col, zenith, smoothstep(0.2, 0.78, h));

        // Subtle silver-blue alpine horizon glow behind mountain silhouettes
        float horizonGlow = exp(-pow((dir.y - 0.025) * 18.0, 2.0));
        col += vec3(0.06, 0.13, 0.25) * horizonGlow * 0.78;

        // Flowing vertical Northern Lights ribbons (emerald, glacial cyan & violet)
        float ribbonA = sin(dir.x * 5.4 + uTime * 0.45 + sin(dir.z * 3.6 + uTime * 0.28));
        float ribbonB = cos(dir.x * 8.8 - uTime * 0.6 + dir.z * 4.4);
        float rays = pow(0.5 + 0.5 * sin(dir.x * 42.0 + ribbonA * 3.4 + uTime * 1.05), 2.5);

        float bandA = exp(-pow((dir.y - 0.18 - 0.045 * ribbonA) * 10.5, 2.0));
        float bandB = exp(-pow((dir.y - 0.28 + 0.038 * ribbonB) * 12.5, 2.0));

        vec3 aurGreen = mix(vec3(0.04, 0.85, 0.54), vec3(0.10, 0.62, 0.98), 0.5 + 0.5 * ribbonA);
        vec3 aurMagenta = vec3(0.82, 0.20, 0.68);
        vec3 aurCol = mix(aurGreen, aurMagenta, 0.18 + 0.48 * uFever);

        float aurMask = (bandA * (0.42 + 0.92 * rays) + bandB * 0.46)
                        * smoothstep(0.05, 0.14, dir.y);
        col += aurCol * aurMask * (0.76 + 0.55 * uFever);

        // Pinpoint round twinkling starfield
        vec2 starUv = dir.xz / max(dir.y + 0.4, 0.22) * 44.0;
        vec2 starCell = floor(starUv);
        vec2 starFrac = fract(starUv) - 0.5;
        float sVal = hash(starCell);
        if (sVal > 0.905 && dir.y > 0.05) {
          float dStar = length(starFrac);
          float dotGlow = smoothstep(0.2, 0.012, dStar);
          float twinkle = 0.52 + 0.48 * sin(uTime * 3.8 + sVal * 95.0);
          col += vec3(1.5, 1.4, 1.2) * dotGlow * twinkle * smoothstep(0.05, 0.15, dir.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const dome = new THREE.Mesh(skyGeo, skyMat);
  const group = new THREE.Group();
  group.add(dome);

  // Radiant Fog-Free Winter Moon + Soft Halo
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(10.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff8df, fog: false })
  );
  const haloMesh = new THREE.Mesh(
    new THREE.SphereGeometry(21, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffdf99,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      fog: false
    })
  );
  moonGroup.add(moonMesh, haloMesh);
  moonGroup.position.set(78, 62, -310);
  group.add(moonGroup);

  return { group, uniforms: skyUniforms, moonGroup };
}

// ---------------------------------------------------------------------------
// 2. Continuous Sculpted Heightfield Alpine Mountain Panorama (ZERO Spiky Cones!)
// ---------------------------------------------------------------------------
export function createAlpineHorizon(centerZ = -135) {
  const m = getMats();
  const group = new THREE.Group();

  // Continuous 360° multi-octave ridged alpine mountain range (lightweight crisp mesh!)
  const radialSegs = 64;
  const heightSegs = 6;
  const geo = new THREE.CylinderGeometry(175, 205, 1, radialSegs, heightSegs, true);
  const pos = geo.attributes.position;
  const colors = [];

  const valleyBaseCol = new THREE.Color(0x0c1b3b);
  const rockMidCol = new THREE.Color(0x1f355e);
  const snowRidgeCol = new THREE.Color(0xcde2fc);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i); // -0.5 to +0.5
    const vz = pos.getZ(i);
    const u = vy + 0.5; // 0 at base, 1 at summit crest
    const ang = Math.atan2(vz, vx);

    // Multi-octave ridged mountain skyline height!
    const ridge1 = 1.0 - Math.abs(Math.sin(ang * 5.0 + 0.4));
    const ridge2 = 1.0 - Math.abs(Math.sin(ang * 11.0 - 1.2));
    const ridge3 = 0.5 + 0.5 * Math.cos(ang * 21.0 + 2.1);
    const summitH = 36 + ridge1 * 48 + ridge2 * 22 + ridge3 * 10;

    // Slight radial crag relief along mountain face
    const rScale = 1.0 + (Math.sin(ang * 13.0 + u * 4.5) * 0.06) * (1.0 - u * 0.4);
    const stretchZ = 1.38; // Elongate ellipse around the valley length
    pos.setXYZ(i, vx * rScale, -6 + u * summitH, vz * rScale * stretchZ);

    // Seamless mist-blended base -> dark alpine slate cliffs -> moonlit snow peaks!
    const snowLine = 0.56 + Math.sin(ang * 9.0) * 0.1;
    if (u < 0.25) {
      tmpC.lerpColors(valleyBaseCol, rockMidCol, u / 0.25);
    } else if (u < snowLine) {
      tmpC.copy(rockMidCol);
    } else {
      const s = THREE.MathUtils.clamp((u - snowLine) / 0.22, 0, 1);
      tmpC.lerpColors(rockMidCol, snowRidgeCol, s);
    }
    colors.push(tmpC.r, tmpC.g, tmpC.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const ridgeMesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true
    })
  );
  ridgeMesh.position.set(0, 0, centerZ);
  group.add(ridgeMesh);

  // Towering Faceted Crystal Ice Spires framing the Grand Starlight Square!
  const spireSpots = [
    [-50, -290, 36],
    [52, -296, 44],
    [-68, -226, 28],
    [66, -218, 32],
    [0, -326, 52]
  ];
  spireSpots.forEach(([sx, sz, sh], idx) => {
    const spireGroup = new THREE.Group();
    spireGroup.position.set(sx, 0, sz);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 4.6, sh, 6), m.iceCrystal);
    core.position.y = sh * 0.5;
    spireGroup.add(core);

    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + idx;
      const subH = sh * (0.45 + k * 0.12);
      const sub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 2.5, subH, 6), m.iceCrystal);
      sub.position.set(Math.cos(a) * 3.1, subH * 0.5, Math.sin(a) * 3.1);
      spireGroup.add(sub);
    }

    const tipGlow = createGlowSprite('cyan', 13, 0.56);
    tipGlow.position.y = sh * 0.88;
    spireGroup.add(tipGlow);

    group.add(spireGroup);
  });

  return group;
}

// ---------------------------------------------------------------------------
// 3. Instanced Sculpted Branch-Frond Evergreen Forest (ALL 270+ Trees = 4 Draw Calls!)
// ---------------------------------------------------------------------------
export function createInstancedPineForest(specs) {
  const m = getMats();
  const { boughGeo } = getSharedGeos();
  const group = new THREE.Group();

  const tiers = [
    { y: 1.95, fronds: 6, scale: 1.62, tilt: 0.92 },
    { y: 3.1, fronds: 5, scale: 1.32, tilt: 0.84 },
    { y: 4.15, fronds: 4, scale: 1.02, tilt: 0.74 },
    { y: 5.05, fronds: 3, scale: 0.7, tilt: 0.56 }
  ];

  // Count total instances per draw bucket
  let frondACount = 0;
  let frondBCount = 0;
  tiers.forEach((t, ti) => {
    if (ti % 2 === 0) frondACount += t.fronds;
    else frondBCount += t.fronds;
  });
  frondBCount += 2; // 2 seated crown fronds per tree!

  const nTrees = specs.length;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.42, 4.8, 7);
  trunkGeo.translate(0, 2.4, 0);

  const trunkIM = new THREE.InstancedMesh(trunkGeo, m.woodOak, nTrees);
  const frondAIM = new THREE.InstancedMesh(boughGeo, m.pineFrond, nTrees * frondACount);
  const frondBIM = new THREE.InstancedMesh(boughGeo, m.pineFrondRich, nTrees * frondBCount);
  trunkIM.frustumCulled = false;
  frondAIM.frustumCulled = false;
  frondBIM.frustumCulled = false;

  // Decorated tree fairy light bulbs (1 shared InstancedMesh with per-instance color!)
  const decoratedTrees = specs.filter((s) => s.decorated);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bulbGeo = new THREE.SphereGeometry(0.12, 6, 6);
  const bulbIM =
    decoratedTrees.length > 0
      ? new THREE.InstancedMesh(bulbGeo, bulbMat, decoratedTrees.length * 6)
      : null;
  if (bulbIM) bulbIM.frustumCulled = false;

  const dummyTree = new THREE.Object3D();
  const dummyPart = new THREE.Object3D();
  const finalMat = new THREE.Matrix4();
  const bulbCols = [
    new THREE.Color(0xffe066),
    new THREE.Color(0xff5263),
    new THREE.Color(0x45f5a5),
    new THREE.Color(0x62ceff)
  ];

  let idxA = 0;
  let idxB = 0;
  let idxBulb = 0;

  for (let i = 0; i < nTrees; i++) {
    const sp = specs[i];
    dummyTree.position.set(sp.x, sp.y, sp.z);
    dummyTree.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
    dummyTree.scale.setScalar(sp.scale);
    dummyTree.updateMatrix();
    trunkIM.setMatrixAt(i, dummyTree.matrix);

    // 5 tiers of drooping spruce boughs
    for (let ti = 0; ti < tiers.length; ti++) {
      const tier = tiers[ti];
      const isA = ti % 2 === 0;
      for (let f = 0; f < tier.fronds; f++) {
        const ang = (f / tier.fronds) * Math.PI * 2 + ti * 0.55;
        dummyPart.position.set(0, tier.y, 0);
        dummyPart.rotation.set(0, ang, 0, 'YXZ');
        dummyPart.rotateX(-tier.tilt);
        dummyPart.scale.setScalar(tier.scale);
        dummyPart.updateMatrix();
        finalMat.multiplyMatrices(dummyTree.matrix, dummyPart.matrix);
        if (isA) frondAIM.setMatrixAt(idxA++, finalMat);
        else frondBIM.setMatrixAt(idxB++, finalMat);
      }
    }

    // 2 crossed seated crown fronds (zero floating gap!)
    for (let c = 0; c < 2; c++) {
      dummyPart.position.set(0, 4.95, 0);
      dummyPart.rotation.set(0, c * (Math.PI / 2), 0, 'YXZ');
      dummyPart.rotateX(Math.PI);
      dummyPart.scale.set(0.54, 0.72, 0.54);
      dummyPart.updateMatrix();
      finalMat.multiplyMatrices(dummyTree.matrix, dummyPart.matrix);
      frondBIM.setMatrixAt(idxB++, finalMat);
    }

    if (sp.decorated && bulbIM) {
      for (let b = 0; b < 6; b++) {
        const a = b * 1.25;
        const h = 1.9 + b * 0.62;
        const r = 1.55 - b * 0.2;
        dummyPart.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
        dummyPart.rotation.set(0, 0, 0);
        dummyPart.scale.setScalar(1);
        dummyPart.updateMatrix();
        finalMat.multiplyMatrices(dummyTree.matrix, dummyPart.matrix);
        bulbIM.setMatrixAt(idxBulb, finalMat);
        bulbIM.setColorAt(idxBulb, bulbCols[b % bulbCols.length]);
        idxBulb++;
      }
    }
  }

  trunkIM.instanceMatrix.needsUpdate = true;
  frondAIM.instanceMatrix.needsUpdate = true;
  frondBIM.instanceMatrix.needsUpdate = true;
  group.add(trunkIM, frondAIM, frondBIM);
  if (bulbIM) {
    bulbIM.instanceMatrix.needsUpdate = true;
    bulbIM.instanceColor.needsUpdate = true;
    group.add(bulbIM);
  }
  return group;
}

export function createInstancedRoadFences(specs, len = 6.4) {
  const m = getMats();
  // Build one prototype fence segment merged into 2 geometries (wood + snow) and instance it!
  const proto = createRoadFenceSegment(len);
  mergeGroupByMaterial(proto);

  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  proto.children.forEach((child) => {
    if (!child.isMesh) return;
    const im = new THREE.InstancedMesh(child.geometry, child.material, specs.length);
    for (let i = 0; i < specs.length; i++) {
      dummy.position.set(specs[i].x, 0, specs[i].z);
      dummy.rotation.set(0, specs[i].rotY, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
  });
  return group;
}

export function createPineTree(scale = 1, decorated = false) {
  const m = getMats();
  const { boughGeo } = getSharedGeos();
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 4.8, 7), m.woodOak);
  trunk.position.y = 2.4;
  trunk.castShadow = true;
  g.add(trunk);

  // 5 lush radial tiers of drooping painted snow-laden spruce boughs!
  const tiers = [
    { y: 1.95, fronds: 6, scale: 1.62, tilt: 0.92 },
    { y: 3.1, fronds: 5, scale: 1.32, tilt: 0.84 },
    { y: 4.15, fronds: 4, scale: 1.02, tilt: 0.74 },
    { y: 5.05, fronds: 3, scale: 0.7, tilt: 0.56 }
  ];

  tiers.forEach((tier, ti) => {
    const mat = ti % 2 === 0 ? m.pineFrond : m.pineFrondRich;
    for (let f = 0; f < tier.fronds; f++) {
      const ang = (f / tier.fronds) * Math.PI * 2 + ti * 0.55;
      const frondPivot = new THREE.Group();
      frondPivot.position.y = tier.y;
      frondPivot.rotation.y = ang;

      const blade = new THREE.Mesh(boughGeo, mat);
      blade.rotation.x = -tier.tilt;
      blade.scale.setScalar(tier.scale);
      frondPivot.add(blade);
      g.add(frondPivot);
    }
  });

  // Lush seated evergreen crown spire (2 crossed fronds anchored cleanly inside tier 5 — zero floating gap!)
  [0, Math.PI / 2].forEach((ry) => {
    const crown = new THREE.Mesh(boughGeo, m.pineFrondRich);
    crown.position.y = 4.95;
    crown.rotation.y = ry;
    crown.rotation.x = Math.PI;
    crown.scale.set(0.54, 0.72, 0.54);
    g.add(crown);
  });

  // Optional warm golden fairy lights twinkling on village-side pines!
  if (decorated) {
    const bulbCols = [0xffdc66, 0xff5263, 0x45f5a5, 0x62ceff];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.25;
      const h = 1.9 + i * 0.62;
      const r = 1.55 - i * 0.2;
      const col = bulbCols[i % bulbCols.length];
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 6, 6),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 2.6,
          roughness: 0.2
        })
      );
      bulb.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
      g.add(bulb);
    }
  }

  return g;
}

// ---------------------------------------------------------------------------
// 4. Collector-Grade Hero Santa Sleigh + Sculpted Santa & 4 Articulated Reindeer!
// ---------------------------------------------------------------------------
function createReindeer(isRudolph = false) {
  const m = getMats();
  const deer = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    color: isRudolph ? 0x8d5224 : 0x764520,
    roughness: 0.76
  });
  const chestMat = new THREE.MeshStandardMaterial({ color: 0xe6c7a4, roughness: 0.85 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe8d5b0, roughness: 0.58 });

  // Sculpted torso + warm lighter chest ruff
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.9, 10, 14), furMat);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  deer.add(body);

  const chestRuff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), chestMat);
  chestRuff.scale.set(0.95, 1.05, 0.85);
  chestRuff.position.set(0, 0.04, -0.44);
  deer.add(chestRuff);

  // Embroidered crimson & gold festive saddle blanket!
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.64), m.redLacquer);
  blanket.position.set(0, 0.16, 0.02);
  const blanketTrim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.68), m.gold);
  blanketTrim.position.set(0, -0.04, 0.02);
  deer.add(blanket, blanketTrim);

  // Brass harness collar + glowing golden jingle bells
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 16), m.redLacquer);
  collar.position.set(0, 0.08, -0.34);
  collar.rotation.x = 0.28;
  deer.add(collar);

  [-0.24, 0, 0.24].forEach((bx) => {
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffe680,
        emissive: 0xffaa18,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.88
      })
    );
    bell.position.set(bx, -0.24 + Math.abs(bx) * 0.4, -0.4);
    deer.add(bell);
  });

  // Tapered graceful neck + sculpted head & muzzle
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 0.66, 10), furMat);
  neck.position.set(0, 0.38, -0.5);
  neck.rotation.x = 0.36;
  neck.castShadow = true;
  deer.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), furMat);
  cranium.scale.set(0.92, 0.9, 1.15);
  cranium.position.set(0, 0.68, -0.68);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.34), furMat);
  muzzle.position.set(0, 0.62, -0.88);
  deer.add(cranium, muzzle);

  const noseMat = isRudolph
    ? new THREE.MeshStandardMaterial({
        color: 0xff4054,
        emissive: 0xff1e34,
        emissiveIntensity: 3.8,
        roughness: 0.14
      })
    : new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.5 });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(isRudolph ? 0.12 : 0.07, 12, 12), noseMat);
  nose.position.set(0, 0.64, -1.07);
  deer.add(nose);

  let noseLight = null;
  if (isRudolph) {
    noseLight = new THREE.PointLight(0xff3048, 5.0, 15);
    noseLight.position.set(0, 0.66, -1.24);
    deer.add(noseLight);

    const noseHalo = createGlowSprite('warm', 1.45, 0.78);
    noseHalo.material.color.setHex(0xff3a4d);
    noseHalo.position.set(0, 0.64, -1.12);
    deer.add(noseHalo);
  }

  // Ears & stately curved multi-tine antlers
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6), furMat);
    ear.position.set(side * 0.22, 0.82, -0.6);
    ear.rotation.z = -side * 0.62;
    deer.add(ear);

    const ant = new THREE.Group();
    ant.position.set(side * 0.11, 0.84, -0.64);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.62, 6), antlerMat);
    stem.position.set(side * 0.16, 0.26, 0.02);
    stem.rotation.z = -side * 0.52;
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.3, 6), antlerMat);
    t1.position.set(side * 0.22, 0.36, -0.09);
    t1.rotation.x = 0.52;
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.26, 6), antlerMat);
    t2.position.set(side * 0.3, 0.48, 0.05);
    t2.rotation.z = -side * 0.25;
    ant.add(stem, t1, t2);
    deer.add(ant);
  });

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 8), chestMat);
  tail.position.set(0, 0.2, 0.6);
  tail.rotation.x = 0.8;
  deer.add(tail);

  const legs = [];
  const legPos = [
    [-0.2, -0.22, -0.38, 0],
    [0.2, -0.22, -0.38, 0.45],
    [-0.2, -0.22, 0.38, Math.PI],
    [0.2, -0.22, 0.38, Math.PI + 0.45]
  ];
  legPos.forEach(([lx, ly, lz, phase]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.046, 0.58, 8), furMat);
    upper.position.y = -0.27;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.068, 0.11, 8), m.ironDark);
    hoof.position.y = -0.56;
    upper.userData.noMerge = true;
    hoof.userData.noMerge = true;
    pivot.add(upper, hoof);
    deer.add(pivot);
    legs.push({ pivot, phase });
  });

  mergeGroupByMaterial(deer);
  return { group: deer, legs, noseMat, noseLight };
}

export function createSleighRig() {
  const m = getMats();
  const root = new THREE.Group();
  const sleighGroup = new THREE.Group();
  root.add(sleighGroup);

  // Sculpted Victorian-Nordic S-Curved Sleigh Side Panels!
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-1.42, 0.08);
  sideShape.quadraticCurveTo(-1.66, 0.72, -1.16, 1.15);
  sideShape.quadraticCurveTo(-0.78, 1.02, -0.46, 0.86);
  sideShape.quadraticCurveTo(0.15, 0.64, 0.86, 0.92);
  sideShape.quadraticCurveTo(1.42, 1.24, 1.56, 1.58);
  sideShape.lineTo(1.36, 0.12);
  sideShape.closePath();

  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.045,
    bevelSegments: 3
  });

  [-0.98, 0.83].forEach((sx) => {
    const panel = new THREE.Mesh(sideGeo, m.redLacquer);
    panel.rotation.y = -Math.PI / 2;
    panel.position.set(sx + 0.15, 0.04, 0);
    panel.castShadow = true;
    sleighGroup.add(panel);
  });

  // Floorboard, emerald velvet seat cushion, curved prow & royal backrest with gold crest
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.28, 2.75), m.redLacquer);
  floor.position.set(0, 0.18, 0);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.24, 1.05), m.emeraldVelvet);
  cushion.position.set(0, 0.42, -0.2);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.98, 0.24), m.redLacquer);
  backrest.position.set(0, 0.96, 1.28);
  backrest.rotation.x = 0.24;
  backrest.castShadow = true;
  const goldCrest = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.15, 0.3), m.gold);
  goldCrest.position.set(0, 1.44, 1.38);
  const rearStar = createStarMesh(0.28);
  rearStar.position.set(0, 0.98, 1.44);
  const prow = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.6, 0.22), m.redLacquer);
  prow.position.set(0, 0.58, -1.28);
  prow.rotation.x = -0.38;
  sleighGroup.add(floor, cushion, backrest, goldCrest, rearStar, prow);

  // Ornate Gilded Scrollwork Runners + Brass Carriage Tail Lanterns + Subtle Thruster Strips!
  const runnerThrusterMats = [];
  [-0.99, 0.99].forEach((sideX) => {
    const trimRail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 2.86), m.gold);
    trimRail.position.set(sideX, 0.86, 0.02);
    sleighGroup.add(trimRail);

    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 3.68), m.gold);
    runner.position.set(sideX * 0.92, -0.22, -0.06);
    sleighGroup.add(runner);

    const frontCurl = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.065, 8, 18, Math.PI * 1.25), m.gold);
    frontCurl.position.set(sideX * 0.92, 0.16, -1.9);
    frontCurl.rotation.y = Math.PI / 2;
    frontCurl.rotation.z = -0.4;
    sleighGroup.add(frontCurl);

    [-0.9, 0.0, 0.9].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.54, 8), m.gold);
      strut.position.set(sideX * 0.92, 0.06, sz);
      sleighGroup.add(strut);
    });

    const thrusterMat = new THREE.MeshStandardMaterial({
      color: 0xffe484,
      emissive: 0xffb833,
      emissiveIntensity: 0.9,
      roughness: 0.2
    });
    const thruster = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.72), thrusterMat);
    thruster.position.set(sideX * 0.92, -0.2, 1.54);
    sleighGroup.add(thruster);
    runnerThrusterMats.push(thrusterMat);

    // Ornate caged brass carriage tail lanterns!
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8), m.gold);
    post.position.set(sideX * 1.04, 1.26, 1.32);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 6), m.ironDark);
    lanternCap.position.set(sideX * 1.04, 1.62, 1.32);
    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.24, 6), m.warmLantern);
    lanternGlass.position.set(sideX * 1.04, 1.46, 1.32);
    const lanternHalo = createGlowSprite('warm', 1.65, 0.65);
    lanternHalo.position.set(sideX * 1.04, 1.46, 1.32);
    sleighGroup.add(post, lanternCap, lanternGlass, lanternHalo);
  });

  // Bow brass headlamp + warm sleigh light illuminating snow & reindeer
  const bowBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), m.warmLantern);
  bowBulb.position.set(0, 0.98, -1.5);
  const bowHalo = createGlowSprite('warm', 2.2, 0.72);
  bowHalo.position.set(0, 0.98, -1.5);
  sleighGroup.add(bowBulb, bowHalo);

  const sleighLight = new THREE.PointLight(0xffbd59, 6.2, 26);
  sleighLight.position.set(0, 1.8, -0.6);
  sleighGroup.add(sleighLight);

  // Overflowing stitched gift sack + varied presents + giant striped candy cane!
  const sack = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.66, 1),
    new THREE.MeshStandardMaterial({ color: 0x9e5c2f, roughness: 0.9 })
  );
  sack.scale.set(0.98, 0.76, 0.84);
  sack.position.set(-0.28, 0.96, 0.68);
  sack.castShadow = true;
  sleighGroup.add(sack);

  for (let i = 0; i < 5; i++) {
    const miniGift = createGiftMesh(i, false);
    miniGift.scale.setScalar(0.38 + (i % 2) * 0.08);
    miniGift.position.set(-0.52 + i * 0.25, 1.32 + (i % 2) * 0.14, 0.48 + (i % 3) * 0.18);
    miniGift.rotation.set(0.18 * i, 0.72 * i, 0.14 * i);
    sleighGroup.add(miniGift);
  }

  // Sculpted Santa Claus with flowing 6-segment knit scarf!
  const santa = new THREE.Group();
  santa.position.set(0.18, 0.76, -0.2);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xcf1b32, roughness: 0.56 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd0aa, roughness: 0.65 });

  const santaBody = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.56, 0.98, 14), coatMat);
  santaBody.position.y = 0.46;
  santaBody.castShadow = true;
  const furHem = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.09, 8, 16), m.snowSoft);
  furHem.rotation.x = Math.PI / 2;
  furHem.position.y = 0.02;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.15, 14), m.ironDark);
  belt.position.y = 0.34;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.1), m.gold);
  buckle.position.set(0, 0.34, -0.46);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.1, 8, 16), m.snowSoft);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.94;
  santa.add(santaBody, furHem, belt, buckle, collar);

  // Flowing 6-segment knit scarf
  const scarfSegments = [];
  const scarfMatA = m.emeraldVelvet;
  const scarfMatB = m.gold;
  let parentNode = santa;
  for (let s = 0; s < 5; s++) {
    const segPivot = new THREE.Group();
    if (s === 0) segPivot.position.set(-0.24, 0.92, 0.25);
    else segPivot.position.set(0, -0.02, 0.22);
    const segMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.055, 0.24),
      s % 2 === 0 ? scarfMatA : scarfMatB
    );
    segMesh.position.z = 0.11;
    segPivot.add(segMesh);
    parentNode.add(segPivot);
    scarfSegments.push(segPivot);
    parentNode = segPivot;
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 14), skinMat);
  head.position.y = 1.2;
  head.castShadow = true;
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.48, 12), m.snowSoft);
  beard.position.set(0, 0.98, -0.18);
  beard.rotation.x = Math.PI + 0.25;
  santa.add(head, beard);

  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.09, 8, 16), m.snowSoft);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 1.4;
  const hatPivot = new THREE.Group();
  hatPivot.position.set(0, 1.42, 0);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 12), coatMat);
  hatCone.position.set(0.08, 0.28, 0.16);
  hatCone.rotation.z = -0.35;
  hatCone.rotation.x = -0.44;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), m.snowSoft);
  pom.position.set(0.27, 0.52, 0.38);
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
  const glove = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), m.ironDark);
  glove.position.set(0, 0.48, -0.25);
  throwArmPivot.add(rightArm, glove);
  santa.add(throwArmPivot);

  sleighGroup.add(santa);
  // Batch all static hull/runner/gift meshes inside sleighGroup (leave animated santa untouched!)
  santa.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  mergeGroupByMaterial(sleighGroup);

  // 4-Reindeer Harness Team (Rudolph front-left!)
  const rudolph = createReindeer(true);
  rudolph.group.position.set(-1.14, 0.5, -6.75);
  const dasher = createReindeer(false);
  dasher.group.position.set(1.14, 0.5, -6.55);
  const prancer = createReindeer(false);
  prancer.group.position.set(-1.06, 0.34, -4.05);
  const vixen = createReindeer(false);
  vixen.group.position.set(1.06, 0.34, -3.85);
  root.add(rudolph.group, dasher.group, prancer.group, vixen.group);

  const reinMat = new THREE.MeshBasicMaterial({ color: 0xffe282 });
  [-1.1, 1.1].forEach((rx) => {
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 5.6, 6), reinMat);
    rein.rotation.x = Math.PI / 2;
    rein.position.set(rx * 0.88, 0.56, -4.05);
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
// 5. Patterned Wrapped Present Projectile
// ---------------------------------------------------------------------------
export function createGiftMesh(paletteIdx = 0, isFever = false) {
  const m = getMats();
  const group = new THREE.Group();

  const boxMat = isFever
    ? new THREE.MeshStandardMaterial({
        color: 0xffe066,
        emissive: 0xff8a24,
        emissiveIntensity: 1.5,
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

  mergeGroupByMaterial(group);
  return group;
}

// ---------------------------------------------------------------------------
// 6. Cheering Yard Snowman
// ---------------------------------------------------------------------------
export function createSnowman(scale = 1) {
  const m = getMats();
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 12), m.snowSoft);
  b1.position.y = 0.48;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), m.snowSoft);
  b2.position.y = 1.15;
  b2.castShadow = true;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 12), m.snowSoft);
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

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 12), m.ironDark);
  brim.position.y = 1.88;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.245, 0.07, 12), m.redLacquer);
  band.position.y = 1.94;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.34, 12), m.ironDark);
  top.position.y = 2.08;
  group.add(brim, band, top);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 1.22, 0);
  const leftTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.56, 6), m.woodOak);
  leftTwig.position.set(-0.22, 0.14, 0);
  leftTwig.rotation.z = 1.05;
  leftArmPivot.add(leftTwig);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 1.22, 0);
  const rightTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.56, 6), m.woodOak);
  rightTwig.position.set(0.22, 0.14, 0);
  rightTwig.rotation.z = -1.05;
  rightArmPivot.add(rightTwig);

  group.add(leftArmPivot, rightArmPivot);

  return { group, leftArmPivot, rightArmPivot };
}

// ---------------------------------------------------------------------------
// 7. True European Alpine Gabled Architecture (ZERO Pyramid Roofs!)
//    Includes: Pitched A-Frame Gable Roof, Overhanging Snow Eaves, Dormers,
//    Illustrated Warm Hearth Windows, Covered Timber Porch, VIP Clocktower & Yard Fence!
// ---------------------------------------------------------------------------
function createPitchedGableRoof(width, depth, roofHeight, roofMat, snowMat, trimMat) {
  const roofGroup = new THREE.Group();
  const overhangX = 0.65;
  const overhangZ = 0.62;
  const halfW = width * 0.5 + overhangX;
  const totalD = depth + overhangZ * 2;

  // Triangular gable wall fill under the pitched roof
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-width * 0.5, 0);
  gableShape.lineTo(width * 0.5, 0);
  gableShape.lineTo(0, roofHeight - 0.15);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth, bevelEnabled: false });
  gableGeo.translate(0, 0, -depth * 0.5);
  const gableMesh = new THREE.Mesh(gableGeo, trimMat);
  gableMesh.castShadow = true;
  roofGroup.add(gableMesh);

  // Two angled shingled roof slabs + thick sculpted snow blankets!
  const slopeLen = Math.hypot(halfW, roofHeight);
  const slopeAngle = Math.atan2(roofHeight, halfW);

  [-1, 1].forEach((side) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.18, 0.24, totalD), roofMat);
    slab.position.set(side * (halfW * 0.5), roofHeight * 0.5, 0);
    slab.rotation.z = -side * slopeAngle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    roofGroup.add(slab);

    // Thick cozy overhanging snowdrift sitting naturally atop the roof shingles
    const snowSlab = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen + 0.34, 0.3, totalD + 0.14),
      snowMat
    );
    snowSlab.position.set(side * (halfW * 0.5), roofHeight * 0.5 + 0.22, 0);
    snowSlab.rotation.z = -side * slopeAngle;
    snowSlab.receiveShadow = true;
    roofGroup.add(snowSlab);

    // Exposed oak bargeboard fascia beams at front & back gables
    [-totalD * 0.5 + 0.08, totalD * 0.5 - 0.08].forEach((bz) => {
      const barge = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.25, 0.26, 0.18), trimMat);
      barge.position.set(side * (halfW * 0.5), roofHeight * 0.5 - 0.08, bz);
      barge.rotation.z = -side * slopeAngle;
      roofGroup.add(barge);
    });
  });

  // Heavy snowy ridge cap beam running along peak
  const ridgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, totalD + 0.2, 8), snowMat);
  ridgeCap.rotation.x = Math.PI / 2;
  ridgeCap.position.y = roofHeight + 0.16;
  roofGroup.add(ridgeCap);

  return roofGroup;
}

export function createCottage({
  id,
  type = 'standard',
  x = 0,
  z = 0,
  rotY = 0,
  paletteIdx = 0
}) {
  const m = getMats();
  const tex = getTexturePack();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const isVip = type === 'vip';
  const isGremlin = type === 'gremlin';

  const w = isVip ? 6.0 : 5.1;
  const h = isVip ? 4.8 : 3.7;
  const d = isVip ? 5.4 : 4.7;
  const roofH = isVip ? 3.5 : 2.85;

  const wallMat = isVip ? m.vipWall : m.walls[paletteIdx % m.walls.length];
  const roofMat = isVip ? m.vipRoof : m.roofs[paletteIdx % m.roofs.length];
  const trimMat = isVip ? m.gold : m.woodOak;

  // 1. Stone Cellar Foundation with Snow Trim Ledge
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.72, d + 0.44), m.stone);
  base.position.y = 0.36;
  base.receiveShadow = true;
  bodyGroup.add(base);

  // 2. Normal-Mapped Timber / Log Main Walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  walls.position.y = 0.72 + h * 0.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  bodyGroup.add(walls);

  // Sculpted corner pilasters & horizontal timber cornice
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, h + 0.12, 0.28), trimMat);
    beam.position.set(sx * (w * 0.5), 0.72 + h * 0.5, sz * (d * 0.5));
    bodyGroup.add(beam);
  });

  // 3. True Pitched A-Frame Gable Roof with Overhanging Snow Eaves!
  const roofY = 0.72 + h;
  const gableRoof = createPitchedGableRoof(w, d, roofH, roofMat, m.snow, wallMat);
  gableRoof.position.y = roofY;
  bodyGroup.add(gableRoof);

  // 4. VIP Clocktower Illuminated Golden Clockface & Finial Spire!
  if (isVip) {
    const clockRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.12, 8, 22), m.gold);
    clockRing.position.set(0, roofY + 1.38, d * 0.5 + 0.08);
    const clockDisc = new THREE.Mesh(new THREE.CircleGeometry(0.84, 24), m.clockface);
    clockDisc.position.set(0, roofY + 1.38, d * 0.5 + 0.1);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.5, 8), m.gold);
    spire.position.set(0, roofY + roofH + 0.9, d * 0.5);
    const spireBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), m.warmLantern);
    spireBall.position.set(0, roofY + roofH + 1.65, d * 0.5);
    bodyGroup.add(clockRing, clockDisc, spire, spireBall);
  } else if (paletteIdx % 2 === 0) {
    // Charming rooftop Dormer Window poking out of the side snow roof!
    const dormer = new THREE.Group();
    dormer.position.set(-w * 0.25, roofY + 1.05, 0.2);
    const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 1.4), wallMat);
    const dRoof = createPitchedGableRoof(1.35, 1.45, 0.75, roofMat, m.snowSoft, m.woodOak);
    dRoof.position.y = 0.6;
    dRoof.rotation.y = Math.PI / 2;
    dormer.add(dBox, dRoof);
    bodyGroup.add(dormer);
  }

  // 5. Covered Front Timber Porch + Hanging Porch Lantern + Holly Wreath!
  const porchGroup = new THREE.Group();
  porchGroup.position.set(0, 0, d * 0.5);
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.34, 1.25), m.stone);
  porchDeck.position.set(0, 0.17, 0.62);
  const porchAwning = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.16, 1.45), roofMat);
  porchAwning.position.set(0, 2.52, 0.68);
  porchAwning.rotation.x = 0.24;
  const porchSnow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.48), m.snowSoft);
  porchSnow.position.set(0, 2.66, 0.66);
  porchSnow.rotation.x = 0.24;
  [-1.02, 1.02].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 2.25, 8), m.woodOak);
    col.position.set(px, 1.4, 1.12);
    porchGroup.add(col);
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.0, 0.18), m.woodOak);
  door.position.set(0, 1.34, 0.04);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.1, 8, 14), m.emeraldVelvet);
  wreath.position.set(0, 1.72, 0.18);
  const wreathBow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), m.redLacquer);
  wreathBow.position.set(0, 1.44, 0.21);

  // Glowing warm brass porch lantern
  const pBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), m.warmLantern);
  pBulb.position.set(0.75, 2.22, 0.96);
  const pHalo = createGlowSprite('warm', 2.4, 0.62);
  pHalo.position.copy(pBulb.position);
  porchGroup.add(porchDeck, porchAwning, porchSnow, door, wreath, wreathBow, pBulb, pHalo);
  bodyGroup.add(porchGroup);

  // 6. Illustrated Recessed Multi-Pane Windows (switch from moonlit frost -> warm cozy hearth + indoor Christmas tree!)
  const windowMat = new THREE.MeshStandardMaterial({
    map: tex.windows.sleeping,
    emissive: 0x204075,
    emissiveMap: tex.windows.sleeping,
    emissiveIntensity: 0.45,
    roughness: 0.2
  });

  const addWindow = (wx, wy, wz, ry = 0, scale = 1.0) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(wx, wy, wz);
    winGroup.rotation.y = ry;
    winGroup.scale.setScalar(scale);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.32, 0.16), trimMat);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.06), windowMat);
    pane.position.z = 0.09;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.075, 0.06), trimMat);
    crossH.position.z = 0.1;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.1, 0.06), trimMat);
    crossV.position.z = 0.1;
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.34), m.snowSoft);
    sill.position.set(0, -0.68, 0.1);
    // Cute painted wooden shutters flanking window!
    [-0.76, 0.76].forEach((sx) => {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.24, 0.08), m.redLacquer);
      shutter.position.set(sx, 0, 0.06);
      winGroup.add(shutter);
    });
    winGroup.add(frame, pane, crossH, crossV, sill);
    bodyGroup.add(winGroup);
  };

  addWindow(-w * 0.32, 2.35, d * 0.5 + 0.04, 0, 0.92);
  addWindow(w * 0.32, 2.35, d * 0.5 + 0.04, 0, 0.92);
  addWindow(w * 0.5 + 0.04, 2.35, 0.25, Math.PI / 2, 0.96);
  addWindow(-w * 0.5 - 0.04, 2.35, 0.25, -Math.PI / 2, 0.96);
  addWindow(0, 2.35, -d * 0.5 - 0.04, Math.PI, 1.0);
  if (isVip) {
    addWindow(-w * 0.28, 4.15, d * 0.5 + 0.04, 0, 0.82);
    addWindow(w * 0.28, 4.15, d * 0.5 + 0.04, 0, 0.82);
  }

  // 7. Delicate Crystalline Icicles & Shared-Material Twinkling HDR Eave Fairy Lights!
  const fairyLitGroup = new THREE.Group();
  fairyLitGroup.visible = false;
  if (!m.fairyBulbs) {
    const bulbColors = [0xff4d5e, 0xffdc66, 0x3ef0a0, 0x62ceff];
    m.fairyBulbs = bulbColors.map(
      (col) =>
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 2.6,
          roughness: 0.2
        })
    );
  }
  const fairyLights = m.fairyBulbs.map((mat, i) => ({ mat, phase: i * 1.3 }));

  for (let i = 0; i < 5; i++) {
    const t = -0.44 + (i / 4) * 0.88;
    const bMat = m.fairyBulbs[i % m.fairyBulbs.length];
    const bulbL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bMat);
    bulbL.position.set(-w * 0.5 - 0.55, roofY - 0.1, t * d);
    const bulbR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bMat);
    bulbR.position.set(w * 0.5 + 0.55, roofY - 0.1, t * d);
    fairyLitGroup.add(bulbL, bulbR);

    const icL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.45, 5), m.iceCrystal);
    icL.rotation.x = Math.PI;
    icL.position.set(-w * 0.5 - 0.56, roofY - 0.34, t * d + 0.22);
    const icR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.45, 5), m.iceCrystal);
    icR.rotation.x = Math.PI;
    icR.position.set(w * 0.5 + 0.56, roofY - 0.34, t * d - 0.22);
    bodyGroup.add(icL, icR);
  }
  mergeGroupByMaterial(fairyLitGroup);
  fairyLitGroup.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  bodyGroup.add(fairyLitGroup);

  // Warm porch glow halo (intensifies richly on delivery!)
  const porchGlow = createGlowSprite('warm', 7.5, 0.14);
  porchGlow.position.set(0, 2.4, d * 0.5 + 1.35);
  bodyGroup.add(porchGlow);

  // 8. Full-Height Stepped Exterior Brick Chimney rising through the Snowy Roof!
  const chimX = w * 0.28;
  const chimZ = -d * 0.14;
  const chimTopY = roofY + roofH + (isVip ? 1.45 : 1.05);
  const chimW = isVip ? 1.65 : 1.52;

  const chimneyShaft = new THREE.Mesh(
    new THREE.BoxGeometry(chimW, chimTopY, chimW),
    isVip ? m.vipBrick : m.chimneyBrick
  );
  chimneyShaft.position.set(chimX, chimTopY * 0.5, chimZ);
  chimneyShaft.castShadow = true;
  bodyGroup.add(chimneyShaft);

  // Stepped brick corbel crown + snowy collar
  const crown = new THREE.Mesh(
    new THREE.BoxGeometry(chimW + 0.42, 0.34, chimW + 0.42),
    isVip ? m.gold : m.snowSoft
  );
  crown.position.set(chimX, chimTopY + 0.12, chimZ);
  const flueHole = new THREE.Mesh(
    new THREE.BoxGeometry(chimW * 0.72, 0.18, chimW * 0.72),
    new THREE.MeshBasicMaterial({ color: 0x0a0912 })
  );
  flueHole.position.set(chimX, chimTopY + 0.24, chimZ);
  bodyGroup.add(crown, flueHole);

  const chimneyTopLocal = new THREE.Vector3(chimX, chimTopY + 0.34, chimZ);

  // 9. Sneaky Hinged Lid + Grump-Elf for 'gremlin' chimneys
  let lidPivot = null;
  let gremlinHead = null;
  if (isGremlin) {
    lidPivot = new THREE.Group();
    lidPivot.position.set(chimX - chimW * 0.62, chimTopY + 0.28, chimZ);

    const lidPanel = new THREE.Mesh(new THREE.BoxGeometry(chimW + 0.42, 0.22, chimW + 0.42), m.redLacquer);
    lidPanel.position.set((chimW + 0.42) * 0.45, 0.08, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(chimW + 0.44, 0.24, 0.36), m.snowSoft);
    stripe.position.set((chimW + 0.44) * 0.45, 0.08, 0);
    lidPivot.add(lidPanel, stripe);
    bodyGroup.add(lidPivot);

    gremlinHead = new THREE.Group();
    gremlinHead.position.set(chimX, chimTopY + 0.5, chimZ);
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

  // 10. Crisp Luminous Target Beacon above Chimney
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
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.36, 32), ringMat);
  targetRing.rotation.x = -Math.PI / 2;
  beaconGroup.add(targetRing);

  const pillarMat = new THREE.MeshBasicMaterial({
    color: isVip ? 0xffe27a : 0x8ce8ff,
    transparent: true,
    opacity: isVip ? 0.3 : 0.18,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.98, isVip ? 4.8 : 3.4, 16, 1, true),
    pillarMat
  );
  pillar.position.y = isVip ? 2.4 : 1.7;
  beaconGroup.add(pillar);

  let floatingIcon;
  if (isVip) {
    floatingIcon = createStarMesh(0.78);
    floatingIcon.position.y = 2.8;
    const vipGlow = createGlowSprite('warm', 3.4, 0.62);
    vipGlow.position.y = 2.8;
    beaconGroup.add(vipGlow);
  } else {
    floatingIcon = createGiftMesh(paletteIdx, false);
    floatingIcon.scale.setScalar(0.64);
    floatingIcon.position.y = 2.25;
  }
  beaconGroup.add(floatingIcon);
  bodyGroup.add(beaconGroup);

  // 11. Merged Cozy Yard Fence + Cheering Yard Snowman (hidden until delivered!)
  const yardFence = new THREE.Group();
  [-1, 1].forEach((side) => {
    const postA = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.16), m.woodOak);
    postA.position.set(side * (w * 0.54), 0.42, d * 0.5 + 1.45);
    const postB = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.16), m.woodOak);
    postB.position.set(side * (w * 0.25), 0.42, d * 0.5 + 1.45);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.12, 0.08), m.woodOak);
    rail.position.set(side * (w * 0.4), 0.62, d * 0.5 + 1.45);
    const snowRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 0.1, 0.14), m.snowSoft);
    snowRail.position.set(side * (w * 0.4), 0.72, d * 0.5 + 1.45);
    yardFence.add(postA, postB, rail, snowRail);
  });
  mergeGroupByMaterial(yardFence);
  group.add(yardFence);

  const snowman = createSnowman(0.8);
  snowman.leftArmPivot.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  snowman.rightArmPivot.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  mergeGroupByMaterial(snowman.group);
  snowman.group.position.set(-w * 0.56, -0.3, d * 0.66);
  snowman.group.scale.setScalar(0.01);
  snowman.group.visible = false;
  group.add(snowman.group);

  const smokePuffs = [];
  if (!m.smokePuffMat) {
    m.smokePuffMat = new THREE.MeshBasicMaterial({ color: 0xe6f0ff, transparent: true, opacity: 0.3 });
    m.smokePuffGeo = new THREE.SphereGeometry(0.36, 6, 6);
  }
  for (let i = 0; i < 2; i++) {
    const puff = new THREE.Mesh(m.smokePuffGeo, m.smokePuffMat);
    puff.position.copy(chimneyTopLocal);
    group.add(puff);
    smokePuffs.push({ mesh: puff, phase: i * 0.5 });
  }

  // Merge floating icon inside beaconGroup, then merge static cottage architecture!
  mergeGroupByMaterial(floatingIcon);
  beaconGroup.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  if (lidPivot) lidPivot.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  if (gremlinHead) gremlinHead.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  mergeGroupByMaterial(bodyGroup);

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
    fairyLitGroup,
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
    hitRadius: isVip ? 2.35 : 2.4
  };
}

// ---------------------------------------------------------------------------
// 8. Five-Pointed Blooming Golden Star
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
    emissiveIntensity: 2.0,
    roughness: 0.18,
    metalness: 0.8
  });
  return new THREE.Mesh(geo, mat);
}

// ---------------------------------------------------------------------------
// 9. Ornate Overhead Garland Archway + Volumetric Warm Lantern Cones!
// ---------------------------------------------------------------------------
export function createGarlandArchway(spanWidth = 12.0, archHeight = 10.8) {
  const m = getMats();
  const group = new THREE.Group();

  [-1, 1].forEach((side) => {
    const px = side * (spanWidth * 0.5);
    const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 1.15), m.stone);
    stonePlinth.position.set(px, 0.675, 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, archHeight - 0.8, 8), m.woodOak);
    post.position.set(px, archHeight * 0.5 + 0.4, 0);
    post.castShadow = true;

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.68, 8), m.snowSoft);
    cap.position.set(px, archHeight + 0.34, 0);

    // Ornate wrought-iron bracket + hanging amber lantern + soft volumetric light cone!
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 0.14), m.ironDark);
    bracket.position.set(px - side * 0.58, archHeight * 0.65, 0);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.24, 6), m.ironDark);
    lampCap.position.set(px - side * 0.96, archHeight * 0.65 - 0.06, 0);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 6), m.warmLantern);
    lamp.position.set(px - side * 0.96, archHeight * 0.65 - 0.36, 0);
    const glow = createGlowSprite('warm', 3.8, 0.72);
    glow.position.copy(lamp.position);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6.2, 12, 1, true), m.volumetricCone);
    cone.position.set(px - side * 0.96, archHeight * 0.65 - 3.4, 0);

    group.add(stonePlinth, post, cap, bracket, lampCap, lamp, glow, cone);
  });

  // Overhead draped pine garland catenary with blooming warm amber & festive bulbs
  const pts = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = THREE.MathUtils.lerp(-spanWidth * 0.5, spanWidth * 0.5, u);
    const sag = Math.sin(u * Math.PI) * 1.75;
    pts.push(new THREE.Vector3(x, archHeight - 0.45 - sag, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const garland = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.26, 7, false), m.emeraldVelvet);
  group.add(garland);

  const bulbPalette = [0xffe066, 0xff5263, 0x45f5a5, 0xffe066];
  for (let i = 1; i < segs; i++) {
    const p = pts[i];
    const col = bulbPalette[i % bulbPalette.length];
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 2.8,
        roughness: 0.2
      })
    );
    bulb.position.set(p.x, p.y - 0.24, 0);
    group.add(bulb);
  }

  const centerP = pts[Math.floor(segs / 2)];
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.24, 8, 18), m.emeraldVelvet);
  wreath.position.set(centerP.x, centerP.y - 0.56, 0);
  const starCenter = createStarMesh(0.5);
  starCenter.position.set(centerP.x, centerP.y - 0.56, 0.14);
  const centerGlow = createGlowSprite('warm', 3.8, 0.56);
  centerGlow.position.set(centerP.x, centerP.y - 0.56, 0);
  group.add(wreath, starCenter, centerGlow);

  return group;
}

// ---------------------------------------------------------------------------
// 10. Roadside Snow-Capped Wooden Balustrade & Cozy Christmas Market Stall
// ---------------------------------------------------------------------------
export function createRoadFenceSegment(len = 6.2) {
  const m = getMats();
  const g = new THREE.Group();
  [-len * 0.46, 0, len * 0.46].forEach((z) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 0.22), m.woodOak);
    post.position.set(0, 0.52, z);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.28), m.snowSoft);
    cap.position.set(0, 1.08, z);
    g.add(post, cap);
  });
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, len), m.woodOak);
  railTop.position.set(0, 0.82, 0);
  const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, len), m.woodOak);
  railBot.position.set(0, 0.42, 0);
  const snowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, len), m.snowSoft);
  snowStrip.position.set(0, 0.92, 0);
  g.add(railTop, railBot, snowStrip);
  return g;
}

export function createMarketStall(paletteIdx = 0) {
  const m = getMats();
  const g = new THREE.Group();

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.15, 1.7), m.walls[0]);
  counter.position.y = 0.58;
  counter.castShadow = true;
  g.add(counter);

  [-1.5, 1.5].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 6), m.woodOak);
    post.position.set(px, 1.35, 0);
    g.add(post);
  });

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.24, 2.2),
    paletteIdx % 2 === 0 ? m.redLacquer : m.emeraldVelvet
  );
  awning.position.set(0, 2.62, 0.06);
  awning.rotation.x = 0.18;
  const snowTop = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.16, 2.1), m.snowSoft);
  snowTop.position.set(0, 2.76, 0.02);
  snowTop.rotation.x = 0.18;
  g.add(awning, snowTop);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), m.warmLantern);
  bulb.position.set(0, 2.3, 0.46);
  const halo = createGlowSprite('warm', 3.2, 0.68);
  halo.position.copy(bulb.position);
  g.add(bulb, halo);

  for (let i = 0; i < 3; i++) {
    const mini = createGiftMesh(paletteIdx + i, false);
    mini.scale.setScalar(0.42);
    mini.position.set(-0.95 + i * 0.95, 1.32, 0.1);
    mini.rotation.y = i * 0.5;
    g.add(mini);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 11. Floating Golden Jingle Bell Balloon (Chain-Reaction Bonus Target!)
// ---------------------------------------------------------------------------
export function createFloatingBell(id, x, y, z) {
  const m = getMats();
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const balloon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 18, 14), m.redLacquer);
  balloon.scale.set(1, 1.15, 1);
  balloon.position.y = 2.05;
  const stripeRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.18, 8, 22), m.snowSoft);
  stripeRing.rotation.x = Math.PI / 2;
  stripeRing.position.y = 2.05;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), m.gold);
  cord.position.y = 0.65;
  group.add(balloon, stripeRing, cord);

  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xffeb7a,
    emissive: 0xffad1a,
    emissiveIntensity: 1.7,
    roughness: 0.16,
    metalness: 0.9
  });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.98, 16, 14), bellMat);
  bell.position.y = -0.2;
  const bellLip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.13, 8, 20), m.gold);
  bellLip.rotation.x = Math.PI / 2;
  bellLip.position.y = -0.25;
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.12, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.92 })
  );
  aura.position.y = -0.15;
  const glow = createGlowSprite('warm', 5.0, 0.62);
  glow.position.y = -0.15;
  group.add(bell, bellLip, aura, glow);

  return {
    id,
    group,
    aura,
    basePos: new THREE.Vector3(x, y, z),
    hit: false,
    phase: Math.random() * Math.PI * 2,
    hitRadius: 2.85
  };
}

// ---------------------------------------------------------------------------
// 12. Cathedral 6-Tier Sculpted Branch-Frond Grand Christmas Tree (Finale!)
// ---------------------------------------------------------------------------
export function createGrandTree(x, z) {
  const m = getMats();
  const { boughGeo } = getSharedGeos();
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Octagonal stone dais with golden trim ring
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(9.8, 11.0, 1.25, 24), m.stone);
  dais.position.y = 0.62;
  dais.receiveShadow = true;
  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(10.0, 0.18, 8, 36), m.gold);
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = 1.24;
  const snowDais = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.7, 0.28, 24), m.snow);
  snowDais.position.y = 1.26;
  snowDais.receiveShadow = true;
  group.add(dais, goldTrim, snowDais);

  // 4 Towering Glowing Crystal Ice Obelisks ringing the plaza dais (reflected in the mirror ice!)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ox = Math.cos(a) * 10.6;
    const oz = Math.sin(a) * 10.6;
    const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.0, 5.8, 6), m.iceCrystal);
    obelisk.position.set(ox, 2.9, oz);
    const glow = createGlowSprite('cyan', 4.6, 0.65);
    glow.position.set(ox, 5.4, oz);
    group.add(obelisk, glow);
  }

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.65, 16.5, 12), m.woodOak);
  trunk.position.y = 9.0;
  trunk.castShadow = true;
  group.add(trunk);

  // 6 Lush Sculpted Branch-Frond Tiers + Full Snow-Draped Summit Crown (zero bare trunk!)
  const tiers = [];
  const ornamentColors = [0xff4d5e, 0xffdc66, 0x3ef0a5, 0x62ceff, 0xf472b6];

  for (let t = 0; t < 6; t++) {
    const tierY = 4.6 + t * 2.65;
    const radius = 6.8 - t * 0.96;
    const fronds = 13 - t;
    const frondScale = 4.2 - t * 0.52;
    const mat = t % 2 === 0 ? m.pineFrond : m.pineFrondRich;

    for (let f = 0; f < fronds; f++) {
      const ang = (f / fronds) * Math.PI * 2 + t * 0.45;
      const pivot = new THREE.Group();
      pivot.position.y = tierY + 1.45;
      pivot.rotation.y = ang;
      const blade = new THREE.Mesh(boughGeo, mat);
      blade.rotation.x = -(0.94 - t * 0.06);
      blade.scale.set(frondScale * 0.88, frondScale, frondScale);
      pivot.add(blade);
      group.add(pivot);
    }

    // Glowing golden garland ring & metallic baubles around each tier
    const tierMats = [];
    const baubleCount = 14 - t * 2;
    for (let b = 0; b < baubleCount; b++) {
      const a = (b / baubleCount) * Math.PI * 2 + t * 0.42;
      const col = ornamentColors[(b + t) % ornamentColors.length];
      const bMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.55,
        roughness: 0.16,
        metalness: 0.78
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), bMat);
      orb.position.set(Math.cos(a) * (radius * 0.88), tierY - 0.1, Math.sin(a) * (radius * 0.88));
      group.add(orb);
      tierMats.push(bMat);
    }
    tiers.push({ mats: tierMats, lit: false });
  }

  // Dense lush snowy evergreen summit spire right beneath the Golden Star!
  for (let s = 0; s < 5; s++) {
    const ang = (s / 5) * Math.PI * 2;
    const topFrond = new THREE.Mesh(boughGeo, m.pineFrondRich);
    topFrond.position.y = 18.2;
    topFrond.rotation.y = ang;
    topFrond.rotation.x = Math.PI - 0.22;
    topFrond.scale.set(1.55, 2.05, 1.55);
    group.add(topFrond);
  }

  // Monumental Blooming Golden Star Topper
  const starY = 22.0;
  const star = createStarMesh(2.4);
  star.position.y = starY;
  const starGlow = createGlowSprite('warm', 10.5, 0.8);
  starGlow.position.y = starY;
  const starRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.18, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffef85, transparent: true, opacity: 0.92 })
  );
  starRing.position.y = starY;
  group.add(star, starGlow, starRing);

  const treeLight = new THREE.PointLight(0xffcb59, 4.5, 60);
  treeLight.position.set(0, starY, 0);
  group.add(treeLight);

  for (let g = 0; g < 10; g++) {
    const ang = (g / 10) * Math.PI * 2;
    const dist = 5.0 + (g % 2) * 1.7;
    const gift = createGiftMesh(g, false);
    gift.scale.setScalar(1.35 + (g % 3) * 0.25);
    gift.position.set(Math.cos(ang) * dist, 1.95, Math.sin(ang) * dist);
    gift.rotation.y = ang + 0.4;
    group.add(gift);
  }

  // Merge all 80+ static Grand Tree boughs, obelisks, dais & stacked gifts into ~12 draw calls!
  star.userData.noMerge = true;
  starRing.userData.noMerge = true;
  mergeGroupByMaterial(group);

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
// 13. Ornate Wrought-Iron & Candy Lamppost + Volumetric Light Cone!
// ---------------------------------------------------------------------------
export function createCandyLamp() {
  const m = getMats();
  const g = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.55, 8), m.ironDark);
  base.position.y = 0.28;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 4.3, 8), m.snowSoft);
  pole.position.y = 2.4;
  g.add(base, pole);

  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.36, 8), m.redLacquer);
    stripe.position.y = 1.0 + i * 0.95;
    g.add(stripe);
  }

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.09, 8, 12, Math.PI), m.ironDark);
  hook.position.set(0.44, 4.5, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 6), m.ironDark);
  cap.position.set(0.88, 4.34, 0);
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.48, 6), m.warmLantern);
  bulb.position.set(0.88, 4.0, 0);
  const halo = createGlowSprite('warm', 3.6, 0.78);
  halo.position.set(0.88, 4.0, 0);

  // Soft downward volumetric golden light cone!
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.0, 12, 1, true), m.volumetricCone);
  cone.position.set(0.88, 2.0, 0);

  const snowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 5.8),
    new THREE.MeshBasicMaterial({
      map: getTexturePack().warmGlowSprite,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  snowGlow.rotation.x = -Math.PI / 2;
  snowGlow.position.set(0.82, 0.095, 0);

  g.add(hook, cap, bulb, halo, cone, snowGlow);
  return g;
}

// ---------------------------------------------------------------------------
// 14. Luminous Aiming Arc + Holographic Target Rune Reticle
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
