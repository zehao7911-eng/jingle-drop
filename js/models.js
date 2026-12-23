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

// Painterly Feature-Film Snow Shader Injection (Tiny Glade / Frozen / Klaus snow feel!):
// Adds view-dependent diamond frost micro-glints, velvety cool-periwinkle shadow fill,
// and powdery moonlit subsurface rim scatter without breaking shadows or mobile WebGL!
export function applyPainterlySnowShader(mat, { glintStrength = 0.34, rimStrength = 0.24 } = {}) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGlintStr = { value: glintStrength };
    shader.uniforms.uRimStr = { value: rimStrength };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSnowWorldPos;
         varying vec3 vSnowWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 swp = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           swp = instanceMatrix * swp;
         #endif
         swp = modelMatrix * swp;
         vSnowWorldPos = swp.xyz;
         vec3 swn = objectNormal;
         #ifdef USE_INSTANCING
           swn = mat3(instanceMatrix) * swn;
         #endif
         vSnowWorldNormal = normalize(mat3(modelMatrix) * swn);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uGlintStr;
         uniform float uRimStr;
         varying vec3 vSnowWorldPos;
         varying vec3 vSnowWorldNormal;
         float snowHash(vec3 p) {
           p = fract(p * 0.3183099 + 0.1);
           p *= 17.0;
           return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
         }`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 sN = normalize(vSnowWorldNormal);
         vec3 sV = normalize(cameraPosition - vSnowWorldPos);
         // Velvety moonlit subsurface rim glow along curved snowdrifts & snow pillows
         float sFresnel = pow(1.0 - clamp(dot(sN, sV), 0.0, 1.0), 2.8);
         float upMask = smoothstep(-0.1, 0.85, sN.y);
         gl_FragColor.rgb += vec3(0.68, 0.78, 1.0) * sFresnel * upMask * uRimStr;

         // Crisp view-dependent diamond snow-crystal micro-glints catching moonlight & lanterns!
         vec3 glintCell = floor(vSnowWorldPos * 5.2 + sV * 2.4);
         float gRand = snowHash(glintCell);
         float glint = step(0.982, gRand) * upMask * smoothstep(90.0, 12.0, length(cameraPosition - vSnowWorldPos));
         gl_FragColor.rgb += vec3(1.15, 1.12, 1.02) * glint * uGlintStr;

         // Soft velvety periwinkle tint in deep snow shadows (zero muddy grey!)
         float lumS = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
         gl_FragColor.rgb = mix(gl_FragColor.rgb * vec3(0.90, 0.94, 1.12), gl_FragColor.rgb, smoothstep(0.08, 0.45, lumS));
         #include <dithering_fragment>`
      );
  };
  mat.customProgramCacheKey = () => `painterly_snow_${glintStrength}_${rimStrength}`;
  return mat;
}

function getMats() {
  if (MATS) return MATS;
  const tex = getTexturePack();

  const snowMat = applyPainterlySnowShader(
    new THREE.MeshStandardMaterial({
      color: 0xeef3fc,
      map: tex.snow.map,
      normalMap: tex.snow.normalMap,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: tex.snow.roughnessMap,
      roughness: 0.78,
      metalness: 0.03
    }),
    { glintStrength: 0.36, rimStrength: 0.24 }
  );

  const snowSoftMat = applyPainterlySnowShader(
    new THREE.MeshStandardMaterial({
      color: 0xf0f4fc,
      roughness: 0.80,
      metalness: 0.02
    }),
    { glintStrength: 0.28, rimStrength: 0.26 }
  );

  const snowVertexMat = applyPainterlySnowShader(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.02
    }),
    { glintStrength: 0.26, rimStrength: 0.26 }
  );

  MATS = {
    sleighFiligreePack: tex.sleighFiligree,
    reindeerFurPack: tex.reindeerFur,
    shearlingFurPack: tex.shearlingFur,
    velvetQuiltPack: tex.velvetQuilt,
    saddleBlanketTex: tex.saddleBlanket,
    balloonCanvasTex: tex.balloonCanvas,
    snow: snowMat,
    snowSoft: snowSoftMat,
    snowVertex: snowVertexMat,
    pineVertex: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: tex.pineNeedle.map,
      normalMap: tex.pineNeedle.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.88,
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
      color: 0xfff6d8,
      emissive: 0xffa838,
      emissiveIntensity: 2.38, // Rich glowing honey-amber candlelight!
      roughness: 0.16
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
// 1. Painterly Nordic Twilight Sky Dome + Silky Multi-Curtain Aurora + Illustrated Winter Moon!
// ---------------------------------------------------------------------------
export function createSkyDome() {
  const tex = getTexturePack();
  const skyUniforms = {
    uTime: { value: 0 },
    uFever: { value: 0 },
    uActBlend: { value: 0 },
    uBeatPulse: { value: 0 }
  };

  const skyGeo = new THREE.SphereGeometry(520, 44, 30);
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
      uniform float uActBlend;
      uniform float uBeatPulse;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        float act2 = clamp(uActBlend, 0.0, 1.0);
        float act3 = clamp(uActBlend - 1.0, 0.0, 1.0);

        // Dynamic 3-Act Nordic Twilight Sky:
        // Act 1 (Pine Valley): Deep velvet sapphire -> Act 2 (Market): Rich teal-amethyst dusk -> Act 3 (Finale): Royal starlight indigo!
        vec3 horizon = mix(vec3(0.048, 0.062, 0.152), vec3(0.072, 0.058, 0.168), act2);
        horizon = mix(horizon, vec3(0.088, 0.056, 0.188), act3);
        vec3 midSky = mix(vec3(0.010, 0.024, 0.080), vec3(0.014, 0.024, 0.095), act3);
        vec3 zenith = vec3(0.0025, 0.007, 0.028);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.24, h));
        col = mix(col, zenith, smoothstep(0.18, 0.72, h));

        // Warm winter twilight & festive village horizon glow growing richer across Acts 2 & 3!
        float duskBand = exp(-pow((dir.y - 0.06) * 11.0, 2.0));
        vec3 duskCol = mix(vec3(0.16, 0.085, 0.14), vec3(0.24, 0.125, 0.16), act2 * 0.65 + act3 * 0.35);
        col += duskCol * duskBand * (0.78 + uBeatPulse * 0.12);

        // Silky Multi-Curtain Northern Lights breathing harmoniously with the live beat & Act progression!
        float wave1 = sin(dir.x * 5.2 + uTime * 0.42 + sin(dir.z * 3.4 + uTime * 0.26));
        float wave2 = cos(dir.x * 8.4 - uTime * 0.48 + dir.z * 4.1);
        float curtainFolds = pow(0.5 + 0.5 * sin(dir.x * 38.0 + wave1 * 3.2 + uTime * 0.95), 2.4);
        float fineShimmer = pow(0.5 + 0.5 * sin(dir.x * 74.0 - uTime * 1.45 + wave2 * 2.5), 3.0);

        float ribA = exp(-pow((dir.y - 0.21 - 0.044 * wave1) * 8.4, 2.0));
        float ribB = exp(-pow((dir.y - 0.31 + 0.036 * wave2) * 9.8, 2.0));
        float vertStreak = smoothstep(0.11, 0.23, dir.y) * smoothstep(0.55, 0.23, dir.y);

        vec3 aurEmerald = mix(vec3(0.04, 0.84, 0.60), vec3(0.12, 0.58, 0.98), 0.5 + 0.5 * wave1);
        vec3 aurGoldRose = mix(vec3(0.72, 0.28, 0.70), vec3(0.95, 0.58, 0.36), act3 * 0.55 + uFever * 0.35);
        vec3 aurCol = mix(aurEmerald, aurGoldRose, clamp((dir.y - 0.20) * 3.2 + act3 * 0.24 + uFever * 0.25, 0.0, 0.84));

        float aurPower = 0.62 + act2 * 0.16 + act3 * 0.22 + uFever * 0.32 + uBeatPulse * 0.16;
        float aurMask = (ribA * (0.42 + 0.88 * curtainFolds) + ribB * (0.36 + 0.56 * fineShimmer)) * vertStreak;
        col += aurCol * aurMask * aurPower;

        // Silver-rimmed painterly twilight cloud wisps catching moonlight!
        float c1 = sin(dir.x * 7.5 + uTime * 0.035) * cos(dir.z * 5.5 - dir.x * 3.5);
        float c2 = sin(dir.x * 15.0 - uTime * 0.05 + dir.z * 8.0) * 0.45;
        float cloudShape = smoothstep(0.22, 0.86, c1 + c2);
        float cloudBelt = exp(-pow((dir.y - 0.135) * 15.0, 2.0));
        col += vec3(0.08, 0.10, 0.17) * cloudShape * cloudBelt;

        // Crisp multi-brightness twinkling starfield sparkling subtly on every beat!
        vec2 starUv = dir.xz / max(dir.y + 0.42, 0.22) * 48.0;
        vec2 starCell = floor(starUv);
        vec2 starFrac = fract(starUv) - 0.5;
        float sVal = hash(starCell);
        if (sVal > 0.892 && dir.y > 0.08) {
          float dStar = length(starFrac);
          float dotGlow = smoothstep(0.19, 0.014, dStar);
          float twinkle = 0.50 + 0.44 * sin(uTime * 3.6 + sVal * 95.0) + uBeatPulse * 0.24;
          vec3 starCol = sVal > 0.96 ? vec3(1.38, 1.20, 0.94) : vec3(1.15, 1.24, 1.40);
          col += starCol * dotGlow * twinkle * smoothstep(0.08, 0.18, dir.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const dome = new THREE.Mesh(skyGeo, skyMat);
  const group = new THREE.Group();
  group.add(dome);

  // Illustrated Cratered Full Winter Moon positioned cleanly in the upper-right sky pocket!
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(13.6, 28, 28),
    new THREE.MeshBasicMaterial({ map: tex.moonMap, color: 0xfff8e6, fog: false })
  );
  moonMesh.rotation.y = -0.6;
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.warmGlowSprite,
      color: 0xffdfaa,
      transparent: true,
      opacity: 0.40,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    })
  );
  moonHalo.scale.set(60, 60, 1);
  const moonMist = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.cyanGlowSprite,
      color: 0x8eb0ee,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    })
  );
  moonMist.scale.set(104, 104, 1);
  moonGroup.add(moonMesh, moonHalo, moonMist);
  moonGroup.position.set(70, 66, -310);
  group.add(moonGroup);

  return { group, uniforms: skyUniforms, moonGroup };
}

// ---------------------------------------------------------------------------
// 2. Sculpted Craggy Moonlit Alpine Panorama with Custom Glacial-Ridge & Valley-Mist Shader!
//    (ZERO flat paper silhouettes — real snow couloirs, moonlit silver crests & misty foothills!)
// ---------------------------------------------------------------------------
export function createAlpineHorizon(centerZ = -135) {
  const group = new THREE.Group();

  const buildAlpineLayer = ({
    radiusTop,
    radiusBot,
    baseHeight,
    peakAmp,
    stretchZ,
    seed,
    rockCol,
    snowCol,
    mistCol,
    snowLine,
    mistHeight
  }) => {
    const radialSegs = 128;
    const heightSegs = 16;
    const geo = new THREE.CylinderGeometry(radiusTop, radiusBot, 1, radialSegs, heightSegs, true);
    const pos = geo.attributes.position;
    const uAttr = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const u = vy + 0.5; // 0 base -> 1 summit crest
      uAttr[i] = u;
      const ang = Math.atan2(vz, vx);

      // Sculptural Matterhorn / Dolomites sharp alpine peaks + secondary rocky arêtes!
      const w1 = Math.pow(1.0 - Math.abs(Math.sin(ang * 3.5 + seed)), 1.6);
      const w2 = Math.pow(1.0 - Math.abs(Math.sin(ang * 7.5 - seed * 1.4)), 1.45);
      const w3 = 0.5 + 0.5 * Math.cos(ang * 16.0 + seed * 2.1);
      const w4 = 0.5 + 0.5 * Math.sin(ang * 29.0 - seed * 0.7);
      const summitH = baseHeight + peakAmp * (w1 * 0.48 + w2 * 0.32 + w3 * 0.14 + w4 * 0.06);

      // Chiseled rocky ridge spurs & glacial valleys sweeping sharply down the alpine flanks
      const spur = 1.0 + Math.sin(ang * 16.0 + u * 2.8 + seed) * 0.095 * (1.0 - u * 0.22);
      pos.setXYZ(i, vx * spur, -8 + u * summitH, vz * spur * stretchZ);
    }

    geo.setAttribute('aHeightU', new THREE.BufferAttribute(uAttr, 1));
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      fog: false,
      uniforms: {
        uRockCol: { value: new THREE.Color(rockCol) },
        uSnowCol: { value: new THREE.Color(snowCol) },
        uMistCol: { value: new THREE.Color(mistCol) },
        uSnowLine: { value: snowLine },
        uMistHeight: { value: mistHeight }
      },
      vertexShader: /* glsl */ `
        attribute float aHeightU;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        varying float vU;
        void main() {
          vU = aHeightU;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * (-normal));
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uRockCol;
        uniform vec3 uSnowCol;
        uniform vec3 uMistCol;
        uniform float uSnowLine;
        uniform float uMistHeight;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        varying float vU;

        void main() {
          vec3 N = normalize(vNormalW);
          // Moonlit silver-cream directional key from upper-right!
          vec3 moonL = normalize(vec3(0.58, 0.68, -0.45));
          float ndl = max(dot(N, moonL), 0.0);

          // Dramatic Matterhorn-style rocky crag facets vs moonlit glacial snow ridges & couloirs!
          float ridgeWave = sin(vWorldPos.x * 0.065 + vWorldPos.y * 0.08) * 0.45
                          + cos(vWorldPos.x * 0.14 - vWorldPos.z * 0.09 + vWorldPos.y * 0.15) * 0.35
                          + sin(vWorldPos.x * 0.27 + vWorldPos.y * 0.22) * 0.20;
          float facetLight = smoothstep(0.16, 0.66, ndl + ridgeWave * 0.32);

          // Snow collects richly on sunlit ridges, couloirs & summit crests, leaving dramatic shadowed indigo cliffs!
          float summitCap = smoothstep(uSnowLine, uSnowLine + 0.26, vU + ridgeWave * 0.14);
          float snowMask = clamp(summitCap * (0.28 + 0.72 * facetLight) + smoothstep(0.84, 0.98, vU) * 0.65, 0.0, 1.0);

          vec3 rockLit = uRockCol * (0.48 + 0.75 * ndl);
          vec3 snowLit = uSnowCol * (0.42 + 0.72 * ndl);
          vec3 col = mix(rockLit, snowLit, snowMask);

          // Crisp silvery-champagne moonlight rim glow hugging the top jagged alpine crests!
          float crestRim = smoothstep(0.82, 0.995, vU) * (0.30 + 0.70 * ndl);
          col += vec3(0.42, 0.50, 0.68) * crestRim * 0.48;

          // Dreamy luminous twilight valley mist pooling softly around the mountain bases!
          float mist = 1.0 - smoothstep(0.0, uMistHeight, vU);
          col = mix(col, uMistCol, mist * 0.85);

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, centerZ);
    return mesh;
  };

  // Near sculpted misty foothills (deep cobalt-indigo granite cliffs + crisp moonlit snow spurs!)
  group.add(
    buildAlpineLayer({
      radiusTop: 158,
      radiusBot: 186,
      baseHeight: 16,
      peakAmp: 34,
      stretchZ: 1.42,
      seed: 0.6,
      rockCol: 0x0e1936,
      snowCol: 0x7c96c6,
      mistCol: 0x162447,
      snowLine: 0.54,
      mistHeight: 0.44
    })
  );

  // Towering far glacial Alps rising dramatically into the midnight aurora & Moon!
  group.add(
    buildAlpineLayer({
      radiusTop: 235,
      radiusBot: 265,
      baseHeight: 40,
      peakAmp: 52,
      stretchZ: 1.38,
      seed: 2.35,
      rockCol: 0x142248,
      snowCol: 0xb6ccf0,
      mistCol: 0x1d2b52,
      snowLine: 0.52,
      mistHeight: 0.46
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

  // Cozy festive evergreen garland draped gracefully across the porch beam!
  const pgPts = [
    new THREE.Vector3(-1.02, 2.32, 1.18),
    new THREE.Vector3(0.0, 2.08, 1.24),
    new THREE.Vector3(1.02, 2.32, 1.18)
  ];
  const porchGarland = new THREE.Mesh(createLoftedTube(pgPts, () => 0.085, 8, 5), m.emeraldVelvet);

  porchGroup.add(step1, step2, porchRoof, door, doorArch, wreath, wreathBow, pCap, pBulb, pHalo, porchGarland);
  bodyGroup.add(porchGroup);

  // 6. Recessed Glowing Storybook Windows (Cozy Candlelit Eve -> Radiant Golden Hearth on delivery!)
  const windowMat = new THREE.MeshStandardMaterial({
    map: tex.windows.sleeping,
    emissive: 0xa45e28,
    emissiveMap: tex.windows.sleeping,
    emissiveIntensity: 0.78,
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

  // Cozy Illuminated Storybook Gable Attic Windows + Carved Oak Roof Finials (front & back gables!)
  const atticY = roofY + roofH * 0.44;
  [1, -1].forEach((gz) => {
    const awZ = gz * (upperD * 0.5 + 0.04);
    const awRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 6, 14), trimMat);
    awRing.position.set(0, atticY, awZ);
    const awGlass = new THREE.Mesh(new THREE.CircleGeometry(0.39, 14), windowMat);
    awGlass.position.set(0, atticY, awZ + gz * 0.02);
    if (gz < 0) awGlass.rotation.y = Math.PI;
    const awCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.06), trimMat);
    awCrossH.position.set(0, atticY, awZ + gz * 0.04);
    const awCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.06), trimMat);
    awCrossV.position.set(0, atticY, awZ + gz * 0.04);
    bodyGroup.add(awRing, awGlass, awCrossH, awCrossV);

    // Carved fairytale timber finial spire crowning the roof gable peak!
    const finialShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.78, 6), trimMat);
    finialShaft.position.set(0, roofY + roofH + 0.32, gz * (upperD * 0.5 + 0.52));
    const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), m.gold);
    finialOrb.position.set(0, roofY + roofH + 0.72, gz * (upperD * 0.5 + 0.52));
    bodyGroup.add(finialShaft, finialOrb);
  });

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

  const porchGlow = createGlowSprite('warm', 6.8, 0.28);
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
// 9. Ornate Nordic Carved-Timber & Evergreen Garland Market Archway!
//    (isGrandGateway adds double festive swags, twin golden wreaths & starlight crest!)
// ---------------------------------------------------------------------------
export function createGarlandArchway(spanWidth = 10.6, archHeight = 10.2, { isGrandGateway = false } = {}) {
  const m = getMats();
  const group = new THREE.Group();

  [-1, 1].forEach((side) => {
    const px = side * (spanWidth * 0.5);
    // Octagonal carved alpine riverstone pier plinth with snow collar
    const stonePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.74, 1.55, 8), m.stone);
    stonePlinth.position.set(px, 0.77, 0);
    const plinthSnow = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.14, 6, 12), m.snowSoft);
    plinthSnow.rotation.x = Math.PI / 2;
    plinthSnow.position.set(px, 1.56, 0);

    // Graceful slender carved oak column wrapped with brass collars & crimson holiday ribbon bands!
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, archHeight - 1.1, 8), m.woodOak);
    post.position.set(px, archHeight * 0.5 + 0.45, 0);
    post.castShadow = true;

    [2.6, 5.0, 7.4].forEach((ry, idx) => {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.065, 6, 12),
        idx % 2 === 0 ? m.gold : m.redLacquer
      );
      band.rotation.x = Math.PI / 2;
      band.position.set(px, ry, 0);
      group.add(band);
    });

    // Lush tied evergreen bough collar with crimson bow halfway up each pier
    const postWreath = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 6, 12), m.emeraldVelvet);
    postWreath.rotation.x = Math.PI / 2;
    postWreath.position.set(px, archHeight * 0.78, 0);

    // Sculpted storybook lantern-turret cap dusted with snow + golden brass finial!
    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.36, 8), m.woodWarm);
    capBase.position.set(px, archHeight - 0.04, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.68, 8), m.snowSoft);
    cap.position.set(px, archHeight + 0.42, 0);
    const topFinial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), m.gold);
    topFinial.position.set(px, archHeight + 0.82, 0);

    // Ornate curved wrought-iron bracket + glowing honey carriage lantern!
    const armPts = [
      new THREE.Vector3(px, archHeight * 0.66, 0),
      new THREE.Vector3(px - side * 0.58, archHeight * 0.70, 0),
      new THREE.Vector3(px - side * 0.96, archHeight * 0.64, 0)
    ];
    const bracket = new THREE.Mesh(createLoftedTube(armPts, () => 0.052, 8, 6), m.ironDark);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.24, 6), m.ironDark);
    lampCap.position.set(px - side * 0.96, archHeight * 0.64 - 0.06, 0);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.15, 0.40, 6), m.warmLantern);
    lamp.position.set(px - side * 0.96, archHeight * 0.64 - 0.35, 0);
    const glow = createGlowSprite('warm', 3.1, 0.60);
    glow.position.copy(lamp.position);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 5.6, 10, 1, true), m.volumetricCone);
    cone.position.set(px - side * 0.96, archHeight * 0.64 - 3.1, 0);

    group.add(stonePlinth, plinthSnow, post, postWreath, capBase, cap, topFinial, bracket, lampCap, lamp, glow, cone);
  });

  // Lush draped evergreen catenary garland with radiant jewel bulbs!
  const pts = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = THREE.MathUtils.lerp(-spanWidth * 0.5, spanWidth * 0.5, u);
    const sag = Math.sin(u * Math.PI) * (isGrandGateway ? 1.25 : 1.55);
    pts.push(new THREE.Vector3(x, archHeight - 0.32 - sag, 0));
  }
  const garland = new THREE.Mesh(createLoftedTube(pts, (t) => 0.22 + Math.sin(t * Math.PI) * 0.09, 20, 7), m.emeraldVelvet);
  group.add(garland);

  // Grand Gateway double arched upper timber & gilded crest for Act 2/3 landmark entrances!
  if (isGrandGateway) {
    const archPts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const x = THREE.MathUtils.lerp(-spanWidth * 0.5, spanWidth * 0.5, u);
      const rise = Math.sin(u * Math.PI) * 1.95;
      archPts.push(new THREE.Vector3(x, archHeight - 0.15 + rise, 0));
    }
    const timberArch = new THREE.Mesh(createLoftedTube(archPts, () => 0.17, 20, 7), m.woodWarm);
    const snowArch = new THREE.Mesh(
      createLoftedTube(archPts.map((v) => new THREE.Vector3(v.x, v.y + 0.14, v.z)), () => 0.13, 18, 6),
      m.snowSoft
    );
    const crownStar = createStarMesh(0.76);
    crownStar.position.set(0, archHeight + 2.22, 0);
    const crownGlow = createGlowSprite('warm', 4.6, 0.64);
    crownGlow.position.copy(crownStar.position);
    group.add(timberArch, snowArch, crownStar, crownGlow);
  }

  const bulbPalette = [0xffe078, 0xff5a68, 0xffd262, 0x56eba4];
  for (let i = 1; i < segs; i++) {
    const p = pts[i];
    const col = bulbPalette[i % bulbPalette.length];
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 7, 7),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 2.5,
        roughness: 0.18
      })
    );
    bulb.position.set(p.x, p.y - 0.24, 0);
    group.add(bulb);
  }

  const centerP = pts[Math.floor(segs / 2)];
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.25, 8, 18), m.emeraldVelvet);
  wreath.position.set(centerP.x, centerP.y - 0.54, 0);
  const ribbonBow = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), m.redLacquer);
  ribbonBow.position.set(centerP.x, centerP.y - 1.32, 0.14);
  const starCenter = createStarMesh(0.50);
  starCenter.position.set(centerP.x, centerP.y - 0.54, 0.14);
  const centerGlow = createGlowSprite('warm', 3.4, 0.54);
  centerGlow.position.set(centerP.x, centerP.y - 0.54, 0);
  group.add(wreath, ribbonBow, starCenter, centerGlow);

  return group;
}

// Nordic "Lykta" Glowing Snowball Candle Lanterns (2 InstancedMesh Draw Calls for 28 Lanterns!)
export function createInstancedSnowLanterns(specs) {
  const m = getMats();
  const group = new THREE.Group();
  if (!specs.length) return group;

  // Build 1 prototype stacked snowball pyramid (base ring + upper ring -> merged into 1 geo!)
  const snowProto = new THREE.Group();
  const ballGeo = new THREE.SphereGeometry(0.15, 7, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = new THREE.Mesh(ballGeo, m.snowSoft);
    b.position.set(Math.cos(a) * 0.24, 0.14, Math.sin(a) * 0.24);
    snowProto.add(b);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const b = new THREE.Mesh(ballGeo, m.snowSoft);
    b.scale.setScalar(0.84);
    b.position.set(Math.cos(a) * 0.14, 0.34, Math.sin(a) * 0.14);
    snowProto.add(b);
  }
  const topCap = new THREE.Mesh(ballGeo, m.snowSoft);
  topCap.scale.setScalar(0.75);
  topCap.position.set(0, 0.48, 0);
  snowProto.add(topCap);
  mergeGroupByMaterial(snowProto);

  const shellMesh = snowProto.children[0];
  const shellIM = new THREE.InstancedMesh(shellMesh.geometry, m.snowSoft, specs.length);
  const coreIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 7, 6), m.warmLantern, specs.length);
  shellIM.frustumCulled = false;
  coreIM.frustumCulled = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    dummy.position.set(sp.x, sp.y || 0, sp.z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(sp.scale || 1.15);
    dummy.updateMatrix();
    shellIM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(sp.x, (sp.y || 0) + 0.22 * (sp.scale || 1.15), sp.z);
    dummy.updateMatrix();
    coreIM.setMatrixAt(i, dummy.matrix);
  }
  shellIM.instanceMatrix.needsUpdate = true;
  coreIM.instanceMatrix.needsUpdate = true;
  group.add(shellIM, coreIM);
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

  // Heirloom Victorian Striped Crimson, Cream & Gold-Star Hot-Air Balloon Envelope!
  const envProf = [
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.86, 0.68),
    new THREE.Vector2(1.36, 1.52),
    new THREE.Vector2(1.32, 2.22),
    new THREE.Vector2(0.76, 2.74),
    new THREE.Vector2(0.0, 2.90)
  ];
  if (!m.balloonMat) {
    m.balloonMat = new THREE.MeshStandardMaterial({
      map: m.balloonCanvasTex,
      roughness: 0.48,
      metalness: 0.08
    });
  }
  const envelope = new THREE.Mesh(new THREE.LatheGeometry(envProf, 18), m.balloonMat);
  envelope.position.y = 0.85;
  const eqBand = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.085, 8, 22), m.gold);
  eqBand.rotation.x = Math.PI / 2;
  eqBand.position.y = 2.48;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 14), m.gold);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.86;
  const topFinial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), m.gold);
  topFinial.position.y = 3.82;
  group.add(envelope, eqBand, collar, topFinial);

  // 4 slender golden brass rigging cords suspending the fluted jingle bell!
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + Math.PI / 4;
    const cordPts = [
      new THREE.Vector3(Math.cos(a) * 0.40, 0.86, Math.sin(a) * 0.40),
      new THREE.Vector3(Math.cos(a) * 0.16, 0.35, Math.sin(a) * 0.16)
    ];
    group.add(new THREE.Mesh(createLoftedTube(cordPts, () => 0.024, 3, 5), m.gold));
  }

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
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  const history = Array.from({ length: segments }, () => new THREE.Vector3());
  let initialized = false;
  const cGold = new THREE.Color(0xffe188);
  const cAurora = new THREE.Color(0xffb45c);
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

      const halfBaseW = 0.068 + feverBlend * 0.042 + beatPulse * 0.022;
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

        const fade = u * u * u * (0.64 + feverBlend * 0.34);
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

// ---------------------------------------------------------------------------
// 16. Ornate Gilded Sky-Boost Hoop (Steer Santa's Sleigh Through for Turbo + Points!)
// ---------------------------------------------------------------------------
export function createSkyBoostHoop(id, x, y, z, yaw = 0) {
  const m = getMats();
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = yaw;

  const radius = 3.15;
  // Sculpted brass filigree outer ring wrapped with evergreen boughs & crimson bow!
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.16, 8, 32), m.gold);
  const pineWrap = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.16, 0.12, 6, 28), m.emeraldVelvet);

  // Shimmering inner starlight speed-portal halo
  const portalMat = new THREE.MeshBasicMaterial({
    color: 0xffe98a,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const innerHalo = new THREE.Mesh(new THREE.RingGeometry(radius - 0.65, radius - 0.08, 32), portalMat);

  // Rotating 4-star compass accents around the hoop rim
  const spinner = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const star = createStarMesh(0.38);
    star.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    spinner.add(star);
  }
  const topBow = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), m.redLacquer);
  topBow.position.set(0, radius + 0.24, 0.10);

  const glow = createGlowSprite('warm', 7.4, 0.34);
  group.add(outerRing, pineWrap, innerHalo, spinner, topBow, glow);

  return {
    id,
    group,
    spinner,
    portalMat,
    basePos: new THREE.Vector3(x, y, z),
    passed: false,
    phase: id * 1.3,
    radius
  };
}

// ---------------------------------------------------------------------------
// 17. Mischievous Frost-Gremlin Giant Ice Snowball (Tap to Counter-Shatter or Swerve!)
// ---------------------------------------------------------------------------
export function createGremlinSnowball(startPos) {
  const group = new THREE.Group();
  group.position.copy(startPos);

  // Faceted glowing frost-crystal giant snowball core
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xdff6ff,
    emissive: 0x38c8ff,
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.15,
    flatShading: true
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.86, 1), coreMat);

  // Spiky frost shards orbiting the snowball so it reads unmistakably as an active hazard!
  const spikeMat = new THREE.MeshBasicMaterial({ color: 0x9ef4ff });
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 5), spikeMat);
    const phi = Math.acos(1 - 2 * ((i + 0.5) / 6));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    spike.position.set(
      Math.sin(phi) * Math.cos(theta) * 0.85,
      Math.cos(phi) * 0.85,
      Math.sin(phi) * Math.sin(theta) * 0.85
    );
    spike.lookAt(spike.position.clone().multiplyScalar(2));
    spike.rotateX(Math.PI / 2);
    core.add(spike);
  }

  // High-contrast Crimson-Gold Counter-Shatter Target Reticle (always faces camera!)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xff5a6a,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide
  });
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.52, 24), ringMat);
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: 0xfff0a0,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.72, 24), pulseRingMat);

  const glow = createGlowSprite('cyan', 4.6, 0.62);
  group.add(core, targetRing, pulseRing, glow);

  return {
    group,
    core,
    targetRing,
    pulseRing,
    pulseRingMat
  };
}
