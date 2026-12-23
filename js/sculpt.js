import * as THREE from '../vendor/three.module.min.js';

// High-Craft Procedural 3D Sculpture Library (Zero Simple Primitives!)
// Builds organic variable-radius lofted tubes, volumetric fluted snow-laden pine trees,
// Tiny-Glade curved-eave storybook roofs with sculpted snow pillows, anatomical articulated
// reindeer with branching curved antlers, and a collector-grade Baroque sleigh & Santa!

// ---------------------------------------------------------------------------
// 0. Enhanced Pure-Three.js Static Geometry Batcher (Preserves UVs & Vertex Colors!)
// ---------------------------------------------------------------------------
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
    let anyColor = false;
    const prepared = [];

    for (const { mesh, localMat } of items) {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      g.applyMatrix4(localMat);
      if (!g.attributes.normal) g.computeVertexNormals();
      const count = g.attributes.position.count;
      totalVerts += count;
      if (mesh.castShadow) anyCast = true;
      if (mesh.receiveShadow) anyRecv = true;
      if (g.attributes.color) anyColor = true;
      prepared.push({ g, count });
      toRemove.push(mesh);
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const colArr = anyColor ? new Float32Array(totalVerts * 3) : null;
    if (colArr) colArr.fill(1);
    let offset = 0;

    for (const { g, count } of prepared) {
      posArr.set(g.attributes.position.array, offset * 3);
      normArr.set(g.attributes.normal.array, offset * 3);
      if (g.attributes.uv) {
        uvArr.set(g.attributes.uv.array, offset * 2);
      }
      if (colArr && g.attributes.color) {
        colArr.set(g.attributes.color.array, offset * 3);
      }
      offset += count;
      g.dispose();
    }

    const mergedGeo = new THREE.BufferGeometry();
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    if (colArr) mergedGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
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

// Merge an array of BufferGeometries (all sharing same attribute layout) into one BufferGeometry
export function mergeRawGeometries(geos) {
  let totalVerts = 0;
  let hasColor = false;
  const nonIdx = geos.map((src) => {
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.color) hasColor = true;
    totalVerts += g.attributes.position.count;
    return g;
  });

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const col = hasColor ? new Float32Array(totalVerts * 3) : null;
  if (col) col.fill(1);

  let off = 0;
  for (const g of nonIdx) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, off * 3);
    norm.set(g.attributes.normal.array, off * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
    if (col && g.attributes.color) col.set(g.attributes.color.array, off * 3);
    off += c;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

// ---------------------------------------------------------------------------
// 1. Variable-Radius Organic Lofted Tube (Antlers, Sleigh Runners, Necks, Hat, Reins!)
// ---------------------------------------------------------------------------
export function createLoftedTube(
  points,
  radiusFn,
  tubularSegs = 16,
  radialSegs = 8,
  { scaleX = 1, scaleY = 1, capEnds = true } = {}
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const verts = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = Math.max(0.002, radiusFn(t));

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta) * scaleX;
      const sin = Math.sin(theta) * scaleY;

      v.copy(p)
        .addScaledVector(N, cos * r)
        .addScaledVector(B, sin * r);
      verts.push(v.x, v.y, v.z);
      uvs.push(u, t);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  if (capEnds) {
    // Start cap
    const startCenterIdx = verts.length / 3;
    const p0 = curve.getPointAt(0);
    verts.push(p0.x, p0.y, p0.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegs; j++) {
      indices.push(startCenterIdx, j + 1, j);
    }
    // End cap
    const endCenterIdx = verts.length / 3;
    const p1 = curve.getPointAt(1);
    verts.push(p1.x, p1.y, p1.z);
    uvs.push(0.5, 1);
    const lastRing = tubularSegs * stride;
    for (let j = 0; j < radialSegs; j++) {
      indices.push(endCenterIdx, lastRing + j, lastRing + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// 2. Sculpted 3D Volumetric Multi-Lobed Evergreen Bough Whorl + Snow Mantle!
//    (ZERO flat paper cards, ZERO primitive cones, baked Painterly AO vertex colors!)
// ---------------------------------------------------------------------------
export function createSculptedBoughTier({
  yBase = 0,
  radius = 2.0,
  height = 1.6,
  lobes = 7,
  lobeDepth = 0.21,
  droop = 0.42,
  phase = 0,
  seed = 1,
  includeSnow = true,
  segMult = 2,
  hueVariant = 0
} = {}) {
  const segR = lobes * segMult;
  const profile = [
    { u: 0.0, rMult: 0.08, yMult: 1.0, ao: 0.92, lobeAmt: 0.08 },
    { u: 0.45, rMult: 0.64, yMult: 0.52, ao: 0.88, lobeAmt: 0.60 },
    { u: 0.86, rMult: 1.0, yMult: 0.02, ao: 1.0, lobeAmt: 1.0 },
    { u: 1.0, rMult: 0.20, yMult: 0.08, ao: 0.28, lobeAmt: 0.16 }
  ];

  // Deep velvety Nordic boreal conifer palettes (lets golden village lanterns & warm roofs POP dramatically!)
  const palettes = [
    [0x091f1d, 0x17483a, 0x2a6952], // Deep Boreal Spruce
    [0x0c212b, 0x1c4f57, 0x357479], // Frosted Alpine Blue-Spruce
    [0x0c2219, 0x1c5236, 0x32724d]  // Rich Woodland Cedar
  ];
  const pal = palettes[hueVariant % palettes.length];
  const cShadow = new THREE.Color(pal[0]);
  const cMid = new THREE.Color(pal[1]);
  const cTip = new THREE.Color(pal[2]);
  const tmpC = new THREE.Color();

  const verts = [];
  const uvs = [];
  const cols = [];
  const indices = [];

  for (let ri = 0; ri < profile.length; ri++) {
    const pr = profile[ri];
    for (let j = 0; j <= segR; j++) {
      const t = j / segR;
      const ang = t * Math.PI * 2;
      const lobeCos = 0.5 + 0.5 * Math.cos(ang * lobes + phase);
      const lobe = Math.pow(lobeCos, 1.15);
      const organic = 1.0 + 0.09 * Math.sin(ang * 3.0 + seed * 1.7) + 0.06 * Math.cos(ang * 5.0 - seed);

      const r = radius * pr.rMult * organic * (1.0 - lobeDepth * pr.lobeAmt * (1.0 - lobe));
      const tipDroop = -droop * lobe * pr.lobeAmt * (ri === 2 ? 1.0 : 0.4);
      const y = yBase + height * pr.yMult + tipDroop;

      verts.push(Math.cos(ang) * r, y, Math.sin(ang) * r);
      uvs.push(t * 2.0, pr.u);

      if (pr.ao < 0.6) {
        tmpC.lerpColors(cShadow, cMid, pr.ao / 0.6);
      } else {
        tmpC.lerpColors(cMid, cTip, ((pr.ao - 0.6) / 0.4) * (0.45 + 0.55 * lobe));
      }
      cols.push(tmpC.r, tmpC.g, tmpC.b);
    }
  }

  const stride = segR + 1;
  for (let ri = 0; ri < profile.length - 1; ri++) {
    for (let j = 0; j < segR; j++) {
      const a = ri * stride + j;
      const b = (ri + 1) * stride + j;
      const c = (ri + 1) * stride + j + 1;
      const d = ri * stride + j + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const foliageGeo = new THREE.BufferGeometry();
  foliageGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  foliageGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  foliageGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  foliageGeo.setIndex(indices);
  foliageGeo.computeVertexNormals();

  let snowGeo = null;
  if (includeSnow) {
    // Organic sculpted snow cushions perched gracefully on the UPPER 55% of each evergreen bough
    // (exposes lush dark textured pine needles around the lower bough fringe -> zero stark white sawtooth!)
    const snowProf = [
      { rMult: 0.08, yMult: 1.03, thick: 0.14, lobeAmt: 0.10, colT: 1.0 },
      { rMult: 0.54, yMult: 0.62, thick: 0.20, lobeAmt: 0.56, colT: 0.92 },
      { rMult: 0.78, yMult: 0.30, thick: 0.15, lobeAmt: 0.85, colT: 0.68 },
      { rMult: 0.72, yMult: 0.20, thick: 0.01, lobeAmt: 0.82, colT: 0.24 }
    ];
    const sVerts = [];
    const sUvs = [];
    const sCols = [];
    const sIdx = [];
    const sCrest = new THREE.Color(0xf6f7fc);
    const sEdge = new THREE.Color(0xaabce2);

    for (let ri = 0; ri < snowProf.length; ri++) {
      const pr = snowProf[ri];
      for (let j = 0; j <= segR; j++) {
        const t = j / segR;
        const ang = t * Math.PI * 2;
        const lobeCos = 0.5 + 0.5 * Math.cos(ang * lobes + phase);
        const lobe = Math.pow(lobeCos, 1.1);
        const organic = 1.0 + 0.09 * Math.sin(ang * 3.0 + seed * 1.7) + 0.06 * Math.cos(ang * 5.0 - seed);

        const snowReach = 0.84 + 0.18 * lobe;
        const r = radius * pr.rMult * organic * (1.0 - (lobeDepth * 0.95) * pr.lobeAmt * (1.0 - lobe)) * snowReach;
        const tipDroop = -droop * lobe * pr.lobeAmt * (ri >= 2 ? 0.68 : 0.36);
        const pillowLift = pr.thick * (0.68 + 0.42 * lobe);
        const y = yBase + height * pr.yMult + tipDroop + pillowLift;

        sVerts.push(Math.cos(ang) * r, y, Math.sin(ang) * r);
        sUvs.push(t * 2.0, ri / (snowProf.length - 1));
        tmpC.lerpColors(sEdge, sCrest, pr.colT);
        sCols.push(tmpC.r, tmpC.g, tmpC.b);
      }
    }

    for (let ri = 0; ri < snowProf.length - 1; ri++) {
      for (let j = 0; j < segR; j++) {
        const a = ri * stride + j;
        const b = (ri + 1) * stride + j;
        const c = (ri + 1) * stride + j + 1;
        const d = ri * stride + j + 1;
        sIdx.push(a, d, b, b, d, c);
      }
    }

    snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(sVerts, 3));
    snowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUvs, 2));
    snowGeo.setAttribute('color', new THREE.Float32BufferAttribute(sCols, 3));
    snowGeo.setIndex(sIdx);
    snowGeo.computeVertexNormals();
  }

  return { foliageGeo, snowGeo };
}

// Build 3 distinct sculpted 3D Pine Tree Archetypes for InstancedMesh Forest!
export function createSculptedPineArchetype(variant = 0) {
  const foliageGeos = [];
  const snowGeos = [];

  // Tapered organic gnarled trunk extending -0.95 below y=0 so hills NEVER expose floating roots!
  const trunkH = variant === 0 ? 5.6 : variant === 1 ? 4.8 : 6.1;
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.44, trunkH + 0.95, 7, 2);
  trunkGeo.translate(0, (trunkH - 0.95) * 0.5, 0);
  const tCount = trunkGeo.attributes.position.count;
  const tCols = new Float32Array(tCount * 3);
  const barkBot = new THREE.Color(0x281912);
  const barkTop = new THREE.Color(0x4a2e1d);
  const tmp = new THREE.Color();
  for (let i = 0; i < tCount; i++) {
    const ty = THREE.MathUtils.clamp((trunkGeo.attributes.position.getY(i) + 1.0) / (trunkH + 1), 0, 1);
    tmp.lerpColors(barkBot, barkTop, ty);
    tCols[i * 3] = tmp.r;
    tCols[i * 3 + 1] = tmp.g;
    tCols[i * 3 + 2] = tmp.b;
  }
  trunkGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
  foliageGeos.push(trunkGeo);

  // Distinct sculptural silhouettes per archetype (lowest tier nestled lushly into the snow!)
  const configs = [
    [
      { y: 0.72, r: 2.24, h: 1.85, lobes: 8, droop: 0.48 },
      { y: 2.05, r: 1.82, h: 1.65, lobes: 7, droop: 0.42 },
      { y: 3.30, r: 1.44, h: 1.50, lobes: 7, droop: 0.35 },
      { y: 4.42, r: 1.04, h: 1.32, lobes: 6, droop: 0.28 },
      { y: 5.38, r: 0.64, h: 1.18, lobes: 5, droop: 0.18 }
    ],
    [
      { y: 0.58, r: 2.52, h: 1.78, lobes: 9, droop: 0.52 },
      { y: 1.80, r: 2.02, h: 1.58, lobes: 8, droop: 0.44 },
      { y: 2.96, r: 1.54, h: 1.44, lobes: 7, droop: 0.35 },
      { y: 3.98, r: 1.04, h: 1.28, lobes: 6, droop: 0.24 },
      { y: 4.82, r: 0.56, h: 1.05, lobes: 5, droop: 0.15 }
    ],
    [
      { y: 0.85, r: 2.10, h: 1.88, lobes: 7, droop: 0.45 },
      { y: 2.25, r: 1.72, h: 1.70, lobes: 7, droop: 0.40 },
      { y: 3.60, r: 1.35, h: 1.55, lobes: 6, droop: 0.32 },
      { y: 4.82, r: 0.96, h: 1.42, lobes: 6, droop: 0.25 },
      { y: 5.88, r: 0.58, h: 1.25, lobes: 5, droop: 0.16 }
    ]
  ][variant % 3];

  configs.forEach((cfg, idx) => {
    const { foliageGeo, snowGeo } = createSculptedBoughTier({
      yBase: cfg.y,
      radius: cfg.r,
      height: cfg.h,
      lobes: cfg.lobes,
      lobeDepth: 0.21,
      droop: cfg.droop,
      phase: idx * 0.72 + variant * 1.1,
      seed: variant * 11 + idx * 3 + 1,
      includeSnow: true,
      segMult: 2,
      hueVariant: variant
    });
    foliageGeos.push(foliageGeo);
    if (snowGeo) snowGeos.push(snowGeo);
  });

  const mergedBody = mergeRawGeometries(foliageGeos);
  const mergedSnow = mergeRawGeometries(snowGeos);
  foliageGeos.forEach((g) => g.dispose());
  snowGeos.forEach((g) => g.dispose());
  return { bodyGeo: mergedBody, snowGeo: mergedSnow };
}

// ---------------------------------------------------------------------------
// 3. Sculpted Snow-Capped Alpine Granite Boulder (Tiny Glade Valley Rocks!)
// ---------------------------------------------------------------------------
export function createSculptedBoulderGeo(seed = 1) {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n1 = Math.sin(x * 2.4 + seed) * Math.cos(z * 2.1 - seed * 0.7);
    const n2 = Math.cos(y * 3.1 + x * 1.9 + seed * 1.4);
    const disp = 1.0 + n1 * 0.22 + n2 * 0.14;
    x *= disp * 1.25;
    z *= disp * 1.12;
    y = y > 0 ? y * disp * 0.85 : y * 0.55; // Settled broad base
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  // Vertex-color granite slate body + thick moonlit snow blanket on top faces!
  const norm = geo.attributes.normal;
  const cols = new Float32Array(pos.count * 3);
  const rockDark = new THREE.Color(0x3a465c);
  const rockLight = new THREE.Color(0x5c687e);
  const snowCol = new THREE.Color(0xeef2fc);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    const py = pos.getY(i);
    if (ny > 0.42 && py > -0.1) {
      const s = THREE.MathUtils.clamp((ny - 0.42) / 0.24, 0, 1);
      tmp.lerpColors(rockLight, snowCol, s);
    } else {
      const shade = THREE.MathUtils.clamp((py + 0.5) * 0.8, 0, 1);
      tmp.lerpColors(rockDark, rockLight, shade);
    }
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

// ---------------------------------------------------------------------------
// 4. Tiny-Glade Concave Curved-Eave Storybook Roof + Pillowy Sculpted Snow Mantle!
// ---------------------------------------------------------------------------
export function createCurvedStorybookRoof({
  width,
  depth,
  roofHeight,
  overhangX = 0.72,
  overhangZ = 0.65,
  sag = 0.24,
  roofMat,
  snowMat,
  trimMat,
  wallMat
}) {
  const group = new THREE.Group();
  const halfW = width * 0.5 + overhangX;
  const totalD = depth + overhangZ * 2;

  // Profile curve from ridge (t=0) down to gracefully upturned storybook eaves (t=1)
  const roofCurveY = (t) => roofHeight * Math.pow(1.0 - t, 1.0 + sag * 1.45);
  const roofCurveX = (t) => halfW * t;

  // 1. Curved triangular gable wall fill matching the exact swooping roofline!
  const gableShape = new THREE.Shape();
  const gSteps = 10;
  gableShape.moveTo(-width * 0.5, 0);
  gableShape.lineTo(width * 0.5, 0);
  const innerTMax = (width * 0.5) / halfW;
  for (let i = gSteps; i >= 0; i--) {
    const t = (i / gSteps) * innerTMax;
    gableShape.lineTo(roofCurveX(t), roofCurveY(t) - 0.06);
  }
  for (let i = 1; i <= gSteps; i++) {
    const t = (i / gSteps) * innerTMax;
    gableShape.lineTo(-roofCurveX(t), roofCurveY(t) - 0.06);
  }
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth, bevelEnabled: false });
  gableGeo.translate(0, 0, -depth * 0.5);
  const gableMesh = new THREE.Mesh(gableGeo, wallMat);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  group.add(gableMesh);

  // 2. Sculpted Curved Shingled Roof Surface (both sides + thick soffit underside)
  const buildCurvedSurface = (yOffset, thickness, zExtra, xExtra, scallopAmp, mat, isSnow) => {
    const segU = 5; // Ridge to eave (smooth curved profile, ultra-lean tris!)
    const segV = 5; // Front to back
    const halfD = totalD * 0.5 + zExtra;
    const verts = [];
    const uvs = [];
    const idx = [];

    [-1, 1].forEach((side) => {
      const baseV = verts.length / 3;
      // Top skin
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        const z = THREE.MathUtils.lerp(-halfD, halfD, v);
        // Subtle organic ridge sag in center like an antique European fairytale cottage!
        const ridgeDip = -Math.sin(v * Math.PI) * 0.09;
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const x = side * (roofCurveX(u) + xExtra * u);
          const puff = isSnow ? Math.sin(u * Math.PI) * 0.18 + Math.sin(v * Math.PI * 4) * scallopAmp * u : 0;
          const y = roofCurveY(u) + yOffset + ridgeDip * (1.0 - u * 0.4) + puff;
          verts.push(x, y, z);
          uvs.push(v * 2.0, u * 1.8);
        }
      }
      // Bottom/rim skin so the roof & snow blanket have rich plump 3D thickness!
      const botBase = verts.length / 3;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        const z = THREE.MathUtils.lerp(-halfD, halfD, v);
        const ridgeDip = -Math.sin(v * Math.PI) * 0.09;
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const x = side * (roofCurveX(u) + xExtra * u * 0.92);
          const y = roofCurveY(u) + yOffset - thickness + ridgeDip * (1.0 - u * 0.4);
          verts.push(x, y, z);
          uvs.push(v * 2.0, u * 1.8);
        }
      }

      const st = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = baseV + iv * st + iu;
          const b = baseV + (iv + 1) * st + iu;
          const c = baseV + (iv + 1) * st + iu + 1;
          const d = baseV + iv * st + iu + 1;
          if (side > 0) idx.push(a, b, d, b, c, d);
          else idx.push(a, d, b, b, d, c);

          const ba = botBase + iv * st + iu;
          const bb = botBase + (iv + 1) * st + iu;
          const bc = botBase + (iv + 1) * st + iu + 1;
          const bd = botBase + iv * st + iu + 1;
          if (side > 0) idx.push(ba, bd, bb, bb, bd, bc);
          else idx.push(ba, bb, bd, bb, bc, bd);
        }
      }
      // Stitch front & back gable edges + eave outer rim
      for (let iu = 0; iu < segU; iu++) {
        // Front edge (iv = segV)
        const fA = baseV + segV * st + iu;
        const fB = baseV + segV * st + iu + 1;
        const fC = botBase + segV * st + iu + 1;
        const fD = botBase + segV * st + iu;
        if (side > 0) idx.push(fA, fD, fB, fB, fD, fC);
        else idx.push(fA, fB, fD, fB, fC, fD);
        // Back edge (iv = 0)
        const rA = baseV + iu;
        const rB = baseV + iu + 1;
        const rC = botBase + iu + 1;
        const rD = botBase + iu;
        if (side > 0) idx.push(rA, rB, rD, rB, rC, rD);
        else idx.push(rA, rD, rB, rB, rD, rC);
      }
      for (let iv = 0; iv < segV; iv++) {
        const eA = baseV + iv * st + segU;
        const eB = baseV + (iv + 1) * st + segU;
        const eC = botBase + (iv + 1) * st + segU;
        const eD = botBase + iv * st + segU;
        if (side > 0) idx.push(eA, eB, eD, eB, eC, eD);
        else idx.push(eA, eD, eB, eB, eD, eC);
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !isSnow;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Shingled curved timber roof shell
  group.add(buildCurvedSurface(0.08, 0.22, 0.0, 0.0, 0, roofMat, false));
  // Pillowy sculpted 3D snow mantle perched atop with scalloped overhanging drifts!
  group.add(buildCurvedSurface(0.29, 0.20, 0.08, 0.14, 0.06, snowMat, true));

  // Carved walnut curved bargeboards & exposed eave rafter tails!
  [-totalD * 0.5 + 0.06, totalD * 0.5 - 0.06].forEach((bz) => {
    [-1, 1].forEach((side) => {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const u = i / 6;
        pts.push(new THREE.Vector3(side * roofCurveX(u), roofCurveY(u) - 0.02, bz));
      }
      const bargeGeo = createLoftedTube(pts, () => 0.11, 10, 6, { scaleX: 1.0, scaleY: 1.25 });
      group.add(new THREE.Mesh(bargeGeo, trimMat));
    });
  });

  // Soft rounded snowy ridge crest along the peak
  const ridgePts = [
    new THREE.Vector3(0, roofHeight + 0.24, -totalD * 0.5 - 0.08),
    new THREE.Vector3(0, roofHeight + 0.16, 0),
    new THREE.Vector3(0, roofHeight + 0.24, totalD * 0.5 + 0.08)
  ];
  const ridgeGeo = createLoftedTube(ridgePts, () => 0.26, 8, 8);
  const ridgeMesh = new THREE.Mesh(ridgeGeo, snowMat);
  ridgeMesh.receiveShadow = true;
  group.add(ridgeMesh);

  // Decorative carved finial spike at front & rear gable apex
  [-totalD * 0.5 - 0.02, totalD * 0.5 + 0.02].forEach((fz) => {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 6), trimMat);
    finial.position.set(0, roofHeight + 0.45, fz);
    group.add(finial);
  });

  return group;
}

// ---------------------------------------------------------------------------
// 5. Anatomical Sculpted Reindeer (Lathe Torso + Curved Neck + Branching Antlers + Fitted Blanket!)
// ---------------------------------------------------------------------------
export function createSculptedReindeer(m, createGlowSprite, isRudolph = false) {
  const deer = new THREE.Group();

  const furMat = new THREE.MeshStandardMaterial({
    color: isRudolph ? 0xffe4cc : 0xe8d0bc,
    map: m.reindeerFurPack.map,
    normalMap: m.reindeerFurPack.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.80,
    metalness: 0.02
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf4e8d8,
    map: m.shearlingFurPack.map,
    normalMap: m.shearlingFurPack.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.88
  });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xdccab0, roughness: 0.54 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x120f14, roughness: 0.1, metalness: 0.2 });
  const whiteGlint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x452214, roughness: 0.55 });
  const blanketMat = new THREE.MeshStandardMaterial({
    map: m.saddleBlanketTex,
    roughness: 0.72,
    metalness: 0.06
  });

  // 1. Sculpted Contoured Torso via LatheGeometry (broad chest, tucked waist, rounded haunches!)
  const torsoProfile = [
    new THREE.Vector2(0.0, -0.78),
    new THREE.Vector2(0.22, -0.74),
    new THREE.Vector2(0.36, -0.56), // Broad chest
    new THREE.Vector2(0.35, -0.25),
    new THREE.Vector2(0.30, 0.05),  // Graceful tucked waist
    new THREE.Vector2(0.35, 0.36),  // Muscular hindquarters
    new THREE.Vector2(0.28, 0.64),
    new THREE.Vector2(0.12, 0.76),
    new THREE.Vector2(0.0, 0.79)
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 14);
  torsoGeo.rotateX(Math.PI / 2); // Align along Z (-Z is forward!)
  torsoGeo.scale(0.92, 1.06, 1.0);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.castShadow = true;
  deer.add(torso);

  // Plush fluffy winter chest mane / ruff
  const maneGeo = new THREE.SphereGeometry(0.32, 12, 10);
  maneGeo.scale(0.88, 1.15, 0.78);
  const mane = new THREE.Mesh(maneGeo, bellyMat);
  mane.position.set(0, 0.06, -0.52);
  deer.add(mane);

  // 2. Form-Fitting Curved Embroidered Velvet Saddle Blanket (hugs torso contour cleanly!)
  const blanketGeo = new THREE.CylinderGeometry(0.36, 0.35, 0.68, 14, 2, true, -Math.PI * 0.72, Math.PI * 1.44);
  blanketGeo.rotateZ(Math.PI / 2);
  blanketGeo.rotateY(Math.PI / 2);
  blanketGeo.scale(0.96, 1.08, 1.0);
  const blanket = new THREE.Mesh(blanketGeo, blanketMat);
  blanket.position.set(0, 0.04, 0.04);
  deer.add(blanket);

  // Sculpted leather girth strap & brass collar with jingle bells
  const girth = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.036, 8, 18), leatherMat);
  girth.position.set(0, 0.02, -0.18);
  girth.scale.set(0.94, 1.08, 1.0);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.052, 8, 18), m.redLacquer);
  collar.position.set(0, 0.14, -0.46);
  collar.rotation.x = 0.48;
  deer.add(girth, collar);

  [-0.22, 0, 0.22].forEach((bx) => {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), m.gold);
    bell.position.set(bx, -0.14 + Math.abs(bx) * 0.55, -0.58);
    deer.add(bell);
  });

  // 3. Graceful S-Curved Sculpted Neck via LoftedTube!
  const neckPts = [
    new THREE.Vector3(0, 0.12, -0.46),
    new THREE.Vector3(0, 0.38, -0.60),
    new THREE.Vector3(0, 0.68, -0.72),
    new THREE.Vector3(0, 0.84, -0.78)
  ];
  const neckGeo = createLoftedTube(neckPts, (t) => THREE.MathUtils.lerp(0.24, 0.14, t), 10, 10, {
    scaleX: 0.88,
    scaleY: 1.08
  });
  const neck = new THREE.Mesh(neckGeo, furMat);
  neck.castShadow = true;
  deer.add(neck);

  // 4. Sculpted Expressive Deer Head (Cranium + Tapered Muzzle + Eyes + Cupped Ears!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.86, -0.82);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), furMat);
  cranium.scale.set(0.92, 0.94, 1.12);
  headGroup.add(cranium);

  // Smooth tapered lofted muzzle (NOT a cube!)
  const muzzlePts = [
    new THREE.Vector3(0, 0.02, -0.08),
    new THREE.Vector3(0, -0.03, -0.22),
    new THREE.Vector3(0, -0.06, -0.37)
  ];
  const muzzleGeo = createLoftedTube(muzzlePts, (t) => THREE.MathUtils.lerp(0.155, 0.085, t), 6, 10, {
    scaleX: 0.95,
    scaleY: 0.88
  });
  headGroup.add(new THREE.Mesh(muzzleGeo, furMat));

  // Expressive glossy eyes with specular glint + leather cheek halter
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
    eye.position.set(side * 0.155, 0.04, -0.11);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), whiteGlint);
    glint.position.set(side * 0.17, 0.055, -0.14);
    headGroup.add(eye, glint);

    // Sculpted cupped leaf-shaped ears!
    const earGeo = new THREE.SphereGeometry(0.095, 8, 8);
    earGeo.scale(0.55, 1.45, 0.42);
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(side * 0.21, 0.14, 0.04);
    ear.rotation.z = -side * 0.72;
    ear.rotation.y = side * 0.3;
    headGroup.add(ear);
  });

  // Nose (Rudolph gets a warm jewel-like glowing ruby nose — restrained & gorgeous!)
  const noseMat = isRudolph
    ? new THREE.MeshStandardMaterial({
        color: 0xff3b4c,
        emissive: 0xff1e32,
        emissiveIntensity: 2.8,
        roughness: 0.16
      })
    : new THREE.MeshStandardMaterial({ color: 0x221714, roughness: 0.35 });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(isRudolph ? 0.092 : 0.062, 12, 10), noseMat);
  nose.position.set(0, -0.055, -0.41);
  headGroup.add(nose);

  let noseLight = null;
  if (isRudolph) {
    noseLight = new THREE.PointLight(0xff3b4d, 3.8, 12);
    noseLight.position.set(0, -0.05, -0.58);
    headGroup.add(noseLight);

    const noseHalo = createGlowSprite('warm', 1.05, 0.55);
    noseHalo.material.color.setHex(0xff4252);
    noseHalo.position.set(0, -0.055, -0.44);
    headGroup.add(noseHalo);
  }

  // 5. Majestic Curved Branching 3D Antlers (Swept Beam + Brow Tine + Mid Tine + Crown Fork!)
  [-1, 1].forEach((side) => {
    const mainPts = [
      new THREE.Vector3(side * 0.08, 0.16, 0.02),
      new THREE.Vector3(side * 0.22, 0.36, 0.08),
      new THREE.Vector3(side * 0.34, 0.58, 0.0),
      new THREE.Vector3(side * 0.36, 0.78, -0.14)
    ];
    const mainBeam = new THREE.Mesh(
      createLoftedTube(mainPts, (t) => THREE.MathUtils.lerp(0.036, 0.011, t), 10, 6),
      antlerMat
    );
    const browPts = [
      new THREE.Vector3(side * 0.16, 0.28, 0.05),
      new THREE.Vector3(side * 0.22, 0.34, -0.10),
      new THREE.Vector3(side * 0.18, 0.42, -0.22)
    ];
    const browTine = new THREE.Mesh(
      createLoftedTube(browPts, (t) => THREE.MathUtils.lerp(0.024, 0.008, t), 6, 5),
      antlerMat
    );
    const midPts = [
      new THREE.Vector3(side * 0.28, 0.48, 0.04),
      new THREE.Vector3(side * 0.44, 0.58, 0.02),
      new THREE.Vector3(side * 0.50, 0.72, -0.04)
    ];
    const midTine = new THREE.Mesh(
      createLoftedTube(midPts, (t) => THREE.MathUtils.lerp(0.022, 0.008, t), 6, 5),
      antlerMat
    );
    const crownPts = [
      new THREE.Vector3(side * 0.34, 0.62, -0.03),
      new THREE.Vector3(side * 0.26, 0.76, -0.06),
      new THREE.Vector3(side * 0.22, 0.86, -0.10)
    ];
    const crownTine = new THREE.Mesh(
      createLoftedTube(crownPts, (t) => THREE.MathUtils.lerp(0.019, 0.008, t), 5, 5),
      antlerMat
    );
    headGroup.add(mainBeam, browTine, midTine, crownTine);
  });

  deer.add(headGroup);

  // Perky fluffy ivory winter tail
  const tailGeo = new THREE.SphereGeometry(0.11, 8, 8);
  tailGeo.scale(0.85, 1.35, 0.9);
  const tail = new THREE.Mesh(tailGeo, bellyMat);
  tail.position.set(0, 0.24, 0.76);
  tail.rotation.x = -0.65;
  deer.add(tail);

  // 6. Two-Segment Articulated Sculpted Galloping Legs (Upper Thigh + Knee Pivot + Cannon + Hoof!)
  const legs = [];
  const legSpecs = [
    { x: -0.20, y: -0.14, z: -0.42, phase: 0, isFront: true },
    { x: 0.20, y: -0.14, z: -0.42, phase: 0.45, isFront: true },
    { x: -0.21, y: -0.12, z: 0.42, phase: Math.PI, isFront: false },
    { x: 0.21, y: -0.12, z: 0.42, phase: Math.PI + 0.45, isFront: false }
  ];

  legSpecs.forEach((ls) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(ls.x, ls.y, ls.z);

    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(ls.isFront ? 0.092 : 0.115, 0.062, 0.38, 8),
      furMat
    );
    upper.position.y = -0.18;
    upper.userData.noMerge = true;

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.36, 0);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.34, 8), furMat);
    lower.position.y = -0.16;
    const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.054, 7, 7), bellyMat);
    fetlock.position.y = -0.32;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 0.10, 8), m.ironDark);
    hoof.position.y = -0.39;

    lower.userData.noMerge = true;
    fetlock.userData.noMerge = true;
    hoof.userData.noMerge = true;

    kneePivot.add(lower, fetlock, hoof);
    hipPivot.add(upper, kneePivot);
    deer.add(hipPivot);
    legs.push({ pivot: hipPivot, knee: kneePivot, phase: ls.phase, isFront: ls.isFront });
  });

  mergeGroupByMaterial(deer);
  return { group: deer, legs, noseMat, noseLight };
}

// ---------------------------------------------------------------------------
// 6. Collector-Grade Baroque-Nordic Sleigh, Overflowing Toys & Sculpted Santa Claus!
// ---------------------------------------------------------------------------
export function createHeroSleighRig(m, createGiftMesh, createStarMesh, createGlowSprite) {
  const root = new THREE.Group();
  const sleighGroup = new THREE.Group();
  root.add(sleighGroup);

  const lacquerMat = new THREE.MeshStandardMaterial({
    color: 0xa6192a,
    roughness: 0.26,
    metalness: 0.22,
    envMapIntensity: 1.32
  });
  const filigreeMat = new THREE.MeshStandardMaterial({
    map: m.sleighFiligreePack.map,
    normalMap: m.sleighFiligreePack.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.28,
    metalness: 0.34,
    envMapIntensity: 1.35
  });
  const velvetMat = new THREE.MeshStandardMaterial({
    map: m.velvetQuiltPack.map,
    normalMap: m.velvetQuiltPack.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.82,
    metalness: 0.06
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf4cd6a,
    emissive: 0x613d08,
    emissiveIntensity: 0.25,
    roughness: 0.24,
    metalness: 0.88,
    envMapIntensity: 1.45
  });
  const darkWalnutMat = new THREE.MeshStandardMaterial({
    color: 0x3b2013,
    roughness: 0.65,
    metalness: 0.06
  });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xffa838,
    emissiveIntensity: 1.85, // Controlled honey candlelight — NEVER blows out to a white blob!
    roughness: 0.16
  });

  // 1. Sculpted Swooping Boat-Flared Sleigh Side Walls (Graceful Baroque S-Curve!)
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-1.45, 0.12);
  sideShape.bezierCurveTo(-1.78, 0.58, -1.62, 1.26, -1.12, 1.32); // Rolled front prow scroll
  sideShape.bezierCurveTo(-0.78, 1.28, -0.52, 0.84, 0.0, 0.82);   // Graceful scalloped waist dip
  sideShape.bezierCurveTo(0.55, 0.80, 1.12, 1.22, 1.56, 1.68);    // High sweeping royal backrest curve!
  sideShape.bezierCurveTo(1.74, 1.54, 1.66, 0.66, 1.38, 0.12);
  sideShape.closePath();

  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.045,
    bevelSegments: 3
  });

  [-1, 1].forEach((side) => {
    const panel = new THREE.Mesh(sideGeo, lacquerMat);
    panel.rotation.y = -Math.PI / 2;
    panel.rotation.z = side * 0.09; // Graceful outward boat flare!
    panel.position.set(side * 1.04 + (side < 0 ? 0.14 : 0), 0.04, 0);
    panel.castShadow = true;
    sleighGroup.add(panel);

    // Sculpted gilded S-curve handrail molding tracing the upper rim!
    const railPts = [
      new THREE.Vector3(side * 1.12, 1.30, -1.16),
      new THREE.Vector3(side * 1.07, 0.96, -0.45),
      new THREE.Vector3(side * 1.07, 0.88, 0.15),
      new THREE.Vector3(side * 1.12, 1.24, 0.92),
      new THREE.Vector3(side * 1.17, 1.68, 1.50)
    ];
    const railGeo = createLoftedTube(railPts, (t) => 0.068 + Math.sin(t * Math.PI) * 0.015, 16, 8);
    sleighGroup.add(new THREE.Mesh(railGeo, brassMat));

    // Ornate side scrollwork appliqué loop
    const scrollPts = [
      new THREE.Vector3(side * 1.12, 0.50, -0.82),
      new THREE.Vector3(side * 1.14, 0.72, -0.15),
      new THREE.Vector3(side * 1.14, 0.56, 0.45),
      new THREE.Vector3(side * 1.16, 0.84, 1.02)
    ];
    const scrollGeo = createLoftedTube(scrollPts, () => 0.036, 12, 6);
    sleighGroup.add(new THREE.Mesh(scrollGeo, brassMat));
  });

  // 2. Sculpted Curved Baroque Throne Backrest (THE VIEW THE PLAYER SEES MOST!)
  const backWidth = 2.26;
  const backCurveGeo = new THREE.CylinderGeometry(
    1.55, 1.45, 1.32, 16, 4, true,
    Math.PI * 0.5 - 0.74, 1.48
  );
  // Orient arched backrest smoothly across rear of sleigh (+Z)
  backCurveGeo.rotateY(-Math.PI / 2);
  backCurveGeo.scale(1.0, 1.0, 0.28);
  const backPanel = new THREE.Mesh(backCurveGeo, filigreeMat);
  backPanel.position.set(0, 1.02, 1.12);
  backPanel.rotation.x = 0.22;
  backPanel.castShadow = true;
  sleighGroup.add(backPanel);

  // Solid sculpted interior backrest shell (so inside looks rich walnut + velvet!)
  const innerBack = new THREE.Mesh(new THREE.BoxGeometry(backWidth * 0.92, 1.22, 0.16), darkWalnutMat);
  innerBack.position.set(0, 0.98, 1.34);
  innerBack.rotation.x = 0.22;
  sleighGroup.add(innerBack);

  // Arched gilded crown molding sweeping gracefully across the top of the backrest!
  const crestPts = [
    new THREE.Vector3(-1.17, 1.66, 1.50),
    new THREE.Vector3(-0.62, 1.80, 1.56),
    new THREE.Vector3(0.0, 1.92, 1.60),
    new THREE.Vector3(0.62, 1.80, 1.56),
    new THREE.Vector3(1.17, 1.66, 1.50)
  ];
  const crestArch = new THREE.Mesh(
    createLoftedTube(crestPts, (t) => 0.075 + Math.sin(t * Math.PI) * 0.03, 16, 8),
    brassMat
  );
  sleighGroup.add(crestArch);

  // Carved gilded Baroque medallion wreath + jewel star centered on the rear throne!
  const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 22), brassMat);
  medRing.position.set(0, 1.05, 1.57);
  medRing.rotation.x = 0.22;
  const medStar = createStarMesh(0.24);
  medStar.position.set(0, 1.05, 1.60);
  medStar.rotation.x = 0.22;
  const lowerTrimPts = [
    new THREE.Vector3(-1.05, 0.42, 1.32),
    new THREE.Vector3(0.0, 0.34, 1.38),
    new THREE.Vector3(1.05, 0.42, 1.32)
  ];
  const lowerTrim = new THREE.Mesh(createLoftedTube(lowerTrimPts, () => 0.052, 10, 6), brassMat);
  sleighGroup.add(medRing, medStar, lowerTrim);

  // Floorboard, curved scrolled front prow, tufted emerald-velvet seat bench & bolster!
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.26, 2.86), darkWalnutMat);
  floor.position.set(0, 0.18, 0.02);
  const prowCurvePts = [
    new THREE.Vector3(-1.06, 1.24, -1.26),
    new THREE.Vector3(0, 1.32, -1.42),
    new THREE.Vector3(1.06, 1.24, -1.26)
  ];
  const prowRoll = new THREE.Mesh(createLoftedTube(prowCurvePts, () => 0.085, 12, 8), brassMat);
  const prowPanel = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.92, 0.2), lacquerMat);
  prowPanel.position.set(0, 0.72, -1.32);
  prowPanel.rotation.x = -0.32;

  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.28, 1.06), velvetMat);
  seatBase.position.set(0, 0.44, -0.18);
  const seatBolster = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.82, 10), velvetMat);
  seatBolster.rotation.z = Math.PI / 2;
  seatBolster.position.set(0, 0.56, -0.66);
  sleighGroup.add(floor, prowRoll, prowPanel, seatBase, seatBolster);

  // 3. Swept Organic Gilded Sleigh Runners with Spiral Front Volutes & Carved S-Struts!
  const runnerThrusterMats = [];
  [-1, 1].forEach((side) => {
    const rx = side * 0.96;
    const runnerPts = [
      new THREE.Vector3(rx, -0.22, 1.86),
      new THREE.Vector3(rx, -0.24, 0.5),
      new THREE.Vector3(rx, -0.24, -1.25),
      new THREE.Vector3(rx, -0.02, -1.96),
      new THREE.Vector3(rx, 0.44, -2.26),
      new THREE.Vector3(rx, 0.76, -2.02),
      new THREE.Vector3(rx, 0.62, -1.72)
    ];
    const runnerGeo = createLoftedTube(runnerPts, (t) => (t > 0.7 ? 0.068 : 0.082), 24, 8, {
      scaleX: 0.72,
      scaleY: 1.15
    });
    const runnerMesh = new THREE.Mesh(runnerGeo, brassMat);
    runnerMesh.castShadow = true;
    sleighGroup.add(runnerMesh);

    // Curved wrought-iron undercarriage S-struts connecting hull smoothly to runners
    [-0.86, 0.12, 1.05].forEach((sz) => {
      const strutPts = [
        new THREE.Vector3(rx, -0.20, sz),
        new THREE.Vector3(rx * 0.94, 0.02, sz - 0.12),
        new THREE.Vector3(rx * 0.96, 0.24, sz + 0.04)
      ];
      sleighGroup.add(new THREE.Mesh(createLoftedTube(strutPts, () => 0.044, 8, 6), m.ironDark));
    });

    // Subtle enchanted stardust runner shimmer strip (activates brilliantly during Overdrive!)
    const thrusterMat = new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: 0xffb336,
      emissiveIntensity: 0.75,
      roughness: 0.22
    });
    const thruster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.68), thrusterMat);
    thruster.position.set(rx, -0.24, 1.54);
    sleighGroup.add(thruster);
    runnerThrusterMats.push(thrusterMat);

    // Intricate Caged Brass Carriage Tail Lanterns (crisp silhouette, soft warm glow!)
    const lx = side * 1.24;
    const ly = 1.52;
    const lz = 1.46;
    const armPts = [
      new THREE.Vector3(side * 1.12, 1.26, 1.40),
      new THREE.Vector3(side * 1.26, 1.32, 1.45),
      new THREE.Vector3(lx, ly - 0.12, lz)
    ];
    sleighGroup.add(new THREE.Mesh(createLoftedTube(armPts, () => 0.034, 6, 6), brassMat));

    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.07, 0.10, 6), brassMat);
    lBase.position.set(lx, ly - 0.11, lz);
    const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.22, 6), warmGlassMat);
    lGlass.position.set(lx, ly + 0.03, lz);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 6), m.ironDark);
    lCap.position.set(lx, ly + 0.20, lz);
    const lFinial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), brassMat);
    lFinial.position.set(lx, ly + 0.30, lz);
    const lHalo = createGlowSprite('warm', 1.1, 0.38);
    lHalo.position.set(lx, ly + 0.03, lz);
    sleighGroup.add(lBase, lGlass, lCap, lFinial, lHalo);
  });

  // Bow brass headlamp + warm sleigh bounce light illuminating reindeer & snow below!
  const bowLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), warmGlassMat);
  bowLamp.position.set(0, 1.05, -1.56);
  const bowRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 6, 14), brassMat);
  bowRing.position.set(0, 1.05, -1.52);
  const bowHalo = createGlowSprite('warm', 1.55, 0.48);
  bowHalo.position.set(0, 1.05, -1.60);
  sleighGroup.add(bowLamp, bowRing, bowHalo);

  const sleighLight = new THREE.PointLight(0xffb454, 4.8, 24);
  sleighLight.position.set(0, 1.7, -0.5);
  sleighGroup.add(sleighLight);

  // 4. Overflowing Handcrafted Toy & Gift Cargo Pile (Sculpted Canvas Sack + Nutcracker + Candy Cane!)
  const sackProf = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.56, 0.06),
    new THREE.Vector2(0.72, 0.36),
    new THREE.Vector2(0.66, 0.72),
    new THREE.Vector2(0.36, 0.98),
    new THREE.Vector2(0.48, 1.15),
    new THREE.Vector2(0.32, 1.18)
  ];
  const sackGeo = new THREE.LatheGeometry(sackProf, 14);
  // Subtle organic canvas crinkles
  const sp = sackGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const a = Math.atan2(sp.getZ(i), sp.getX(i));
    const y = sp.getY(i);
    const crinkle = 1.0 + Math.sin(a * 5 + y * 4) * 0.07;
    sp.setX(i, sp.getX(i) * crinkle);
    sp.setZ(i, sp.getZ(i) * crinkle);
  }
  sackGeo.computeVertexNormals();
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xa46d3d, roughness: 0.92 });
  const sack = new THREE.Mesh(sackGeo, sackMat);
  sack.position.set(-0.32, 0.34, 0.68);
  sack.rotation.z = 0.08;
  sack.castShadow = true;
  const sackRope = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.045, 6, 14), brassMat);
  sackRope.rotation.x = Math.PI / 2;
  sackRope.position.set(-0.34, 1.28, 0.68);
  sleighGroup.add(sack, sackRope);

  // Peeking sculpted presents + curved striped candy cane + miniature toy Nutcracker!
  const giftSpots = [
    { pos: [-0.46, 1.44, 0.64], rot: [0.16, 0.4, 0.12], sc: 0.42 },
    { pos: [-0.04, 1.38, 0.76], rot: [-0.14, 1.1, -0.1], sc: 0.44 },
    { pos: [0.38, 1.24, 0.84], rot: [0.22, 0.6, 0.18], sc: 0.40 },
    { pos: [-0.60, 1.18, 0.96], rot: [0.1, 1.8, -0.15], sc: 0.36 }
  ];
  giftSpots.forEach((gs, i) => {
    const miniGift = createGiftMesh(i, false);
    miniGift.scale.setScalar(gs.sc);
    miniGift.position.set(...gs.pos);
    miniGift.rotation.set(...gs.rot);
    sleighGroup.add(miniGift);
  });

  // Curved candy cane poking joyfully out of Santa's sack!
  const canePts = [
    new THREE.Vector3(-0.62, 1.12, 0.56),
    new THREE.Vector3(-0.68, 1.66, 0.52),
    new THREE.Vector3(-0.78, 1.86, 0.48),
    new THREE.Vector3(-0.90, 1.76, 0.46)
  ];
  sleighGroup.add(new THREE.Mesh(createLoftedTube(canePts, () => 0.055, 12, 8), lacquerMat));

  // Miniature Nutcracker Toy Soldier peeking out the right side of the gift pile!
  const nutBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.32, 8), lacquerMat);
  nutBody.position.set(0.46, 1.36, 0.60);
  const nutHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf7cbb0, roughness: 0.65 })
  );
  nutHead.position.set(0.46, 1.59, 0.60);
  const nutHat = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.24, 8), m.ironDark);
  nutHat.position.set(0.46, 1.78, 0.60);
  sleighGroup.add(nutBody, nutHead, nutHat);

  // 5. Sculpted Feature-Film Santa Claus (Regal Velvet Capelet + Curved Hat + Fluffy Shearling Fur!)
  const santa = new THREE.Group();
  santa.position.set(0.16, 0.58, -0.22);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xb81a2c, roughness: 0.58 });
  const plushFurMat = new THREE.MeshStandardMaterial({
    color: 0xfaf5ee,
    map: m.shearlingFurPack.map,
    normalMap: m.shearlingFurPack.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.90
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf7c5a3, roughness: 0.62 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xe6887c, roughness: 0.68 });
  const leatherDark = new THREE.MeshStandardMaterial({ color: 0x261a16, roughness: 0.46 });

  // Plump sculpted Santa coat silhouette via LatheGeometry (NOT a bare cylinder!)
  const bodyProf = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.58, 0.16),
    new THREE.Vector2(0.52, 0.36), // Jolly belted waist
    new THREE.Vector2(0.49, 0.54),
    new THREE.Vector2(0.46, 0.78), // Broad warm shoulders
    new THREE.Vector2(0.32, 0.96),
    new THREE.Vector2(0.20, 1.02)
  ];
  const santaTorso = new THREE.Mesh(new THREE.LatheGeometry(bodyProf, 16), coatMat);
  santaTorso.castShadow = true;

  // Plush scalloped white fur coat hem + front trim + thick leather belt & 3D brass buckle!
  const furHem = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.095, 8, 18), plushFurMat);
  furHem.rotation.x = Math.PI / 2;
  furHem.position.y = 0.05;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.072, 8, 18), leatherDark);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.38;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.19, 0.10), brassMat);
  buckle.position.set(0, 0.38, -0.52);

  // Regal Draped Crimson Velvet Shoulder Capelet & Plush Fur Mantle (HUGE hero silhouette from behind!)
  const capeProf = [
    new THREE.Vector2(0.58, 0.56),
    new THREE.Vector2(0.52, 0.78),
    new THREE.Vector2(0.34, 0.98),
    new THREE.Vector2(0.26, 1.02)
  ];
  const capeGeo = new THREE.LatheGeometry(capeProf, 16);
  capeGeo.scale(1.06, 1.0, 1.08);
  const cape = new THREE.Mesh(capeGeo, coatMat);
  cape.castShadow = true;

  const capeFurTrim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.078, 8, 20), plushFurMat);
  capeFurTrim.rotation.x = Math.PI / 2;
  capeFurTrim.position.y = 0.56;
  capeFurTrim.scale.set(1.05, 1.07, 1.0);

  const collarFur = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.095, 8, 18), plushFurMat);
  collarFur.rotation.x = Math.PI / 2;
  collarFur.position.y = 1.02;
  santa.add(santaTorso, furHem, belt, buckle, cape, capeFurTrim, collarFur);

  // Flowing 6-segment Emerald & Gold Knit Scarf fluttering in the breeze!
  const scarfSegments = [];
  let scarfParent = santa;
  for (let s = 0; s < 5; s++) {
    const segPivot = new THREE.Group();
    if (s === 0) segPivot.position.set(-0.26, 0.98, 0.32);
    else segPivot.position.set(0, -0.025, 0.22);
    const segMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.055, 0.24),
      s % 2 === 0 ? velvetMat : brassMat
    );
    segMesh.position.z = 0.11;
    segPivot.add(segMesh);
    scarfParent.add(segPivot);
    scarfSegments.push(segPivot);
    scarfParent = segPivot;
  }

  // Expressive Sculpted Santa Head + Nape Hair Curls + Multi-Tier Beard + Bent Curved Velvet Hat!
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 14), skinMat);
  head.position.y = 1.28;
  head.castShadow = true;

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), cheekMat);
  nose.position.set(0, 1.26, -0.28);
  [-0.14, 0.14].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), cheekMat);
    cheek.position.set(cx, 1.23, -0.23);
    santa.add(cheek);
  });

  // Fluffy sculpted snowy hair curls wrapping around the back & sides of Santa's head!
  for (let c = 0; c < 7; c++) {
    const a = -0.75 + (c / 6) * 1.5; // Rear arc (+Z)
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), plushFurMat);
    curl.position.set(Math.sin(a) * 0.26, 1.18 + Math.cos(a * 2) * 0.03, Math.cos(a) * 0.24);
    santa.add(curl);
  }

  // Sculpted flowing multi-tuft snowy beard & mustache
  const beardCore = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), plushFurMat);
  beardCore.scale.set(1.02, 1.28, 0.78);
  beardCore.position.set(0, 1.05, -0.18);
  santa.add(head, nose, beardCore);

  // Plush Fur Hat Brim + Wind-Swept Curved Sculpted Velvet Hat (`createLoftedTube`) + Multi-Tuft Pom-Pom!
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.095, 10, 18), plushFurMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 1.46;

  const hatPivot = new THREE.Group();
  hatPivot.position.set(0, 1.48, 0);
  const hatPts = [
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.04, 0.26, 0.08),
    new THREE.Vector3(0.14, 0.48, 0.28),
    new THREE.Vector3(0.24, 0.44, 0.54),
    new THREE.Vector3(0.30, 0.30, 0.70)
  ];
  const hatMesh = new THREE.Mesh(
    createLoftedTube(hatPts, (t) => THREE.MathUtils.lerp(0.28, 0.045, Math.pow(t, 0.85)), 14, 10),
    coatMat
  );
  hatMesh.castShadow = true;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 10), plushFurMat);
  pom.position.set(0.30, 0.28, 0.73);
  hatPivot.add(hatMesh, pom);
  santa.add(hatBrim, hatPivot);

  // Left Rein-Holding Arm with Flared Fur Cuff & Plush Mitten
  const leftArmPts = [
    new THREE.Vector3(-0.44, 0.88, -0.02),
    new THREE.Vector3(-0.56, 0.76, -0.24),
    new THREE.Vector3(-0.46, 0.72, -0.52)
  ];
  const leftArm = new THREE.Mesh(createLoftedTube(leftArmPts, () => 0.115, 8, 8), coatMat);
  const leftCuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.042, 6, 12), plushFurMat);
  leftCuff.position.set(-0.46, 0.72, -0.50);
  const leftMitten = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), leatherDark);
  leftMitten.position.set(-0.45, 0.72, -0.58);
  santa.add(leftArm, leftCuff, leftMitten);

  // Animated Right Throwing Arm with Flared Fur Cuff & Mitten
  const throwArmPivot = new THREE.Group();
  throwArmPivot.position.set(0.46, 0.90, -0.02);
  const rightArmPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.12, 0.20, -0.08),
    new THREE.Vector3(0.04, 0.44, -0.20)
  ];
  const rightArm = new THREE.Mesh(createLoftedTube(rightArmPts, () => 0.115, 8, 8), coatMat);
  const rightCuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.042, 6, 12), plushFurMat);
  rightCuff.position.set(0.04, 0.41, -0.19);
  rightCuff.rotation.x = Math.PI / 2;
  const glove = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), leatherDark);
  glove.position.set(0.04, 0.50, -0.24);
  throwArmPivot.add(rightArm, rightCuff, glove);
  santa.add(throwArmPivot);

  sleighGroup.add(santa);
  santa.traverse((o) => {
    if (o.isMesh) o.userData.noMerge = true;
  });
  mergeGroupByMaterial(sleighGroup);

  // 6. 4-Reindeer Sculpted Anatomical Team + Graceful Catenary Leather & Gold Reins!
  const rudolph = createSculptedReindeer(m, createGlowSprite, true);
  rudolph.group.position.set(-1.18, 0.54, -6.95);
  const dasher = createSculptedReindeer(m, createGlowSprite, false);
  dasher.group.position.set(1.18, 0.54, -6.75);
  const prancer = createSculptedReindeer(m, createGlowSprite, false);
  prancer.group.position.set(-1.08, 0.36, -4.15);
  const vixen = createSculptedReindeer(m, createGlowSprite, false);
  vixen.group.position.set(1.08, 0.36, -3.95);
  root.add(rudolph.group, dasher.group, prancer.group, vixen.group);

  // Graceful catenary golden-trimmed leather reins swooping cleanly from sleigh prow to reindeer collars!
  [-1, 1].forEach((side) => {
    const reinPts = [
      new THREE.Vector3(side * 0.52, 1.18, -1.24),
      new THREE.Vector3(side * 0.92, 0.62, -2.65),
      new THREE.Vector3(side * 1.06, 0.56, -4.35),
      new THREE.Vector3(side * 1.12, 0.48, -5.65),
      new THREE.Vector3(side * 1.16, 0.72, -7.20)
    ];
    const reinMesh = new THREE.Mesh(createLoftedTube(reinPts, () => 0.026, 16, 5), brassMat);
    root.add(reinMesh);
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
