import * as THREE from '../vendor/three.module.min.js';
import { getTexturePack } from './textures.js';
import {
  mergeGroupByMaterial,
  createLoftedTube,
  createSculptedBoughTier,
  createSculptedPineArchetype,
  createSculptedBoulderGeo,
  createCurvedStorybookRoof,
  createHeroSleighRig
} from './sculpt.js';

export { mergeGroupByMaterial };

// Storybook Miniature-Diorama 3D Models (Tiny Glade × Painterly 3D × Luminous Layered Environments)
// Zero primitive cones/boxes, zero flat billboard trees, zero harsh sci-fi accents.

let MATS = null;

function getMats() {
  if (MATS) return MATS;
  const tex = getTexturePack();

  MATS = {
    sleighFiligreeTex: tex.sleighFiligree,
    saddleBlanketTex: tex.saddleBlanket,
    snow: new THREE.MeshStandardMaterial({
      color: 0xeaf0fc,
      map: tex.snow.map,
      normalMap: tex.snow.normalMap,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: tex.snow.roughnessMap,
      roughness: 0.78,
      metalness: 0.03
    }),
    snowSoft: new THREE.MeshStandardMaterial({
      color: 0xedf2fc,
      roughness: 0.80,
      metalness: 0.02
    }),
    snowVertex: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.02
    }),
    pineVertex: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02
    }),
    boulderVertex: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.04,
      flatShading: true
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xf4cc68,
      emissive: 0x5c3a08,
      emissiveIntensity: 0.24,
      roughness: 0.26,
      metalness: 0.86,
      envMapIntensity: 1.4
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xb56d45,
      roughness: 0.42,
      metalness: 0.68
    }),
    redLacquer: new THREE.MeshStandardMaterial({
      color: 0xad2232,
      roughness: 0.34,
      metalness: 0.16,
      envMapIntensity: 1.15
    }),
    emeraldVelvet: new THREE.MeshStandardMaterial({
      color: 0x1b523d,
      roughness: 0.84,
      metalness: 0.04
    }),
    woodOak: new THREE.MeshStandardMaterial({
      color: 0x45291a,
      roughness: 0.86,
      metalness: 0.03
    }),
    woodWarm: new THREE.MeshStandardMaterial({
      color: 0x6e4328,
      roughness: 0.82,
      metalness: 0.03
    }),
    ironDark: new THREE.MeshStandardMaterial({
      color: 0x1f2533,
      roughness: 0.44,
      metalness: 0.76
    }),
    stone: new THREE.MeshStandardMaterial({
      map: tex.stoneWall.map,
      normalMap: tex.stoneWall.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.88,
      metalness: 0.04
    }),
    chimneyBrick: new THREE.MeshStandardMaterial({
      map: tex.chimneyBrick.map,
      normalMap: tex.chimneyBrick.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.86
    }),
    vipBrick: new THREE.MeshStandardMaterial({
      map: tex.vipBrick.map,
      normalMap: tex.vipBrick.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.54,
      metalness: 0.24
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: 0xa6533e,
      roughness: 0.84
    }),
    walls: tex.walls.map(
      (p) =>
        new THREE.MeshStandardMaterial({
          map: p.map,
          normalMap: p.normalMap,
          normalScale: new THREE.Vector2(0.78, 0.78),
          roughness: 0.84,
          metalness: 0.03
        })
    ),
    vipWall: new THREE.MeshStandardMaterial({
      map: tex.vipWall.map,
      normalMap: tex.vipWall.normalMap,
      normalScale: new THREE.Vector2(0.78, 0.78),
      roughness: 0.76,
      metalness: 0.06
    }),
    roofs: tex.roofs.map(
      (p) =>
        new THREE.MeshStandardMaterial({
          map: p.map,
          normalMap: p.normalMap,
          normalScale: new THREE.Vector2(0.88, 0.88),
          roughness: 0.76,
          metalness: 0.06
        })
    ),
    vipRoof: new THREE.MeshStandardMaterial({
      map: tex.vipRoof.map,
      normalMap: tex.vipRoof.normalMap,
      normalScale: new THREE.Vector2(0.88, 0.88),
      roughness: 0.56,
      metalness: 0.24
    }),
    clockface: new THREE.MeshStandardMaterial({
      map: tex.clockface,
      emissive: 0xffc668,
      emissiveMap: tex.clockface,
      emissiveIntensity: 1.15,
      roughness: 0.32
    }),
    shopSignMats: tex.shopSigns.map(
      (map) =>
        new THREE.MeshStandardMaterial({
          map,
          emissive: 0x3b220d,
          emissiveIntensity: 0.35,
          roughness: 0.65
        })
    ),
    giftWraps: tex.giftWraps.map(
      (map, idx) =>
        new THREE.MeshStandardMaterial({
          map,
          emissive: [0x541018, 0x0d3d24, 0x102454, 0x613406, 0x35145a][idx % 5],
          emissiveIntensity: 0.16,
          roughness: 0.38,
          metalness: 0.14
        })
    ),
    giftRibbons: [0xf6cf66, 0xf7ecd2, 0xe4effc, 0xc92c3e, 0xfbe08c].map(
      (col) =>
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.22,
          roughness: 0.26,
          metalness: 0.62
        })
    ),
    warmLantern: new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffa638,
      emissiveIntensity: 2.05, // Warm honey candlelight — crisp halo, zero whiteout!
      roughness: 0.18
    }),
    icicle: new THREE.MeshStandardMaterial({
      color: 0xd6ecff,
      roughness: 0.16,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78
    }),
    contactAO: new THREE.MeshBasicMaterial({
      map: tex.contactAO,
      transparent: true,
      opacity: 0.62,
      depthWrite: false
    }),
    volumetricCone: new THREE.MeshBasicMaterial({
      color: 0xffc872,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  };
  return MATS;
}

export function createGlowSprite(kind = 'warm', scale = 2.2, opacity = 0.56) {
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

function createContactAO(rx, rz = rx, opacity = 1.0) {
  const m = getMats();
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    opacity === 1.0
      ? m.contactAO
      : new THREE.MeshBasicMaterial({
          map: getTexturePack().contactAO,
          transparent: true,
          opacity: 0.62 * opacity,
          depthWrite: false
        })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  return mesh;
}

// ---------------------------------------------------------------------------
// 1. Painterly Nordic Twilight Sky Dome + Soft Aurora Veil + Winter Moon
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

        // Velvety storybook twilight sky (warm rose-indigo dusk band -> deep royal midnight zenith!)
        vec3 horizon = vec3(0.055, 0.075, 0.165);
        vec3 midSky = vec3(0.018, 0.036, 0.098);
        vec3 zenith = vec3(0.006, 0.013, 0.042);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.24, h));
        col = mix(col, zenith, smoothstep(0.18, 0.72, h));

        // Subtle warm rose-gold winter dusk breath along the distant alpine horizon!
        float duskBand = exp(-pow((dir.y - 0.055) * 11.5, 2.0));
        col += vec3(0.16, 0.095, 0.13) * duskBand * 0.72;

        // Silky painterly Northern Lights ribbons (emerald-teal, pale gold & soft violet!)
        float ribbonA = sin(dir.x * 4.8 + uTime * 0.36 + sin(dir.z * 3.2 + uTime * 0.22));
        float ribbonB = cos(dir.x * 7.6 - uTime * 0.48 + dir.z * 3.8);
        float rays = pow(0.5 + 0.5 * sin(dir.x * 34.0 + ribbonA * 2.8 + uTime * 0.85), 2.4);

        float bandA = exp(-pow((dir.y - 0.23 - 0.045 * ribbonA) * 8.5, 2.0));
        float bandB = exp(-pow((dir.y - 0.34 + 0.036 * ribbonB) * 10.5, 2.0));

        vec3 aurTeal = mix(vec3(0.06, 0.68, 0.50), vec3(0.18, 0.54, 0.84), 0.5 + 0.5 * ribbonA);
        vec3 aurGold = vec3(0.78, 0.44, 0.52);
        vec3 aurCol = mix(aurTeal, aurGold, 0.22 + 0.45 * uFever);

        float aurMask = (bandA * (0.42 + 0.78 * rays) + bandB * 0.40)
                        * smoothstep(0.08, 0.18, dir.y);
        col += aurCol * aurMask * (0.58 + 0.48 * uFever);

        // Soft drifting painted twilight wisps
        float cloudWave = sin(dir.x * 9.0 + uTime * 0.04) * cos(dir.z * 7.0 - dir.x * 4.0);
        float cloudBand = exp(-pow((dir.y - 0.14 - cloudWave * 0.018) * 16.0, 2.0));
        col += vec3(0.06, 0.075, 0.12) * cloudBand * smoothstep(-0.2, 0.8, cloudWave);

        // Pinpoint twinkling winter starfield
        vec2 starUv = dir.xz / max(dir.y + 0.42, 0.22) * 46.0;
        vec2 starCell = floor(starUv);
        vec2 starFrac = fract(starUv) - 0.5;
        float sVal = hash(starCell);
        if (sVal > 0.90 && dir.y > 0.08) {
          float dStar = length(starFrac);
          float dotGlow = smoothstep(0.18, 0.014, dStar);
          float twinkle = 0.55 + 0.45 * sin(uTime * 3.4 + sVal * 95.0);
          col += vec3(1.25, 1.18, 1.02) * dotGlow * twinkle * smoothstep(0.08, 0.18, dir.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const dome = new THREE.Mesh(skyGeo, skyMat);
  const group = new THREE.Group();
  group.add(dome);

  // Luminous Painterly Winter Moon crowning the upper portrait composition!
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(12.5, 28, 28),
    new THREE.MeshBasicMaterial({ color: 0xfff4d6, fog: false })
  );
  const haloInner = new THREE.Mesh(
    new THREE.SphereGeometry(22, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffd89c,
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
      fog: false
    })
  );
  const haloOuter = new THREE.Mesh(
    new THREE.SphereGeometry(36, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0x8eaee6,
      transparent: true,
      opacity: 0.10,
      depthWrite: false,
      fog: false
    })
  );
  moonGroup.add(moonMesh, haloInner, haloOuter);
  // Framed cleanly below the top portrait HUD and right above the snowy Alpine peaks!
  moonGroup.position.set(28, 74, -310);
  group.add(moonGroup);

  return { group, uniforms: skyUniforms, moonGroup };
}

// ---------------------------------------------------------------------------
// 2. 2-Layer Smooth Painterly Alpine Mountain Panorama (ZERO Black Triangles, ZERO Cyan Sticks!)
// ---------------------------------------------------------------------------
export function createAlpineHorizon(centerZ = -135) {
  const group = new THREE.Group();

  const buildMountainRing = ({
    radiusTop,
    radiusBot,
    baseHeight,
    peakAmp,
    stretchZ,
    seed,
    baseColHex,
    midColHex,
    snowColHex,
    snowStart,
    fogEnabled
  }) => {
    const radialSegs = 112;
    const heightSegs = 12;
    const geo = new THREE.CylinderGeometry(radiusTop, radiusBot, 1, radialSegs, heightSegs, true);
    const pos = geo.attributes.position;
    const colors = [];

    const cBase = new THREE.Color(baseColHex);
    const cMid = new THREE.Color(midColHex);
    const cSnow = new THREE.Color(snowColHex);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const u = vy + 0.5;
      const ang = Math.atan2(vz, vx);

      // Graceful organic alpine ridgeline (smooth multi-octave mountain silhouettes!)
      const w1 = 0.5 + 0.5 * Math.sin(ang * 4.0 + seed);
      const w2 = 1.0 - Math.abs(Math.sin(ang * 7.0 - seed * 1.4));
      const w3 = 0.5 + 0.5 * Math.cos(ang * 13.0 + seed * 2.1);
      const w4 = 0.5 + 0.5 * Math.sin(ang * 23.0 - seed * 0.7);
      const summitH = baseHeight + peakAmp * (w1 * 0.42 + w2 * 0.36 + w3 * 0.15 + w4 * 0.07);

      // Soft sculpted mountain spur ribs flowing down toward the valley floor
      const spur = 1.0 + Math.sin(ang * 11.0 + u * 3.2 + seed) * 0.045 * (1.0 - u * 0.35);
      pos.setXYZ(i, vx * spur, -8 + u * summitH, vz * spur * stretchZ);

      // Crisp moonlit snowfields draping upper Alpine slopes & peaks!
      const localSnow = snowStart + Math.sin(ang * 9.0 + seed) * 0.09;
      if (u < 0.24) {
        tmp.lerpColors(cBase, cMid, u / 0.24);
      } else if (u < localSnow) {
        tmp.lerpColors(cMid, cSnow, ((u - 0.24) / Math.max(0.05, localSnow - 0.24)) * 0.22);
      } else {
        const s = THREE.MathUtils.clamp((u - localSnow) / 0.18, 0, 1);
        tmp.lerpColors(cMid, cSnow, 0.22 + s * 0.78);
      }
      colors.push(tmp.r, tmp.g, tmp.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.BackSide,
        roughness: 0.92,
        metalness: 0.02,
        fog: fogEnabled
      })
    );
    mesh.position.set(0, 0, centerZ);
    return mesh;
  };

  // Near snowy pine-shadow foothills (compact silhouette so aurora & Moon shine majestically above!)
  group.add(
    buildMountainRing({
      radiusTop: 158,
      radiusBot: 186,
      baseHeight: 16,
      peakAmp: 34,
      stretchZ: 1.42,
      seed: 0.5,
      baseColHex: 0x162442,
      midColHex: 0x324872,
      snowColHex: 0xd4e2fa,
      snowStart: 0.34,
      fogEnabled: true
    })
  );

  // Far towering moonlit Alpine glacier peaks peeking softly above the nearer ridge!
  group.add(
    buildMountainRing({
      radiusTop: 235,
      radiusBot: 265,
      baseHeight: 38,
      peakAmp: 46,
      stretchZ: 1.38,
      seed: 2.35,
      baseColHex: 0x182648,
      midColHex: 0x334974,
      snowColHex: 0xd0dff7,
      snowStart: 0.38,
      fogEnabled: false
    })
  );

  return group;
}

// ---------------------------------------------------------------------------
// 3. Instanced Sculpted 3D Volumetric Pine Forest (3 Archetypes = 6 Draw Calls + Fairy Bulbs!)
//    ZERO 2D billboards! ZERO floating trees!
// ---------------------------------------------------------------------------
export function createInstancedPineForest(specs) {
  const m = getMats();
  const group = new THREE.Group();

  // Split trees evenly across our 3 handcrafted 3D volumetric spruce/fir archetypes!
  const buckets = [[], [], []];
  specs.forEach((sp, i) => buckets[i % 3].push(sp));

  const dummy = new THREE.Object3D();
  const decoratedTrees = specs.filter((s) => s.decorated);

  buckets.forEach((list, variant) => {
    if (list.length === 0) return;
    const { bodyGeo, snowGeo } = createSculptedPineArchetype(variant);
    const bodyIM = new THREE.InstancedMesh(bodyGeo, m.pineVertex, list.length);
    const snowIM = new THREE.InstancedMesh(snowGeo, m.snowVertex, list.length);
    bodyIM.castShadow = true;
    bodyIM.receiveShadow = true;
    snowIM.receiveShadow = true;
    bodyIM.frustumCulled = false;
    snowIM.frustumCulled = false;

    for (let i = 0; i < list.length; i++) {
      const sp = list[i];
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(
        ((i * 17) % 10 - 5) * 0.008,
        (i * 2.13 + variant) % (Math.PI * 2),
        ((i * 11) % 10 - 5) * 0.008
      );
      const sx = sp.scale * (0.94 + ((i * 7) % 7) * 0.02);
      const sy = sp.scale * (0.92 + ((i * 13) % 9) * 0.025);
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      bodyIM.setMatrixAt(i, dummy.matrix);
      snowIM.setMatrixAt(i, dummy.matrix);
    }

    bodyIM.instanceMatrix.needsUpdate = true;
    snowIM.instanceMatrix.needsUpdate = true;
    group.add(bodyIM, snowIM);
  });

  // Warm twinkling fairy lights nestled on village-edge pines (1 InstancedMesh draw call!)
  if (decoratedTrees.length > 0) {
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const bulbGeo = new THREE.SphereGeometry(0.11, 6, 6);
    const bulbIM = new THREE.InstancedMesh(bulbGeo, bulbMat, decoratedTrees.length * 6);
    bulbIM.frustumCulled = false;
    const bulbCols = [
      new THREE.Color(0xffe188),
      new THREE.Color(0xff6b72),
      new THREE.Color(0xffbe5c),
      new THREE.Color(0x74e8b0)
    ];

    let bIdx = 0;
    for (let i = 0; i < decoratedTrees.length; i++) {
      const sp = decoratedTrees[i];
      for (let b = 0; b < 6; b++) {
        const a = b * 1.25 + i * 0.8;
        const h = (1.6 + b * 0.65) * sp.scale;
        const r = (1.75 - b * 0.22) * sp.scale;
        dummy.position.set(sp.x + Math.cos(a) * r, sp.y + h, sp.z + Math.sin(a) * r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        bulbIM.setMatrixAt(bIdx, dummy.matrix);
        bulbIM.setColorAt(bIdx, bulbCols[b % bulbCols.length]);
        bIdx++;
      }
    }
    bulbIM.instanceMatrix.needsUpdate = true;
    bulbIM.instanceColor.needsUpdate = true;
    group.add(bulbIM);
  }

  return group;
}

// Instanced Sculpted Snow-Capped Alpine Granite Boulders (2 Draw Calls for 80+ Rocks!)
export function createInstancedBoulders(specs) {
  const m = getMats();
  const group = new THREE.Group();
  const buckets = [[], []];
  specs.forEach((sp, i) => buckets[i % 2].push(sp));

  const dummy = new THREE.Object3D();
  buckets.forEach((list, v) => {
    if (list.length === 0) return;
    const geo = createSculptedBoulderGeo(v * 7 + 3);
    const im = new THREE.InstancedMesh(geo, m.boulderVertex, list.length);
    im.receiveShadow = true;
    im.castShadow = true;
    im.frustumCulled = false;
    for (let i = 0; i < list.length; i++) {
      const sp = list[i];
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(0, sp.rotY, 0);
      dummy.scale.set(sp.sx, sp.sy, sp.sz);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
  });
  return group;
}

export function createInstancedRoadFences(specs, len = 5.6) {
  const proto = createRoadFenceSegment(len);
  mergeGroupByMaterial(proto);

  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  proto.children.forEach((child) => {
    if (!child.isMesh) return;
    const im = new THREE.InstancedMesh(child.geometry, child.material, specs.length);
    for (let i = 0; i < specs.length; i++) {
      dummy.position.set(specs[i].x, specs[i].y || 0, specs[i].z);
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

// ---------------------------------------------------------------------------
// 4. Collector-Grade Hero Sleigh, Santa & 4 Articulated Anatomical Reindeer!
// ---------------------------------------------------------------------------
export function createSleighRig() {
  const m = getMats();
  return createHeroSleighRig(m, createGiftMesh, createStarMesh, createGlowSprite);
}

// ---------------------------------------------------------------------------
// 5. Sculpted Wrapped Christmas Present (Beveled Box + Cross Ribbons + Curved Bow!)
// ---------------------------------------------------------------------------
export function createGiftMesh(paletteIdx = 0, isFever = false) {
  const m = getMats();
  const group = new THREE.Group();

  const boxMat = isFever
    ? new THREE.MeshStandardMaterial({
        color: 0xffdf78,
        emissive: 0xff8c2a,
        emissiveIntensity: 1.3,
        roughness: 0.24,
        metalness: 0.5
      })
    : m.giftWraps[paletteIdx % m.giftWraps.length];

  const ribbonMat = isFever
    ? new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffe9a0,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.55
      })
    : m.giftRibbons[paletteIdx % m.giftRibbons.length];

  // Beveled gift body + slightly wider overhanging gift lid!
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.84), boxMat);
  box.position.y = -0.06;
  box.castShadow = true;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.20, 0.92), boxMat);
  lid.position.y = 0.30;
  group.add(box, lid);

  const bandA = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.80, 0.17), ribbonMat);
  const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.80, 0.95), ribbonMat);
  group.add(bandA, bandB);

  // Sculpted 4-loop festive bow + knot on top of lid
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), ribbonMat);
  knot.position.y = 0.44;
  group.add(knot);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.044, 6, 12), ribbonMat);
    loop.position.set(Math.cos(a) * 0.13, 0.49, Math.sin(a) * 0.13);
    loop.rotation.y = -a;
    loop.rotation.x = 0.45;
    group.add(loop);
  }

  mergeGroupByMaterial(group);
  return group;
}

// ---------------------------------------------------------------------------
// 6. Sculpted Expressive Hand-Packed Yard Snowman!
// ---------------------------------------------------------------------------
export function createSnowman(scale = 1) {
  const m = getMats();
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  // Organic slightly-squashed hand-rolled snowballs + coal buttons!
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), m.snowSoft);
  b1.scale.set(1.06, 0.92, 1.04);
  b1.position.y = 0.46;
  b1.castShadow = true;

  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.39, 12, 10), m.snowSoft);
  b2.scale.set(1.02, 0.96, 1.0);
  b2.position.y = 1.12;
  b2.castShadow = true;

  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), m.snowSoft);
  b3.position.y = 1.64;
  b3.castShadow = true;
  group.add(b1, b2, b3);

  // Coal buttons & cheerful coal eyes
  [1.0, 1.18, 1.32].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), m.ironDark);
    btn.position.set(0, by, 0.37);
    group.add(btn);
  });
  [-0.095, 0.095].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), m.ironDark);
    eye.position.set(ex, 1.70, 0.25);
    group.add(eye);
  });

  // Cozy knit crimson scarf with trailing tassel end!
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.08, 8, 16), m.redLacquer);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.42;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.07), m.redLacquer);
  tail.position.set(0.18, 1.22, 0.26);
  tail.rotation.z = -0.24;
  tail.rotation.x = -0.18;
  group.add(scarf, tail);

  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0xe86c22, roughness: 0.6 })
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 1.63, 0.36);
  group.add(carrot);

  // Slightly jaunty tilted Victorian top hat with crimson ribbon & holly sprig!
  const hatG = new THREE.Group();
  hatG.position.set(0, 1.86, 0);
  hatG.rotation.z = 0.12;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.055, 14), m.ironDark);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.08, 14), m.redLacquer);
  band.position.y = 0.06;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.34, 14), m.ironDark);
  crown.position.y = 0.24;
  const holly = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), m.emeraldVelvet);
  holly.position.set(-0.22, 0.09, 0.12);
  hatG.add(brim, band, crown, holly);
  group.add(hatG);

  // Articulated forked birch-twig cheering arms
  const makeTwigArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 1.18, 0);
    const main = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.56, 6), m.woodOak);
    main.position.set(side * 0.22, 0.14, 0);
    main.rotation.z = -side * 1.05;
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.22, 5), m.woodOak);
    fork.position.set(side * 0.38, 0.28, 0.05);
    fork.rotation.z = -side * 0.55;
    pivot.add(main, fork);
    return pivot;
  };
  const leftArmPivot = makeTwigArm(-1);
  const rightArmPivot = makeTwigArm(1);
  group.add(leftArmPivot, rightArmPivot);

  return { group, leftArmPivot, rightArmPivot };
}

// ---------------------------------------------------------------------------
// 7. Four Bespoke Storybook Miniature-Diorama Buildings (Tiny Glade Craft!)
//    - Style 0 (Chalet): Asymmetrical L-wing Alpine Timber Chalet + Curved Roof
//    - Style 1 (Shop): Two-Story Jettied Fairytale Bakery/Toyshop + Conical Turret + Hanging Sign
//    - Style 2 (VIP): Grand Clocktower Manor with Octagonal Stone Belltower & Verdigris Dome
//    - Style 3 (Gremlin): Crooked Workshop + Riveted Brass Chimney Hatch + Sculpted Snow-Gremlin!
// ---------------------------------------------------------------------------
function addDetailedWindow(parent, { wx, wy, wz, ry = 0, scale = 1.0, trimMat, windowMat, m, arched = false }) {
  const wg = new THREE.Group();
  wg.position.set(wx, wy, wz);
  wg.rotation.y = ry;
  wg.scale.setScalar(scale);

  // Recessed outer walnut timber surround + glowing interior pane + leaded muntins
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.28, 0.22), trimMat);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.02), windowMat);
  pane.position.z = 0.09;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.07, 0.07), trimMat);
  crossH.position.z = 0.11;
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.06, 0.07), trimMat);
  crossV.position.z = 0.11;

  if (arched) {
    const archTrim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.08, 6, 12, Math.PI), trimMat);
    archTrim.position.set(0, 0.56, 0.06);
    const archGlass = new THREE.Mesh(new THREE.CircleGeometry(0.46, 12, 0, Math.PI), windowMat);
    archGlass.position.set(0, 0.54, 0.09);
    wg.add(archTrim, archGlass);
  }

  // Carved wooden sill + cozy snow-topped flowerbox with evergreens!
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.14, 0.34), trimMat);
  sill.position.set(0, -0.68, 0.12);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.26), m.woodWarm);
  box.position.set(0, -0.58, 0.22);
  const snowPillow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), m.snowSoft);
  snowPillow.scale.set(3.2, 0.65, 0.9);
  snowPillow.position.set(0, -0.46, 0.22);

  // Painted wooden shutters flanking each window
  [-0.74, 0.74].forEach((sx) => {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.20, 0.09), m.redLacquer);
    shutter.position.set(sx, 0, 0.07);
    wg.add(shutter);
  });

  wg.add(frame, pane, crossH, crossV, sill, box, snowPillow);
  parent.add(wg);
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
  const isShop = !isVip && !isGremlin && paletteIdx % 2 === 1;

  const w = isVip ? 5.6 : isShop ? 4.8 : 4.9;
  const h = isVip ? 4.6 : isShop ? 4.2 : 3.5;
  const d = isVip ? 5.1 : 4.5;
  const roofH = isVip ? 3.35 : 2.95;

  const wallMat = isVip ? m.vipWall : m.walls[paletteIdx % m.walls.length];
  const roofMat = isVip ? m.vipRoof : m.roofs[paletteIdx % m.roofs.length];
  const trimMat = isVip ? m.gold : m.woodOak;

  // Soft tabletop diorama contact AO shadow grounding the entire cottage seamlessly!
  const aoDisc = createContactAO(w * 0.74, d * 0.78, 1.0);
  bodyGroup.add(aoDisc);

  // 1. Sculpted Riverstone Cellar Plinth + Organic Snowdrift Base Skirt
  const plinthH = isShop ? 1.75 : 0.78;
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, plinthH, d + 0.36), m.stone);
  base.position.y = plinthH * 0.5;
  base.receiveShadow = true;
  base.castShadow = true;
  bodyGroup.add(base);

  // Organic rounded snow drifts nestled softly along the stone foundation!
  [-1, 1].forEach((side) => {
    const drift = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), m.snowSoft);
    drift.scale.set(1.2, 0.42, 2.4);
    drift.position.set(side * (w * 0.52), 0.18, 0.1);
    drift.receiveShadow = true;
    bodyGroup.add(drift);
  });

  // 2. Main Story Walls (Overhanging Jettied Second Floor for Shops!)
  const upperW = isShop ? w + 0.56 : w;
  const upperD = isShop ? d + 0.52 : d;
  const upperH = isShop ? h - plinthH + 0.75 : h;
  const upperBaseY = plinthH;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), wallMat);
  walls.position.y = upperBaseY + upperH * 0.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  bodyGroup.add(walls);

  // Carved walnut timber corner pilasters & corbel brackets under jettied floor!
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, upperH + 0.14, 0.28), trimMat);
    beam.position.set(sx * (upperW * 0.5), upperBaseY + upperH * 0.5, sz * (upperD * 0.5));
    bodyGroup.add(beam);
  });
  if (isShop) {
    for (let i = -2; i <= 2; i++) {
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.46), m.woodOak);
      corbel.position.set(i * (w * 0.22), plinthH - 0.12, d * 0.5 + 0.18);
      corbel.rotation.x = -0.35;
      bodyGroup.add(corbel);
    }
  }

  // 3. Sweeping Tiny-Glade Curved-Eave Storybook Roof with Pillowy Snow Mantle!
  const roofY = upperBaseY + upperH;
  const curvedRoof = createCurvedStorybookRoof({
    width: upperW,
    depth: upperD,
    roofHeight: roofH,
    overhangX: 0.74,
    overhangZ: 0.68,
    sag: isGremlin ? 0.34 : 0.24,
    roofMat,
    snowMat: m.snow,
    trimMat: m.woodOak,
    wallMat
  });
  curvedRoof.position.y = roofY;
  bodyGroup.add(curvedRoof);

  // 4. Bespoke Architectural Wings & Landmarks per Archetype (ZERO Cloned Boxes!)
  if (isVip) {
    // Integrated Octagonal Stone-and-Timber Clocktower with Verdigris Bell-Dome Spire!
    const twX = -w * 0.44;
    const twZ = d * 0.22;
    const twH = roofY + 2.6;
    const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.56, twH * 0.55, 8), m.stone);
    towerBase.position.set(twX, twH * 0.275, twZ);
    towerBase.castShadow = true;
    const towerUpper = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.38, twH * 0.48, 8), wallMat);
    towerUpper.position.set(twX, twH * 0.76, twZ);
    towerUpper.castShadow = true;

    // Curved storybook verdigris-copper bell-dome spire (`LatheGeometry`)!
    const domeProf = [
      new THREE.Vector2(1.68, 0.0),
      new THREE.Vector2(1.48, 0.38),
      new THREE.Vector2(1.12, 1.05),
      new THREE.Vector2(0.54, 1.85),
      new THREE.Vector2(0.14, 2.55),
      new THREE.Vector2(0.0, 2.85)
    ];
    const spire = new THREE.Mesh(new THREE.LatheGeometry(domeProf, 12), roofMat);
    spire.position.set(twX, twH - 0.05, twZ);
    spire.castShadow = true;
    const spireSnow = new THREE.Mesh(new THREE.LatheGeometry(domeProf.slice(1), 12), m.snowSoft);
    spireSnow.scale.set(0.96, 0.94, 0.96);
    spireSnow.position.set(twX, twH + 0.26, twZ);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), m.gold);
    finial.position.set(twX, twH + 2.88, twZ);

    // Illuminated Antique Astronomical Golden Clockface on front gable!
    const clockRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.12, 8, 22), m.gold);
    clockRing.position.set(0.35, roofY + 1.35, upperD * 0.5 + 0.08);
    const clockDisc = new THREE.Mesh(new THREE.CircleGeometry(0.80, 22), m.clockface);
    clockDisc.position.set(0.35, roofY + 1.35, upperD * 0.5 + 0.11);

    bodyGroup.add(towerBase, towerUpper, spire, spireSnow, finial, clockRing, clockDisc);
  } else if (isShop) {
    // Fairytale Conical Corner Turret Dormer + Swinging Painted Shop Sign!
    const tx = -upperW * 0.46;
    const tz = upperD * 0.34;
    const turretBody = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 2.4, 8), wallMat);
    turretBody.position.set(tx, roofY + 0.65, tz);
    const turretRoof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.1, 8), roofMat);
    turretRoof.position.set(tx, roofY + 2.85, tz);
    const turretSnow = new THREE.Mesh(new THREE.ConeGeometry(1.06, 1.55, 8), m.snowSoft);
    turretSnow.position.set(tx, roofY + 3.22, tz);
    bodyGroup.add(turretBody, turretRoof, turretSnow);

    // Hanging Wrought-Iron Shop Sign (BAKERY / TOYSHOP / COCOA)
    const signBracket = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.08), m.ironDark);
    signBracket.position.set(upperW * 0.5 + 0.48, plinthH + 0.65, upperD * 0.32);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.68, 0.08),
      m.shopSignMats[paletteIdx % m.shopSignMats.length]
    );
    signBoard.position.set(upperW * 0.5 + 0.66, plinthH + 0.20, upperD * 0.32);
    bodyGroup.add(signBracket, signBoard);
  } else if (!isGremlin) {
    // Asymmetrical Cozy Side Chalet Wing with Perpendicular Curved Roof + Stacked Firewood!
    const wingW = 2.15;
    const wingH = 2.45;
    const wingD = 2.65;
    const wingX = -w * 0.5 - wingW * 0.36;
    const wingZ = 0.25;
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(wingW, wingH, wingD), wallMat);
    wingWall.position.set(wingX, 0.55 + wingH * 0.5, wingZ);
    wingWall.castShadow = true;
    const wingRoof = createCurvedStorybookRoof({
      width: wingD,
      depth: wingW + 0.3,
      roofHeight: 1.55,
      overhangX: 0.42,
      overhangZ: 0.42,
      sag: 0.22,
      roofMat,
      snowMat: m.snowSoft,
      trimMat: m.woodOak,
      wallMat
    });
    wingRoof.rotation.y = Math.PI / 2;
    wingRoof.position.set(wingX, 0.55 + wingH, wingZ);
    bodyGroup.add(wingWall, wingRoof);

    // Stacked cozy split firewood logs tucked neatly beside the porch!
    for (let lx = 0; lx < 4; lx++) {
      for (let ly = 0; ly < 2; ly++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 6), m.woodWarm);
        log.rotation.x = Math.PI / 2;
        log.position.set(w * 0.38 + lx * 0.20 - 0.3, 0.24 + ly * 0.19, d * 0.5 + 0.34);
        bodyGroup.add(log);
      }
    }
  }

  // 5. Sculpted Covered Timber Porch + Arched Wooden Door + Holly Wreath + Warm Lantern!
  const porchGroup = new THREE.Group();
  porchGroup.position.set(0, 0, d * 0.5);
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.28, 1.38), m.stone);
  step1.position.set(0, 0.14, 0.68);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.52), m.stone);
  step2.position.set(0, 0.09, 1.48);

  const porchRoof = createCurvedStorybookRoof({
    width: 2.3,
    depth: 1.35,
    roofHeight: 0.95,
    overhangX: 0.28,
    overhangZ: 0.24,
    sag: 0.22,
    roofMat,
    snowMat: m.snowSoft,
    trimMat: m.woodOak,
    wallMat
  });
  porchRoof.position.set(0, 2.38, 0.68);

  [-0.98, 0.98].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 2.2, 8), m.woodOak);
    col.position.set(px, 1.32, 1.15);
    porchGroup.add(col);
  });

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.98, 0.18), m.woodWarm);
  door.position.set(0, 1.24, 0.06);
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.18, 12), m.woodWarm);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, 2.18, 0.06);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.10, 8, 14), m.emeraldVelvet);
  wreath.position.set(0, 1.70, 0.18);
  const wreathBow = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), m.redLacquer);
  wreathBow.position.set(0, 1.44, 0.22);

  const pCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 6), m.ironDark);
  pCap.position.set(0.76, 2.22, 0.96);
  const pBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.20, 6), m.warmLantern);
  pBulb.position.set(0.76, 2.06, 0.96);
  const pHalo = createGlowSprite('warm', 1.75, 0.44);
  pHalo.position.copy(pBulb.position);

  porchGroup.add(step1, step2, porchRoof, door, doorArch, wreath, wreathBow, pCap, pBulb, pHalo);
  bodyGroup.add(porchGroup);

  // 6. Recessed Glowing Storybook Windows (Switch seamlessly on gift delivery!)
  const windowMat = new THREE.MeshStandardMaterial({
    map: tex.windows.sleeping,
    emissive: 0x263f6e,
    emissiveMap: tex.windows.sleeping,
    emissiveIntensity: 0.42,
    roughness: 0.22
  });

  const winY = isShop ? plinthH + 1.12 : 2.25;
  addDetailedWindow(bodyGroup, { wx: -upperW * 0.30, wy: winY, wz: upperD * 0.5 + 0.04, ry: 0, scale: 0.88, trimMat, windowMat, m, arched: isVip });
  addDetailedWindow(bodyGroup, { wx: upperW * 0.30, wy: winY, wz: upperD * 0.5 + 0.04, ry: 0, scale: 0.88, trimMat, windowMat, m, arched: isVip });
  addDetailedWindow(bodyGroup, { wx: upperW * 0.5 + 0.04, wy: winY, wz: 0.20, ry: Math.PI / 2, scale: 0.94, trimMat, windowMat, m, arched: false });
  addDetailedWindow(bodyGroup, { wx: -upperW * 0.5 - 0.04, wy: winY, wz: 0.20, ry: -Math.PI / 2, scale: 0.94, trimMat, windowMat, m, arched: false });
  addDetailedWindow(bodyGroup, { wx: 0, wy: winY, wz: -upperD * 0.5 - 0.04, ry: Math.PI, scale: 0.96, trimMat, windowMat, m, arched: false });
  if (isVip) {
    addDetailedWindow(bodyGroup, { wx: upperW * 0.24, wy: 4.15, wz: upperD * 0.5 + 0.04, ry: 0, scale: 0.78, trimMat, windowMat, m, arched: true });
  }

  // 7. Delicate Icicles & Twinkling Warm Eave Fairy Lights (revealed when house awakens!)
  const fairyLitGroup = new THREE.Group();
  fairyLitGroup.visible = false;
  if (!m.fairyBulbs) {
    const bulbColors = [0xffdc78, 0xff626e, 0x52e8a0, 0xffbe54];
    m.fairyBulbs = bulbColors.map(
      (col) =>
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 2.1,
          roughness: 0.2
        })
    );
  }
  const fairyLights = m.fairyBulbs.map((mat, i) => ({ mat, phase: i * 1.3 }));

  for (let i = 0; i < 5; i++) {
    const t = -0.44 + (i / 4) * 0.88;
    const bMat = m.fairyBulbs[i % m.fairyBulbs.length];
    const bulbL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), bMat);
    bulbL.position.set(-upperW * 0.5 - 0.62, roofY - 0.06, t * upperD);
    const bulbR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), bMat);
    bulbR.position.set(upperW * 0.5 + 0.62, roofY - 0.06, t * upperD);
    fairyLitGroup.add(bulbL, bulbR);

    const icL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 5), m.icicle);
    icL.rotation.x = Math.PI;
    icL.position.set(-upperW * 0.5 - 0.64, roofY - 0.30, t * upperD + 0.2);
    const icR = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 5), m.icicle);
    icR.rotation.x = Math.PI;
    icR.position.set(upperW * 0.5 + 0.64, roofY - 0.30, t * upperD - 0.2);
    bodyGroup.add(icL, icR);
  }
  mergeGroupByMaterial(fairyLitGroup);
  fairyLitGroup.traverse((o) => {
    if (o.isMesh) o.userData.noMerge = true;
  });
  bodyGroup.add(fairyLitGroup);

  const porchGlow = createGlowSprite('warm', 6.4, 0.14);
  porchGlow.position.set(0, 2.3, d * 0.5 + 1.25);
  bodyGroup.add(porchGlow);

  // Warm Hearth Candlelight Snow-Yard Pool (blooms across the snow & lane when cottage awakens!)
  const hearthSplashMat = new THREE.MeshBasicMaterial({
    map: tex.warmGlowSprite,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const hearthSplash = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.35, d * 2.25), hearthSplashMat);
  hearthSplash.rotation.x = -Math.PI / 2;
  hearthSplash.position.set(0, 0.11, d * 0.32);
  hearthSplash.userData.noMerge = true;
  hearthSplash.visible = false;
  group.add(hearthSplash);

  // 8. Tapered Corbeled Masonry Chimney + Sculpted Terracotta Chimney Crown!
  const chimX = upperW * 0.28;
  const chimZ = -upperD * 0.12;
  const chimTopY = roofY + roofH + (isVip ? 1.35 : 0.95);
  const chimW = isVip ? 1.58 : 1.48;

  const chimneyShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(chimW * 0.68, chimW * 0.86, chimTopY, 4),
    isVip ? m.vipBrick : m.chimneyBrick
  );
  chimneyShaft.rotation.y = Math.PI / 4;
  chimneyShaft.position.set(chimX, chimTopY * 0.5, chimZ);
  chimneyShaft.castShadow = true;

  // Corbeled brick ledge + sculpted snow rim + clay flue rim
  const corbel1 = new THREE.Mesh(new THREE.BoxGeometry(chimW + 0.24, 0.24, chimW + 0.24), isVip ? m.gold : m.stone);
  corbel1.position.set(chimX, chimTopY - 0.12, chimZ);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(chimW + 0.42, 0.26, chimW + 0.42), isVip ? m.gold : m.snowSoft);
  crown.position.set(chimX, chimTopY + 0.10, chimZ);
  const clayRim = new THREE.Mesh(new THREE.CylinderGeometry(chimW * 0.42, chimW * 0.48, 0.32, 10, 1, true), m.terracotta);
  clayRim.position.set(chimX, chimTopY + 0.28, chimZ);
  const flueHole = new THREE.Mesh(
    new THREE.CircleGeometry(chimW * 0.38, 10),
    new THREE.MeshBasicMaterial({ color: 0x160d0a })
  );
  flueHole.rotation.x = -Math.PI / 2;
  flueHole.position.set(chimX, chimTopY + 0.25, chimZ);
  bodyGroup.add(chimneyShaft, corbel1, crown, clayRim, flueHole);

  const chimneyTopLocal = new THREE.Vector3(chimX, chimTopY + 0.42, chimZ);

  // 9. Ornate Brass Mechanical Chimney Hatch + Sculpted Stylized Snow-Gremlin!
  let lidPivot = null;
  let gremlinHead = null;
  if (isGremlin) {
    lidPivot = new THREE.Group();
    lidPivot.position.set(chimX - chimW * 0.58, chimTopY + 0.34, chimZ);

    const lidPanel = new THREE.Mesh(new THREE.BoxGeometry(chimW + 0.36, 0.18, chimW + 0.36), m.redLacquer);
    lidPanel.position.set((chimW + 0.36) * 0.44, 0.08, 0);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(chimW + 0.40, 0.22, 0.24), m.gold);
    strap.position.set((chimW + 0.36) * 0.44, 0.08, 0);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12, Math.PI), m.gold);
    handle.position.set((chimW + 0.36) * 0.44, 0.20, 0);
    lidPivot.add(lidPanel, strap, handle);
    bodyGroup.add(lidPivot);

    gremlinHead = new THREE.Group();
    gremlinHead.position.set(chimX, chimTopY + 0.52, chimZ);
    const goblinMat = new THREE.MeshStandardMaterial({ color: 0x5ca64c, roughness: 0.62 });
    const plumMat = new THREE.MeshStandardMaterial({ color: 0x6b2f88, roughness: 0.65 });
    const gFace = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), goblinMat);
    gFace.scale.set(1.08, 0.92, 0.95);
    const gNose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), goblinMat);
    gNose.rotation.x = Math.PI / 2;
    gNose.position.set(0, -0.02, 0.44);
    [-1, 1].forEach((side) => {
      // Long pointed sculpted elf/gremlin ears!
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 6), goblinMat);
      ear.position.set(side * 0.46, 0.08, 0);
      ear.rotation.z = -side * 1.15;
      gremlinHead.add(ear);
    });
    // Crooked jester cap with golden jingle bell tip!
    const hatPts = [
      new THREE.Vector3(0, 0.28, 0),
      new THREE.Vector3(0.10, 0.62, 0.04),
      new THREE.Vector3(0.32, 0.78, -0.06),
      new THREE.Vector3(0.46, 0.62, -0.10)
    ];
    const gHat = new THREE.Mesh(createLoftedTube(hatPts, (t) => THREE.MathUtils.lerp(0.36, 0.05, t), 10, 8), plumMat);
    const gBell = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), m.gold);
    gBell.position.set(0.48, 0.58, -0.10);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe872 });
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
    const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
    e1.position.set(-0.15, 0.08, 0.37);
    e2.position.set(0.15, 0.08, 0.37);
    gremlinHead.add(gFace, gNose, gHat, gBell, e1, e2);
    bodyGroup.add(gremlinHead);
  }

  // 10. Art-Directed Warm Golden Starlight Target Beacon (Harmonious Storybook Glow — NO Neon Cylinders!)
  const beaconGroup = new THREE.Group();
  beaconGroup.position.copy(chimneyTopLocal);
  beaconGroup.position.y += 0.24;

  const ringColor = isVip ? 0xffe074 : isGremlin ? 0x62f2aa : 0xffbe68;
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    transparent: true,
    opacity: 0.90,
    side: THREE.DoubleSide
  });
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.28, 32), ringMat);
  targetRing.rotation.x = -Math.PI / 2;
  beaconGroup.add(targetRing);

  // 3D Shrinking Rhythm Approach Ring (converges flush onto targetRing on EVERY musical beat!)
  const beatRingMat = new THREE.MeshBasicMaterial({
    color: 0xfff0b2,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const beatRing = new THREE.Mesh(new THREE.RingGeometry(1.16, 1.36, 32), beatRingMat);
  beatRing.rotation.x = -Math.PI / 2;
  beatRing.position.y = 0.06;
  beaconGroup.add(beatRing);

  // Subtle translucent warm starlight ribbon (soft golden magic — NEVER harsh cyan neon!)
  const pillarMat = new THREE.MeshBasicMaterial({
    color: isVip ? 0xffdc72 : isGremlin ? 0x6cf0b0 : 0xffd184,
    transparent: true,
    opacity: isVip ? 0.24 : 0.14,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.92, isVip ? 3.8 : 2.7, 16, 1, true),
    pillarMat
  );
  pillar.position.y = isVip ? 1.9 : 1.35;
  beaconGroup.add(pillar);

  let floatingIcon;
  if (isVip) {
    floatingIcon = createStarMesh(0.76);
    floatingIcon.position.y = 2.45;
    const vipGlow = createGlowSprite('warm', 3.0, 0.52);
    vipGlow.position.y = 2.45;
    beaconGroup.add(vipGlow);
  } else {
    floatingIcon = createGiftMesh(paletteIdx, false);
    floatingIcon.scale.setScalar(0.62);
    floatingIcon.position.y = 1.95;
  }
  beaconGroup.add(floatingIcon);
  bodyGroup.add(beaconGroup);

  // 11. Cozy Snow-Topped Yard Picket Fence + Cheering Snowman (awakens on delivery!)
  const yardFence = new THREE.Group();
  [-1, 1].forEach((side) => {
    const postA = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.82, 0.15), m.woodOak);
    postA.position.set(side * (w * 0.54), 0.41, d * 0.5 + 1.4);
    const postB = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.82, 0.15), m.woodOak);
    postB.position.set(side * (w * 0.24), 0.41, d * 0.5 + 1.4);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.11, 0.08), m.woodOak);
    rail.position.set(side * (w * 0.39), 0.60, d * 0.5 + 1.4);
    const snowRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 0.10, 0.14), m.snowSoft);
    snowRail.position.set(side * (w * 0.39), 0.70, d * 0.5 + 1.4);
    yardFence.add(postA, postB, rail, snowRail);
  });
  mergeGroupByMaterial(yardFence);
  group.add(yardFence);

  const snowman = createSnowman(0.78);
  snowman.leftArmPivot.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  snowman.rightArmPivot.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  mergeGroupByMaterial(snowman.group);
  snowman.group.position.set(-w * 0.56, -0.3, d * 0.66);
  snowman.group.scale.setScalar(0.01);
  snowman.group.visible = false;
  group.add(snowman.group);

  // Soft curling warm hearth chimney smoke puffs
  const smokePuffs = [];
  if (!m.smokePuffMat) {
    m.smokePuffMat = new THREE.MeshBasicMaterial({ color: 0xebe6f2, transparent: true, opacity: 0.26 });
    m.smokePuffGeo = new THREE.SphereGeometry(0.36, 7, 7);
  }
  for (let i = 0; i < 2; i++) {
    const puff = new THREE.Mesh(m.smokePuffGeo, m.smokePuffMat);
    puff.position.copy(chimneyTopLocal);
    group.add(puff);
    smokePuffs.push({ mesh: puff, phase: i * 0.5 });
  }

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
    beatRing,
    beatRingMat,
    pillarMat,
    floatingIcon,
    windowMat,
    fairyLitGroup,
    fairyLights,
    porchGlow,
    hearthSplash,
    hearthSplashMat,
    snowman,
    lidPivot,
    gremlinHead,
    smokePuffs,
    delivered: false,
    bounceTime: 0,
    isOpen: true,
    lidPhase: Math.random() * Math.PI * 2,
    hitRadius: isVip ? 2.45 : 2.5
  };
}

// ---------------------------------------------------------------------------
// 8. 3D Crossed Baroque Golden Bethlehem Star (Always Reads as a 5-Pointed Star from EVERY Angle!)
// ---------------------------------------------------------------------------
export function createStarMesh(radius = 1) {
  const shape = new THREE.Shape();
  const points = 5;
  const inner = radius * 0.42;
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
    depth: radius * 0.24,
    bevelEnabled: true,
    bevelThickness: radius * 0.08,
    bevelSize: radius * 0.055,
    bevelSegments: 2
  });
  geo.center();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffeb8c,
    emissive: 0xffad28,
    emissiveIntensity: 1.6,
    roughness: 0.20,
    metalness: 0.82
  });

  // Two crossed 5-pointed stars at 90° + faceted core so spinning NEVER looks edge-on!
  const starG = new THREE.Group();
  const s1 = new THREE.Mesh(geo, mat);
  const s2 = new THREE.Mesh(geo, mat);
  s2.rotation.y = Math.PI / 2;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.34, 0), mat);
  starG.add(s1, s2, core);
  mergeGroupByMaterial(starG);
  return starG;
}

// ---------------------------------------------------------------------------
// 9. Storybook Stone-Pier & Draped Evergreen Garland Archway!
// ---------------------------------------------------------------------------
export function createGarlandArchway(spanWidth = 10.6, archHeight = 10.2) {
  const m = getMats();
  const group = new THREE.Group();

  [-1, 1].forEach((side) => {
    const px = side * (spanWidth * 0.5);
    const stonePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 1.5, 8), m.stone);
    stonePlinth.position.set(px, 0.75, 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, archHeight - 0.8, 8), m.woodOak);
    post.position.set(px, archHeight * 0.5 + 0.4, 0);
    post.castShadow = true;

    // Curved storybook wooden finial cap dusted with snow
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.70, 8), m.snowSoft);
    cap.position.set(px, archHeight + 0.35, 0);

    // Ornate curved wrought-iron bracket + hanging honey lantern!
    const armPts = [
      new THREE.Vector3(px, archHeight * 0.66, 0),
      new THREE.Vector3(px - side * 0.55, archHeight * 0.69, 0),
      new THREE.Vector3(px - side * 0.92, archHeight * 0.64, 0)
    ];
    const bracket = new THREE.Mesh(createLoftedTube(armPts, () => 0.055, 8, 6), m.ironDark);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.24, 6), m.ironDark);
    lampCap.position.set(px - side * 0.92, archHeight * 0.64 - 0.06, 0);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.15, 0.38, 6), m.warmLantern);
    lamp.position.set(px - side * 0.92, archHeight * 0.64 - 0.34, 0);
    const glow = createGlowSprite('warm', 2.8, 0.54);
    glow.position.copy(lamp.position);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 5.6, 10, 1, true), m.volumetricCone);
    cone.position.set(px - side * 0.92, archHeight * 0.64 - 3.1, 0);

    group.add(stonePlinth, post, cap, bracket, lampCap, lamp, glow, cone);
  });

  // Lush draped evergreen catenary garland with warm golden bulbs!
  const pts = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = THREE.MathUtils.lerp(-spanWidth * 0.5, spanWidth * 0.5, u);
    const sag = Math.sin(u * Math.PI) * 1.6;
    pts.push(new THREE.Vector3(x, archHeight - 0.4 - sag, 0));
  }
  const garland = new THREE.Mesh(createLoftedTube(pts, (t) => 0.22 + Math.sin(t * Math.PI) * 0.08, 20, 7), m.emeraldVelvet);
  group.add(garland);

  const bulbPalette = [0xffdc78, 0xff5a68, 0xffdc78, 0x52e8a0];
  for (let i = 1; i < segs; i++) {
    const p = pts[i];
    const col = bulbPalette[i % bulbPalette.length];
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 7, 7),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 2.0,
        roughness: 0.2
      })
    );
    bulb.position.set(p.x, p.y - 0.24, 0);
    group.add(bulb);
  }

  const centerP = pts[Math.floor(segs / 2)];
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.24, 8, 18), m.emeraldVelvet);
  wreath.position.set(centerP.x, centerP.y - 0.52, 0);
  const starCenter = createStarMesh(0.46);
  starCenter.position.set(centerP.x, centerP.y - 0.52, 0.14);
  const centerGlow = createGlowSprite('warm', 3.0, 0.46);
  centerGlow.position.set(centerP.x, centerP.y - 0.52, 0);
  group.add(wreath, starCenter, centerGlow);

  return group;
}

// ---------------------------------------------------------------------------
// 10. Low Stone-and-Timber Village Lane Fence & Storybook Christmas Market Stall
// ---------------------------------------------------------------------------
export function createRoadFenceSegment(len = 5.6) {
  const m = getMats();
  const g = new THREE.Group();
  [-len * 0.45, 0, len * 0.45].forEach((z) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.96, 6), m.woodOak);
    post.position.set(0, 0.48, z);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), m.snowSoft);
    cap.scale.set(1.15, 0.65, 1.15);
    cap.position.set(0, 0.98, z);
    g.add(post, cap);
  });
  const railTop = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, len, 6), m.woodOak);
  railTop.rotation.x = Math.PI / 2;
  railTop.position.set(0, 0.76, 0);
  const railBot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len, 6), m.woodOak);
  railBot.rotation.x = Math.PI / 2;
  railBot.position.set(0, 0.38, 0);
  const snowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, len), m.snowSoft);
  snowStrip.position.set(0, 0.85, 0);
  g.add(railTop, railBot, snowStrip);
  return g;
}

export function createMarketStall(paletteIdx = 0) {
  const m = getMats();
  const g = new THREE.Group();
  g.add(createContactAO(2.2, 1.5, 0.9));

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.12, 1.6), m.walls[1]);
  counter.position.y = 0.56;
  counter.castShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.14, 1.8), m.woodWarm);
  counterTop.position.y = 1.14;
  g.add(counter, counterTop);

  [-1.4, 1.4].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 2.5, 7), m.woodOak);
    post.position.set(px, 1.32, 0);
    g.add(post);
  });

  // Curved scalloped storybook stall canopy dusted with pillowy snow!
  const roof = createCurvedStorybookRoof({
    width: 2.0,
    depth: 3.4,
    roofHeight: 0.92,
    overhangX: 0.32,
    overhangZ: 0.25,
    sag: 0.22,
    roofMat: m.roofs[paletteIdx % m.roofs.length],
    snowMat: m.snowSoft,
    trimMat: m.woodOak,
    wallMat: m.woodWarm
  });
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 2.45;
  g.add(roof);

  // Cozy wooden cider barrel beside stall
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.78, 10), m.woodWarm);
  barrel.position.set(1.98, 0.39, 0.22);
  const barrelSnow = new THREE.Mesh(new THREE.SphereGeometry(0.30, 8, 6), m.snowSoft);
  barrelSnow.scale.set(1, 0.45, 1);
  barrelSnow.position.set(1.98, 0.80, 0.22);
  g.add(barrel, barrelSnow);

  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 6), m.warmLantern);
  bulb.position.set(0, 2.26, 0.56);
  const halo = createGlowSprite('warm', 2.4, 0.54);
  halo.position.copy(bulb.position);
  g.add(bulb, halo);

  for (let i = 0; i < 3; i++) {
    const mini = createGiftMesh(paletteIdx + i, false);
    mini.scale.setScalar(0.38);
    mini.position.set(-0.9 + i * 0.9, 1.44, 0.1);
    mini.rotation.y = i * 0.6;
    g.add(mini);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 11. Sculpted Vintage Hot-Air Jingle Bell Balloon (Chain-Reaction Bonus Target!)
// ---------------------------------------------------------------------------
export function createFloatingBell(id, x, y, z) {
  const m = getMats();
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // Sculpted hot-air balloon envelope via LatheGeometry + gilded meridian ribs!
  const envProf = [
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.86, 0.68),
    new THREE.Vector2(1.36, 1.52),
    new THREE.Vector2(1.32, 2.22),
    new THREE.Vector2(0.76, 2.74),
    new THREE.Vector2(0.0, 2.90)
  ];
  const envelope = new THREE.Mesh(new THREE.LatheGeometry(envProf, 16), m.redLacquer);
  envelope.position.y = 0.85;
  const eqBand = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.10, 8, 22), m.gold);
  eqBand.rotation.x = Math.PI / 2;
  eqBand.position.y = 2.48;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 14), m.gold);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.86;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), m.gold);
  cord.position.y = 0.42;
  group.add(envelope, eqBand, collar, cord);

  // Fluted sculpted golden Christmas Bell!
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xffdf76,
    emissive: 0xffa61e,
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.88
  });
  const bellProf = [
    new THREE.Vector2(1.06, -0.62),
    new THREE.Vector2(0.84, -0.35),
    new THREE.Vector2(0.68, 0.10),
    new THREE.Vector2(0.56, 0.50),
    new THREE.Vector2(0.24, 0.72),
    new THREE.Vector2(0.0, 0.76)
  ];
  const bell = new THREE.Mesh(new THREE.LatheGeometry(bellProf, 16), bellMat);
  bell.position.y = -0.32;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), m.gold);
  clapper.position.y = -0.96;

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(1.68, 0.09, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe888, transparent: true, opacity: 0.85 })
  );
  aura.position.y = -0.18;
  const beatRingMat = new THREE.MeshBasicMaterial({
    color: 0xfff5c0,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const beatRing = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.065, 6, 28), beatRingMat);
  beatRing.position.y = -0.18;
  const glow = createGlowSprite('warm', 4.2, 0.50);
  glow.position.y = -0.18;
  group.add(bell, clapper, aura, beatRing, glow);

  return {
    id,
    group,
    aura,
    beatRing,
    beatRingMat,
    basePos: new THREE.Vector3(x, y, z),
    hit: false,
    phase: Math.random() * Math.PI * 2,
    hitRadius: 2.95
  };
}

// ---------------------------------------------------------------------------
// 12. Cathedral 7-Tier Sculpted Volumetric Grand Christmas Tree (Finale!)
//     (Matching sculpted 3D bough-whorls + draped golden beaded garlands + stone bollards!)
// ---------------------------------------------------------------------------
export function createGrandTree(x, z) {
  const m = getMats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Octagonal carved stone plaza dais with gilded trim & snow carpet
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 10.6, 1.25, 16), m.stone);
  dais.position.y = 0.62;
  dais.receiveShadow = true;
  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.16, 8, 32), m.gold);
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = 1.24;
  const snowDais = new THREE.Mesh(new THREE.CylinderGeometry(9.1, 9.3, 0.28, 16), m.snow);
  snowDais.position.y = 1.26;
  snowDais.receiveShadow = true;
  group.add(dais, goldTrim, snowDais);

  // 6 Storybook Carved Stone-and-Brass Lantern Bollards linked by draped pine garlands (ZERO sci-fi obelisks!)
  const bollardCount = 6;
  const bollardR = 10.2;
  for (let i = 0; i < bollardCount; i++) {
    const a = (i / bollardCount) * Math.PI * 2 + Math.PI / 6;
    const bx = Math.cos(a) * bollardR;
    const bz = Math.sin(a) * bollardR;

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 3.2, 8), m.stone);
    pillar.position.set(bx, 1.6, bz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.52, 0.28, 8), m.snowSoft);
    cap.position.set(bx, 3.3, bz);
    const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.56, 6), m.warmLantern);
    lGlass.position.set(bx, 3.74, bz);
    const lHat = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.36, 6), m.ironDark);
    lHat.position.set(bx, 4.18, bz);
    const glow = createGlowSprite('warm', 3.4, 0.54);
    glow.position.set(bx, 3.74, bz);
    group.add(pillar, cap, lGlass, lHat, glow);

    // Draped garland connecting to next bollard!
    const na = ((i + 1) / bollardCount) * Math.PI * 2 + Math.PI / 6;
    const nx = Math.cos(na) * bollardR;
    const nz = Math.sin(na) * bollardR;
    const midX = (bx + nx) * 0.5;
    const midZ = (bz + nz) * 0.5;
    const gPts = [
      new THREE.Vector3(bx, 2.8, bz),
      new THREE.Vector3(midX, 1.9, midZ),
      new THREE.Vector3(nx, 2.8, nz)
    ];
    group.add(new THREE.Mesh(createLoftedTube(gPts, () => 0.18, 10, 6), m.emeraldVelvet));
  }

  // Thick gnarled evergreen trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 1.65, 17.5, 10), m.woodOak);
  trunk.position.y = 9.2;
  trunk.castShadow = true;
  group.add(trunk);

  // 7 Lush Volumetric Sculpted Evergreen Tiers + Draped Golden Garlands + Jewel Baubles!
  const tiers = [];
  const ornamentColors = [0xd93848, 0xffd666, 0x35c988, 0x56a8f5, 0xe87ab4];

  for (let t = 0; t < 7; t++) {
    const tierY = 3.2 + t * 2.55;
    const radius = 7.4 - t * 0.96;
    const height = 3.4 - t * 0.22;
    const lobes = Math.max(6, 11 - Math.floor(t * 0.7));

    const { foliageGeo, snowGeo } = createSculptedBoughTier({
      yBase: tierY,
      radius,
      height,
      lobes,
      lobeDepth: 0.26,
      droop: 0.72 - t * 0.07,
      phase: t * 0.52,
      seed: 41 + t * 7,
      includeSnow: true,
      segMult: 3,
      hueVariant: 0
    });
    const folMesh = new THREE.Mesh(foliageGeo, m.pineVertex);
    folMesh.castShadow = true;
    folMesh.receiveShadow = true;
    const snMesh = new THREE.Mesh(snowGeo, m.snowVertex);
    snMesh.receiveShadow = true;
    group.add(folMesh, snMesh);

    // Sweeping golden beaded catenary garland draped around each tier!
    if (t < 6) {
      const garPts = [];
      const garSegs = 24;
      for (let g = 0; g <= garSegs; g++) {
        const u = g / garSegs;
        const ang = u * Math.PI * 2;
        const gr = radius * 0.86;
        const drape = Math.abs(Math.sin(ang * (lobes * 0.5))) * 0.62;
        garPts.push(new THREE.Vector3(Math.cos(ang) * gr, tierY + 0.55 - drape, Math.sin(ang) * gr));
      }
      group.add(new THREE.Mesh(createLoftedTube(garPts, () => 0.11, 32, 5, { capEnds: false }), m.gold));
    }

    // Jewel-toned metallic baubles that ignite tier-by-tier!
    const tierMats = [];
    const baubleCount = Math.max(6, 14 - t * 2);
    for (let b = 0; b < baubleCount; b++) {
      const a = (b / baubleCount) * Math.PI * 2 + t * 0.42;
      const col = ornamentColors[(b + t) % ornamentColors.length];
      const bMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.50,
        roughness: 0.18,
        metalness: 0.76
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), bMat);
      orb.position.set(Math.cos(a) * (radius * 0.88), tierY + 0.25, Math.sin(a) * (radius * 0.88));
      group.add(orb);
      tierMats.push(bMat);
    }
    tiers.push({ mats: tierMats, lit: false });
  }

  // Monumental Baroque Golden Bethlehem Star Topper!
  const starY = 22.4;
  const star = createStarMesh(2.35);
  star.position.y = starY;
  const starGlow = createGlowSprite('warm', 9.0, 0.68);
  starGlow.position.y = starY;
  const starRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.15, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe885, transparent: true, opacity: 0.88 })
  );
  starRing.position.y = starY;
  const starBeatMat = new THREE.MeshBasicMaterial({
    color: 0xfff6c4,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const starBeatRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.11, 8, 32), starBeatMat);
  starBeatRing.position.y = starY;
  group.add(star, starGlow, starRing, starBeatRing);

  const treeLight = new THREE.PointLight(0xffc45a, 4.2, 58);
  treeLight.position.set(0, starY, 0);
  group.add(treeLight);

  // Generous ring of bespoke wrapped presents around the tree dais
  for (let g = 0; g < 10; g++) {
    const ang = (g / 10) * Math.PI * 2;
    const dist = 5.2 + (g % 2) * 1.6;
    const gift = createGiftMesh(g, false);
    gift.scale.setScalar(1.32 + (g % 3) * 0.22);
    gift.position.set(Math.cos(ang) * dist, 1.92, Math.sin(ang) * dist);
    gift.rotation.y = ang + 0.4;
    group.add(gift);
  }

  star.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
  starRing.userData.noMerge = true;
  starBeatRing.userData.noMerge = true;
  mergeGroupByMaterial(group);

  return {
    group,
    tiers,
    litTierCount: 0,
    star,
    starRing,
    starBeatRing,
    starBeatMat,
    starGlow,
    treeLight,
    starWorldPos: new THREE.Vector3(x, starY, z),
    hitCooldown: 0
  };
}

// ---------------------------------------------------------------------------
// 13. Ornate Victorian Wrought-Iron Christmas Lamppost (With Tied Holly Wreath!)
// ---------------------------------------------------------------------------
export function createCandyLamp() {
  const m = getMats();
  const g = new THREE.Group();
  g.add(createContactAO(1.05, 1.05, 0.85));

  const stonePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.62, 8), m.stone);
  stonePlinth.position.y = 0.31;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.14, 3.85, 8), m.ironDark);
  pole.position.y = 2.48;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 12), m.gold);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 3.25;

  // Festive miniature pine wreath with crimson bow tied gracefully onto the lamppost!
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 6, 12), m.emeraldVelvet);
  wreath.position.set(0.16, 3.15, 0);
  wreath.rotation.y = Math.PI / 2;
  const bow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), m.redLacquer);
  bow.position.set(0.22, 2.92, 0);

  // Scrolled wrought-iron swan-neck bracket
  const neckPts = [
    new THREE.Vector3(0, 4.18, 0),
    new THREE.Vector3(0.32, 4.65, 0),
    new THREE.Vector3(0.72, 4.62, 0),
    new THREE.Vector3(0.86, 4.34, 0)
  ];
  const neck = new THREE.Mesh(createLoftedTube(neckPts, () => 0.052, 10, 6), m.ironDark);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.28, 6), m.ironDark);
  cap.position.set(0.86, 4.24, 0);
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 6), m.warmLantern);
  bulb.position.set(0.86, 3.92, 0);
  const baseFinial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 6), m.ironDark);
  baseFinial.rotation.x = Math.PI;
  baseFinial.position.set(0.86, 3.64, 0);

  const halo = createGlowSprite('warm', 2.8, 0.60);
  halo.position.set(0.86, 3.92, 0);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.8, 10, 1, true), m.volumetricCone);
  cone.position.set(0.86, 1.95, 0);

  const snowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 5.0),
    new THREE.MeshBasicMaterial({
      map: getTexturePack().warmGlowSprite,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  snowGlow.rotation.x = -Math.PI / 2;
  snowGlow.position.set(0.82, 0.095, 0);

  g.add(stonePlinth, pole, collar, wreath, bow, neck, cap, bulb, baseFinial, halo, cone, snowGlow);
  return g;
}

// ---------------------------------------------------------------------------
// 14. Luminous Golden Starlight Aiming Arc + Filigree Target Reticle
// ---------------------------------------------------------------------------
export function createAimVisualizer(dotCount = 20) {
  const group = new THREE.Group();
  const dots = [];
  const tex = getTexturePack();

  for (let i = 0; i < dotCount; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex.starSparkSprite,
      color: 0xffdf82,
      transparent: true,
      opacity: 0.88 - (i / dotCount) * 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const dot = new THREE.Sprite(mat);
    group.add(dot);
    dots.push(dot);
  }

  const reticle = new THREE.Group();
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0xffdf82,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const outer = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.32, 32), outerMat);
  outer.rotation.x = -Math.PI / 2;

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const inner = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.54, 24), innerMat);
  inner.rotation.x = -Math.PI / 2;

  reticle.add(outer, inner);
  group.add(reticle);

  return { group, dots, reticle, outerMat, innerMat };
}

// ---------------------------------------------------------------------------
// 15. Silky Continuous 3D Luminous Sleigh Runner Ribbon Trail (Zero-GC Dynamic Strip!)
// ---------------------------------------------------------------------------
export function createSleighRibbonTrail(segments = 22) {
  const vertCount = segments * 2;
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];
  for (let i = 0; i < segments - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  const history = Array.from({ length: segments }, () => new THREE.Vector3());
  let initialized = false;
  const cGold = new THREE.Color(0xffe188);
  const cAurora = new THREE.Color(0x64f2be);
  const tmpC = new THREE.Color();

  return {
    mesh,
    reset(worldPos) {
      for (let i = 0; i < segments; i++) history[i].copy(worldPos);
      initialized = true;
    },
    update(worldPos, feverBlend = 0, beatPulse = 0) {
      if (!initialized) this.reset(worldPos);
      for (let i = segments - 1; i > 0; i--) {
        history[i].copy(history[i - 1]);
      }
      history[0].copy(worldPos);

      const halfBaseW = 0.14 + feverBlend * 0.12 + beatPulse * 0.05;
      tmpC.lerpColors(cGold, cAurora, feverBlend * 0.55);

      for (let i = 0; i < segments; i++) {
        const u = 1.0 - i / (segments - 1); // 1 at runner tip -> 0 at fading tail
        const w = halfBaseW * u;
        const p = history[i];
        const idx = i * 6;
        positions[idx] = p.x - w;
        positions[idx + 1] = p.y;
        positions[idx + 2] = p.z;
        positions[idx + 3] = p.x + w;
        positions[idx + 4] = p.y;
        positions[idx + 5] = p.z;

        const fade = u * u * (0.68 + feverBlend * 0.32);
        colors[idx] = tmpC.r * fade;
        colors[idx + 1] = tmpC.g * fade;
        colors[idx + 2] = tmpC.b * fade;
        colors[idx + 3] = tmpC.r * fade;
        colors[idx + 4] = tmpC.g * fade;
        colors[idx + 5] = tmpC.b * fade;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    }
  };
}
